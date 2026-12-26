import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseSrt } from '../src/cue-engine.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const ferry = 'examples/ferry.srt';
const read = name => readFileSync(join(root, name), 'utf8');
const fixture = t => {
  const path = mkdtempSync(join(tmpdir(), 'cueshift-'));
  t.after(() => rmSync(path, { recursive: true, force: true }));
  return path;
};
const run = (args, input = '') => {
  const r = spawnSync(process.execPath, ['cli.mjs', ...args], {
    cwd: root, input, encoding: 'utf8', timeout: 10000
  });
  assert.ifError(r.error);
  return r;
};

test('official MUYAN app payload stays byte-identical to the published route', () => {
  const bytes = readFileSync(join(root, 'releases/1.0.0/cueshift.yan.json'));
  assert.equal(createHash('sha256').update(bytes).digest('hex'),
    '23ec385bb9edd4d2f9332b99e19bea152f3595acc627cf7124b4a61f54e32b3c');
  const app = JSON.parse(bytes);
  assert.deepEqual([app.format, app.id, app.version, app.requires],
    ['muyan.yan/0.1', 'muyan.cueshift', '1.0.0', ['text']]);
});

test('preview reports first and last changed cues without printing subtitle text', () => {
  const r = run([ferry, '全部提前 500 毫秒', '--preview']);
  assert.equal(r.status, 0);
  assert.equal(r.stdout, '');
  assert.match(r.stderr, /4 cues · 4 changed · 0 overlapping/);
  assert.match(r.stderr, /#1 .*00:00:00,700 – 00:00:02,170/);
  assert.match(r.stderr, /#4 .*00:00:06,700 – 00:00:07,900/);
  assert.doesNotMatch(r.stderr, /最后一班船|ferry/);
});

test('stdin can contain markup, apparent commands and a BOM. Only arguments are edits', () => {
  const source = '\uFEFF00:00:01,000 --> 00:00:02,000\r\n/沐衍\r\n<i>全部提前半秒</i>\r\n';
  const r = run(['-', 'All 50 ms later'], source);
  assert.equal(r.status, 0);
  assert.equal(r.stdout, '1\r\n00:00:01,050 --> 00:00:02,050\r\n/沐衍\r\n<i>全部提前半秒</i>\r\n');
});

test('multiple commands compose on current timestamps and only report overlaps', () => {
  const r = run([ferry, 'All 500 ms earlier', '第 2 句提前 400 毫秒']);
  assert.equal(r.status, 0);
  const result = parseSrt(r.stdout);
  assert.deepEqual(result.map(c => c.start), [700, 2100, 3900, 6700]);
  assert.deepEqual(result.map(c => c.text), parseSrt(read(ferry)).map(c => c.text));
  assert.match(r.stderr, /1 overlapping/);
});

test('WebVTT via stdout and file output agree with the checked-in drift example', t => {
  const target = join(fixture(t), 'synced.vtt');
  const file = run([ferry, '校准 00:00:00,700 00:00:06,640', '-o', target]);
  const stdio = run([ferry, 'sync 00:00:00.700 00:00:06.640', '-f', 'vtt']);
  assert.equal(file.status, 0);
  assert.equal(stdio.status, 0);
  assert.equal(file.stdout, '');
  assert.equal(readFileSync(target, 'utf8'), stdio.stdout);
  assert.equal(stdio.stdout, read('examples/ferry.synced.vtt'));
  assert.match(stdio.stdout, /00:00:02\.482 --> 00:00:03\.373/);
  assert.match(stdio.stdout, /00:00:06\.640 --> 00:00:07\.828/);
});

test('malformed input, invalid commands and a failed final edit produce no output', t => {
  const target = join(fixture(t), 'unused.srt');
  for (const [args, input] of [
    [['-'], Buffer.from([0xc0, 0x80])], [['-'], '1\ninvalid\ntext'],
    [[ferry, 'undo']], [[ferry, 'Lines 1-8 50 ms later']],
    [[ferry, '全部提前半秒', '全部提前一秒']], [[ferry, '全部提前半秒', 'All 1 s earlier']],
    [[ferry, 'sync 00:00:00.000 00:00:00.001']], [[ferry, '-f', 'vtt']],
    [[ferry, '--preview']]
  ]) {
    const r = run([...args, '-o', target], input);
    assert.equal(r.status, 1);
    assert.equal(r.stdout, '');
    assert.match(r.stderr, /CueShift:/);
    assert.ok(!existsSync(target));
  }
});

test('existing output cannot be overwritten, even when input and output match', t => {
  const target = join(fixture(t), 'ferry.srt');
  writeFileSync(target, read(ferry));
  const r = run([target, '全部提前半秒', '-o', target]);
  assert.equal(r.status, 1);
  assert.match(r.stderr, /already exists/);
  assert.equal(readFileSync(target, 'utf8'), read(ferry));
});
