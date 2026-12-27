#!/usr/bin/env node
// CueShift Studio. No dependency install. Optional local FFmpeg for media renders.
import { parseArgs } from 'node:util';
import { constants, copyFileSync, lstatSync, mkdtempSync, openAsBlob, readFileSync,
  realpathSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { basename, dirname, extname, join } from 'node:path';
import { tmpdir } from 'node:os';
import { exportSrt, exportVtt, formatTime } from './src/cue-engine.mjs';
import { createSession, frameAtTime, parseClock } from './src/cue-session.mjs';
import { inspectVideo, parseSubtitle } from './src/cue-media.mjs';

const scalar={type:'string'};
let opts,input,commands;
try {
  ({values:opts,positionals:[input,...commands]}=parseArgs({
    allowPositionals:true,
    options:{output:{...scalar,short:'o'},track:{...scalar,multiple:true},project:scalar,
      report:scalar,video:scalar,preview:scalar,timeline:scalar,window:scalar,fps:scalar,lang:scalar,
      cuts:{type:'boolean'},help:{type:'boolean',short:'h'}}
  }));
} catch (e) {
  console.error('CueShift:',e.message);
  process.exit(1);
}
const lang=opts.lang||'en';
const t=(zh,hk,en)=>lang==='zh'?zh:lang==='hk'?hk:en;
const help=`CueShift 2.0  /  ${t('本地工作台','本機工作台','Local studio')}
  node studio.mjs INPUT ["/select S1 8" "/in +6f" "/preview -3s +5s"]
      [--track MORE.srt] [--video SOURCE.mp4] [--fps 24000/1001]
      [--window 00:38..00:49] [--lang zh|hk|en] [--project EDIT.json]
      [-o TRACK.srt|TRACK.vtt] [--report AUDIT.json] [--cuts]
      [--timeline BOARD.svg] [--preview CLIP.mp4]
  ${t('输入 MP4、SRT、VTT 或 CueShift 工程。预览影片和渲染影片时间轴需要 FFmpeg。文件已存在时停止。',
    '輸入 MP4、SRT、VTT 或 CueShift 工程。預覽影片和製作影片時間軸需要 FFmpeg。檔案已存在時停止。',
    'Read MP4, SRT, VTT or CueShift projects. Media rendering needs FFmpeg. New files only.')}`;
const fail=message=>{ throw Error(message); };
const check=(ok,message)=>{ if (!ok) fail(message); };
const ext=file=>extname(file).toLowerCase();
const videoTypes=['.mp4','.mov','.m4v'];
const clock=ms=>formatTime(ms).replace(',','.');
const seconds=ms=>(ms/1000).toFixed(3);

function source(file) {
  const path=realpathSync(file);
  check(statSync(path).isFile(),'input');
  return path;
}
function read(file,cap) {
  const path=source(file);
  check(statSync(path).size<=cap,'size');
  return new TextDecoder('utf-8',{fatal:true}).decode(readFileSync(path));
}
function subtitle(file) {
  check(['.srt','.vtt'].includes(ext(file)),'subtitle');
  return {name:basename(file),cues:parseSubtitle(read(file,2*1048576))};
}

// Validate all requested destinations before starting an expensive render.
// Nothing embedded in a project or subtitle can specify a file path.
function destinations() {
  const entries=new Map();
  for (const [key,suffixes] of Object.entries({
    output:['.srt','.vtt'],project:['.json'],report:['.json'],timeline:['.svg'],preview:['.mp4']
  })) {
    const file=opts[key];
    if (file===undefined) continue;
    check(suffixes.includes(ext(file)) && !/[\x00-\x1f]/.test(file),'extension');
    const path=join(realpathSync(dirname(file)),basename(file));
    check(!Array.from(entries.values()).includes(path),'duplicate');
    check(lstatSync(path,{throwIfNoEntry:false})===undefined,'exists');
    entries.set(key,path);
  }
  return entries;
}

function fps(input) {
  check(/^\d+(?:\.\d+|\/\d+)?$/.test(input),'fps');
  const [a,b=1]=input.split('/').map(Number);
  check(a>0 && b>0 && a/b<=1000,'fps');
  return a/b;
}
async function load() {
  const isProject=ext(input)==='.json', isVideo=videoTypes.includes(ext(input));
  const ref=isVideo?input:opts.video;
  check(!(isVideo && opts.video),'duplicate');
  if (ref) check(videoTypes.includes(ext(ref)),'movie');
  const video=ref && source(ref);
  const info=video && await inspectVideo(await openAsBlob(video));
  if (video) check(info.hasVideo && info.duration>0,'movie');
  let data;
  if (isProject) {
    data=JSON.parse(read(input,64*1048576));
    check(data?.format==='cueshift.project/2','project');
    if (video && data.duration) check(Math.abs(info.duration-data.duration)<=50,'mismatch');
  } else {
    data={
      tracks:isVideo?info.tracks:[subtitle(input)],
      markers:info?.markers||[]
    };
  }
  if (video) {
    data.duration=data.duration||info.duration;
    if (info.frameAccurate && data.fps) check(Math.abs(data.fps-info.fps)<.001,'mismatch');
    data.fps=info.frameAccurate?info.fps:0;
  }
  if (opts.fps!==undefined) {
    check(!video || (info.frameAccurate && Math.abs(fps(opts.fps)-info.fps)<.001),'fps');
    if (!video) data.fps=fps(opts.fps);
  }
  const s=createSession(data);
  for (const file of opts.track||[]) s.addTrack(subtitle(file));
  return {s,video,info};
}

function edit(s) {
  const steps=[];
  let window,format;
  for (const [i,c] of commands.entries()) {
    let result;
    try { result=s.run(c); } catch (e) { fail('#'+(i+1)+' '+e.message); }
    const {action,count,changed}=result;
    if (action==='preview') window={start:result.start,end:result.end};
    if (action==='export') format=result.format;
    steps.push({action,count,changed});
  }
  if (opts.window!==undefined) {
    const parts=opts.window.split('..');
    check(parts.length===2,'range');
    window={start:parseClock(parts[0]),end:parseClock(parts[1])};
  }
  if (window) check(window.end>window.start && (!s.duration || window.end<=s.duration),'range');
  if (format && opts.output) check('.'+format===ext(opts.output),'extension');
  return {steps,window,format};
}
function summary(s,info,steps) {
  const track=s.tracks[s.active];
  const selected=track?.cues.slice(s.selection[0]-1,s.selection[1])||[];
  const issues=s.audit();
  const {width,height,frameCount,frameAccurate,hasAudio,warnings}=info||{};
  return {
    format:'cueshift.report/2',duration:s.duration,fps:s.fps,position:s.position,
    frame:s.fps && (!s.duration||s.position<s.duration)?frameAtTime(s.position,s.fps):null,
    video:info?{width,height,frameCount,frameAccurate,hasAudio,warnings}:null,
    tracks:s.tracks.map(({name,cues,locked},i)=>({id:'S'+(i+1),name,cues:cues.length,locked})),
    active:track?'S'+(s.active+1):null,selection:track?s.selection:null,
    cues:selected.map((c,i)=>({number:i+s.selection[0],...c,
      original:s.original[s.active].cues[i+s.selection[0]-1]||null})),
    markers:s.markers,steps,issues:issues.map(x=>({...x,track:'S'+(x.track+1)}))
  };
}

function ff(dir,file,start,args) {
  // Files are regular local paths. Disable external QuickTime references. Never
  // interpolate a filename, command or cue into the filtergraph or a shell.
  const result=spawnSync('ffmpeg',['-v','error','-nostdin','-n','-threads','2',
    '-filter_threads','1','-ss',seconds(start),'-protocol_whitelist','file',
    '-f','mov','-enable_drefs','0','-use_absolute_path','0','-i',file,...args],
    {cwd:dir,timeout:180000,maxBuffer:40*1048576});
  if (result.error || result.status!==0) {
    const reason=result.error?.code||result.stderr.toString().replace(/[\x00-\x1f]/g,' ').slice(0,240);
    fail('FFmpeg '+reason);
  }
  return result.stdout;
}

function candidates(dir,video,s) {
  const output=ff(dir,video,0,['-map','0:v:0','-an','-sn','-vf',
    'scale=160:90,select=gt(scene\\,0.15),metadata=print:file=-','-fps_mode','vfr','-f','null','-']);
  const cuts=[];
  for (const match of output.toString('utf8').matchAll(/pts_time:([\d.]+)\s+lavfi\.scene_score=([\d.]+)/g)) {
    const time=Math.round(+match[1]*1000);
    if (time>=0 && time<s.duration) cuts.push({time,score:+match[2]});
  }
  return cuts;
}

function clip(dir,video,s,{start,end}) {
  check(end-start<=60000,'previewLimit');
  const cues=s.tracks[s.active]?.cues.filter(c=>c.start<end && c.end>start).map(c=>({
    start:Math.max(0,c.start-start),end:Math.min(c.end,end)-start,text:c.text
  }))||[];
  const filters=['scale=trunc(iw/2)*2:trunc(ih/2)*2'];
  if (cues.length) {
    writeFileSync(join(dir,'active.srt'),exportSrt(cues),{flag:'wx'});
    filters.push("subtitles=active.srt:force_style='FontSize=15,Outline=1,Shadow=0,MarginV=15'");
  }
  ff(dir,video,start,['-t',seconds(end-start),'-map','0:v:0','-map','0:a:0?',
    '-map_metadata','-1','-map_chapters','-1','-vf',filters.join(','),
    '-c:v','libx264','-preset','veryfast','-crf','19','-threads:v','3','-pix_fmt','yuv420p',
    '-c:a','aac','-b:a','160k','-movflags','+faststart','preview.mp4']);
}

const escape=value=>String(value).replace(/[\x00-\x1f]/g,' ').replaceAll('&','&amp;')
  .replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
function fit(str,units) {
  let out='',used=0;
  for (const ch of str) {
    used+=ch.codePointAt(0)>255 ? 2 : 1;
    if (used>units) return Array.from(out).slice(0,-1).join('')+'…';
    out+=ch;
  }
  return out;
}

function board(dir,video,s,info,{start,end},cuts) {
  const left=172,width=1240,span=end-start;
  const x=time=>left+Math.round(width*Math.min(1,Math.max(0,(time-start)/span)));
  const stamp=ms=>end<3600000?clock(ms).slice(3):clock(ms);
  const mint='#70e5d4',orange='#ff9d66',muted='#a4b5c7',white='#f4f6f7';
  const colors=[mint,'#a8b7ff','#f7cd86','#f3a5c8'];
  const body=[];
  const rect=(x,y,w,h,fill,r=0)=>body.push(`<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${fill}" rx="${r}"/>`);
  const txt=(x,y,value,size=15,fill=white,bold=false,anchor='start',mono=false)=>
    body.push(`<text x="${x}" y="${y}" fill="${fill}" font-size="${size}" font-weight="${bold?700:400}" text-anchor="${anchor}"${mono?' font-family="monospace"':''}>${escape(value)}</text>`);
  const label=(y,id,name,color)=>{
    txt(32,y,id,16,color,true);
    txt(69,y,fit(name,11),14,muted);
  };
  txt(32,47,'CueShift',31,white,true);
  txt(174,45,'2.0',18,mint,true);
  txt(270,43,clock(start)+'   —   '+clock(end),18,muted,false,'start',true);
  const index=s.selection[0]-1;
  const selected=s.tracks[s.active]?.cues[index], original=s.original[s.active]?.cues[index];
  if (selected && original && s.selection[0]===s.selection[1]) {
    const diff=selected.start-original.start;
    if (diff) {
      rect(850,20,273,37,'#392b23',8);
      txt(986,45,'S'+(s.active+1)+'  #'+(index+1)+'   '+t('入点','入點','IN')+'   '+(diff>0?'+':'')+diff+' ms',16,orange,true,'middle',true);
    }
  }
  txt(1412,46,clock(s.position),25,orange,true,'end',true);
  txt(32,82,fit(basename(input),90),17,muted);
  const desc=s.fps?Number(s.fps.toFixed(3))+' fps':'';
  txt(1412,82,[video?info.width+' × '+info.height:null,desc].filter(Boolean).join('    /    '),15,muted,false,'end',true);
  rect(32,104,1380,1,'#2b3542');
  let y=164;
  for (let j=0;j<=8;j++) {
    const at=Math.round(start+span*j/8);
    txt(x(at),137,stamp(at),14,muted,false,j===0?'start':j===8?'end':'middle',true);
  }
  for (let j=0;j<=64;j++) rect(left+Math.floor(width*j/64),j%8?153:147,1,j%8?5:11,'#6e8091');
  if (video) {
    label(y+48,'V1',t('画面','畫面','Video'),orange);
    for (let i=0;i<10;i++) {
      const at=Math.floor(start+span*(i+.5)/10);
      const jpg=ff(dir,video,at,['-frames:v','1','-vf',
        'scale=248:140:force_original_aspect_ratio=decrease,pad=248:140:(ow-iw)/2:(oh-ih)/2,setsar=1',
        '-threads:v','1','-q:v','3','-f','image2pipe','-c:v','mjpeg','pipe:1']);
      if (jpg.length) body.push(`<image x="${left+124*i}" y="${y}" width="122" height="70" xlink:href="data:image/jpeg;base64,${jpg.toString('base64')}"/>`);
      txt(left+124*i+60,y+88,stamp(at),12,muted,false,'middle',true);
    }
    y+=102;
    if (info.hasAudio) {
      const rate=Math.min(8000,Math.floor(16000000000/span));
      check(rate>=1000,'audioLimit');
      const pcm=ff(dir,video,start,['-t',seconds(span),'-map','0:a:0','-ac','1','-ar',String(rate),'-f','s16le','pipe:1']);
      label(y+47,'A1',t('波形','波形','Audio'),mint);
      rect(left,y,width,80,'#152831',5);
      rect(left,y+40,width,1,'#386269');
      let path='';
      for (let j=0;j<width;j+=2) {
        let peak=0;
        const stop=Math.floor(pcm.length/2*(j+2)/width);
        for (let k=Math.floor(pcm.length/2*j/width);k<stop;k++) peak=Math.max(peak,Math.abs(pcm.readInt16LE(k*2)));
        const h=Math.round(38*peak/32768);
        if (h) path+='M'+(left+j)+' '+(y+40-h)+'v'+(2*h);
      }
      if (path) body.push(`<path d="${path}" stroke="${mint}" stroke-width="1.4"/>`);
      y+=92;
    }
  }
  const visible=cuts.filter(c=>c.time>=start && c.time<end);
  if (visible.length) {
    label(y+21,'C1',t('候选切点','候選切點','Cuts'),'#f3a5c8');
    for (const cut of visible) rect(x(cut.time),y+4,3,21,'#f3a5c8',1);
    y+=35;
  }
  const markers=s.markers.filter(m=>m.time>=start && m.time<end);
  if (markers.length) {
    label(y+21,'M1',t('标记','標記','Markers'),orange);
    markers.forEach((m,i)=>{
      const p=x(m.time),space=(markers[i+1]?x(markers[i+1].time):left+width)-p;
      rect(p,y+4,3,21,orange,1);
      if (space>62) txt(p+9,y+20,fit(m.label,Math.floor((space-20)/8)),14,muted);
    });
    y+=39;
  }
  s.tracks.forEach((track,i)=>{
    const color=colors[i%colors.length];
    label(y+33,'S'+(i+1),track.name,color);
    rect(left,y,width,54,'#151f2a',5);
    track.cues.forEach((c,idx)=>{
      if (c.start>=end || c.end<=start) return;
      const a=x(c.start),w=Math.max(1,x(c.end)-a-2);
      const active=i===s.active && idx+1>=s.selection[0] && idx+1<=s.selection[1];
      const fill=active?orange:color;
      rect(a,y+3,w,48,fill,Math.min(4,w/2));
      if (w>40) txt(a+7,y+32,fit('#'+(idx+1)+'  '+c.text,Math.floor((w-16)/8)),14,'#101b28',true);
    });
    y+=64;
  });
  if (s.position>=start && s.position<=end) {
    const p=x(s.position);
    body.push(`<path d="M${p-6} 147h12v8l-6 6 -6-6Z" fill="${orange}"/>`);
    rect(p-1,158,2,y-158,orange);
  }
  rect(32,y+12,1380,1,'#2b3542');
  y+=49;
  const track=s.tracks[s.active];
  const list=track?.cues||[];
  if (list.length) {
    txt(32,y,'S'+(s.active+1),16,mint,true);
    txt(116,y,t('入点','入點','In'),14,muted);
    txt(282,y,t('出点','出點','Out'),14,muted);
    txt(445,y,t('时长','時長','Length'),14,muted);
    txt(585,y,t('字幕','字幕','Subtitle'),14,muted);
    y+=16;
    const first=Math.max(0,Math.min(s.selection[0]-3,list.length-5));
    list.slice(first,first+5).forEach((c,i)=>{
      const n=first+i+1,active=n>=s.selection[0] && n<=s.selection[1];
      const color=active?orange:white;
      if (active) rect(22,y,1390,39,'#322725',5);
      txt(32,y+26,'#'+n,15,color,true);
      txt(116,y+26,clock(c.start),16,color,false,'start',true);
      txt(282,y+26,clock(c.end),16,color,false,'start',true);
      txt(445,y+26,seconds(c.end-c.start)+' s',16,color,false,'start',true);
      txt(585,y+26,fit(c.text.replaceAll('\n',' / '),83),17,color);
      y+=42;
    });
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="1440" height="${y+28}" viewBox="0 0 1440 ${y+28}" font-family="Inter, Noto Sans CJK SC, sans-serif"><rect width="100%" height="100%" fill="#0e141d"/>${body.join('\n')}</svg>\n`;
}

async function main() {
  if (opts.help) return console.log(help);
  check(input && ['zh','hk','en'].includes(lang),help);
  const outputs=destinations();
  const {s,video,info}=await load();
  const {steps,window,format}=edit(s);
  const json=obj=>JSON.stringify(obj,null,2)+'\n';
  const active=s.tracks[s.active]?.cues;
  const subtitleOutput=type=>type==='srt'?exportSrt(active):exportVtt(active);
  const files={};
  if (opts.output) files.output=subtitleOutput(ext(opts.output).slice(1));
  if (opts.project) files.project=json(s.snapshot());
  const stdoutSubtitle=format && !opts.output ? subtitleOutput(format) : null;
  const dir=mkdtempSync(join(tmpdir(),'cueshift-'));
  try {
    if (opts.cuts || opts.preview) check(video,'movie');
    const cuts=opts.cuts?candidates(dir,video,s):[];
    s.setCuts(cuts.map(c=>c.time));
    const log=summary(s,info,steps);
    if (window) log.window=window;
    if (opts.cuts) log.cuts=cuts;
    if (opts.report) files.report=json(log);
    if (opts.timeline) {
      const end=s.duration||s.tracks.reduce((max,track)=>track.cues.reduce((n,c)=>Math.max(c.end,n),max),0);
      check(window || end>0,'empty');
      files.timeline=board(dir,video,s,info,window||{start:0,end},cuts);
    }
    if (opts.preview) clip(dir,video,s,window||s.run('/preview'));
    for (const [key,file] of outputs) {
      if (key==='preview') copyFileSync(join(dir,'preview.mp4'),file,constants.COPYFILE_EXCL);
      else writeFileSync(file,files[key],{flag:'wx',mode:0o600});
    }
    process.stdout.write(stdoutSubtitle??json(log));
  } finally { rmSync(dir,{recursive:true,force:true}); }
}

main().catch(error=>{
  const reason=error.code==='EEXIST'?'exists':error.message;
  const [,prefix='',code]=/^(#\d+ )?([\s\S]*)$/.exec(reason);
  const known={
    input:t('请指定本地文件。','請指定本機檔案。','Choose a local file.'),
    duplicate:t('请使用不同的输入和输出路径。','請使用不同的輸入和輸出路徑。','Choose distinct input and output paths.'),
    extension:t('请检查导出格式和扩展名。','請檢查匯出格式與副檔名。','Check the requested export format and extension.'),
    invalid:t('无法识别指令，请参阅指令表。','無法識別指令，請參閱指令表。','Unknown command. See the command reference.'),
    format:t('请检查字幕、时间码或工程内容。','請檢查字幕、時間碼或專案內容。','Check the subtitles, timecodes or project.'),
    range:t('请检查时间范围或选区。','請檢查時間範圍或選區。','Check the time range or selection.'),
    fps:t('逐帧操作需要已知的固定帧率。','逐格操作需要已知的固定影格率。','Frame edits require a known, constant frame rate.'),
    track:t('找不到这条字幕轨。','找不到這條字幕軌。','Unknown subtitle track.'),
    locked:t('目标轨道已锁定。','目標軌道已鎖定。','The target track is locked.'),
    mismatch:t('请核对轨道句数、影片时长和帧率。','請核對軌道句數、影片長度及影格率。','Check track lengths, duration and frame rate.'),
    bounds:t('时间超出可用范围。','時間超出可用範圍。','Time is outside the available range.'),
    duration:t('出点必须晚于入点。','出點必須遲於入點。','End must be later than start.'),
    empty:t('没有可用字幕。','沒有可用字幕。','No subtitles available.'),
    project:t('请使用 CueShift 2.0 工程。','請使用 CueShift 2.0 專案。','Use a CueShift 2.0 project.'),
    subtitle:t('请提供 SRT 或 VTT 字幕。','請提供 SRT 或 VTT 字幕。','Use an SRT or VTT file.'),
    size:t('文件过大。','檔案過大。','File exceeds the supported size.'),
    exists:t('文件已存在。请另选文件名。','檔案已存在。請另選檔名。','Output already exists. Choose a new path.'),
    movie:t('请提供带视频的本地 MP4。','請提供含影片的本機 MP4。','Provide a local MP4 with a video track.'),
    previewLimit:t('预览最多 60 秒。','預覽最多 60 秒。','Preview is limited to 60 seconds.')
  };
  console.error('CueShift:',prefix+(Object.hasOwn(known,code)?known[code]:code));
  process.exitCode=1;
});
