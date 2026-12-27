import test from 'node:test';
import assert from 'node:assert/strict';
import {createSession, parseClock, frameAtTime, timeAtFrame} from '../src/cue-session.mjs';
import {parseSrt} from '../src/cue-engine.mjs';

const line = (start,end,text='Cue')=>({start,end,text});
const first = Array.from({length:7},(_,i)=>line(1500+6000*i,4100+6000*i,'句 '+(i+1)));
const tracks = ['繁體中文','English'].map((name,i)=>({name,cues:[...first,line(43790,48210,i?'For sixty years':'六十年來')]}));
const session = options=>createSession({fps:24,duration:60000,tracks,...options});
const eighth = (s,i=0)=>s.tracks[i].cues[7];
const rejects = (s,command,code)=>{
  const before = s.snapshot();
  assert.throws(()=>s.run(command),{message:code},command);
  assert.deepEqual(s.snapshot(),before,command);
};

test('clock grammar and frame indices include hour boundaries and fractional rates',()=>{
  assert.equal(parseClock('43.5'),43500);
  assert.equal(parseClock('00:43.500'),43500);
  assert.equal(parseClock('01:03:20,250'),3800250);
  for (const bad of ['00:60','00:60:02','12:1','...', '-1','2.1002','',Infinity]) assert.throws(()=>parseClock(bad));
  for(const fps of [23.976,24,25,24000/1001,30000/1001,30,60,120]) {
    for(const n of [1,2,7,15,1044,10773,552709]) {
      const at = timeAtFrame(n,fps);
      assert.equal(frameAtTime(at,fps),n);
      assert.equal(frameAtTime(at-1,fps),n-1);
    }
  }
  assert.equal(timeAtFrame(1044,24),43500);
  const s=session();
  s.run('/goto 00:43.500');
  s.run('/step -1f');
  assert.equal(s.position,43458);
  s.run('/步進 +1f');
  assert.equal(s.position,43500);
  s.run('/frame 1045');
  assert.equal(s.position,43542);
  rejects(s,'/frame 1440','bounds');
  rejects(session({fps:0}),'/in +1f','fps');
});

test('three language patterns target the in-point, preserve the end and keep context',()=>{
  for (const [cmd,next] of [
    ['第八句晚出现六帧，结束时间不变，英文暂时不要动。','再提前两帧'],
    ['第八句遲出現六幀，結束時間不變，英文暫時不要動','再提前兩幀'],
    ['Move the start of line 8 six frames later','another two frames earlier']
  ]) {
    const s=session();
    s.run('/lock S2');
    assert.equal(s.run(cmd).action,'in');
    assert.deepEqual(s.selection,[8,8]);
    assert.deepEqual(eighth(s),line(44040,48210,'六十年來'));
    assert.equal(s.position,44040);
    s.run(next);
    assert.deepEqual(eighth(s),line(43957,48210,'六十年來'));
    assert.deepEqual(eighth(s,1),tracks[1].cues[7]);
    assert.equal(s.audit().filter(x=>x.code==='offset').length,1);
    s.run('/undo');
    assert.equal(eighth(s).start,44040);
    s.run('/redo');
    assert.equal(eighth(s).start,43957);
  }
  const s=session();
  s.run('/track S2');
  rejects(s,'第八句晚出现六帧，结束时间不变，英文暂时不要动','locked');
  rejects(s,'第八句晚出现六帧，开始时间不变','invalid');
});

test('ranged edits remain atomic, reject invalid scope and do not infer compound commands',()=>{
  const s=session();
  s.run('把所有字幕提前半秒。');
  assert.equal(s.tracks[0].cues[0].start,1000);
  assert.equal(eighth(s).start,43290);
  assert.equal(eighth(s,1).start,43790);
  s.run('Lines 2–3 100 ms earlier');
  assert.deepEqual(s.selection,[2,3]);
  s.run('第 2 到 3 句推遲 100 毫秒');
  assert.equal(s.tracks[0].cues[1].start,7000);
  s.run('/select S1 1-8');
  rejects(s,'/shift +13s','bounds');
  rejects(s,'/in +3s','duration');
  rejects(s,'/select 0','range');
  rejects(s,'/select 3-9','range');
  rejects(s,'/track S3','track');
  rejects(s,'/out here','range');
  rejects(s,'/text hello','range');
  for (const cmd of ['全部提前半秒并导出','/shift +1.5f','/shift +0.1ms','/shift -1s /delete','/undo now','/frame 1.1','/hack','/export csv']) rejects(s,cmd,'invalid');
  s.run('/shift -1s');
  assert.equal(s.tracks[0].cues[0].start,0);
  rejects(s,'/shift -1ms','bounds');
  s.run('/reset');
  assert.deepEqual(s.tracks,tracks.map(t=>({...t,locked:false})));
});

test('repeated single-frame nudges do not accumulate whole-ms rounding drift',()=>{
  for (const fps of [24,24000/1001,30000/1001,60]) {
    const s=session({fps});
    for(let i=0;i<50;i++) s.run('/shift +1f');
    assert.equal(s.tracks[0].cues[0].start,1500+Math.round(50000/fps));
    for(let i=0;i<50;i++) s.run('/shift -1f');
    assert.deepEqual(s.tracks[0].cues,tracks[0].cues);
  }
});

test('markers anchor exact endpoints, preview uses media boundaries, and the playhead can be snapped to',()=>{
  const s=session({markers:[{time:50000,label:'tail'}]});
  s.run('/mark 00:43.625 switch');
  assert.deepEqual(s.markers[0],{time:43625,label:'switch'});
  s.run('/select 8');
  s.run('/in @1+2f');
  assert.equal(eighth(s).start,43708);
  s.run('/goto 45.100');
  s.run('/out here');
  assert.equal(eighth(s).end,45100);
  s.run('/unmark 1');
  assert.equal(s.markers[0].label,'tail');
  s.run('/goto 59');
  const clip=s.run('/preview -3s +5s');
  assert.equal(clip.start,56000);
  assert.equal(clip.end,60000);
  rejects(s,'/mark 00:61 tag','format');
  rejects(s,'/goto @2','range');
  rejects(s,'/preview +2s +1s','invalid');
});

test('VTT positioning follows its own track through edits, sync, reload and reset',()=>{
  const input = structuredClone(tracks);
  input[0].cues[7].settings='line:0 align:start';
  input[1].cues[7].settings='line:80%';
  const s=session({tracks:input});
  s.run('/select 8');
  s.editCue({...eighth(s),text:'edited'});
  for (const cmd of ['/in +1f','/out +2f','/shift -1f','/text New','/calibrate 1.5 43.8','/sync S2']) {
    s.run(cmd);
    assert.equal(eighth(s).settings,'line:0 align:start');
    assert.equal(eighth(s,1).settings,'line:80%');
    assert.equal(s.tracks[0].restructured,undefined);
  }
  s.run('/select 8');
  s.run('/split 45');
  assert.equal(s.tracks[0].cues[8].settings,'line:0 align:start');
  assert.equal(s.tracks[0].restructured,true);
  s.run('/merge 8-9');
  const reopened=createSession(JSON.parse(JSON.stringify(s.snapshot())));
  assert.equal(reopened.tracks[0].restructured,true);
  assert.equal(reopened.tracks[1].restructured,undefined);
  assert.match(reopened.run('/export vtt').content,/ line:0 align:start\nNew/);
  assert.doesNotMatch(reopened.run('/export srt').content,/line:0/);
  reopened.run('/reset');
  assert.deepEqual(reopened.tracks[0],reopened.original[0]);
  reopened.run('/undo');
  assert.equal(reopened.tracks[0].restructured,true);
  reopened.run('/redo');
  assert.equal(reopened.tracks[0].restructured,undefined);
  assert.throws(()=>session({tracks:[{cues:[{...eighth(s),settings:7}]}]}),/format/);
});

test('reset requires a track and structural edits invalidate ordinal comparisons',()=>{
  rejects(createSession(),'/reset','empty');
  const s=session();
  s.run('/delete');
  const old=s.snapshot();
  delete old.tracks[0].restructured;
  assert.equal(createSession(old).tracks[0].restructured,true);
  s.run('/add 50 51 New');
  assert.equal(s.tracks[0].restructured,true);
  assert.equal(s.original[0].restructured,undefined);
  s.run('/reset');
  assert.deepEqual(s.tracks[0],s.original[0]);
});

test('split and merge are reversible and locked targets reject all changes',()=>{
  const s=session();
  s.run('/select S1 8');
  s.run('/split 00:45.200');
  assert.deepEqual(s.tracks[0].cues.slice(-2),[line(43790,45200,'六十年來'),line(45200,48210,'六十年來')]);
  rejects(s,'/sync S2','mismatch');
  s.run('/select 9');
  s.run('/text 後半段');
  s.run('/merge 8-9');
  assert.equal(eighth(s).text,'六十年來\n後半段');
  s.run('/out -250ms');
  s.run('/lock S2');
  rejects(s,'/sync S2','locked');
  s.run('/unlock S2');
  s.run('/sync S2');
  assert.deepEqual(eighth(s,1),line(43790,47960,'For sixty years'));
  s.run('/undo');
  assert.equal(eighth(s,1).end,48210);
  s.run('/lock');
  assert.equal(s.canRedo,false);
  for(const cmd of ['/text Nope','/shift -1ms','/split 44','/merge 7-8','/delete','/reset','/add 45 46 Hi']) rejects(s,cmd,'locked');
  assert.throws(()=>s.editCue(line(40000,42000)),/locked/);
  assert.deepEqual(parseSrt(s.run('/export srt').content),s.tracks[0].cues);
  assert.ok(s.run('/export vtt').content.startsWith('WEBVTT'));
});

test('edit cue changes all three fields in one undo, and never executes cue text',()=>{
  const s=session();
  s.run('/select 8');
  const before=s.snapshot();
  assert.throws(()=>s.editCue(line(50000,49000,'No')),/duration/);
  assert.deepEqual(s.snapshot(),before);
  s.editCue(line(43000,45000,'/undo'));
  assert.deepEqual(eighth(s),line(43000,45000,'/undo'));
  s.run('/undo');
  assert.deepEqual(s.snapshot(),before);
  s.run('/select 1-4');
  assert.throws(()=>s.editCue(line(43000,45000,'/undo')),/range/);
});

test('a video-only timeline can acquire a new track; snapshots are detached and validated',()=>{
  const s=createSession({duration:12000,fps:24});
  s.run('/goto 00:08.125');
  s.run('/mark Closeup');
  s.run('/add 00:01 00:02 hi');
  s.run('/add 00:05 00:06 bye');
  s.run('/delete');
  assert.equal(s.tracks[0].cues.length,1);
  s.addTrack({name:'VTT',cues:[line(500,2200)]});
  s.run('/lock S1');
  s.run('/text hi');
  const saved=s.snapshot();
  const restored=createSession(JSON.parse(JSON.stringify(saved)));
  assert.deepEqual(saved,restored.snapshot());
  assert.equal(restored.canUndo,false);
  saved.tracks[1].cues[0].text='external';
  assert.equal(restored.tracks[1].cues[0].text,'hi');
  assert.equal(s.tracks[1].cues[0].text,'hi');
  restored.run('/reset');
  assert.equal(restored.tracks[1].cues[0].text,'Cue');
  for(const bad of [{tracks:null},{markers:null},{format:'unrecognized'},{original:[]},{position:12001},{fps:-1},{active:4},
    {selection:[2,1]},{markers:[{time:-1,label:'x'}]},{tracks:[{cues:[]},{cues:[line(-4,100)]}]}])
    assert.throws(()=>createSession({...saved,...bad}));
});

test('audit flags edits without changing them; cuts exactly on cue edges are ignored',()=>{
  const s=session({duration:5000,tracks:[{cues:[line(2000,2200,'字幕看得完嗎'),line(1500,3000),line(3000,5100)]}]});
  s.setCuts([1500,2000,2200,3000,4000]);
  const before=s.snapshot();
  const issues=s.run('/audit').issues;
  assert.deepEqual(issues.map(x=>x.code).sort(),['bounds','cut','cut','fast','order','overlap','short']);
  assert.deepEqual(issues.filter(x=>x.code==='cut').map(x=>x.time),[2000,4000]);
  assert.deepEqual(s.snapshot(),before);
  s.run('/calibrate 00:01 00:02');
  assert.equal(s.tracks[0].cues[0].start,1000);
  assert.equal(s.tracks[0].cues[2].start,2000);
});

test('frame precision survives a JSON save and restore between nudges',()=>{
  const s = session();
  s.run('Delay the start of subtitle eight by one frame');
  const reloaded = createSession(JSON.parse(JSON.stringify(s.snapshot())));
  reloaded.run('another 1 frame later');
  assert.equal(eighth(reloaded).start,43873);
  assert.equal(eighth(reloaded).end,48210);
  reloaded.run('Make line 8 appear 2 frames earlier');
  assert.deepEqual(eighth(reloaded),tracks[0].cues[7]);
  const bad=s.snapshot();
  bad.precision[0][2]+=500;
  assert.throws(()=>createSession(bad),/format/);
});

test('localized command samples share the same operation and selection',()=>{
  for(const phrase of ['第八句晚出现六帧','第 8 句入點延後六格','Cue 8 start 6 frames later','Line 8 in point +6f']) {
    const s=session();
    s.run(phrase);
    assert.deepEqual(eighth(s),line(44040,48210,'六十年來'));
  }
  for(const phrase of ['/入點 +6影格','入点延后六帧','入點延後六格','Start six frames later']) {
    const s=session();
    s.run('/選取 S1 8');
    s.run(phrase);
    assert.deepEqual(eighth(s),line(44040,48210,'六十年來'));
  }
  const s=session();
  s.run('/goto #1044');
  assert.equal(s.position,43500);
  s.run('第2句到第3句提前半秒');
  assert.deepEqual(s.selection,[2,3]);
  s.run('Move lines 2 through 3 half a second later');
  assert.deepEqual(s.tracks[0].cues,tracks[0].cues);
});
