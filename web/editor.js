const chapters = [
  [0, '人类与软件的六十年', '人類與軟件的六十年', 'Six decades of software'],
  [55, '在 AI 里打开应用', '在 AI 裏開啟應用程式', 'Open apps in your AI'],
  [81, '用对轴修改本片字幕', '用對軸調校本片字幕', 'Edit this film’s subtitles with CueShift'],
  [110, '你的 AI，就是游戏机', '你的 AI，就是遊戲機', 'Your AI is the console'],
  [140, '异时来电', '異時來電', 'OTHERLINE'],
  [270, '创造自己的应用', '創造自己的應用程式', 'Make your own app'],
  [304, '在朋友的 AI 里运行', '在朋友的 AI 裏運行', 'Run it in a friend’s AI'],
  [345, '软件的下一章', '軟件的下一章', 'The next chapter in software'],
];


import {createSession,parseClock,frameAtTime} from '../src/cue-session.mjs';
import {formatTime} from '../src/cue-engine.mjs';
import {inspectVideo,parseSubtitle,waveform,detectCuts} from '../src/cue-media.mjs';
import {newTimeline} from './timeline.js';
import {words} from './language.js';
import {icon} from './icons.js';
const $=id=>document.getElementById(id),all=q=>Array.from(document.querySelectorAll(q));
const offline=location.pathname.startsWith('/web/');
const countLabel=(n,label)=>n+' '+(lang==='en'&&n===1?label.replace(/s$/,''):label);
const film='/films/muyan-v6/mobile-dee8624e.mp4';
const q=new URLSearchParams(location.search),languages=['zh','hk','en'];
let lang=languages.includes(q.get('lang'))?q.get('lang'):navigator.language.startsWith('zh')?(/HK|TW|Hant|MO/i.test(navigator.language)?'hk':'zh'):'en';
let w=words(lang),s,file,media,url,wave,job,scan,cuts=[],loading={},loop=null,ab=false,dirty=false,draft=false,tab='edit',name='',loadingFile=false,temporaryEnd,stat='';
const video=$('video'),stamp=ms=>formatTime(ms).replace(',','.').replace(/^00:/,''),track=()=>s.tracks[s.active],
 cue=()=>track()?.cues[s.selection[0]-1], idx=()=>lang==='en'?3:lang==='hk'?2:1;
const mono=(value,tag='span')=>{const el=document.createElement(tag);el.textContent=value;return el};
function button(text,fn,cls=''){
 const b=mono(text,'button');b.type='button';b.className=cls;b.onclick=fn;return b;
}
function pressed(key,v){$(key).setAttribute('aria-pressed',String(v))}
function toggleIcon(id,key){icon($(id),key);$(id).setAttribute('aria-label',w[key]||w[id]);$(id).title=w[key]||w[id]}
function msg(line='',error=false){
 const node=$(s?'status':'load');node.textContent=line;node.classList.toggle('error',error);
}
function error(e){msg(Object.hasOwn(w,e.message)?w[e.message]:w.failed,true)}
function progress(task,value){
 loading[task]=value;
 $('progress').textContent=Object.entries(loading).filter(([,v])=>v).map(([key,v])=>w[key]+(v===true?'':' '+v)).join(' · ');
}
const timeline=newTimeline({canvas:$('strip'),bar:$('pan'),span:$('span'),go:execute,edit:execute,select,lock,progress,
 get:()=>({s,words:w,wave,media,file,cuts,loading,ab})});
function localize(){
 document.documentElement.lang=['','zh-Hans','zh-HK','en'][idx()];
 document.title='CueShift 2.0 · '+w.desk;
 $('lang').value=lang;
 $('home').href=(offline?'https://muyanlabs.com':'')+(lang==='zh'?'':'/'+lang)+'/products/muyan/#cueshift';
 for(const el of all('[data-i]')){el.textContent=w[el.dataset.i];el.setAttribute('aria-label',el.textContent)}
 for(const el of all('[data-icon]'))icon(el,el.dataset.icon);
 for(const el of all('[data-tip]')){el.title=w[el.dataset.tip];el.setAttribute('aria-label',el.title)}
 for(const el of all('[data-hint]'))el.placeholder=w[el.dataset.hint];
 if(offline){
  $('welcome').classList.add('offline');document.querySelector('.cover').hidden=true;
  $('demo').textContent=w.localDemo;$('demo').setAttribute('aria-label',w.localDemo);icon($('demo'),'play');
 }else{
 document.querySelector('.overview').replaceChildren(...chapters.map((chapter,i)=>{
  const b=button('',()=>demo(i));b.title=chapter[idx()];b.setAttribute('aria-label',b.title);
  const src='url(/images/event/v5-ch'+(i+1)+'.webp)';
  b.style.backgroundImage=src;b.onfocus=b.onmouseenter=()=>{
   $('poster').style.backgroundImage=src;all('.overview button').forEach(el=>el.classList.toggle('current',el===b));
   document.querySelector('.spec span:last-child').textContent='0'+(i+1)+' / 08';
  };
  return b;
 }));
 document.querySelector('.overview button').onmouseenter();
 $('poster').replaceChildren();
 }
 if(s){refresh();msg(w.loaded);progress('frames',loading.frames)}
}
$('lang').onchange=()=>{
 if(loadingFile||!checkDraft()){$('lang').value=lang;return}
 lang=$('lang').value;w=words(lang);localize();
 const link=new URL(location.href);link.searchParams.set('lang',lang);history.replaceState(null,'',link);
};
function checkDraft(){
 if(draft){if(!confirm(w.unsaved))return false;refresh()}
 return true;
}
function close(){if($('dialog').open)$('dialog').close()}
function dialog(title){
 close();$('dtitle').textContent=title;$('body').replaceChildren();$('dialog').showModal();return $('body');
}
$('close').onclick=close;
function ask(title,hint,initial,handle,lines=false){
 const box=dialog(title),input=document.createElement(lines?'textarea':'input');
 if(lines)input.rows=8;
 input.value=initial;input.setAttribute('aria-label',title);input.spellcheck=false;
 const submit=()=>{const v=input.value.trim();if(!v)return;close();handle(v)};
 if(!lines)input.onkeydown=e=>{if(e.key==='Enter')submit()};
 box.append(mono(hint,'p'),input,button(w.apply,submit,'primary'));input.focus();input.select();
}
function fill(value){close();$('cmd').value=value;$('cmd').focus();$('cmd').select()}
function guide(){
 const box=dialog(w.guide);box.append(mono(w.guideNote,'p'),mono(w.guideMore,'p'));
 const examples=[[w.match,'zoom'],['/frames','fine'],['/timeline','all'],[w.sample,'before'],[w.fix,'trim'],['/goto 00:43.500','seek'],['/frame 1044','seek'],['/step +1f','laterOne'],['/select S1 7-12','select'],['/track S2','track'],['/in +6f','trim'],['/out -2f','trimEnd'],['/in here','placeAt'],['/shift -120ms','move'],['/mark 00:43.625 M','place'],['/in @1+2f','atMark'],['/unmark 1','remove'],['/preview -3s +5s','play'],['/split 00:45.200','split'],['/merge 8-9','merge'],['/text '+w.text,'text'],['/add 00:01 00:02 '+w.text,'newCue'],['/delete','delete'],['/lock S2','lock'],['/unlock S2','unlocked'],['/sync S2','synced'],['/calibrate 00:01 00:10','drift'],['/audit','audit'],['/compare','compare'],['/undo','undo'],['/redo','redo'],['/reset','restore'],['/export srt','export'],['/export vtt','export']];
 for(const [cmd,key] of examples){
  const b=button('',()=>s?fill(cmd):close(),'row');b.append(mono(cmd,'code'),mono(w[key]));box.append(b);
 }
}
function paste(){
 ask(w.paste,'UTF-8 · SRT / VTT','',text=>load([new File([text],'S'+((s?.tracks.length||0)+1)+'.srt')],true),true);
}
function choose(add){
 if(loadingFile)return;
 const files=$('files');files.value='';
 files.onchange=()=>{if(files.files.length)load([...files.files],add)};files.click();
}
function pick(){
 if(loadingFile)return;
 const b=dialog(w.open);
 b.append(mono(w.private,'p'),button(w.choose,()=>{close();choose(false)},'row'),button(w.paste,paste,'row'),button(offline?w.localDemo:w.demo,()=>{close();demo()},'row'));
}
$('open').onclick=pick;$('attach').onclick=()=>choose(true);$('choose').onclick=()=>choose(false);
$('demo').onclick=()=>demo();$('help').onclick=$('cheat').onclick=guide;
const pasteLink=button(w.paste,paste);pasteLink.dataset.i='paste';document.querySelector('.actions').append(pasteLink);
document.querySelector('.overview').removeAttribute('aria-hidden');
document.ondragover=e=>{e.preventDefault();document.body.classList.add('dragged')};
document.ondragleave=e=>{if(!e.relatedTarget)document.body.classList.remove('dragged')};
document.ondrop=e=>{
 e.preventDefault();document.body.classList.remove('dragged');
 const list=[...e.dataTransfer.files];if(list.length)load(list,!file||list.every(f=>/\.(srt|vtt)$/i.test(f.name)));
};
window.addEventListener('beforeunload',event=>{if(dirty||draft){event.preventDefault();event.returnValue=''}});
async function demo(chapter=0){
 if(loadingFile||!checkDraft()||s&&dirty&&!confirm(w.saveFirst))return;
 if(offline){location.assign('https://muyanlabs.com/cueshift/?lang='+lang+'&demo=film');return}
 loadingFile=true;$('work').inert=true;msg(w.fetch);
 try{
  const [clip,hk,en]=await Promise.all([film,'/captions/muyan-v6-hk.vtt','/captions/muyan-v6-en.vtt'].map(async path=>{
   const r=await fetch(path);if(!r.ok)throw Error('failed');return r.blob();
  }));
  await install([new File([clip],'MUYAN — Special Event.mp4',{type:'video/mp4'}),new File([hk],'繁體中文.vtt'),new File([en],'English.vtt')],false,chapter);
 }catch(e){error(e)}finally{loadingFile=false;$('work').inert=false}
}
async function load(list,add=false){
 if(loadingFile||!checkDraft()||s&&dirty&&!add&&!confirm(w.saveFirst))return;
 loadingFile=true;$('work').inert=true;msg(w.loading);
 try{await install(list,add&&!!s,null)}
 catch(e){error(e)}
 finally{loadingFile=false;$('work').inert=false}
}
function metadata(blob){
 return new Promise((resolve,reject)=>{
  const tag=document.createElement('video'),src=URL.createObjectURL(blob);
  const stop=()=>{clearTimeout(timer);tag.removeAttribute('src');tag.load();URL.revokeObjectURL(src)};
  const bad=()=>{tag.onerror=null;stop();reject(Error('cantPlay'))};
  const timer=setTimeout(bad,15000);
  tag.onloadedmetadata=()=>{
   if(!Number.isFinite(tag.duration)||!tag.videoWidth)return bad();
   const value={duration:Math.round(tag.duration*1000),width:tag.videoWidth,height:tag.videoHeight};
   tag.onloadedmetadata=tag.onerror=null;stop();resolve(value);
  };
  tag.onerror=bad;tag.preload='metadata';tag.muted=true;tag.playsInline=true;tag.src=src;
 });
}
async function install(files,add,chapter){
 const subs=[],clips=[],projects=[];
 for(const f of files){
  if(/\.(srt|vtt)$/i.test(f.name))subs.push(f);
  else if(/\.json$/i.test(f.name))projects.push(f);
  else if(f.type.startsWith('video/')||/\.(mp4|m4v|mov|webm)$/i.test(f.name))clips.push(f);
  else throw Error('badFile');
 }
 if(clips.length>1||projects.length>1||subs.length>100||add&&projects.length)throw Error('badFile');
 if(add&&clips.length&&file){if(!confirm(w.saveFirst))return;add=false}
 const extra=await Promise.all(subs.map(async f=>{
  if(f.size>2097152)throw Error('badFile');
  return {name:f.name.replace(/\.(srt|vtt)$/i,''),cues:parseSubtitle(new TextDecoder('utf-8',{fatal:true}).decode(await f.arrayBuffer()))};
 }));
 if(add&&!clips.length){
  if(s.tracks.length+extra.length>128)throw Error('badFile');
  for(const tr of extra)s.addTrack(tr);
  dirty=true;ab=false;refresh();msg(w.loaded);return;
 }
 let saved=add?s.snapshot():null;
 if(projects[0]){
  if(projects[0].size>48*1024*1024)throw Error('badFile');
  saved=JSON.parse(await projects[0].text());if(saved?.format!=='cueshift.project/2')throw Error('format');
 }
 const blob=clips[0];let info=null;
 if(blob){
  const [parsed,meta]=await Promise.all([inspectVideo(blob),metadata(blob)]);
  info={...parsed,...meta,hasVideo:true};
  if(parsed.frameAccurate&&parsed.videoDuration)info.duration=Math.round(parsed.videoDuration);
  if(saved?.duration&&Math.abs(saved.duration-info.duration)>100)throw Error('unlinked');
 }
 const fps=info?(info.frameAccurate?info.fps:0):saved?.fps||0;
 const duration=info?.duration||saved?.duration||0;
 const isDemo=chapter!==null;
 const markers=isDemo?chapters.map(v=>({time:v[0]*1000,label:v[idx()]})):(projects[0]||saved?.markers?.length)?saved.markers:info?.markers||[];
 const initial=saved?{...saved,fps,duration,markers}:{tracks:[...info?.tracks||[],...extra],markers,duration,fps};
 const draftSession=createSession(initial);
 if(saved)for(const t of extra)draftSession.addTrack(t);
 if(isDemo&&lang==='en')draftSession.run('/track S2');
 const pickExample=isDemo&&chapter===0&&q.get('cue')==='8'&&draftSession.tracks[draftSession.active]?.cues.length>=8;
 if(!saved){
  const t=isDemo&&chapter>0?chapters[chapter][0]*1000:draftSession.tracks[draftSession.active]?.cues[0]?.start||0;
  draftSession.run('/goto '+Math.min(t,duration||t)/1000);
 }
 if(pickExample)draftSession.run('/select 8');
 job?.abort();scan?.abort();scan=null;job=new AbortController();stop();timeline.reset();
 if(url)URL.revokeObjectURL(url);
 video.removeAttribute('src');video.load();s=draftSession;media=info;file=blob;cuts=[];ab=false;wave=null;loading={};stat='';
 historyLines.length=historyAt=0;$('cmd').value='';dirty=!!add;draft=false;tab='edit';$('search').value='';$('progress').textContent='';$('detect').textContent=w.detect;icon($('detect'),'cuts');
 name=(blob||projects[0]||subs[0]).name;$('name').textContent=name;$('save').disabled=false;
 $('welcome').hidden=true;$('work').hidden=false;$('blank').hidden=!!file;video.hidden=!file;
 if(file){
  url=URL.createObjectURL(file);
  video.onloadedmetadata=()=>{hideEmbedded();seek(s.position)};
  video.src=url;video.load();
  progress('wave',true);
  const task=job;
  waveform(file,{bins:Math.min(65536,Math.max(4000,Math.ceil(duration/4))),signal:task.signal})
   .then(v=>{if(!task.signal.aborted)wave=v})
   .catch(()=>{}).finally(()=>{if(!task.signal.aborted){progress('wave',false);timeline.redraw()}});
 }
 refresh();
 if(isDemo&&chapter>0)timeline.focus(s.position,22000);
 if(pickExample)timeline.focus(s.position,14000);
 msg(pickExample?w.ready:!s.tracks.length?w.noTracks:info?.warnings?.length?w.unknown:w.loaded);
}
function hideEmbedded(){for(const t of video.textTracks)t.mode='disabled'}
video.textTracks.addEventListener('addtrack',hideEmbedded);
video.onerror=()=>{if(file&&video.hasAttribute('src'))msg(w.cantPlay,true)};


function activeCues(){return (ab?s.original:s.tracks)[s.active]?.cues||[]}
function paint(){
 const t=s.position;
 $('clock').textContent=stamp(t);
 $('frame').textContent=s.fps?'#'+frameAtTime(t,s.fps):'';
 const visible=$('monitor').getAttribute('aria-pressed')==='true'?activeCues().filter(x=>x.start<=t&&t<x.end):[];
 $('caption').classList.toggle('top',visible.some(x=>/(?:^|\s)line:0%?(?:,|\s|$)/.test(x.settings||'')));
 const text=visible.map(x=>x.text).join('\n');
 if($('caption').textContent!==text)$('caption').textContent=text;
 timeline.ensure(t);
}
function seek(t){
 s.position=t;
 // Frame PTS rounded down to whole ms must not land on the preceding picture.
 if(file&&video.readyState>=1){
  const bias=s.fps?Math.min(.5,250/s.fps):0;
  video.currentTime=Math.min((t+bias)/1000,video.duration);
 }
 paint();
}
function stop(){
 video.pause();loop=null;temporaryEnd=null;pressed('repeat',false);toggleIcon('play','play');
}
function tick(){
 if(video.paused||!s)return;
 const t=Math.round(video.currentTime*1000);
 if(loop&&t>=loop.end){seek(loop.start)}
 else if(temporaryEnd!=null&&t>=temporaryEnd){const end=temporaryEnd;stop();seek(end);return}
 else{s.position=Math.min(t,s.duration);paint()}
 requestAnimationFrame(tick);
}
video.onplay=()=>{toggleIcon('play','pause');requestAnimationFrame(tick)};
video.onpause=()=>toggleIcon('play','play');
video.onended=()=>{if(loop)play(loop.start);else{stop();s.position=s.duration;paint()}};
async function play(at){
 if(!file){msg(w.noMedia,true);return}
 if(at!=null)seek(at);
 try{await video.play()}catch(e){if(e.name!=='AbortError')msg(w.cantPlay,true)}
}
function playOrPause(){if(video.paused)play();else stop()}
$('play').onclick=playOrPause;
$('screen').onclick=playOrPause;
$('prev').onclick=()=>execute('/step -1f');
$('next').onclick=()=>execute('/step +1f');
$('clock').onclick=()=>ask(w.seek,w.hintTime,stamp(s.position),v=>execute(v.startsWith('#')?'/frame '+v.slice(1):'/goto '+v));
$('repeat').onclick=()=>{
 if(loop){stop();return}
 if(!file||!cue())return;
 const data=activeCues(),last=data[s.selection[1]-1];
 stop();loop={start:Math.max(0,(data[s.selection[0]-1]||cue()).start-450),end:Math.min(s.duration,(last||cue()).end+450)};
 pressed('repeat',true);msg(w.looping);play(loop.start);
};
$('monitor').onclick=()=>{pressed('monitor',$('monitor').getAttribute('aria-pressed')!=='true');paint()};
$('audio').onclick=()=>{video.muted=!video.muted;toggleIcon('audio',video.muted?'mute':'volume')};
$('leave').onclick=e=>{e.stopPropagation();if(document.fullscreenElement)document.exitFullscreen();else $('screen').classList.remove('theater')};
$('wide').onclick=async()=>{
 try{if(document.fullscreenElement)await document.exitFullscreen();else await $('screen').requestFullscreen()}
 catch{$('screen').classList.toggle('theater')}
};
function select(i,n,extend=false){
 const other=extend&&i===s.active?s.selection[0]:n;
 return execute('/select S'+(i+1)+' '+Math.min(other,n)+'-'+Math.max(other,n));
}
function lock(i){execute((s.tracks[i]?.locked?'/unlock S':'/lock S')+(i+1))}
function line(time,label,fn,chosen=false){
 const el=button('',fn,'lineRow'+(chosen?' current':''));el.append(mono(time,'time'),mono(label));return el;
}
function rows(container,items,make,empty){
 const host=$(container);host.replaceChildren();host.scrollTop=0;
 if(!items.length){host.append(mono(empty,'p'));return}
 let at=0;
 const next=()=>{
  const batch=items.slice(at,at+120);
  for(const item of batch)host.append(make(item,at++));
  if(at<items.length){const more=button('↓ '+(items.length-at),()=>{more.remove();next()});host.append(more)}
 };
 next();
}
function drawTab(){
 for(const k of ['edit','list','markers','audit'])$(k).hidden=k!==tab;
 for(const b of all('[data-tab]'))b.setAttribute('aria-selected',String(b.dataset.tab===tab));
 if(tab==='list'){
  const find=$('search').value.trim().toLowerCase();
  const items=(track()?.cues||[]).map((item,i)=>({item,n:i+1})).filter(({item,n})=>!find||String(n)===find||item.text.toLowerCase().includes(find));
  rows('lines',items,({item,n})=>line(n+' · '+stamp(item.start),item.text,e=>select(s.active,n,e.shiftKey),n>=s.selection[0]&&n<=s.selection[1]),w.noMatch);
 }
 if(tab==='markers'){
  const list=[...s.markers.map((m,i)=>({time:m.time,label:'M'+(i+1)+'  '+(m.label||w.marker)})),...cuts.map(m=>({time:m.time,label:w.cutPoint}))].sort((a,b)=>a.time-b.time);
  rows('events',list,m=>line(stamp(m.time),m.label,()=>{execute('/goto '+m.time/1000);timeline.focus(m.time,5000)}),w.noMarks);
 }
 if(tab==='audit'){
  const issues=s.audit();
  $('auditSummary').textContent=issues.length+' '+w.issues+' · '+w.auditHint;
  rows('findings',issues,item=>line(stamp(item.time),'S'+(item.track+1)+' · #'+item.cue+'   '+w[item.code],()=>{select(item.track,item.cue);timeline.focus(s.position,10000)}),'✓');
 }
}
function changeTab(key){tab=key;drawTab()}
for(const b of all('[data-tab]'))b.onclick=()=>changeTab(b.dataset.tab);
$('search').oninput=drawTab;
function refresh(){
 const t=track(),c=cue(),[a,b]=s.selection;
 $('stats').textContent=[file?media.width+'×'+media.height:null,s.fps?Number(s.fps.toFixed(3))+' FPS':null,s.duration?stamp(s.duration):null,countLabel(s.tracks.length,w.tracks),countLabel(s.tracks.reduce((sum,t)=>sum+t.cues.length,0),w.cues),countLabel(s.markers.length,w.marks)].filter(Boolean).join('  ·  ');
 $('stats').title=$('stats').textContent;
 $('ab').textContent=(t?'S'+(s.active+1)+'  ':'')+(ab?w.compare:w.edited);
 $('ab').classList.toggle('before',ab);pressed('compare',ab);
 $('track').replaceChildren(...s.tracks.map((tr,i)=>new Option('S'+(i+1)+'  '+tr.name+'   ·   '+tr.cues.length,i)));
 $('track').selectedIndex=t?s.active:-1;
 $('lock').disabled=!t;toggleIcon('lock',t?.locked?'lock':'unlock');
 $('index').textContent=c?(a===b?'#'+a:a+'–'+b)+' / '+t.cues.length:w.none;
 $('earlier').disabled=!c||a===1;$('later').disabled=!c||b>=t.cues.length;
 const item=ab?(t?.restructured?activeCues().find(x=>x.start<=s.position&&x.end>s.position):s.original[s.active]?.cues[a-1]):c;
 $('in').value=item?stamp(item.start):'';
 $('out').value=item?stamp(item.end):'';
 $('length').textContent=item?((item.end-item.start)/1000).toFixed(3)+'s':'—';
 $('text').value=item?.text||'';
 const disabled=!c||t?.locked||ab;
 for(const id of ['in','out','text','apply'])$(id).disabled=disabled||a!==b;
 for(const id of ['forward','back','edge'])$(id).disabled=disabled||!s.fps;
 for(const id of ['prev','next','frames'])$(id).disabled=!s.fps;
 for(const id of ['wide','audio','play','detect'])$(id).disabled=!file;
 $('split').disabled=disabled||a!==b;$('merge').disabled=disabled||a===b&&b>=t.cues.length;
 $('compare').disabled=!c;$('repeat').disabled=!c||!file;
 $('undo').disabled=!s.canUndo;$('redo').disabled=!s.canRedo;
 const gap=a>1&&a===b&&c&&!ab?w.gap+'  '+(c.start-t.cues[a-2].end)+' ms':'';
 const original=!t?.restructured&&s.original[s.active]?.cues[a-1];
 $('diff').textContent=stat||(!c?w.noTracks:t.locked?w.locked:original&&a===b&&(original.start!==c.start||original.end!==c.end)?w.compare+'  '+stamp(original.start)+' — '+stamp(original.end):gap);
 draft=false;
 drawTab();paint();
 const hints=[
  ...(s.duration>=43000?[w.match]:[]),
  ...(s.fps?[...(t?.cues.length>=8?[w.fix]:[]),'/frames','/in +1f','/out -2f']:['/in +100ms','/out -100ms']),
  ...(c?['/shift -120ms']:['/add 00:01 00:02 '+w.text]),
  ...(file?['/preview -3s +5s']:[]),'/audit',w.sample];
 $('suggestions').replaceChildren(...hints.map(text=>button(text,()=>fill(text))));
}
function execute(input){
 const cmd=input.trim();
 if(!s||!cmd||loadingFile)return false;
 if(/^\/(help|指南|操作指南)$/i.test(cmd)){guide();return true}
 if(!checkDraft())return false;
 const before=track(),old=s.position;
 try{
  if(/^\/(frames|逐帧|逐格|逐幀)$/i.test(cmd)){if(!s.fps)throw Error('fps');timeline.focus(s.position,8000/s.fps);msg(w.fine);return true}
  if(/^\/(timeline|时间轴|時間軸)$/i.test(cmd)){timeline.zoom(0);return true}
  const zoom=/^(?:\/zoom |放大\s*|zoom in around |(?=\d+(?:\.\d{1,3})?\s*秒附近$))(\d+(?:\.\d{1,3})?)\s*(?:s|秒)?(?:附近)?$/i.exec(cmd);
  const r=cmd==='@apply'?s.editCue({start:parseClock($('in').value),end:parseClock($('out').value),text:$('text').value}):s.run(zoom?'/goto '+zoom[1]:cmd);
  if(r.action==='export'){saveTrack(r);return true}
  if(r.action==='preview'){stop();temporaryEnd=r.end;play(r.start);return true}
  if(r.action==='audit'){changeTab('audit');return true}
  stop();
  if(r.action==='compare')ab=!ab;
  else if(r.changed||r.action==='select')ab=false;
  stat='';
  if(['select','text','shift','in','out','add','split','merge','delete'].includes(r.action))tab='edit';
  if(['mark','unmark'].includes(r.action))tab='markers';
  if(r.changed)dirty=true;
  const c=cue(),n=s.selection[0],prev=before?.cues[n-1];
  if(c&&prev&&r.changed&&r.count===1&&['in','shift','out','text'].includes(r.action)){
   stat=['start','end'].filter(k=>prev[k]!==c[k]).map(k=>(k==='start'?w.in:w.out)+'  '+stamp(prev[k])+' → '+stamp(c[k])).join(' · ');
  }
  if(zoom)timeline.focus(s.position,12000);
  if(r.action==='goto'||r.action==='select'||s.position!==old)seek(s.position);
  refresh();
  const summary=r.changed&&r.count?w.affected+' '+countLabel(r.count,w.cues):r.action==='lock'?w.locked:r.action==='unlock'?w.unlocked:w.done;
  const overlaps=r.changed?s.audit().filter(i=>i.code==='overlap').length:0;
  const editedTrack=['lock','unlock','sync'].includes(r.action)&&/\s+S?(\d+)$/i.exec(cmd);
  msg([summary,editedTrack?'S'+Number(editedTrack[1]):track()?'S'+(s.active+1):'',stat,overlaps?w.overlap+' × '+overlaps:''].filter(Boolean).join('   ·   '));
  return true;
 }catch(e){error(e);return false}
}
$('track').onchange=()=>{if(!execute('/track S'+(Number($('track').value)+1)))$('track').value=s.active};
$('earlier').onclick=()=>select(s.active,s.selection[0]-1);$('later').onclick=()=>select(s.active,s.selection[1]+1);
$('lock').onclick=()=>lock(s.active);
for(const id of ['text','in','out'])$(id).oninput=()=>{draft=true};
$('apply').onclick=()=>{draft=false;if(!execute('@apply'))draft=true};
$('back').onclick=()=>execute('/'+$('edge').value+' -1f');$('forward').onclick=()=>execute('/'+$('edge').value+' +1f');
for(const k of ['compare','undo','redo'])$(k).onclick=()=>execute('/'+k);
$('split').onclick=()=>execute('/split here');
$('merge').onclick=()=>{const [a,b]=s.selection;execute('/merge '+a+'-'+Math.max(a+1,b))};
$('mark').onclick=$('place').onclick=()=>ask(w.place,stamp(s.position),w.marker+' '+(s.markers.length+1),v=>execute('/mark '+s.position/1000+' '+v));
$('frames').onclick=()=>execute('/frames');
$('zoomIn').onclick=()=>timeline.zoom(.5);$('zoomOut').onclick=()=>timeline.zoom(2);$('all').onclick=()=>timeline.zoom(0);
$('detect').onclick=async()=>{
 if(scan){scan.abort();return}
 const current=scan=new AbortController();$('detect').textContent=w.cancel;
 msg(w.cutNotice);
 try{
  const result=await detectCuts(file,{signal:current.signal,onProgress:v=>{if(current===scan)progress('detect',Math.round(v*100)+'%')}});
  if(current===scan){
   s.setCuts(result.map(m=>m.time));cuts=result;
   timeline.redraw();drawTab();msg(w.cutPoint+' × '+cuts.length+' · '+w.cutNotice);
  }
 }catch(e){if(e.name!=='AbortError')error(e)}
 finally{if(current===scan){scan=null;progress('detect',false);$('detect').textContent=w.detect;icon($('detect'),'cuts')}}
};
const historyLines=[];let historyAt=0;
$('run').onclick=()=>{
 const value=$('cmd').value;
 if(execute(value)){historyLines.push(value);historyAt=historyLines.length;$('cmd').value=''}
};
$('cmd').onkeydown=e=>{
 if(e.isComposing)return;
 if(e.key==='Enter')$('run').click();
 if(['ArrowUp','ArrowDown'].includes(e.key)){e.preventDefault();historyAt=Math.min(historyLines.length,Math.max(0,historyAt+(e.key==='ArrowUp'?-1:1)));$('cmd').value=historyLines[historyAt]||''}
};
document.addEventListener('keydown',e=>{
 if(e.key==='Escape')$('screen').classList.remove('theater');
 if(!s||loadingFile||$('dialog').open||e.isComposing||/INPUT|TEXTAREA|SELECT/.test(e.target.tagName))return;
 const key=e.key.toLowerCase(),mod=e.ctrlKey||e.metaKey;
 const action=mod?key==='z'?(e.shiftKey?'redo':'undo'):null:({arrowleft:'prev',arrowright:'next',m:'mark','+':'zoomIn','-':'zoomOut',' ':e.target.tagName==='BUTTON'?null:'play'})[key];
 if(action){e.preventDefault();$(action).click()}
 if(!mod&&key==='/'){e.preventDefault();fill('/');$('cmd').setSelectionRange(1,1)}
});
function download(data,suffix,type){
 const url=URL.createObjectURL(new Blob([data],{type}));
 const a=document.createElement('a');a.href=url;
 a.download=name.replace(/\.[^.]+$/,'').replace(/[^\p{L}\p{N}_-]/gu,'_').slice(0,80)+suffix;
 document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),30000);
 close();msg(w.downloaded+' · '+a.download);
}
function saveTrack(r){
 const parsed=parseSubtitle(r.content);
 if(parsed.length!==track().cues.length||parsed.some((p,i)=>{
  const a=track().cues[i];
  return (r.format==='vtt'&&a.settings!==p.settings)||a.start!==p.start||a.end!==p.end||p.text!==(r.format==='vtt'?a.text.replaceAll('-->','--&gt;'):a.text);
 }))throw Error('format');
 download(r.content,'.S'+(s.active+1)+'.'+r.format,r.format==='vtt'?'text/vtt;charset=utf-8':'application/x-subrip;charset=utf-8');
}
$('save').onclick=()=>{
 if(loadingFile||!checkDraft())return;
 refresh();const box=dialog(w.export);box.append(mono(w.exportNote,'p'));
 if(track()?.cues.length)for(const fmt of ['srt','vtt']){
  const row=button('S'+(s.active+1)+' · '+fmt.toUpperCase(),()=>{close();execute('/export '+fmt)},'row');
  row.append(mono(track().name+' · '+track().cues.length));box.append(row);
 }
 box.append(button(w.project,()=>{
  const data=JSON.stringify(s.snapshot());if(new Blob([data]).size>48*1024*1024){close();msg(w.tooBig,true);return}createSession(JSON.parse(data));
  download(data,'.cueshift.json','application/json');dirty=false;
 },'row'),mono(w.projectHint,'p'));
};
localize();
if(q.get('demo')==='film')demo();
