import test from 'node:test';
import assert from 'node:assert/strict';
import { openAsBlob } from 'node:fs';
import { inspectVideo, parseSubtitle, waveform, scanFrames, detectCuts } from '../src/cue-media.mjs';
import { exportSrt, exportVtt, shift, drift } from '../src/cue-engine.mjs';

test('SRT, VTT settings, multiline cues, optional short timestamps, and comments', () => {
  const expected=[
    {start:1234,end:3100,text:'第一句\n<i>line 1</i>'},
    {start:3100,end:4990,text:'/undo'}
  ];
  const vtt='\uFEFFWEBVTT Sample\n\nNOTE not a cue\nignore this\n\nfirst\n00:01.234 --> 00:03.100 line:0\n第一句\n<i>line 1</i>\n\n00:00:03.100 --> 00:00:04.990\n/undo\n';
  const placed = [{...expected[0],settings:'line:0'},expected[1]];
  for (const source of [vtt,vtt.replaceAll('\n','\r\n'),exportVtt(placed)]) {
    assert.deepEqual(parseSubtitle(source),placed);
  }
  for (const source of [exportSrt(placed),exportSrt(expected),exportVtt(expected)]) {
    assert.deepEqual(parseSubtitle(source),expected);
  }
  for (const bad of ['WEBVTT\n\n', 'WEBVTT\n\nx\nbad --> 00:00.999\nb', vtt+'\ninvalid', vtt.replace('Sample\n\nNOTE','Sample --> 123\n\nNOTE')]) {
    assert.throws(()=>parseSubtitle(bad));
  }
});

test('VTT cue positioning survives timing edits and cannot inject extra cues', () => {
  const options = ['line:0,start position:30%,line-left align:left size:80%', 'line:-1 vertical:rl', 'line:43.5%,center align:end'];
  const cues = options.map((settings,i)=>({start:i*1000,end:i*1000+900,text:'test',settings}));
  const parsed = parseSubtitle(exportVtt(cues));
  assert.deepEqual(parsed,cues);
  assert.deepEqual(drift(shift(parsed,50),0,2000),cues);
  assert.throws(()=>exportVtt([{...cues[0],settings:'line:0\n\n00:00.000 --> 00:01.000\nx'}]),/format/);
  assert.deepEqual(parseSubtitle(exportVtt(cues).replace('line:-1','size:110% unknown:x line:-1')),cues);
});

// Small, synthetic, non-playable sample tables. No media assets or codecs required.
const u32=n=>{const b=Buffer.alloc(4);b.writeUInt32BE(n);return b;};
const cat=(...items)=>Buffer.concat(items.map(x=>typeof x==='string'?Buffer.from(x):x));
const box=(name,...parts)=>{const data=cat(name,...parts);return cat(u32(4+data.length),data);};
const full=(name,...parts)=>box(name,u32(0),...parts);
const zeros=n=>Buffer.alloc(n);
const text=s=>{const data=Buffer.from(s);return cat(u32(data.length).subarray(2),data);};
const clock=(name,scale=1000,duration=3000)=>full(name,zeros(8),u32(scale),u32(duration),zeros(4));
function fixture({wide=false,badOffset=false,variable=false,clipped=false}={}) {
  const ftyp=box('ftyp','isom',u32(0),'isom');
  const messages=[text(''),text('First'),text('第二句'),text('')];
  const mdat=box('mdat',...messages);
  const at=badOffset ? 0xffffffff : ftyp.length+8;
  const entries=messages.map(s=>u32(s.length));
  const subtitle=box('trak',
    full('tkhd',zeros(8),u32(3),zeros(60)),
    box('edts',full('elst',u32(2),u32(250),u32(0xffffffff),u32(65536),u32(2750),u32(0),u32(65536))),
    box('mdia',clock('mdhd'),full('hdlr',u32(0),'sbtl',zeros(12),'繁體中文\0'),
      box('minf',box('stbl',
        full('stsd',u32(1),box('tx3g',zeros(8))),
        full('stts',u32(3),u32(1),u32(150),u32(2),u32(1000),u32(1),u32(600)),
        full('stsz',u32(0),u32(4),...entries),
        full('stsc',u32(1),u32(1),u32(4),u32(1)),
        wide?full('co64',u32(1),u32(0),u32(at)):full('stco',u32(1),u32(at))
      ))));
  const video=box('trak',
    full('tkhd',zeros(8),u32(1),zeros(50),u32(640*65536),u32(360*65536)),
    box('mdia',clock('mdhd',24,72),full('hdlr',u32(0),'vide',zeros(12)),
      box('minf',box('stbl',full('stsd',u32(1),box('avc1')),
        full('stsz',u32(0),u32(variable?71:72)),
        variable?full('stts',u32(2),u32(70),u32(1),u32(1),u32(2)):
          full('stts',u32(1),u32(72),u32(1))))));
  const chapters=box('udta',box('chpl',u32(0x01000000),u32(0),Buffer.of(1),u32(0),u32(5000000),Buffer.of(3),'Cue'));
  const file=cat(ftyp,mdat,box('moov',clock('mvhd'),video,subtitle,chapters));
  return new Blob([clipped?file.subarray(0,file.length-8):file]);
}

test('tail moov, 32- and 64-bit chunks, empty packets, edit-list delay and chapter times',async()=>{
  for (const wide of [false,true]) {
    const data=await inspectVideo(fixture({wide}));
    assert.equal(data.frameAccurate,true);
    assert.equal(data.duration,3000);
    assert.equal(data.width,640);
    assert.equal(data.height,360);
    assert.equal(data.fps,24);
    assert.equal(data.frameCount,72);
    assert.deepEqual(data.warnings,[]);
    assert.deepEqual(data.markers,[{time:500,label:'Cue'}]);
    assert.equal(data.tracks[0].name,'繁體中文');
    assert.deepEqual(data.tracks[0].cues,[
      {start:400,end:1400,text:'First'},{start:1400,end:2400,text:'第二句'}
    ]);
  }
});

test('variable-rate metadata, corrupt offsets and missing bytes cannot invent an editable timeline',async()=>{
  assert.equal((await inspectVideo(fixture({variable:true}))).frameAccurate,false);
  for (const file of [fixture({badOffset:true}),fixture({clipped:true}),new Blob(['bad file'])]) {
    const data=await inspectVideo(file);
    assert.deepEqual(data.tracks,[]);
    assert.ok(data.warnings.length);
  }
});

test('pre-cancelled reads stop before touching audio or DOM',async()=>{
  const signal=AbortSignal.abort();
  for(const task of [inspectVideo,scanFrames,waveform,detectCuts]) {
    await assert.rejects(task(fixture(),{signal}),{name:'AbortError'});
  }
});

test('optional full MUYAN master, all cues round-trip through SRT and WebVTT', {
  skip: !process.env.CUESHIFT_FILM
},async()=>{
  const data=await inspectVideo(await openAsBlob(process.env.CUESHIFT_FILM));
  assert.deepEqual([data.duration,data.frameCount,data.fps,data.frameAccurate],[380000,9120,24,true]);
  assert.deepEqual(data.markers.map(m=>m.time),[0,55000,81000,110000,140000,270000,304000,345000]);
  assert.deepEqual(data.tracks.map(t=>[t.lang,t.cues.length]),[['zho',92],['eng',92]]);
  for(const {cues} of data.tracks) {
    assert.deepEqual([cues[7].start,cues[7].end],[43790,48210]);
    assert.deepEqual(parseSubtitle(exportSrt(cues)),cues);
    assert.deepEqual(parseSubtitle(exportVtt(cues)),cues);
  }
});
