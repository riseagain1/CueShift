# CueShift

**[Save the CueShift card](https://raw.githubusercontent.com/riseagain1/CueShift/main/cards/cueshift.png) · [Try in your browser](https://muyanlabs.com/en/products/muyan/#cueshift) · [中文](README.md)**

By the time the caption says “Run!”, the actors are already off screen.

Give CueShift an SRT file and tell it how late the captions are. If they get further out of sync as the film plays, mark when the first and last lines should start. CueShift retimes everything in between.

## In your AI

<a href="https://raw.githubusercontent.com/riseagain1/CueShift/main/cards/cueshift.png"><img src="cards/cueshift.png" alt="CueShift launch card with a ferry and one QR code for MUYAN" width="240" height="300"></a>

1. Send [this original PNG](https://raw.githubusercontent.com/riseagain1/CueShift/main/cards/cueshift.png) to an AI that can read QR codes and follow web links. [MUYAN](https://muyanlabs.com/en/products/muyan/) opens CueShift directly. If you see the menu, send **`/CueShift`** or **`/对轴`**.
2. When CueShift asks for subtitles, attach a UTF-8 SRT file or paste the text. Try [four lines from the last ferry](examples/ferry.srt).
3. Say “Move every line half a second earlier.” The first cue should now start at `00:00:00,700` instead of `00:00:01,200`. Check the result and ask for an SRT export.

| What you hear | What to say |
| --- | --- |
| Two captions appear too early | Move lines 2–3 200 ms later. |
| Timing drifts over the film | Set the first and last starts to 00:00:00.700 and 00:00:06.640. |
| You want to check a change | Show lines 2–3. |
| You want to go back a step | Undo. |
| You need a browser track | Export VTT. |

Already in MUYAN? Send `/CueShift`. Use `/muyan` for the menu and `/继续体验` to resume in this chat. If your AI cannot load the full rules, use the [browser editor](https://muyanlabs.com/en/products/muyan/#cueshift) or the command line below.

**Private footage?** The AI you choose receives any subtitles you send it. You can keep the captions on your device using the browser editor or the offline CLI. You never need to upload the video.

## Check the timing locally

[![CueShift · The first subtitle moves from 1.200 s to 0.700 s](docs/timing.svg)](https://muyanlabs.com/en/products/muyan/#cueshift)

Run these from the repository root with Node.js 22 or later. There are no third-party dependencies.

```sh
node cli.mjs examples/ferry.srt "All 500 ms earlier" --preview
node cli.mjs examples/ferry.srt "Lines 2-3 200 ms later" -o cut.srt
node cli.mjs examples/ferry.srt "sync 00:00:00.700 00:00:06.640" -o synced.vtt
node --test
```

Each command reads the original file. The last edit uses the **starts** of the first and final cues. Compare the [input](examples/ferry.srt) and [expected output](examples/ferry.synced.vtt) to see the two middle captions move by different amounts. The CLI refuses to overwrite existing files.

| Where to run it | What to expect |
| --- | --- |
| MUYAN | The AI interprets the [app rules](releases/1.0.0/cueshift.yan.json) and your request in natural language. Attachments, arithmetic, long uploads and chat history depend on the AI. |
| [Browser](https://muyanlabs.com/en/products/muyan/#cueshift) | Local editor with supported command patterns, drift controls, preview, undo and export. Input up to 2 MiB. |
| [CLI](cli.mjs) and [JavaScript module](src/cue-engine.mjs) | Fixed patterns and integer timing for repeatable edits on your device. |

## Development

The [CueShift card](cards/cueshift.png) has one QR code. It points to `https://raw.githubusercontent.com/riseagain1/MUYAN/main/start.json#/CueShift`. The PNG also carries a short request in its `MUYAN_LAUNCH` field. MUYAN loads the [CueShift 1.0.0 rules](releases/1.0.0/cueshift.yan.json) online. The card contains no rules, subtitles or chat history.

[API and formats](docs/engine.md) · [MUYAN entry](https://github.com/riseagain1/MUYAN/blob/main/docs/entry.md) · [App format](https://github.com/riseagain1/MUYAN/blob/main/docs/yan-0.1.md)

CueShift is a MUYAN app by [Muyan Labs](https://muyanlabs.com/). The implementation, tests, examples and development documentation are [MIT licensed](LICENSE). Previously released app files retain their original terms. No rights to branding, trademarks or card artwork are granted.
