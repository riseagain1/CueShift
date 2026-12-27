import test from 'node:test';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { mkdtempSync, rmSync, writeFileSync, readFileSync, existsSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { parseSubtitle } from '../src/cue-media.mjs';

const cli=fileURLToPath(new URL('../studio.mjs',import.meta.url));
const fixture='1\n00:00:01,000 --> 00:00:02,000\nFirst & <test>\n\n2\n00:00:03,000 --> 00:00:04,500\n/undo\n';
function workspace(t) {
  const cwd=mkdtempSync(join(tmpdir(),'cueshift-studio-'));
  t.after(()=>rmSync(cwd,{recursive:true,force:true}));
  writeFileSync(join(cwd,'A.srt'),fixture);
  writeFileSync(join(cwd,'B.vtt'),'WEBVTT\n\n00:01.000 --> 00:02.000\nOne\n\n00:03.000 --> 00:04.500\nTwo\n');
  const read=file=>readFileSync(join(cwd,file),'utf8');
  const run=(...args)=>spawnSync(process.execPath,[cli,...args],{cwd,encoding:'utf8'});
  const success=(...args)=>{
    const r=run(...args);
    assert.equal(r.status,0,r.stderr);
    return JSON.parse(r.stdout);
  };
  return {cwd,run,read,success};
}

test('studio edits both file types with locks and project restoration',t=>{
  const {read,success}=workspace(t);
  const log=success('A.srt','--track','B.vtt','--fps','24','/lock S2','/select S1 2',
    '/in +6f','/preview -1s +2s','--project','project.json','--report','audit.json','-o','new.srt');
  assert.deepEqual(log.window,{start:2000,end:5000});
  assert.equal(log.cues[0].start,3250);
  assert.equal(log.cues[0].end,4500);
  assert.deepEqual(log.issues,[{code:'offset',track:'S2',cue:2,time:3000}]);
  assert.deepEqual(JSON.parse(read('audit.json')),log);
  assert.equal(parseSubtitle(read('new.srt'))[1].text,'/undo');
  const resume=success('project.json','/select S2 2','-o','new.vtt');
  assert.equal(resume.cues[0].start,3000);
  assert.equal(resume.tracks[1].locked,true);
  assert.equal(parseSubtitle(read('new.vtt'))[1].text,'Two');
  assert.equal(read('A.srt'),fixture);
});

test('studio does not write on failed commands, conflicting paths, existing files or unsafe exports',t=>{
  const {cwd,read,run}=workspace(t);
  for (const args of [
    ['A.srt','/shift -8s','-o','test.srt'],
    ['A.srt','--project','test.json','--report','./test.json'],
    ['A.srt','--project','test.json','-o','A.srt'],
    ['A.srt','--timeline','oops.html'],
    ['A.srt','--window','1..0','--timeline','test.svg'],
    ['A.srt','--preview','test.mp4','--report','test.json'],
    ['A.srt','/mark test','/text & bad','/unrecognised','--project','test.json']
  ]) assert.notEqual(run(...args).status,0,args.join(' '));
  for(const output of ['test.srt','test.json','oops.html','test.svg','test.mp4']) {
    assert.equal(existsSync(join(cwd,output)),false);
  }
  assert.equal(read('A.srt'),fixture);
});

test('standalone timelines escape labels and scripts, including non-ASCII paths',t=>{
  const {cwd,read,success}=workspace(t);
  const name='工具 $(touch X).srt';
  writeFileSync(join(cwd,name),fixture);
  success(name,'/mark <script>alert()</script>','/text <image href="file:///etc/hosts"/>','--lang','hk','--timeline','view.svg');
  const svg=read('view.svg');
  assert.match(svg,/入點/);
  assert.match(svg,/&lt;script&gt;/);
  assert.doesNotMatch(svg,/<script|<image|<foreignObject/);
  assert.equal(existsSync(join(cwd,'X')),false);
});

test('optional complete local release, scoped export and media renders', {
  skip:!process.env.CUESHIFT_STUDIO_FILM
},t=>{
  const {cwd,read,success}=workspace(t);
  const log=success(process.env.CUESHIFT_STUDIO_FILM,'/lock S2','/select S1 8','/in +6f',
    '/preview -3s +5s','--project','film.json','--timeline','board.svg','--preview','clip.mp4','-o','changed.vtt');
  assert.deepEqual(log.tracks.map(t=>t.cues),[92,92]);
  assert.equal(log.video.frameCount,9120);
  assert.equal(log.markers.length,8);
  assert.deepEqual([log.cues[0].start,log.cues[0].end],[44040,48210]);
  const current=JSON.parse(read('film.json'));
  assert.deepEqual(current.tracks[1].cues,current.original[1].cues);
  assert.deepEqual(parseSubtitle(read('changed.vtt')),current.tracks[0].cues);
  assert.equal(read('board.svg').match(/data:image\/jpeg;base64/g).length,10);
  const clip=spawnSync('ffprobe',['-v','error','-select_streams','v:0','-show_entries',
    'stream=duration,nb_frames','-of','json',join(cwd,'clip.mp4')],{encoding:'utf8'});
  assert.equal(clip.status,0,clip.stderr);
  const [stream]=JSON.parse(clip.stdout).streams;
  assert.equal(+stream.duration,8);
  assert.equal(+stream.nb_frames,192);
});
