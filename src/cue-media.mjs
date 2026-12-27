// Local media reader. No network, object URLs are private to the calling document.
// Times cross the public API boundary in milliseconds. Keep track ticks until then.
import { normalizeCueSettings, parseSrt } from './cue-engine.mjs';

const MB = 1048576;
const invalid = (code = 'media') => { throw new Error(code); };
const check = signal => {
  if (signal?.aborted) throw new DOMException('Aborted', 'AbortError');
};
const u32 = (v, i) => v.getUint32(i);
const u64 = (v, i) => {
  const n = Number(v.getBigUint64(i));
  return Number.isSafeInteger(n) ? n : invalid();
};
const tag = (v, i) => String.fromCharCode(v.getUint8(i), v.getUint8(i+1), v.getUint8(i+2), v.getUint8(i+3));
const sub = (v, offset, n = v.byteLength-offset) => {
  if (offset < 0 || n < 0 || offset + n > v.byteLength) invalid();
  return new DataView(v.buffer, v.byteOffset + offset, n);
};
const bytes = v => new Uint8Array(v.buffer, v.byteOffset, v.byteLength);
const decode = v => {
  const bom = v.byteLength >= 2 && v.getUint16(0);
  const encoding = bom === 0xfeff ? 'utf-16be' : bom === 0xfffe ? 'utf-16le' : 'utf-8';
  return new TextDecoder(encoding, {fatal: true}).decode(v).replace(/\0+$/, '');
};

// Accept SRT and standard WebVTT (cue IDs, cue positions, region and note blocks).
// Cue text stays as data. The caller must render it as textContent.
export function parseSubtitle(text) {
  if (typeof text !== 'string' || text.length > 2*MB) invalid('format');
  const source = text.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n');
  if (!/^WEBVTT(?:[ \t\n]|$)/.test(source)) return parseSrt(source);
  const normalized = [], settings = [];
  const time = t => t.split(':').length === 2 ? '00:'+t : t;
  const [header,...groups]=source.split(/\n(?:[ \t]*\n)+/);
  if (header.includes('-->')) invalid('format');
  for (const group of groups) {
    if (!group.trim()) continue;
    if (/^(?:NOTE|REGION|STYLE)(?:[\s]|$)/.test(group)) continue;
    const lines = group.split('\n');
    if (!lines[0].includes('-->')) lines.shift();
    const m = /^((?:\d\d:)?\d\d:\d\d\.\d{3})\s+-->\s+((?:\d\d:)?\d\d:\d\d\.\d{3})(?:\s+(.*))?$/.exec(lines.shift()?.trim());
    if (!m || !lines.length) invalid('format');
    settings.push(normalizeCueSettings(m[3]));
    normalized.push(time(m[1])+' --> '+time(m[2])+'\n'+lines.join('\n'));
  }
  const cues = parseSrt(normalized.join('\n\n'));
  if (cues.length !== settings.length) invalid('format');
  cues.forEach((cue, i) => { if (settings[i]) cue.settings = settings[i]; });
  return cues;
}

function header(v, available) {
  const n = u32(v, 0), head = n === 1 ? 16 : 8;
  const size = n === 1 ? u64(v, 8) : n || available;
  if (size < head || size > available) invalid();
  return {type: tag(v, 4), size, head};
}
function children(v, start=0) {
  const boxes = [];
  for (let i=start; i<v.byteLength;) {
    if (boxes.length >= 4096) invalid();
    const {type,size,head} = header(sub(v,i),v.byteLength-i);
    boxes.push({type, raw:sub(v,i,size), data:sub(v,i+head,size-head)});
    i+=size;
  }
  return boxes;
}
const get = (boxes, type) => boxes.find(b=>b.type===type)?.data;
const nested = (boxes, type) => children(get(boxes,type));
const numberOf = (v, row, max = 1000000) => {
  const n = u32(v,4);
  if (n > max || row*n+8 > v.byteLength) invalid();
  return n;
};
async function movie(file, signal) {
  let offset=0;
  for (let i=0; i<1024 && offset+8<=file.size; i++) {
    check(signal);
    const v = new DataView(await file.slice(offset,offset+16).arrayBuffer());
    const info = header(v,file.size-offset);
    if (info.type==='moov') {
      if (info.size>32*MB) invalid('metadata');
      const data = new DataView(await file.slice(offset+info.head,offset+info.size).arrayBuffer());
      check(signal);
      return children(data);
    }
    offset+=info.size;
  }
  invalid();
}
function clock(mdhd) {
  const version = mdhd.getUint8(0);
  if (version > 1) invalid();
  const scale = u32(mdhd,version?20:12);
  const ticks = version ? u64(mdhd,24) : u32(mdhd,16);
  if (!scale) invalid();
  return {scale, duration:Math.round(ticks * 1000 / scale)};
}

// Accept the usual single media edit preceded by optional empty edits.
// Don't flatten cuts or speed ramps into an inaccurate subtitle timeline.
function edit(boxes, movieScale, scale) {
  if (!get(boxes,'edts')) return 0;
  const v = get(nested(boxes,'edts'),'elst');
  if (!v) return 0;
  const wide = v.getUint8(0), row = wide ? 20 : 12;
  const n = numberOf(v,row,1024);
  let delay=0;
  for (let i=0,p=8; i<n; i++,p+=row) {
    const start = wide ? Number(v.getBigInt64(p+8)) : v.getInt32(p+4);
    if (u32(v,p+row-4)!==65536) invalid('edit');
    if (start===-1) delay+=(wide?u64(v,p):u32(v,p))/movieScale;
    else if (i===n-1 && start>=0 && Number.isSafeInteger(start)) return delay*scale-start;
    else invalid('edit');
  }
  if (n) invalid('edit');
  return 0;
}
function trackInfo(trak) {
  const boxes = children(trak.data), mdia = nested(boxes,'mdia');
  const tkhd = get(boxes,'tkhd'), mdhd = get(mdia,'mdhd'), hdlr=get(mdia,'hdlr');
  const id = u32(tkhd,tkhd.getUint8(0)?20:12);
  const stbl = nested(nested(mdia,'minf'),'stbl');
  const codec = tag(get(stbl,'stsd'),12);
  const packed = mdhd.getUint16(mdhd.getUint8(0)?32:20);
  const lang = [10,5,0].map(bit=>String.fromCharCode(96+((packed>>bit)&31))).join('');
  let name='';
  try { name=decode(sub(hdlr,24,Math.min(256,hdlr.byteLength-24))).replace(/[\x00-\x1F]/g,'').trim(); } catch {}
  if (!name || /Handler$/i.test(name)) name = /^[a-z]{3}$/.test(lang) && lang!=='und' ? lang.toUpperCase() : '';
  return {trak,boxes,tkhd,id,stbl,codec,lang,name,kind:tag(hdlr,8),...clock(mdhd)};
}
function runs(table, signed, callback) {
  const n=numberOf(table,8);
  for (let i=0; i<n; i++) {
    const repeats=u32(table,8+i*8);
    const value=signed ? table.getInt32(12+i*8) : u32(table,12+i*8);
    if (!repeats) invalid();
    callback(repeats,value);
  }
}
function timestamps(track,movieScale,limit) {
  const {stbl,scale,boxes}=track;
  const count=u32(get(stbl,'stsz'),8);
  if (!count || count>limit) invalid();
  const pts=new Float64Array(count+1);
  let idx=0;
  pts[0]=edit(boxes,movieScale,scale);
  runs(get(stbl,'stts'),false,(n,value)=>{
    if (idx+n>count) invalid();
    for (let i=0;i<n;i++,idx++) pts[idx+1]=pts[idx]+value;
  });
  if (idx!==count || pts[count]>Number.MAX_SAFE_INTEGER) invalid();
  const ctts=get(stbl,'ctts');
  if (ctts) {
    idx=0;
    runs(ctts,ctts.getUint8(0)===1,(n,value)=>{
      if (idx+n>count) invalid();
      for (let i=0;i<n;i++,idx++) pts[idx]+=value;
    });
    if (idx!==count) invalid();
  }
  return pts;
}
function videoInfo(track, movieScale) {
  const {tkhd,stbl,scale}=track;
  const width=Math.round(u32(tkhd,tkhd.byteLength-8)/65536);
  const height=Math.round(u32(tkhd,tkhd.byteLength-4)/65536);
  let frameCount=0,ticks=0;
  runs(get(stbl,'stts'),false,(n,delta)=>{frameCount+=n;ticks+=n*delta;});
  if (!ticks || !frameCount || !Number.isSafeInteger(ticks)) invalid();
  const fps=frameCount*scale/ticks;
  let frameAccurate=false;
  try {
    // Verify display (not decode) order, including B-frames and edit offsets.
    const pts=timestamps(track,movieScale,1000000).subarray(0,frameCount).sort();
    const step=ticks/frameCount;
    frameAccurate=pts.length===frameCount && pts.every((t,i)=>Math.abs(t-i*step)<1e-5);
  } catch {}
  return {width,height,fps,frameCount,frameAccurate,videoDuration:track.duration};
}

// Traverse the MP4 sample-to-chunk table. Offsets are checked before any payload read.
function samples(file,stbl,limit) {
  const sizes=get(stbl,'stsz'),fixed=u32(sizes,4),count=u32(sizes,8);
  if (!count || count>limit || (!fixed && sizes.byteLength < 12+count*4)) invalid();
  const offsets=get(stbl,'stco') || get(stbl,'co64'),wide=!get(stbl,'stco');
  const map=get(stbl,'stsc'),entries=numberOf(map,12,count);
  const chunks=numberOf(offsets,wide?8:4,count);
  if (!entries || u32(map,8)!==1) invalid();
  const positions=new Float64Array(count),lengths=new Uint32Array(count);
  const chunkStarts=new Uint32Array(chunks);
  let idx=0,entry=0,total=0;
  for (let i=0;i<chunks;i++) {
    if (entry+1<entries && u32(map,20+12*entry)===i+1) entry++;
    const n=u32(map,12+entry*12);
    if (!n || idx+n>count || u32(map,16+entry*12)!==1) invalid();
    let pos=wide?u64(offsets,8+8*i):u32(offsets,8+4*i);
    chunkStarts[i]=idx;
    for (let k=0;k<n;k++,idx++) {
      const length=fixed||u32(sizes,12+idx*4);
      if (pos+length>file.size) invalid();
      positions[idx]=pos; lengths[idx]=length; total+=length; pos+=length;
    }
  }
  if (idx!==count || entry!==entries-1) invalid();
  return {count,total,positions,lengths,chunkStarts,offsets,wide};
}
function reader(file,table,signal,windowSize=8192) {
  let base=-1,block;
  return async idx=>{
    check(signal);
    const n=table.lengths[idx],pos=table.positions[idx];
    if (!block || pos<base || pos+n>base+block.byteLength) {
      if (n>32*MB) invalid();
      block=new DataView(await file.slice(pos,pos+Math.max(n,windowSize)).arrayBuffer());
      base=pos;
      check(signal);
    }
    return sub(block,pos-base,n);
  };
}

function chapters(box) {
  let i=box.getUint8(0) ? 8 : 4;
  const count=box.getUint8(i++),markers=[];
  for (let k=0;k<count;k++) {
    const time=Math.round(u64(box,i)/10000);
    const length=box.getUint8(i+8);
    const label=decode(sub(box,i+9,length));
    markers.push({time,label});
    i+=9+length;
  }
  return markers;
}
async function readText(file,track,movieScale,signal) {
  const table=samples(file,track.stbl,100000);
  if (table.total>8*MB || get(track.stbl,'ctts')) invalid();
  const read=reader(file,table,signal);
  const pts=timestamps(track,movieScale,100000);
  const cues=[];
  for (let i=0;i<table.count;i++) {
    if (table.lengths[i]===0) continue;
    if (table.lengths[i]<2) invalid();
    const v=await read(i);
    const text=decode(sub(v,2,v.getUint16(0))).replace(/\r\n?/g,'\n');
    const start=Math.max(0,Math.round(pts[i]*1000/track.scale));
    const end=Math.round(pts[i+1]*1000/track.scale);
    if (!text.trim() || end<=0) continue;
    if (start>=end || end>359999999 || /[\x00-\x08\x0b-\x1f]/.test(text) || text.split('\n').some(line=>!line.trim())) invalid();
    cues.push({start,end,text});
  }
  return cues;
}

export async function inspectVideo(file,{signal}={}) {
  const info={tracks:[],markers:[],duration:0,width:0,height:0,fps:0,frameCount:0,
    frameAccurate:false,hasAudio:false,hasVideo:false,warnings:[]};
  try {
    const moov=await movie(file,signal);
    const {duration,scale}=clock(get(moov,'mvhd'));
    info.duration=duration;
    const tracks=[],chapterTracks=new Set();
    if (get(moov,'mvex')) info.warnings.push('fragmented');
    if (get(moov,'udta')) {
      try {
        const chpl=get(nested(moov,'udta'),'chpl');
        if (chpl) info.markers=chapters(chpl);
      } catch { info.warnings.push('chapters'); }
    }
    for (const trak of moov.filter(x=>x.type==='trak').slice(0,64)) {
      try {
        const t=trackInfo(trak);
        tracks.push(t);
        if (get(t.boxes,'tref')) {
          const refs=get(nested(t.boxes,'tref'),'chap');
          if (refs) for (let i=0;i<refs.byteLength;i+=4) chapterTracks.add(u32(refs,i));
        }
        if (t.kind==='soun') info.hasAudio=true;
        if (t.kind==='vide' && !info.hasVideo) {
          info.hasVideo=true;
          Object.assign(info,videoInfo(t,scale));
          // Audio padding may extend the movie by a few ms. FPS describes the video track.
          if (get(moov,'mvex')) info.frameAccurate=false;
        }
      } catch { info.warnings.push('track'); }
    }
    for (const t of tracks) {
      check(signal);
      const chapter=chapterTracks.has(t.id);
      if (chapter && info.markers.length) continue;
      if (!chapter && !['sbtl','subt','text','clcp'].includes(t.kind)) continue;
      if (!['text','tx3g'].includes(t.codec)) { info.warnings.push('codec'); continue; }
      try {
        const cues=await readText(file,t,scale,signal);
        if (chapter) info.markers=cues.map(c=>({time:c.start,label:c.text}));
        else if (cues.length) info.tracks.push({name:t.name||'S'+(info.tracks.length+1),lang:t.lang,cues});
      } catch { check(signal); info.warnings.push('subtitle'); }
    }
  } catch { check(signal); info.warnings.push('metadata'); }
  return info;
}

// Isolate just the audio track for Web Audio. This keeps a large movie out of
// decodeAudioData while preserving codec setup, priming edits and chunk order.
async function audioFile(file,moov,track,signal) {
  const table=samples(file,track.stbl,300000);
  if (!table.total || table.total>64*MB || track.duration>1800000) invalid('audioLimit');
  const mvhd=moov.find(b=>b.type==='mvhd').raw;
  const raw=track.trak.raw;
  const ftyp=Uint8Array.of(0,0,0,20,102,116,121,112,105,115,111,109,0,0,0,0,105,115,111,109);
  const start=ftyp.length+8+mvhd.byteLength;
  const end=start+raw.byteLength;
  const m4a=new Uint8Array(end+8+table.total), view=new DataView(m4a.buffer);
  m4a.set(ftyp);
  view.setUint32(ftyp.length,end-ftyp.length);
  view.setUint32(ftyp.length+4,0x6d6f6f76); // moov
  m4a.set(bytes(mvhd),ftyp.length+8);
  m4a.set(bytes(raw),start);
  view.setUint32(end,table.total+8);
  view.setUint32(end+4,0x6d646174); // mdat
  const read=reader(file,table,signal,MB);
  const ptr=start+table.offsets.byteOffset-raw.byteOffset+8;
  let chunk=0,write=end+8;
  for (let i=0;i<table.count;i++) {
    if (i===table.chunkStarts[chunk]) {
      if (table.wide) view.setBigUint64(ptr+chunk*8,BigInt(write));
      else view.setUint32(ptr+chunk*4,write);
      chunk++;
    }
    const data=bytes(await read(i));
    m4a.set(data,write);
    write+=data.length;
  }
  return m4a.buffer;
}

export async function waveform(file,{bins=1600,signal}={}) {
  check(signal);
  if (!Number.isInteger(bins) || bins<1 || bins>65536) invalid('range');
  let encoded;
  try {
    const moov=await movie(file,signal);
    const audio=moov.filter(b=>b.type==='trak').slice(0,64).map(trackInfo).find(t=>t.kind==='soun');
    if (!audio) invalid('noAudio');
    encoded=await audioFile(file,moov,audio,signal);
  } catch (e) {
    check(signal);
    if (file.size>32*MB || ['audioLimit','noAudio'].includes(e.message)) throw e;
    encoded=await file.arrayBuffer();
  }
  check(signal);
  const Offline=globalThis.OfflineAudioContext || globalThis.webkitOfflineAudioContext;
  if (!Offline) invalid('audio');
  const context=new Offline(1,1,12000);
  const audio=await context.decodeAudioData(encoded);
  check(signal);
  const peaks=new Float32Array(bins);
  for (let ch=0;ch<audio.numberOfChannels;ch++) {
    const data=audio.getChannelData(ch);
    for (let i=0;i<bins;i++) {
      let peak=peaks[i];
      const until=Math.floor((i+1)*data.length/bins);
      for (let j=Math.floor(i*data.length/bins);j<until;j++) peak=Math.max(peak,Math.abs(data[j]));
      peaks[i]=Math.min(1,peak);
    }
  }
  return peaks;
}

function waitFor(video,event,signal,action) {
  check(signal);
  return new Promise((resolve,reject)=>{
    const timer=setTimeout(()=>done(new Error('timeout')),15000);
    const error=()=>done(new Error('video'));
    const success=()=>done();
    const abort=()=>done(new DOMException('Aborted','AbortError'));
    function done(reason) {
      clearTimeout(timer);
      video.removeEventListener('error',error);
      video.removeEventListener(event,success);
      signal?.removeEventListener('abort',abort);
      if (reason) reject(reason); else resolve();
    }
    video.addEventListener(event,success);
    video.addEventListener('error',error);
    signal?.addEventListener('abort',abort,{once:true});
    try { action(); } catch (e) { done(e); }
  });
}

async function withSource(file,signal,callback) {
  check(signal);
  const video=document.createElement('video');
  video.muted=true;
  video.playsInline=true;
  video.preload='auto';
  const url=URL.createObjectURL(file);
  try {
    await waitFor(video,'loadedmetadata',signal,()=>{ video.src=url; });
    for (const track of Array.from(video.textTracks||[])) track.mode='disabled';
    const duration=Math.round(video.duration*1000);
    if (!Number.isFinite(duration) || duration<=0 || !video.videoWidth) invalid('video');
    const seek=async time=>{
      check(signal);
      const seconds=Math.min(duration-1,Math.max(0,time))/1000;
      if (Math.abs(video.currentTime-seconds)<0.0001 && video.readyState>=2 && !video.seeking) return;
      await waitFor(video,'seeked',signal,()=>{ video.currentTime=seconds; });
      check(signal);
    };
    return await callback(video,duration,seek);
  } finally {
    video.removeAttribute('src');
    video.load();
    URL.revokeObjectURL(url);
  }
}

function surface(width,height) {
  const canvas=document.createElement('canvas');
  canvas.width=width;
  canvas.height=height;
  const ctx=canvas.getContext('2d',{willReadFrequently:true});
  if (!ctx) invalid('canvas');
  return ctx;
}
function sampler() {
  const ctx=surface(64,36);
  return source=>{
    ctx.drawImage(source,0,0,64,36);
    return ctx.getImageData(0,0,64,36).data;
  };
}
function distance(a,b) {
  let diff=0;
  for (let i=0;i<a.length;i+=4) {
    diff+=Math.abs(a[i]-b[i])+2*Math.abs(a[i+1]-b[i+1])+Math.abs(a[i+2]-b[i+2]);
  }
  return diff/(255*a.length);
}
function interval(start,end,duration) {
  const right=Math.min(end??duration,duration);
  if (!Number.isFinite(right) || !Number.isFinite(start) || start<0 || right<=start) invalid('range');
  return right;
}

// Midpoint sampling avoids a misleading row of fade-to-black boundaries.
export async function scanFrames(file,{count=24,start=0,end,signal,onFrame}={}) {
  if (!Number.isInteger(count) || count<1 || count>180) invalid('range');
  return withSource(file,signal,async(video,duration,seek)=>{
    const step=(interval(start,end,duration)-start)/count;
    const frames=[], cuts=[];
    const ratio=video.videoWidth/video.videoHeight;
    const ctx=surface(Math.max(1,Math.round(Math.min(192,192*ratio))),
      Math.max(1,Math.round(Math.min(192,192/ratio))));
    const sample=sampler();
    let previous;
    for (let i=0;i<count;i++) {
      const time=Math.min(duration-1,Math.round(start+step*(i+0.5)));
      await seek(time);
      ctx.drawImage(video,0,0,ctx.canvas.width,ctx.canvas.height);
      const frame={time,src:ctx.canvas.toDataURL('image/jpeg',.76)};
      frames.push(frame);
      onFrame?.(frame,i);
      const current=sample(ctx.canvas);
      if (previous && step<=250) {
        const score=distance(previous,current);
        if (score>.11) cuts.push({time,score});
      }
      previous=current;
    }
    return {frames,cuts};
  });
}

// These are visual discontinuities, not semantic scene labels. A cut and a
// single-frame flash can both be useful to a subtitle editor.
function rankedChanges(diffs, threshold=.075) {
  const cuts=[];
  for (let i=0;i<diffs.length;i++) {
    const {time,score}=diffs[i];
    const before=diffs[i-1]?.score||0, after=diffs[i+1]?.score||0;
    if (score<threshold || (before+after)*.85>score || before>score || after>score) continue;
    const prev=cuts.at(-1);
    if (prev && time-prev.time<160) {
      if (score>prev.score) cuts[cuts.length-1]={time,score};
    } else cuts.push({time,score});
  }
  return cuts;
}
async function decodeCuts(file,{start,end,signal,onProgress}) {
  const moov=await movie(file,signal),{scale,duration}=clock(get(moov,'mvhd'));
  const video=moov.filter(x=>x.type==='trak').slice(0,64).map(trackInfo).find(t=>t.kind==='vide');
  if (!video || !['avc1','avc3'].includes(video.codec) || get(moov,'mvex')) invalid('codec');
  const final=interval(start,end,duration);
  const times=timestamps(video,scale,180000);
  const {stbl}=video;
  const sd=get(stbl,'stsd');
  const entry=children(sd,8)[0];
  const avcc=get(children(entry.data,78),'avcC');
  const config={
    codec:video.codec+'.'+Array.from(bytes(sub(avcc,1,3)),x=>x.toString(16).padStart(2,'0')).join(''),
    description:bytes(avcc),codedWidth:entry.data.getUint16(24),codedHeight:entry.data.getUint16(26)
  };
  if (!(await VideoDecoder.isConfigSupported(config)).supported) invalid('codec');
  const table=samples(file,stbl,180000);
  const frameMs=i=>times[i]*1000/video.scale;
  const read=reader(file,table,signal,MB);
  const stss=get(stbl,'stss'),keys=new Set();
  let first=0,last=table.count;
  if (stss) {
    const n=numberOf(stss,4,table.count);
    for (let i=0;i<n;i++) {
      const idx=u32(stss,8+i*4)-1;
      if (idx<0 || idx>=table.count) invalid();
      if (frameMs(idx)<=start) first=idx;
      if (frameMs(idx)>=final && last===table.count) last=idx;
      keys.add(idx);
    }
  }
  const sample=sampler();
  let prev,fail,received=0;
  const diffs=[];
  const decoder=new VideoDecoder({
    output(frame) {
      try {
        const time=frame.timestamp/1000;
        if (signal?.aborted || fail || time<start || time>=final) return;
        const pixels=sample(frame);
        if (prev) diffs.push({time:Math.round(time),score:distance(prev,pixels)});
        prev=pixels;
        received++;
      } catch (e) { fail=e; }
      finally { frame.close(); }
    },
    error(e) { fail=e; }
  });
  try {
    decoder.configure(config);
    for (let i=first;i<last;i++) {
      if (fail) throw fail;
      check(signal);
      // Bound decoder work in flight and yield so the editing UI stays responsive.
      while (decoder.decodeQueueSize>10) {
        await new Promise(resolve=>setTimeout(resolve,6));
        check(signal);
        if (fail) throw fail;
      }
      const data=await read(i);
      decoder.decode(new EncodedVideoChunk({
        type:(!stss||keys.has(i))?'key':'delta', timestamp:Math.round(frameMs(i)*1000), data
      }));
      if (!((i-first)%48)) onProgress?.((i-first)/(last-first)*.99);
    }
    await decoder.flush();
    check(signal);
    if (fail) throw fail;
    if (!received) invalid('video');
    if (!start && final===duration && received!==table.count) invalid('partial');
    return rankedChanges(diffs);
  } finally {
    if (decoder.state!=='closed') decoder.close();
  }
}

// Without WebCodecs, locate candidate regions with a bounded number of seeks
// and bisect each region down to a single-frame interval when FPS is known.
async function seekCuts(file,{start,end,signal,onProgress}) {
  const info=await inspectVideo(file,{signal});
  const frame=info.frameAccurate ? 1000/info.fps : 20;
  return withSource(file,signal,async (video,duration,seek)=>{
    const final=interval(start,end,duration);
    const sample=sampler();
    const step=Math.max(frame,(final-start)/540,Math.min(320,(final-start)/120));
    const changes=[];
    let prev;
    for (let t=start;t<final;t+=step) {
      await seek(t);
      const pixels=sample(video);
      if (prev) changes.push({time:t,score:distance(prev,pixels)});
      prev=pixels;
      onProgress?.(.55*(t-start)/(final-start));
    }
    const candidates=rankedChanges(changes,.09).sort((a,b)=>b.score-a.score).slice(0,80);
    const found=[];
    for (const [index,{time}] of candidates.entries()) {
      let l=time-step,r=time;
      await seek(l);
      let left=sample(video);
      await seek(r);
      let right=sample(video);
      while (r-l>frame*.8) {
        const mid=(l+r)/2;
        await seek(mid);
        const pic=sample(video);
        if (distance(left,pic)>distance(pic,right)) { r=mid; right=pic; }
        else { l=mid; left=pic; }
      }
      const score=distance(left,right);
      const at=Math.round(info.frameAccurate?Math.round(r/frame)*frame:r);
      if (score>=.075 && at>=start && at<final) found.push({time:at,score});
      onProgress?.(.55+.44*(index+1)/candidates.length);
    }
    return found.sort((a,b)=>a.time-b.time);
  });
}

export async function detectCuts(file,{start=0,end,signal,onProgress}={}) {
  check(signal);
  let progress=0;
  const update=x=>{ if (x>progress) { progress=x; onProgress?.(x); } };
  const opts={start,end,signal,onProgress:update};
  let cuts;
  if (globalThis.VideoDecoder && globalThis.EncodedVideoChunk) {
    try { cuts=await decodeCuts(file,opts); }
    catch { check(signal); }
  }
  if (!cuts) cuts=await seekCuts(file,opts);
  check(signal);
  update(1);
  return cuts;
}
