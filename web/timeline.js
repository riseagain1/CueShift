import {scanFrames} from '../src/cue-media.mjs';
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const stamp=(ms,detail=false)=>{
 const t=Math.round(ms), pad=n=>String(n).padStart(2,'0');
 return pad(Math.floor(t/60000))+':'+pad(Math.floor(t/1000)%60)+(detail?'.'+String(t%1000).padStart(3,'0'):'');
};
const colors=['#85e5d0','#b4b0ff','#e9bb80','#73b9ff','#f6adbf'];
// Keep decoded thumbnails in memory only. Drawing a bitmap avoids putting user media in the DOM.
async function bitmap(uri){
 const bytes=Uint8Array.from(atob(uri.slice(uri.indexOf(',')+1)),c=>c.charCodeAt(0));
 return createImageBitmap(new Blob([bytes],{type:'image/jpeg'}));
}
export function newTimeline({canvas,bar,span,get,go,select,lock,edit,progress}){
 const c=canvas.getContext('2d');
 let left=0,range=0,images=[],last='',thumbjob,timer,raf,gesture;
 let hit=[],W,H,gutter,width,small,pixels,total;
 const x=t=>gutter+(t-left)*pixels;
 const time=u=>Math.round(clamp((u-gutter)/pixels+left,0,total));
 const text=(s,a,b,col='#b1bdc8',font=11,bold=false)=>{
  c.font=(bold?'600 ':'')+font+'px ui-monospace,Menlo,Consolas,monospace';
  c.fillStyle=col;c.fillText(s,a,b);
 };
 function reset(){
  left=range=0;last='';gesture=null;clearTimeout(timer);thumbjob?.abort();
  images.forEach(f=>f?.close());images=[];redraw();
 }
 function sample(key,file,start,end,n){
  clearTimeout(timer);thumbjob?.abort();
  const job=thumbjob=new AbortController();
  const old=images;images=[];old.forEach(f=>f?.close());
  if(!file||!get().media?.hasVideo)return;
  progress('frames',true);
  timer=setTimeout(async()=>{
   const pending=[];
   try{
    await scanFrames(file,{count:n,start,end,signal:job.signal,onFrame:(f,i)=>{
     pending.push(bitmap(f.src).then(b=>{if(key===last&&!job.signal.aborted){images[i]=b;redraw()}else b.close()}).catch(()=>{}));
    }});
    await Promise.all(pending);
   }catch(e){if(e.name!=='AbortError')console.warn('Thumbnail scan unavailable',e.name)}
   finally{if(!job.signal.aborted){progress('frames',false);redraw()}}
  },180);
 }
 function redraw(){if(!raf)raf=requestAnimationFrame(draw)}
 function draw(){
  raf=0;
  const {s,file,media,words:w,wave,cuts,loading,ab}=get();
  if(!s||canvas.clientWidth<65)return;
  total=s.duration||Math.max(5000,s.position+1000,...s.tracks.map(t=>t.cues.reduce((v,a)=>Math.max(v,a.end+500),0)));
  const minimum=Math.min(total,s.fps?Math.max(1,Math.round(8000/s.fps)):500);
  range=clamp(range||total,minimum,total);left=clamp(left,0,total-range);
  W=canvas.clientWidth;small=W<680;gutter=small?52:105;width=W-gutter-5;
  const filmH=small?34:48,bandH=small?26:34,ruler=26,head=ruler+(file?filmH+bandH+4:0),rowH=small?29:34;
  H=head+Math.max(1,s.tracks.length)*rowH+4;pixels=width/range;
  if(H>1500){H=head+Math.min(s.tracks.length,12)*rowH+4}
  const ratio=Math.min(devicePixelRatio||1,2);
  if(canvas.width!==Math.round(W*ratio)||canvas.height!==Math.round(H*ratio)){
   canvas.width=Math.round(W*ratio);canvas.height=Math.round(H*ratio);canvas.style.height=H+'px';
  }
  c.setTransform(ratio,0,0,ratio,0,0);c.textBaseline='middle';hit=[];
  const rect=(a,b,d,h,col)=>{c.fillStyle=col;c.fillRect(Math.round(a),b,Math.max(1,Math.round(d)),h)};
  rect(0,0,W,H,'#14191d');rect(0,0,gutter-1,H,'#1d2329');
  const closeUp=!!s.fps&&range<=Math.round(8000/s.fps)&&s.duration>0;
  if(closeUp)left=clamp(Math.round(Math.round(left*s.fps/1000)*1000/s.fps),0,total-range);
  const n=closeUp?Math.max(1,Math.round(range*s.fps/1000)):Math.min(50,Math.max(4,Math.ceil(width/(filmH*1.7))));
  const key=[left,range,n].join(':');
  if(key!==last){last=key;sample(key,file,left,Math.min(left+range,total),n)}
  span.textContent=closeUp?n+'f':range>=60000?stamp(range):Number((range/1000).toFixed(2))+'s';
  bar.disabled=total<=range;bar.value=Math.round(1000*left/Math.max(1,total-range));
  const line=(a,b,d,col)=>rect(a,b,1,d,col);
  const band=(id,label,y,h,col)=>{
   rect(gutter,y,width,h-2,'#20272d');
   text(id,10,y+h/2,col,12,true);
   if(!small)text(label,37,y+h/2,'#becbd2',11);
  };
  text('M1',10,13,'#ffb474',12,true);
  if(!small)text(w.markers,37,13);
  if(file){
   band('V1',w.video,ruler,filmH,'#d2e0ea');
   if(!images.some(Boolean))text(loading.frames?w.frames:w.noFrames,gutter+12,ruler+filmH/2);
   images.forEach((b,i)=>{if(b){
    const cell=width/n-1,scale=Math.min(cell/b.width,(filmH-2)/b.height);
    const dx=gutter+i*width/n,fw=b.width*scale,fh=b.height*scale;
    c.drawImage(b,dx+(cell-fw)/2,ruler+(filmH-2-fh)/2,fw,fh);
    if(closeUp){
     const label='#'+(Math.round(left*s.fps/1000)+i);
     rect(dx,ruler+filmH-16,Math.min(cell,6*label.length+6),14,'#0f151dd9');
     text(label,dx+2,ruler+filmH-9,'#f0fafa',cell<52?9:10);
     line(dx,ruler,H-ruler,'#c6deff55');
    }
   }});
   const top=ruler+filmH+2;
   band('A1',w.sound,top,bandH,'#75b5ff');
   if(wave){
    const mid=top+bandH/2-1,len=wave.length,rate=len/total;
    for(let i=0;i<width;i+=2){
     const a=clamp(Math.floor((left+i/pixels)*rate),0,len-1),b=Math.min(len,Math.ceil((left+(i+2)/pixels)*rate));
     let amp=wave[a];for(let z=a+1;z<b;z++)amp=Math.max(amp,wave[z]);
     const h=Math.max(.5,amp*(bandH-4)/2);line(gutter+i,mid-h,2*h,'#80bcf3');
    }
   }else text(loading.wave?w.wave:media?.hasAudio?w.noWave:w.noSound,gutter+12,top+bandH/2);
  }
  const step=[10,20,50,100,200,250,500,1000,2000,5000,10000,15000,30000,60000,120000,300000,600000,1800000,3600000,7200000,21600000,86400000].find(v=>v*pixels>=(v<1000?83:62))||86400000;
  c.save();c.beginPath();c.rect(gutter,0,width,H);c.clip();
  for(let t=Math.floor(left/step)*step;t<left+range+1;t+=step){
   const a=x(t);text(stamp(t,step<1000),a+4,10,'#cad3d9',10);line(a,16,H-16,'#9cbbd443');
   for(let z=1;z<5;z++)line(x(t+step*z/5),19,5,'#9eb2c151');
  }
  for(const cut of cuts)if(cut.time>=left&&cut.time<left+range)line(x(cut.time),ruler,filmH,'#ff8862');
  s.markers.forEach((m,i)=>{
   if(m.time<left||m.time>left+range)return;
   const a=x(m.time);
   c.fillStyle='#f4bd7b';c.beginPath();c.moveTo(a,25);c.lineTo(a-5,17);c.lineTo(a+5,17);c.fill();line(a,25,H-25,'#ffb27488');
   hit.push({x:a-5,w:10,y:11,h:16,at:m.time,label:m.label||w.marker+' '+(i+1)});
  });
  c.restore();
  if(!s.tracks.length){band('S1',w.list,head,rowH,'#85e5d0');text(w.noTracks,gutter+8,head+rowH/2)}
  const available=Math.floor((H-head)/rowH),first=Math.max(0,s.active-available+1);
  for(let i=first;i<Math.min(s.tracks.length,first+available);i++){
   const track=s.tracks[i],y=head+(i-first)*rowH,col=colors[i%colors.length];
   const active=i===s.active;
   if(active)rect(0,y,gutter-1,rowH-2,col+'18');
   band('S'+(i+1),'',y,rowH,col);
   if(!small)text(track.name.slice(0,6),37,y+rowH/2,col,10);
   const lockX=gutter-15,lockY=y+rowH/2;
   rect(lockX-4,lockY-1,9,7,track.locked?'#ffac70':'#8998a4');
   c.strokeStyle=track.locked?'#ffac70':'#8998a4';c.lineWidth=1.3;c.beginPath();
   c.arc(lockX,lockY-2,3,Math.PI,track.locked?Math.PI*2:Math.PI*1.77);c.stroke();
   hit.push({x:0,y,w:gutter,h:rowH,s:i,label:track.name});
   c.save();c.beginPath();c.rect(gutter,y,width,rowH);c.clip();
   let prev=-1;
   (ab?s.original[i].cues:track.cues).forEach((cue,j)=>{
    const overlap=cue.start<prev;prev=Math.max(prev,cue.end);
    if(cue.end<left||cue.start>=left+range)return;
    const a=x(cue.start),b=x(cue.end),u=Math.max(gutter,a),v=Math.min(W-5,b),ww=Math.max(1,v-u-1.5);
    const picked=active&&j+1>=s.selection[0]&&j+1<=s.selection[1];
    rect(u,y+1,ww,rowH-5,picked?col:col+(track.locked?'21':'3d'));
    rect(u,y+1,ww,2,overlap?'#ff816d':col);
    if(ww>20){
     c.save();c.beginPath();c.rect(u+3,y,ww-6,rowH);c.clip();
     if(picked&&ww>32){rect(u+3,y+7,2,rowH-17,'#143633');rect(v-7,y+7,2,rowH-17,'#143633')}
     text((j+1)+(ww>48?'   '+cue.text.replaceAll('\n','  '):''),u+(ww>32?9:4),y+rowH/2-1,picked?'#102725':col,11,picked);c.restore();
    }
    hit.push({x:u,y,w:Math.max(ww+1,3),h:rowH,s:i,n:j+1,a,b,label:cue.text});
   });
   c.restore();
  }
  if(s.position>=left&&s.position<=left+range){
   const px=x(s.position);rect(px-1,0,2,H,'#ffae73');
   c.fillStyle='#ffae73';c.beginPath();c.moveTo(px-5,0);c.lineTo(px+5,0);c.lineTo(px,8);c.fill();
  }
  if(gesture?.op&&gesture.diff){
   const edge=gesture.op==='out'?gesture.item.b:gesture.item.a;
   line(edge+gesture.diff*pixels,0,H,'white');
   text((gesture.diff>0?'+':'')+gesture.diff+'ms',clamp(edge+gesture.diff*pixels+6,gutter,W-65),13,'#fff',11,true);
  }
 }
 function focus(at,amount=range,ratio=.5){
  range=Math.max(1,Math.round(amount));left=Math.round(at-ratio*range);redraw();
 }
 function ensure(at){if(!range){redraw();return}if(at<left||at>left+range)focus(at,range,.23);else redraw()}
 function zoom(n){focus(get().s.position,n===0?total:range*n)}
 bar.oninput=()=>{left=Math.round(bar.value/1000*(total-range));redraw()};
 const find=(a,b)=>hit.findLast(t=>a>=t.x&&a<t.x+t.w&&b>=t.y&&b<t.y+t.h);
 const edge=(item,a)=>item.w<25?'shift':a-item.a<9?'in':item.b-a<9?'out':'shift';
 canvas.onpointerdown=e=>{
  if(e.button!==0)return;
  const item=find(e.offsetX,e.offsetY);
  if(item?.s!=null&&!item.n){if(e.offsetX>gutter-24)lock(item.s);else go('/track S'+(item.s+1));return}
  if(item?.at!=null){go('/goto '+(item.at/1000));return}
  if(e.offsetX<gutter)return;
  if(get().ab&&item?.n)return;
  const op=item?.n?edge(item,e.offsetX):null;
  gesture={item,op,x:e.clientX,diff:0,shift:e.shiftKey};
  canvas.setPointerCapture(e.pointerId);
  if(!op)go('/goto '+time(e.offsetX)/1000);
 };
 canvas.onpointermove=e=>{
  if(!gesture){
   const item=find(e.offsetX,e.offsetY);
   canvas.title=item?.label||get().words.moveHint;
   canvas.style.cursor=item?.n?(edge(item,e.offsetX)==='shift'?'grab':'ew-resize'):item?'pointer':'crosshair';return;
  }
  if(!gesture.op){go('/goto '+time(e.offsetX)/1000);return}
  const d=e.clientX-gesture.x;
  gesture.diff=Math.abs(d)<4?0:Math.round(d/pixels);redraw();
 };
 canvas.onpointerup=()=>{
  const g=gesture;gesture=null;
  if(!g?.op)return;
  const {item,diff}=g;
  if(select(item.s,item.n,g.shift)&&diff)edit('/'+g.op+' '+(diff>0?'+':'')+diff+'ms');
  redraw();
 };
 canvas.onpointercancel=()=>{gesture=null;redraw()};
 canvas.ondblclick=e=>{if(e.offsetX>=gutter)focus(time(e.offsetX),range/2)};
 new ResizeObserver(redraw).observe(canvas);
 return {redraw,focus,ensure,zoom,reset};
}
