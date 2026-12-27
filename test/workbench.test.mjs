import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {words} from '../web/language.js';
import {createSession} from '../src/cue-session.mjs';

const read = path => readFileSync(new URL('../'+path,import.meta.url),'utf8');
const html = read('web/index.html');
const js = read('web/editor.js');
const controls = [...html.matchAll(/data-(?:tip|i|hint)="(\w+)"/g)].map(m=>m[1]);
const labels = [...js.matchAll(/\bw\.(\w+)/g)].map(m=>m[1]);
const ids = [...html.matchAll(/ id="([^"]+)"/g)].map(m=>m[1]);

test('each editor control resolves to one element',()=>{
  assert.equal(new Set(ids).size,ids.length);
  for (const [,name] of js.matchAll(/\$\('(\w+)'\)/g)) assert.ok(ids.includes(name),name);
});

for(const [lang,id,language,digest] of [
  ['zh','muyan.cueshift','zh-Hans','5664da00d7714b65c68d261066cf4cf9ca1ab33b4b90c73160858ddabc01e7bc'],
  ['hk','muyan.cueshift.hk','zh-Hant-HK','31c5cc10242c7b9016607d4adf003bb2f82d3fd46f340ec747bce4cb3f5889f6'],
  ['en','muyan.cueshift.en','en','8b2fb3d5d94512692270be3e4c2063b7cd3acda71a88ae789517488c06cada82']
]) test(lang+' release, browser labels and command examples agree',()=>{
  const name = 'cueshift'+(lang==='zh'?'':'-'+lang);
  const source = read('releases/2.0.0/'+name+'.yan.json');
  const app = JSON.parse(source);
  assert.equal(createHash('sha256').update(source).digest('hex'),digest);
  assert.equal(app.version,'2.0.0');
  assert.equal(app.id,id);
  assert.equal(app.language,language);
  assert.ok(app.entry.opening.includes('2.0'));
  for(const cmd of ['in','out','step','select','lock','sync','preview','undo','audit','export'])
    assert.ok(app.entry.instructions.includes('/'+cmd),cmd);
  const ui=words(lang);
  for(const key of [...controls,...labels]) assert.ok(ui[key]?.trim(),key);
  const cues=Array.from({length:8},(_,i)=>({start:1000+i*2000,end:2400+i*2000,text:'Clip '+i}));
  const session=createSession({fps:24,tracks:[{cues}]});
  session.run(ui.fix);
  assert.equal(session.tracks[0].cues[7].start,15250);
  assert.equal(session.tracks[0].cues[7].end,16400);
  session.run('/undo');
  assert.equal(session.run(ui.sample).count,8);
});
