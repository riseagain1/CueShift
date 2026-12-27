// CueShift uses integer milliseconds. A bad cue invalidates the entire edit.
function fail(code) {
  throw new Error(code);
}

function checkTime(ms) {
  if (!Number.isInteger(ms)) fail('format');
  if (ms < 0 || ms > 359999999) fail('bounds');
}

export function parseTime(value) {
  if (typeof value !== 'string') fail('format');
  const parts = /^(\d{2}):([0-5]\d):([0-5]\d)[,.](\d{3})$/.exec(value.trim());
  if (!parts) fail('format');
  const [, h, m, s, ms] = parts.map(Number);
  return ((h * 60 + m) * 60 + s) * 1000 + ms;
}

export function formatTime(ms) {
  checkTime(ms);
  const two = n => String(Math.floor(n)).padStart(2, '0');
  return [two(ms / 3600000), two(ms / 60000 % 60), two(ms / 1000 % 60)].join(':')
    + ',' + String(ms % 1000).padStart(3, '0');
}

// WebVTT positioning lives on the timing line. Keep only recognized tokens,
// never arbitrary timing-line suffixes from an imported project.
export function normalizeCueSettings(value = '') {
  if (typeof value !== 'string' || /[\r\n]/.test(value)) fail('format');
  if (!value) return '';
  return value.split(/[ \t]+/).filter(token => {
    if (/^(?:vertical:(?:rl|lr)|align:(?:start|center|end|left|right))$/.test(token)) return true;
    const m = /^(?:line:(?:-?\d+|\d+(?:\.\d+)?%)(?:,(?:start|center|end))?|position:\d+(?:\.\d+)?%(?:,(?:line-left|center|line-right|auto))?|size:\d+(?:\.\d+)?%)$/.test(token);
    return m && (!token.includes('%') || parseFloat(token.split(':')[1]) <= 100);
  }).join(' ');
}

function interval(start, end, text, settings) {
  checkTime(start);
  checkTime(end);
  if (end <= start) fail('duration');
  const result = { start, end, text };
  if (settings !== undefined) {
    const position = normalizeCueSettings(settings);
    if (position) result.settings = position;
  }
  return result;
}

function checkCues(cues) {
  if (!Array.isArray(cues) || !cues.length) fail('format');
  for (const cue of cues) {
    if (typeof cue?.text !== 'string' || /[\x00-\x08\x0b-\x1f]/.test(cue.text)) fail('format');
    for (const line of cue.text.split('\n')) {
      // A missing separator must not turn the next timecode into subtitle text.
      if (!line.trim() || /^\s*\d+:[\d:,.]+\s*-->/.test(line)) fail('format');
    }
    interval(cue.start, cue.end, cue.text);
  }
}

export function parseSrt(source) {
  if (typeof source !== 'string') fail('format');
  const lines = source.replace(/^\uFEFF/, '').split(/\r\n?|\n/);
  const cues = [];
  for (let i = 0; i < lines.length;) {
    if (!lines[i].trim()) {
      i++;
      continue;
    }
    // Original cue numbers can be absent, duplicated or out of order.
    if (/^\d+$/.test(lines[i].trim())) i++;
    const times = lines[i++]?.split('-->');
    if (times?.length !== 2) fail('format');
    const start = parseTime(times[0]);
    const end = parseTime(times[1]);
    const first = i;
    while (i < lines.length && lines[i].trim()) i++;
    cues.push({ start, end, text: lines.slice(first, i).join('\n') });
  }
  checkCues(cues);
  return cues;
}

export function shift(cues, ms, from = 1, to = cues?.length) {
  checkCues(cues);
  if (!Number.isInteger(ms)) fail('format');
  if (!Number.isInteger(from) || !Number.isInteger(to) || from < 1 || to > cues.length || from > to) fail('range');
  return cues.map(({ start, end, text, settings }, i) => {
    const delta = i >= from - 1 && i < to ? ms : 0;
    return interval(start + delta, end + delta, text, settings);
  });
}

export function drift(cues, firstMs, lastMs) {
  checkCues(cues);
  checkTime(firstMs);
  checkTime(lastMs);
  const first = cues[0].start;
  const last = cues.at(-1).start;
  if (last <= first || lastMs <= firstMs) fail('anchors');
  // The products can exceed Number.MAX_SAFE_INTEGER. Round once at the end.
  const span = BigInt(last - first);
  const scale = BigInt(lastMs - firstMs);
  const offset = BigInt(firstMs) * span;
  const mapTime = value => {
    const n = offset + BigInt(value - first) * scale;
    if (n < 0n) fail('bounds');
    return Number((n + span / 2n) / span);
  };
  return cues.map(({ start, end, text, settings }) => interval(mapTime(start), mapTime(end), text, settings));
}

export function analyze(cues) {
  checkCues(cues);
  // Preserve file order even after a partial shift reorders the timestamps.
  // A Fenwick tree stores the greatest prior end for each prefix of start times.
  const times = [...new Set(cues.flatMap(c => [c.start, c.end]))].sort((a, b) => a - b);
  const ranks = new Map(times.map((time, i) => [time, i + 1]));
  const ends = new Uint32Array(times.length + 1);
  let overlaps = 0;
  for (const { start, end } of cues) {
    for (let i = ranks.get(end) - 1; i > 0; i -= i & -i) {
      if (ends[i] > start) {
        overlaps++;
        break;
      }
    }
    for (let i = ranks.get(start); i < ends.length; i += i & -i) {
      ends[i] = Math.max(ends[i], end);
    }
  }
  return { overlaps };
}

export function exportSrt(cues) {
  checkCues(cues);
  return cues.map(({ start, end, text }, i) =>
    [i + 1, formatTime(start) + ' --> ' + formatTime(end), text.replaceAll('\n', '\r\n')].join('\r\n')
  ).join('\r\n\r\n') + '\r\n';
}

export function exportVtt(cues) {
  checkCues(cues);
  const stamp = ms => formatTime(ms).replace(',', '.');
  return 'WEBVTT\n\n' + cues.map(({ start, end, text, settings }) => {
    const position = normalizeCueSettings(settings);
    return stamp(start) + ' --> ' + stamp(end) + (position ? ' ' + position : '') + '\n' + text.replaceAll('-->', '--&gt;');
  }).join('\n\n') + '\n';
}

// Parse only the documented command patterns. In English the space
// between the line range and the quantity is significant.
export function parseMove(command, count) {
  const words = command.trim().normalize('NFKC').toLowerCase();
  const s = words.replace(/\s+/g,'').replace(/半秒/g,'0.5秒');
  const zh = /^(?:全部|整段|全片|第?(\d+)(?:[到至\-–~](\d+))?句)?(提前|推迟|延迟|延後|延后|延遲|后移|後移|前移)(\d+(?:\.\d{1,3})?)(毫秒|秒|ms|s)$/.exec(s);
  const en = /^(?:(?:all|lines?\s*(\d+)(?:\s*[-–]\s*(\d+))?)\s+)?(\d+(?:\.\d{1,3})?)\s*(ms|s)\s*(earlier|later)$/.exec(words);
  if (!zh && !en) throw Error('invalid');
  const [, from, to] = zh || en;
  const [direction, amount, unit] = zh ? zh.slice(3) : [en[5],en[3],en[4]];
  const ms = Number(amount) * (unit==='s'||unit==='秒' ? 1000 : 1);
  if (!Number.isSafeInteger(Math.round(ms)) || Math.abs(ms-Math.round(ms))>1e-6 || ms===0) throw Error('invalid');
  return {
    ms: Math.round(ms) * (['提前','前移','earlier'].includes(direction) ? -1 : 1),
    from: from ? Number(from) : 1,
    to: from ? Number(to || from) : count
  };
}
