import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';

const read = path => readFileSync(new URL('../' + path, import.meta.url));
const raw = 'https://raw.githubusercontent.com/riseagain1/';
const entry = raw + 'MUYAN/main/start.json';
const legacy = entry + '#/CueShift';
const releases = [
  { locale: 'zh', guide: 'README.md', app: 'cueshift', command: '/对轴', resume: '/继续体验' },
  { locale: 'hk', guide: 'README.hk.md', app: 'cueshift-hk', command: '/對軸', resume: '/繼續體驗' },
  { locale: 'en', guide: 'README.en.md', app: 'cueshift-en', command: '/CueShift', resume: '/Resume' }
];

function launchRequest(png, height = 2080) {
  assert.equal(png.subarray(0, 8).toString('hex'), '89504e470d0a1a0a');
  assert.deepEqual([png.readUInt32BE(16), png.readUInt32BE(20)], [1664, height]);
  const text = [];
  for (let offset = 8; offset < png.length;) {
    const size = png.readUInt32BE(offset);
    const type = png.toString('ascii', offset + 4, offset + 8);
    if (['iTXt', 'tEXt', 'zTXt'].includes(type)) {
      text.push(type + png.toString('utf8', offset + 8, offset + 8 + size));
    }
    offset += size + 12;
  }
  const header = 'iTXtMUYAN_LAUNCH\0\0\0\0\0';
  assert.equal(text.length, 1);
  assert.ok(text[0].startsWith(header));
  const request = text[0].slice(header.length);
  assert.ok(request.length < 512);
  assert.doesNotMatch(request, /muyan\.yan|\.yan\.json|\.srt\b|-->|\uFFFD|\0/i);
  for (const { app } of releases) {
    assert.ok(!png.includes(read(`releases/1.0.0/${app}.yan.json`)));
  }
  return request;
}

test('the legacy print retains its single-code launch and original request', () => {
  const png = read('cards/cueshift.png');
  assert.equal(launchRequest(png),
    `打开 MUYAN，直接选 /CueShift。读取 ${entry} 后按该入口的 /对轴 路由加载应用。未读到完整原件请说明，勿猜测规则。`);
  // Reference print previously verified with an independent QR reader.
  assert.equal(createHash('sha256').update(png).digest('hex'),
    'dd7276ef5a7085cb10e55a83fb7fa28093397cdafef3a8cd21ca6b6aca6f6e17', legacy);
});

const verified07 = {
  zh: '6dcf4663024ab8784b5d409b057a97ea7eb896d2c203e3d68fdf66bdca42c928',
  hk: '7eb1a8db128c16657a56aa2e0de1b45a7a429a683d136d22082344a7e7a4809e',
  en: '575968de18d20386977203417341a49bc4ae9630981a66a2102b328ed561956d',
};

for (const { locale, guide, app, command, resume } of releases) {
  const previous = `cards/cueshift-${locale}.png`;
  const prior = `cards/cueshift-06-${locale}.png`;
  const card = `cards/cueshift-07-${locale}.png`;
  const route = raw + `MUYAN/main/${locale}/cue.json`;
  const download = raw + 'CueShift/main/' + card;

  test(`${guide} offers the matching card, launcher, app and product demo`, () => {
    const text = read(guide).toString();
    const prefix = locale === 'zh' ? '' : '/' + locale;
    for (const required of [
      `href="${download}"><img src="${card}"`, route, command, resume,
      `releases/2.0.0/${app}.yan.json`, `releases/1.0.0/${app}.yan.json`,
      `https://muyanlabs.com${prefix}/products/muyan/#cueshift`,
      `https://muyanlabs.com${prefix}/products/muyan/#launcher`, `](${previous})`, `](${prior})`,
      raw + `MUYAN/main/${locale}/travel.json`,
      ...releases.filter(item => item.guide !== guide).map(item => `](${item.guide})`),
      raw + 'CueShift/main/cards/cueshift.png', legacy
    ]) assert.ok(text.includes(required), `${guide} missing ${required}`);
    assert.doesNotMatch(text, /muyanlabs\.com\/(?:\w+\/)?cueshift\//);
    assert.ok(text.indexOf(download) < text.indexOf('node serve.mjs'));
    assert.ok(text.indexOf(download) < text.indexOf(previous));
    assert.ok(text.indexOf(download) < text.indexOf('cards/cueshift.png'));
    const textLaunch = text.match(/```text\n([^\n]+)\n([^\n]+)\n```/);
    assert.ok(textLaunch, 'Expected a copyable two-line launch instruction');
    assert.ok(textLaunch[1].includes('/CueShift'));
    assert.equal(textLaunch[2], route);
  });

  test(`${previous} contains one short launch request for ${locale} and no app payload`, () => {
    const request = launchRequest(read(previous));
    assert.deepEqual(request.match(/https?:\/\/[a-z0-9._~:/?#=-]*[a-z0-9]/gi), [route]);
  });

  test(`${prior} retains the verified ${locale} launch request on the taller 06 print`, () => {
    assert.equal(launchRequest(read(prior), 2400), launchRequest(read(previous)));
  });

  test(`${card} updates the mark and keeps the same ${locale} route and request`, () => {
    const png = read(card);
    assert.equal(launchRequest(png, 2400), launchRequest(read(prior), 2400));
    assert.equal(createHash('sha256').update(png).digest('hex'), verified07[locale]);
  });
}
