# CueShift

**[Save the English card](https://raw.githubusercontent.com/riseagain1/CueShift/main/cards/cueshift-07-en.png) · [Try in your browser](https://muyanlabs.com/en/products/muyan/#cueshift) · [简体中文](README.md) · [繁體中文](README.hk.md)**

By the time the caption says “Run!”, the actors are already off screen.

Give CueShift an SRT file and tell it how late the captions are. If they get further out of sync as the film plays, mark when the first and last lines should start. CueShift retimes everything in between.

## In your AI

<a href="https://raw.githubusercontent.com/riseagain1/CueShift/main/cards/cueshift-07-en.png"><img src="cards/cueshift-07-en.png" alt="CueShift launch card with a ferry and one QR code for MUYAN" width="312" height="450"></a>

1. Send the [full-size CueShift 07 PNG](https://raw.githubusercontent.com/riseagain1/CueShift/main/cards/cueshift-07-en.png) to an AI that can read QR codes and open public links. Once [MUYAN](https://muyanlabs.com/en/products/muyan/) loads CueShift, it asks for your subtitles in English.
2. Attach a UTF-8 SRT file or paste the text. Try [four lines from the last ferry](examples/ferry.srt).
3. Say “Move every line half a second earlier.” The first cue should now start at `00:00:00,700` instead of `00:00:01,200`. Check the result and ask for an SRT export.

| What you need | What to say |
| --- | --- |
| Two captions appear too early | Move lines 2–3 200 ms later. |
| Timing drifts over the film | Set the first and last starts to 00:00:00.700 and 00:00:06.640. |
| You want to check a change | Show lines 2–3. |
| You want to go back a step | Undo. |
| You need a browser track | Export VTT. |

Use the [Simplified Chinese](README.md) or [Traditional Chinese](README.hk.md) card to change the conversation language. Try the same bilingual sample with any card. The English and Chinese dialogue stays intact when the timing changes.

If you see the MUYAN menu, send `/CueShift`. Use `/MUYAN` for the menu and `/Resume` to return to this edit.

If your AI only describes the picture or can’t scan the code, [choose CueShift on the website](https://muyanlabs.com/en/products/muyan/#launcher). Expand the text option for that card and select **Copy instructions**. You can also send both lines below in one message.

```text
Read the MUYAN file below and open /CueShift. Ask me in English for an SRT file or the subtitle text. Tell me if you can’t read the complete file.
https://raw.githubusercontent.com/riseagain1/MUYAN/main/en/cue.json
```

If your AI can read attachments but can’t open links, download the [English offline bundle](https://raw.githubusercontent.com/riseagain1/MUYAN/main/en/travel.json) and send it with `/CueShift`. You can also use the [browser editor](https://muyanlabs.com/en/products/muyan/#cueshift) or the CLI below.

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
| MUYAN | The AI interprets the [app rules](releases/1.0.0/cueshift-en.yan.json) and your request in natural language. Attachments, arithmetic, long uploads and chat history depend on the AI. |
| [Browser](https://muyanlabs.com/en/products/muyan/#cueshift) | Local editor with supported command patterns, drift controls, preview, undo and export. Input up to 2 MiB. |
| [CLI](cli.mjs) and [JavaScript module](src/cue-engine.mjs) | Fixed patterns and integer timing for repeatable edits on your device. |

## Development

The single QR code on the [English card](cards/cueshift-07-en.png) points to `https://raw.githubusercontent.com/riseagain1/MUYAN/main/en/cue.json`. The PNG’s `MUYAN_LAUNCH` field contains only a short request with the same URL. MUYAN loads the [English CueShift 1.0.0 rules](releases/1.0.0/cueshift-en.yan.json) online. The card contains no rules, subtitles or chat history.

The [06](cards/cueshift-06-en.png) and [05](cards/cueshift-en.png) editions still open the same English version of CueShift.

The [original card](https://raw.githubusercontent.com/riseagain1/CueShift/main/cards/cueshift.png) keeps its legacy route `https://raw.githubusercontent.com/riseagain1/MUYAN/main/start.json#/CueShift`.

[API and formats](docs/engine.md) · [MUYAN entry](https://github.com/riseagain1/MUYAN/blob/main/docs/entry.md) · [App format](https://github.com/riseagain1/MUYAN/blob/main/docs/yan-0.1.md)

CueShift is a MUYAN app by [Muyan Labs](https://muyanlabs.com/). The implementation, tests, examples and development documentation are [MIT licensed](LICENSE). Previously released app files retain their original terms. No rights to branding, trademarks or card artwork are granted.
