# CueShift 2.1.0

**[Save the English launch card](https://raw.githubusercontent.com/riseagain1/CueShift/main/cards/cueshift-07-en.png) · [See the demo](https://muyanlabs.com/en/products/muyan/#cueshift) · [简体中文](README.md) · [繁體中文](README.hk.md)**

CueShift is a MUYAN subtitle workbench. Send the launch card to your AI, then inspect the timeline, adjust captions and export subtitles in the same chat. The website hosts the demo and card.

In an online chat, CueShift can check at the next interaction after 72 hours, or after 50 user messages without a reliable clock. After a completed edit, reply “Update now”, “Remind me later” or “Skip this version”. You can turn off update reminders or send /CheckCueShift. No captions or video are sent. Offline bundles stay offline. [v2.0.1](releases/2.0.1/cueshift-en.yan.json)

## Open CueShift in your AI

<a href="https://raw.githubusercontent.com/riseagain1/CueShift/main/cards/cueshift-07-en.png"><img src="cards/cueshift-07-en.png" alt="CueShift launch card with a ferry and one QR code for MUYAN" width="312" height="450"></a>

1. Save the full-size 07 card above and send it to an AI that can scan QR codes and open public links. If MUYAN shows its menu, send `/CueShift`.
2. In the same chat, attach a video with any separate subtitles, or just send an SRT or VTT file. To practise, paste the [Last ferry sample](examples/ferry.srt) and ask “Move cues 2 and 3 earlier by 100 ms. Show me the old and new times.” Cue 2 should move from 3.000 s to 2.900 s.
3. Check the timing with `/audit`, undo with `/undo`, or export the active track with `/export srt` or `/export vtt`. Use `/MUYAN` for the menu and `/Resume` to return to your edit.

Your AI’s tools determine whether it can inspect video, display frames and waveforms, render previews or return attachments. In a text-only chat, use a table of nearby cues and timings. Burned-in captions require a separate subtitle file. Your chosen AI service processes chat attachments.

### If the card does not open

If your AI only describes the picture or can’t scan the code, [choose CueShift on the website](https://muyanlabs.com/en/products/muyan/#launcher). Expand the text option for that card and select **Copy instructions**. You can also send both lines below in one message.

```text
Read the MUYAN file below and open /CueShift. Ask me in English for a video or subtitles. Tell me if you cannot read the full file or inspect video.
https://raw.githubusercontent.com/riseagain1/MUYAN/main/en/cue.json
```

If your AI can read attachments but can’t open links, download the [English offline bundle](https://raw.githubusercontent.com/riseagain1/MUYAN/main/en/travel.json) and send it with `/CueShift`.

## A six-frame edit at 43 seconds

The MUYAN launch film master runs for 6 minutes 20 seconds at 24 fps, with 9,120 frames, 8 chapters and two subtitle tracks of 92 cues each. S1 is Traditional Chinese and S2 is English.

After loading a two-track video like this, ask “Zoom in around 43 seconds. Start cue 8 six frames later. Keep the end time and the English track unchanged.” Or send these commands one at a time to lock English, trim the first track, preview and review the change, then undo it.

```
/lock S2
/select S1 8
/in +6f
/preview -3s +5s
/audit
/undo
```

The start moves from `00:43.790` to `00:44.040`. The end stays at `00:48.210`. Expect one timing difference on cue 8 because the English track stayed in place. You can compare both versions before running the last line.

## Run the developer tools locally

From the repository root, run Node.js 22 or newer. No third-party npm packages are needed.

```sh
node serve.mjs
```

Open the [local timeline](http://127.0.0.1:4173/web/?lang=en). The server listens on loopback only. If the port is busy, use `node serve.mjs 0` to pick a free port. “View CueShift demo” opens the product page. To process files directly, run the following in another terminal.

```sh
node studio.mjs examples/ferry.srt --lang en --fps 24 "/select 2-3" "/shift -3f" -o ferry-timed.vtt
node cli.mjs examples/ferry.srt "All 500 ms earlier" --preview
node --test
```

The [local studio](docs/studio.md) supports multi-track projects, batch commands and timing reports. With FFmpeg installed, it also renders an SVG timeline with thumbnails and waveform or a preview of up to 60 seconds with the active track burned in. The CLI writes new files only. The original SRT workflow remains available through `cli.mjs`.

To resume an existing `.cueshift.json` project, open it with the original video in the local timeline. A project contains all original and edited subtitle text, markers, track locks and the playhead position. Keep the media separately. Undo history is excluded.

### Local formats and precision

- CueShift reads `tx3g` and `text` subtitles in non-fragmented MP4, MOV and M4V files, plus UTF-8 SRT and WebVTT up to 2 MiB each. Add a separate caption file if the text is burned into the image or you have dialogue alone. The browser editor has no speech recognition or OCR.
- The browser recognises [supported command patterns](docs/commands.md) locally. Frame edits require a verified constant frame rate. Use milliseconds for other footage. Playback, thumbnails and waveform depend on browser codec support. MP4 waveform analysis uses the first audio track, up to 30 minutes and 64 MiB of encoded audio.
- WebVTT export retains cue positioning settings but drops style sheets and comments. Browser preview distinguishes top (`line:0`) and bottom placement only.

## Development

The `cueshift` entry point retains the original timing API. Import `createSession` from `cueshift/session` and `inspectVideo` or `parseSubtitle` from `cueshift/media`. [2.0.0 app definition](releases/2.0.0/cueshift-en.yan.json) · [1.0.0 archive](releases/1.0.0/cueshift-en.yan.json). The QR code and `MUYAN_LAUNCH` field point to the same language entry. The card contains no app rules, footage or conversations.

The [06](cards/cueshift-06-en.png) and [05](cards/cueshift-en.png) editions still open the same English version of CueShift.

The [original card](https://raw.githubusercontent.com/riseagain1/CueShift/main/cards/cueshift.png) keeps its legacy route `https://raw.githubusercontent.com/riseagain1/MUYAN/main/start.json#/CueShift`.

[API and formats](docs/engine.md) · [MUYAN entry](https://github.com/riseagain1/MUYAN/blob/main/docs/entry.md) · [App format](https://github.com/riseagain1/MUYAN/blob/main/docs/yan-0.1.md)

CueShift is a MUYAN app by [Muyan Labs](https://muyanlabs.com/). The implementation, tests, examples and development documentation are [MIT licensed](LICENSE). Previously released app files retain their original terms. No rights to branding, trademarks or card artwork are granted.

## CueShift v2.1.0 · Build 2.0.2

Show the short release label normally, the full public version on check and Build only in details. Keep version for build order, consent, pins and save identity. Same-label maintenance is manual only. Route isolated /check-update and /confirm-upgrade separately. Never interrupt play or work.
