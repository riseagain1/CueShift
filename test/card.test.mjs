import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';

const read = path => readFileSync(new URL('../' + path, import.meta.url));
const digest = bytes => createHash('sha256').update(bytes).digest('hex');
const entry = 'https://raw.githubusercontent.com/riseagain1/MUYAN/main/start.json';
const route = entry + '#/CueShift';

test('the launch card carries one short request and no offline rules', () => {
  const png = read('cards/cueshift.png');
  assert.equal(png.subarray(0, 8).toString('hex'), '89504e470d0a1a0a');
  assert.deepEqual([png.readUInt32BE(16), png.readUInt32BE(20)], [1664, 2080]);

  const text = [];
  for (let offset = 8; offset < png.length;) {
    const size = png.readUInt32BE(offset);
    const type = png.toString('ascii', offset + 4, offset + 8);
    if (['iTXt', 'tEXt', 'zTXt'].includes(type)) {
      text.push(type + png.toString('utf8', offset + 8, offset + 8 + size));
    }
    offset += size + 12;
  }
  assert.deepEqual(text, [
    'iTXtMUYAN_LAUNCH\0\0\0\0\0' +
      `打开 MUYAN，直接选 /CueShift。读取 ${entry} 后按该入口的 /对轴 路由加载应用。未读到完整原件请说明，勿猜测规则。`
  ]);
  assert.ok(!png.includes(read('releases/1.0.0/cueshift.yan.json')));
});

test('the 4:5 original matches the verified single-code print', () => {
  const png = read('cards/cueshift.png');
  // Pin the print verified with an independent QR reader. Before changing
  // this digest, scan the full PNG and confirm that its only code equals route.
  assert.equal(digest(png), 'dd7276ef5a7085cb10e55a83fb7fa28093397cdafef3a8cd21ca6b6aca6f6e17', route);
});

test('both guides offer the original card, its online route and the local editor', () => {
  for (const guide of ['README.md', 'README.en.md']) {
    const text = read(guide).toString();
    for (const required of [
      'src="cards/cueshift.png"',
      'https://raw.githubusercontent.com/riseagain1/CueShift/main/cards/cueshift.png',
      route, '/对轴', '/products/muyan/#cueshift'
    ]) assert.ok(text.includes(required), `${guide} missing ${required}`);
  }
});
