#!/usr/bin/env node
import { readFileSync, writeFileSync } from 'node:fs';
import { extname } from 'node:path';
import { parseArgs } from 'node:util';
import {
  parseSrt, parseTime, formatTime, parseMove, shift, drift, analyze, exportSrt, exportVtt
} from './src/cue-engine.mjs';

const help = `CueShift  /  对轴
  node cli.mjs INPUT.srt [EDIT ...] [-o NEW_FILE] [-f srt|vtt] [--preview]

  "全部提前 500 毫秒"             "All 500 ms earlier"
  "第 2 到 3 句推迟 0.2 秒"      "Lines 2-3 0.2 s later"
  "校准 00:00:00,700 00:00:06,640"  "sync 00:00:00.700 00:00:06.640"

Read UTF-8 SRT from a path or - for stdin. Edits run left to right.
Sync targets the first and last cue starts. Show diagnostics on stderr.
Write to stdout (default SRT) or create a new .srt or .vtt file.
Use --preview to check timing without writing subtitles.`;

const messages = {
  format: 'Check the SRT blocks and HH:MM:SS,mmm timecodes.',
  invalid: 'Unknown edit. See --help for supported commands.',
  range: 'Choose an inclusive cue range in file order, starting at 1.',
  bounds: 'The edit would take a timestamp outside 00:00:00,000–99:59:59,999.',
  duration: 'Every cue must end after it starts.',
  anchors: 'Sync needs at least two cues and increasing start anchors.',
};

function edit(cues, command) {
  const sync = /^(?:sync|校准|校準)\s+(\S+)\s+(\S+)$/iu.exec(command.trim());
  if (sync) return drift(cues, parseTime(sync[1]), parseTime(sync[2]));
  const { ms, from, to } = parseMove(command, cues.length);
  return shift(cues, ms, from, to);
}

function main() {
  const { values, positionals } = parseArgs({
    options: {
      output: { type: 'string', short: 'o' },
      format: { type: 'string', short: 'f' },
      preview: { type: 'boolean' },
      help: { type: 'boolean', short: 'h' },
    },
    allowPositionals: true
  });
  if (values.help) return console.log(help);

  const [input, ...commands] = positionals;
  if (!input) throw Error(help);
  if (values.preview && values.output !== undefined) throw Error('Choose --preview or --output.');
  const ext = values.output === undefined ? undefined : extname(values.output).slice(1).toLowerCase();
  const format = values.format ?? ext ?? 'srt';
  if (!['srt', 'vtt'].includes(format) || (ext !== undefined && ext !== format)) {
    throw Error('Use srt or vtt and match the output file extension.');
  }

  const bytes = readFileSync(input === '-' ? 0 : input);
  const original = parseSrt(new TextDecoder('utf-8', { fatal: true }).decode(bytes));
  const revised = commands.reduce(edit, original);
  const { overlaps } = analyze(revised);
  const changed = revised.flatMap(({ start, end }, i) =>
    start === original[i].start && end === original[i].end ? [] : [i]);
  const stamp = cue => formatTime(cue.start) + ' – ' + formatTime(cue.end);
  const summary = [`${revised.length} cues · ${changed.length} changed · ${overlaps} overlapping`];
  for (const i of new Set(changed.length ? [changed[0], changed.at(-1)] : [])) {
    summary.push(`#${i + 1}  ${stamp(original[i])} → ${stamp(revised[i])}`);
  }
  if (!values.preview) {
    const result = format === 'vtt' ? exportVtt(revised) : exportSrt(revised);
    if (values.output === undefined) process.stdout.write(result);
    else writeFileSync(values.output, result, { flag: 'wx' });
  }
  console.error(summary.join('\n'));
}

try {
  main();
} catch (err) {
  const detail = err.code === 'EEXIST' ? 'Output already exists. Pick a new filename.'
    : err.code === 'ERR_ENCODING_INVALID_ENCODED_DATA' ? 'Input must be valid UTF-8.'
    : messages[err.message] ?? err.message;
  console.error('CueShift:', detail);
  process.exitCode = 1;
}
