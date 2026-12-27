import assert from 'node:assert/strict';
import { once } from 'node:events';
import { request } from 'node:http';
import test from 'node:test';
import { startServer } from '../serve.mjs';
import { parseSrt } from 'cueshift';
import { createSession } from 'cueshift/session';
import { parseSubtitle } from 'cueshift/media';

test('the original module and two new entry points work together', () => {
  const source = '1\n00:00:01,000 --> 00:00:02,000\nHello\n';
  const cues = parseSubtitle(source);
  assert.deepEqual(cues, parseSrt(source));
  const session = createSession({tracks:[{name:'EN',cues}]});
  session.run('/in +100ms');
  assert.equal(session.tracks[0].cues[0].start,1100);
});

test('local desk serves browser modules only on loopback', async t => {
  const server = await startServer(0);
  t.after(() => server.close());
  const {address, port} = server.address();
  assert.equal(address, '127.0.0.1');
  const get = (path, method = 'GET') => fetch(`http://${address}:${port}${path}`, {method, redirect:'manual'});
  const page = await get('/web/?lang=hk');
  assert.equal(page.status, 200);
  assert.match(page.headers.get('Content-Type'), /text\/html/);
  assert.match(page.headers.get('Content-Security-Policy'), /media-src 'self' blob:/);
  assert.match(await page.text(), /editor\.js/);
  for (const path of ['/web/editor.js', '/web/timeline.js', '/web/icons.js', '/web/language.js',
                       '/src/cue-engine.mjs', '/src/cue-media.mjs', '/src/cue-session.mjs']) {
    const response = await get(path, 'HEAD');
    assert.match(response.headers.get('Content-Type'), /javascript/, path);
    assert.equal(await response.text(), '');
  }
  assert.match((await get('/web/editor.css')).headers.get('Content-Type'), /text\/css/);
  for (const path of ['/package.json', '/.git/config', '/web/../studio.mjs', '/src/%2E%2E/test/serve.test.mjs']) {
    assert.equal((await get(path)).status, 404, path);
  }
  assert.equal((await get('/web/', 'POST')).status, 405);
  const badHost = request({host:address, port, path:'/web/', headers:{host:'invalid.example'}});
  badHost.end();
  const [response] = await once(badHost,'response');
  response.resume();
  assert.equal(response.statusCode, 403);
  const location = async path => (await get(path)).headers.get('Location');
  assert.equal(await location('/?lang=hk&ignore=1'), '/web/?lang=hk');
  for (const [lang, prefix] of [['zh', ''], ['hk', '/hk'], ['en', '/en'], ['invalid', ''], ['', '']]) {
    assert.equal(await location('/web/?lang=' + lang + '&demo=film&file=private.mp4'),
      'https://muyanlabs.com' + prefix + '/products/muyan/#cueshift');
  }
  assert.equal(await location('/hk/products/muyan/'), 'https://muyanlabs.com/hk/products/muyan/#cueshift');
  await assert.rejects(startServer('0.0.0.0'), /Usage/);
});
