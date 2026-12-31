import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';

const releases = [
  {
    file: 'cueshift', id: 'muyan.cueshift', language: 'zh-Hans',
    title: '对轴 · CueShift', opening: '发我一份 SRT 文件或原文。',
    digest: '23ec385bb9edd4d2f9332b99e19bea152f3595acc627cf7124b4a61f54e32b3c'
  },
  {
    file: 'cueshift-en', id: 'muyan.cueshift.en', language: 'en',
    title: 'CueShift', opening: 'Upload your SRT file or paste the subtitles here.',
    digest: '6b1575aaf5998f2a3ea5d2bca4e7aac58084d56be04bfd19369e4c34e8612c87'
  },
  {
    file: 'cueshift-hk', id: 'muyan.cueshift.hk', language: 'zh-Hant-HK',
    title: '對軸 · CueShift', opening: '請上載 SRT 字幕檔，或直接貼上原文。',
    digest: '99bbb005e86372ed8b78caefc40902822bcf7098cf817f4d1623e271c003db37'
  }
];

for (const { file, id, language, title, opening, digest } of releases) {
  test(`${language} opens a complete, independently versioned CueShift release`, () => {
    const path = new URL(`../releases/1.0.0/${file}.yan.json`, import.meta.url);
    const bytes = readFileSync(path);
    const app = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(bytes));
    assert.equal(app.format, 'muyan.yan/0.1');
    assert.equal(app.creator, 'Muyan Labs');
    assert.equal(app.version, '1.0.0');
    assert.equal(app.id, id);
    assert.equal(app.title, title);
    assert.equal(app.language, language);
    assert.deepEqual(app.requires, ['text']);
    assert.ok(app.entry.opening.startsWith(opening));
    for (const token of ['UTF-8', 'BOM', 'CRLF', 'HH:MM:SS,mmm', '359999999',
      'A+(t-a)*(B-A)/(b-a)', 'b>a', 'B>A', 'WEBVTT', '--&gt;']) {
      assert.ok(app.entry.instructions.includes(token), `Missing rule for ${token}`);
    }
    // A published (id, version) must always resolve to the same raw bytes.
    assert.equal(createHash('sha256').update(bytes).digest('hex'), digest);
  });
}

for (const {file,id,language} of releases) {
  test(language + ' has an independent metadata-only update check', () => {
    const info = JSON.parse(readFileSync(new URL('../updates/' + id + '.json', import.meta.url)));
    const raw = readFileSync(new URL('../releases/2.0.3/' + file + '.yan.json', import.meta.url));
    const app = JSON.parse(raw);
    assert.deepEqual(info, {id, version: '2.0.3', sha256: createHash('sha256').update(raw).digest('hex')});
    assert.equal(app.id,id);
    assert.equal(app.version,info.version);
    assert.equal(app.language,language);
    assert.equal(app.entry.opening.split('\n')[0], '**' + app.title + ' 2.1**');
    const text = app.entry.instructions;
    assert.ok(text.startsWith('MUYAN-RELEASE/1 2.1.0\n'));
    assert.doesNotMatch(text, /muyanlabs\.com\/cueshift/);
    for (const token of ['https://raw.githubusercontent.com/riseagain1/CueShift/main/updates/' + id + '.json',
                          '/main/releases/V/' + file + '.yan.json', '72', '50', 'sha256', '/undo', '/export']) {
      assert.ok(text.includes(token),token);
    }
    const labels = {
      'zh-Hans': ['/检查对轴更新','/更新对轴','稍后提醒','跳过此版本','关闭更新提醒','恢复更新提醒','离线'],
      'zh-Hant-HK': ['/檢查對軸更新','/更新對軸','稍後提醒','略過此版本','關閉更新提醒','恢復更新提醒','離線'],
      en: ['/CheckCueShift','/UpdateCueShift','Remind me later','Skip this version','Turn off update reminders','Resume update reminders','offline']
    };
    for (const label of labels[language]) assert.ok(text.includes(label),label);
  });
}
