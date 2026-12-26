import test from 'node:test';
import assert from 'node:assert/strict';
import {
  parseMove, parseSrt, parseTime, formatTime, shift, drift, analyze, exportSrt, exportVtt
} from '../src/cue-engine.mjs';

const cue = (start, end, text = '字幕') => ({ start, end, text });
const original = Object.freeze([
  cue(100, 1100, '<i>字幕</i>\n  next line '),
  cue(1100, 1600, '二'),
  cue(2100, 3100, '三')
].map(Object.freeze));
const fails = (message, fn) => assert.throws(fn, { name: 'Error', message });

test('timestamps use millisecond precision and hours do not wrap at midnight', () => {
  for (const [time, value] of [
    ['00:00:00,000', 0], ['00:00:00,001', 1], ['00:59:59,999', 3599999],
    ['24:00:00,005', 86400005], ['99:59:59,999', 359999999]
  ]) {
    assert.equal(parseTime(time), value);
    assert.equal(parseTime(time.replace(',', '.')), value);
    assert.equal(formatTime(value), time);
  }
  for (const bad of [undefined, 0, '', '-00:00:00,100', '0:00:00,100', '00:60:00,000',
    '00:00:60,000', '00:00:03', '00:00:03,1', '00:00:00.0050', '00:00:00,001x', '100:00:00,000']) {
    fails('format', () => parseTime(bad));
  }
  for (const bad of [null, '', '1', 4.5, NaN, Infinity]) fails('format', () => formatTime(bad));
  for (const bad of [-1, 360000000]) fails('bounds', () => formatTime(bad));
});

test('SRT import allows BOM, mixed line endings, optional indices, markup and line breaks', () => {
  const source = '\uFEFF9\r\n00:00:00,100 --> 00:00:01,100\r\n<i>字幕</i>\r\n  next line \r\n \t\r\n'
    + '5\n00:00:01.100 --> 00:00:01.600\n二\n\n00:00:02,100-->00:00:03,100\r三\r';
  assert.deepEqual(parseSrt(source), original);
  const saved = exportSrt(original);
  assert.match(saved, /^1\r\n00:00:00,100 --> 00:00:01,100\r\n<i>字幕<\/i>\r\n  next line \r\n\r\n2\r\n/);
  assert.deepEqual(parseSrt(saved), original);
  assert.equal(exportVtt([cue(0, 2101, 'A --> B\n<i>二</i>'), cue(3001, 7000, '乙')]),
    'WEBVTT\n\n00:00:00.000 --> 00:00:02.101\nA --&gt; B\n<i>二</i>\n\n00:00:03.001 --> 00:00:07.000\n乙\n');
});

test('SRT import rejects incomplete, malformed and mixed data without salvaging partial output', () => {
  const first = '00:00:00,000 --> 00:00:01,000\n字幕';
  for (const bad of [null, {}, '', '\uFEFF\n\t', '7', 'garbage\n' + first, first + '\n\n5',
    first + '\n\ninvalid', first + '\n2\n' + first, first + '\0', first.replace('字幕', '  \t'),
    first.replace('-->', '->'), first.replace('-->', '--> -->'), first.replace(',000', ':000')]) {
    fails('format', () => parseSrt(bad));
  }
  fails('duration', () => parseSrt('1\n00:00:00,000 --> 00:00:00,000\nzero'));
  fails('duration', () => parseSrt('1\n00:00:02,000 --> 00:00:00,000\nbackwards'));
});

test('shifts use inclusive one-based ranges, preserve order and reject clipping', () => {
  assert.deepEqual(shift(original, -100), [
    cue(0, 1000, original[0].text), cue(1000, 1500, '二'), cue(2000, 3000, '三')
  ]);
  assert.deepEqual(shift(original, 200, 2), [original[0], cue(1300, 1800, '二'), cue(2300, 3300, '三')]);
  const one = shift(original, 3000, 1, 1);
  assert.deepEqual(one, [cue(3100, 4100, original[0].text), original[1], original[2]]);
  assert.deepEqual(parseSrt(exportSrt(one)), one);
  assert.notEqual(one[1], original[1]);
  fails('bounds', () => shift(original, -101));
  fails('bounds', () => shift([cue(0, 359999999)], 1));
  fails('format', () => shift(original, 2.5));
  for (const [from, to] of [[0, 1], [1, 4], [2, 1], [2.5, 3], [1, '2']]) {
    fails('range', () => shift(original, 10, from, to));
  }
});

test('drift maps absolute start anchors, scales durations, extrapolates and rounds once', () => {
  assert.deepEqual(drift(original, 0, 3000), [
    cue(0, 1500, original[0].text), cue(1500, 2250, '二'), cue(3000, 4500, '三')
  ]);
  assert.deepEqual(drift(original, 100, 2100), original);
  // Multiplying as doubles before division would round this half millisecond down.
  const long = drift([cue(0, 123800380), cue(247600760, 247600762)], 0, 294865627);
  assert.equal(long[0].end, 147432814);
  for (const cues of [[original[0]], [original[0], original[0]], original.toReversed()]) {
    fails('anchors', () => drift(cues, 0, 10));
  }
  fails('anchors', () => drift(original, 100, 100));
  fails('anchors', () => drift(original, 200, 100));
  fails('bounds', () => drift(original, -1, 1200));
  fails('bounds', () => drift(original, 0, 359999999));
  fails('duration', () => drift(original, 0, 1));
});

test('overlap count is by affected cue in file order, with touching endpoints excluded', () => {
  assert.deepEqual(analyze(original), { overlaps: 0 });
  assert.equal(analyze([cue(5, 20), cue(0, 5), cue(6, 7), cue(8, 10), cue(9, 12)]).overlaps, 3);
  assert.equal(analyze([cue(7, 20), cue(0, 1), cue(2, 4), cue(0, 20)]).overlaps, 1);
  assert.equal(analyze([cue(1, 2), cue(1, 2), cue(1, 2)]).overlaps, 2);
  const reordered = Array.from({ length: 501 }, (_, i) => {
    const start = i * 83 % 1009;
    return cue(start, start + i % 7 + 1);
  });
  const expected = reordered.filter((c, i) => reordered.slice(0, i)
    .some(p => p.start < c.end && p.end > c.start)).length;
  assert.equal(analyze(reordered).overlaps, expected);
});

test('invalid cue arrays fail consistently for edits, analysis and both export formats', () => {
  for (const op of [c => shift(c, 1), c => drift(c, 0, 100), analyze, exportSrt, exportVtt]) {
    for (const bad of [null, {}, [], [null], [cue(0, 1, '')], [cue(0, 10, 'x\n\ny')], [cue(NaN, 1)]]) {
      fails('format', () => op(bad));
    }
    fails('bounds', () => op([cue(-1, 100)]));
    fails('duration', () => op([cue(5, 5)]));
  }
});

test('each localized timing command preserves its range and converts seconds to milliseconds', () => {
  for (const text of ['第 2 到 3 句提前 100 毫秒', 'Lines 2–3 100 ms earlier','Lines 2 - 3 0.1s earlier']) {
    assert.deepEqual(parseMove(text, 15), { from:2, to:3, ms:-100 });
  }
  for (const text of ['全部提前半秒', 'All 0.5 s earlier', '全部提前 ５００ 毫秒']) {
    assert.deepEqual(parseMove(text, 4), { from:1, to:4, ms:-500 });
  }
  for (const text of ['全部推迟 0.2 秒', '全部延遲 0.2 秒', 'All 0.2 s later']) {
    assert.deepEqual(parseMove(text, 8), { from:1, to:8, ms:200 });
  }
  assert.deepEqual(parseMove('第 8 句延后 0.125 秒', 15), { from:8, to:8, ms:125 });
  for (const text of ['Lines 2–3100 ms earlier', 'half', '3', '全部提前 0.2 毫秒', '提前1秒并导出']) {
    assert.throws(() => parseMove(text,10), /invalid/);
  }
});
