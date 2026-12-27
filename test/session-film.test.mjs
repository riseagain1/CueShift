// Use a local MUYAN-Special-Event.mp4 master. The test reads it without writing
// any video, subtitle files or network requests.
import test from 'node:test';
import assert from 'node:assert/strict';
import {openAsBlob} from 'node:fs';
import {inspectVideo,parseSubtitle} from '../src/cue-media.mjs';
import {createSession,frameAtTime} from '../src/cue-session.mjs';
import {words} from '../web/language.js';

test('full MUYAN film, all 9,120 playhead positions, localized edits and paired-track round trip',
  {skip: !process.env.CUESHIFT_FILM}, async () => {
    const film = await inspectVideo(await openAsBlob(process.env.CUESHIFT_FILM));
    assert.equal(film.frameAccurate,true);
    assert.equal(film.frameCount,9120);
    assert.equal(film.duration,380000);
    const s = createSession(film);
    assert.deepEqual(s.audit(),[]);
    for (let i=0; i<film.frameCount; i++) {
      s.run(i ? '/step +1f' : '/frame 0');
      assert.equal(s.position,Math.round(i*1000/24));
      assert.equal(frameAtTime(s.position,s.fps),i);
    }
    assert.throws(()=>s.run('/step +1f'),/bounds/);
    for (let i=1; i<=8; i++) {
      s.run('/goto @'+i);
      assert.equal(s.position,film.markers[i-1].time);
    }
    for (const lang of ['zh','hk','en']) {
      const ui=words(lang), project=createSession(film);
      project.run('/lock S2');
      project.run('/frame 1044');
      assert.equal(project.position,43500);
      const preview=project.run('/preview -3s +5s');
      assert.deepEqual([preview.start,preview.end],[40500,48500]);
      assert.equal(project.run(ui.fix).action,'in');
      assert.deepEqual(project.selection,[8,8]);
      assert.deepEqual(project.tracks[0].cues[7],{...film.tracks[0].cues[7],start:44040});
      assert.deepEqual(project.tracks[1].cues,film.tracks[1].cues);
      assert.deepEqual(project.audit().map(x=>[x.code,x.track,x.cue]),[['offset',1,8]]);
      assert.throws(()=>project.run('/sync S2'),/locked/);
      project.run('/undo');
      const n=project.run(ui.sample).count;
      assert.equal(n,92);
      for (const [i,c] of project.tracks[0].cues.entries()) {
        const old=film.tracks[0].cues[i];
        assert.deepEqual(c,{...old,start:old.start-500,end:old.end-500});
      }
      project.run('/unlock S2');
      assert.equal(project.run('/sync S2').count,92);
      assert.deepEqual(project.audit(),[]);
      const reopened=createSession(JSON.parse(JSON.stringify(project.snapshot())));
      for (const i of [0,1]) {
        reopened.run('/track S'+(i+1));
        const expected=film.tracks[i].cues.map(c=>({...c,start:c.start-500,end:c.end-500}));
        for (const fmt of ['srt','vtt']) {
          const out=reopened.run('/export '+fmt);
          assert.deepEqual(parseSubtitle(out.content),expected);
        }
        reopened.run('/reset');
        assert.deepEqual(reopened.tracks[i].cues,film.tracks[i].cues);
      }
    }
  });
