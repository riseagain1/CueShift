# CueShift · Developer notes

[简体中文](../README.md) · [繁體中文](../README.hk.md) · [English](../README.en.md) · [SRT sample](../examples/ferry.srt) · [Expected VTT](../examples/ferry.synced.vtt)

## What opens in MUYAN

Send the CueShift launch card to your AI to open the workbench. The card selects the matching 2.0.0 instructions in [Simplified Chinese](../releases/2.0.0/cueshift.yan.json), [Traditional Chinese](../releases/2.0.0/cueshift-hk.yan.json) or [English](../releases/2.0.0/cueshift-en.yan.json). From the MUYAN menu, use `/对轴`, `/對軸` or `/CueShift`. The AI uses its own tools to inspect media, edit subtitles and export files. The launcher does not execute this repository’s JavaScript. The [website](https://muyanlabs.com/en/products/muyan/#cueshift) offers a demo and the launch card.

### Original 1.0.0 release

These details identify the [original Simplified Chinese app file](../releases/1.0.0/cueshift.yan.json).

| Property | Value |
| --- | --- |
| Format | `muyan.yan/0.1` |
| Version | `1.0.0` |
| Required capability | Text |
| Encoding | UTF-8, 2,584 bytes |
| SHA-256 | `23ec385bb9edd4d2f9332b99e19bea152f3595acc627cf7124b4a61f54e32b3c` |

The file matches the [first MUYAN release of CueShift](https://github.com/riseagain1/MUYAN/blob/9ab59051704df416909cdeced25ebc621e65c7b2/releases/0.5.1/cueshift.yan.json). Never reformat a published file in place. Ship changes under a new version, verify the bytes, then update both the launcher route and offline bundle. Use fictional or redistributable subtitles when testing.

## JavaScript

The [timing engine](../src/cue-engine.mjs) has no DOM, AI or network dependencies. The local timeline and [studio CLI](studio.md) share the [session](../src/cue-session.mjs) and [media](../src/cue-media.mjs) modules.

Run this from the repository root with Node.js 22+.

```js
import { readFileSync } from 'node:fs';
import { parseSrt, parseMove, shift, analyze, exportVtt } from './src/cue-engine.mjs';

const track = parseSrt(readFileSync('examples/ferry.srt', 'utf8'));
const { ms, from, to } = parseMove('Lines 2-3 100 ms earlier', track.length);
const cut = shift(track, ms, from, to);
console.error(analyze(cut));
process.stdout.write(exportVtt(cut));
```

Times are integers in milliseconds. A cue has the shape `{ start, end, text }`. Edits return a new list, so callers can keep earlier lists for undo. Treat subtitle strings as data and use text nodes when rendering untrusted tracks.

| Function | Result |
| --- | --- |
| `parseSrt(text)` | Nonempty array of cues in file order |
| `parseTime(text)` / `formatTime(ms)` | Parse a comma or period fraction / emit a comma fraction |
| `parseMove(text, count)` | `{ ms, from, to }` for one movement, with negative deltas meaning earlier |
| `shift(cues, ms, from = 1, to = cues.length)` | Shift both ends of each selected cue, inclusive and one-based |
| `drift(cues, firstMs, lastMs)` | Scale every timestamp to two new absolute cue starts |
| `analyze(cues)` | `{ overlaps }` counts cues overlapping any earlier cue in file order, once per cue. Touching endpoints are fine. |
| `exportSrt(cues)` / `exportVtt(cues)` | Numbered SRT with CRLF / WebVTT with LF and escaped arrows in the text |

## Timing drift

Let `a` and `b` be the original first and last cue starts. Let `A` and `B` be their targets. Both spans must increase. Map each start and end using `A + (t − a) × (B − A) / (b − a)`. The engine uses integer intermediates and rounds once to the nearest millisecond, with half milliseconds rounding up.

The ferry sample maps 1,200 and 7,200 ms to 700 and 6,640 ms. The scale is 0.99. The last line ends at 7,828 ms because the same transformation applies beyond the second anchor. Use a fixed shift when you want durations to stay constant.

## Original SRT CLI

```sh
node cli.mjs examples/ferry.srt "All 500 ms earlier" "Lines 2-3 100 ms later" --preview
node cli.mjs examples/ferry.srt "sync 00:00:00.700 00:00:06.640" -f vtt
node cli.mjs - "全部提前半秒" -o first-cut.srt < examples/ferry.srt
```

- Quote each edit separately. Commands run left to right on the current track. With no commands the CLI can validate or convert a file.
- `sync` and `校准` are CLI commands. The module exposes the same calculation through `drift`.
- `--preview` reports the number of changes, first and last affected times and overlap count on stderr. It emits no subtitle text.
- Use `-o` to **create** a new file, or `-f srt` / `-f vtt` to choose the stdout format. Output defaults to SRT on stdout and follows the extension when saving to a file. Shell redirection to an existing file truncates it before the program runs.
- A rejected edit returns a nonzero exit status before writing the track. An overlap triggers a warning count and keeps the affected lines.

## Boundaries

`cli.mjs` accepts only UTF-8 SRT input. Optional BOM, optional numeric indices, blank lines between cues, one or more nonempty text lines per cue. Timestamps must use `HH:MM:SS,mmm` or `HH:MM:SS.mmm` within 00:00:00,000–99:59:59,999. Cue ends must be later than starts. ASS styling, frame-rate conversions and WebVTT input are outside this format.

Edits preserve file order and text. A large range shift may put cues out of chronological order. Check that starts are nondecreasing before sending WebVTT to a player. Player support for SRT markup varies.
