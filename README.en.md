# CueShift 2.0

**[Open the timeline](https://muyanlabs.com/cueshift/?lang=en) · [Try the full MUYAN film](https://muyanlabs.com/cueshift/?lang=en&demo=film) · [Save the English card](https://raw.githubusercontent.com/riseagain1/CueShift/main/cards/cueshift-07-en.png) · [简体中文](README.md) · [繁體中文](README.hk.md)**

Drop a video into CueShift to see its picture, sound and editable subtitle tracks on one timeline. Click a cue to replay that moment, drag either edge to trim it, or type “Cue 8 start 6 frames later.” The source video stays intact.

## A six-frame edit at 43 seconds

Open the full release film above. It runs for 6 minutes 20 seconds at 24 fps, with 9,120 frames, 8 chapters and two subtitle tracks of 92 cues each. S1 is Traditional Chinese and S2 is English. The online demo loads a video and two separate subtitle files. The original MP4 master carries both tracks inside the file.

Enter one line at a time. Lock English, select cue 8 on S1 and delay just its start. Play from three seconds before the playhead to five seconds after, review the timing report, then undo the trim.

```
/lock S2
/select S1 8
/in +6f
/preview -3s +5s
/audit
/undo
```

The start moves from `00:43.790` to `00:44.040`. The end stays at `00:48.210`. Expect one timing difference on cue 8 because the English track stayed in place. You can compare both versions before running the last line.

## Edit your own material

1. Pick one video and any related SRT or VTT files together. Subtitles alone work too. [Last ferry](examples/ferry.srt) has four lines to practise on. The editor processes local media in your browser without uploading it. The online demo downloads public files.
2. Click a cue or type `/goto 00:43.500` to seek. Place a marker with `/mark Intro`, select a range with `/select 7-12` or move the selection earlier with `/shift -120ms`. Cue and marker numbers start at 1. Frame numbers start at 0. The [command reference](docs/commands.md) covers splitting, merging, replacing text, syncing tracks and correcting drift.
3. Compare with the original and review overlaps or cues spanning a possible cut. Cut detection uses picture changes. It can flag flashes and miss dissolves, so check the footage before adjusting timing.
4. Export the active track as SRT or VTT. To resume a multi-track edit, save a project and reopen it with the source video. It includes **all original and edited subtitle text**, markers, track locks and playhead position. Media and undo history are excluded.

### Formats and precision

- CueShift reads `tx3g` and `text` subtitles in non-fragmented MP4, MOV and M4V files, plus UTF-8 SRT and WebVTT up to 2 MiB each. Add a separate caption file if the text is burned into the image or you have dialogue alone. The browser editor has no speech recognition or OCR.
- The browser recognises [supported command patterns](docs/commands.md) locally. Frame edits require a verified constant frame rate. Use milliseconds for other footage. Playback, thumbnails and waveform depend on browser codec support. MP4 waveform analysis uses the first audio track, up to 30 minutes and 64 MiB of encoded audio.
- WebVTT export retains cue positioning settings but drops style sheets and comments. Browser preview distinguishes top (`line:0`) and bottom placement only.

## In your AI

<a href="https://raw.githubusercontent.com/riseagain1/CueShift/main/cards/cueshift-07-en.png"><img src="cards/cueshift-07-en.png" alt="CueShift launch card with a ferry and one QR code for MUYAN" width="312" height="450"></a>

Save the full-size 07 card above and send it to an AI that can scan QR codes and open public links. Once [MUYAN](https://muyanlabs.com/en/products/muyan/#cueshift) opens CueShift, send a video and any separate subtitles, or just the subtitles. Try “Zoom in around 43 seconds.” The AI’s tools determine whether it can inspect video, show frames or render a preview. The chosen service processes your chat attachments. Use the local editor for private footage.

If you see the MUYAN menu, send `/CueShift`. Use `/MUYAN` for the menu and `/Resume` to return to this edit.

If your AI only describes the picture or can’t scan the code, [choose CueShift on the website](https://muyanlabs.com/en/products/muyan/#launcher). Expand the text option for that card and select **Copy instructions**. You can also send both lines below in one message.

```text
Read the MUYAN file below and open /CueShift. Ask me in English for a video or subtitles. Tell me if you cannot read the full file or inspect video.
https://raw.githubusercontent.com/riseagain1/MUYAN/main/en/cue.json
```

If your AI can read attachments but can’t open links, download the [English offline bundle](https://raw.githubusercontent.com/riseagain1/MUYAN/main/en/travel.json) and send it with `/CueShift`. You can also use the [browser editor](https://muyanlabs.com/cueshift/?lang=en) or the CLI below.

## Run locally

From the repository root, run Node.js 22 or newer. No third-party npm packages are needed.

```sh
node serve.mjs
```

Open the [local timeline](http://127.0.0.1:4173/web/?lang=en). The server listens on loopback only. If the port is busy, use `node serve.mjs 0` to pick a free port. The film demo opens on the public website. To process files directly, run the following in another terminal.

```sh
node studio.mjs examples/ferry.srt --lang en --fps 24 "/select 2-3" "/shift -3f" -o ferry-timed.vtt
node cli.mjs examples/ferry.srt "All 500 ms earlier" --preview
node --test
```

The [local studio](docs/studio.md) supports multi-track projects, batch commands and timing reports. With FFmpeg installed, it also renders an SVG timeline with thumbnails and waveform or a preview of up to 60 seconds with the active track burned in. The CLI writes new files only. The original SRT workflow remains available through `cli.mjs`.

## Development

The `cueshift` entry point retains the original timing API. Import `createSession` from `cueshift/session` and `inspectVideo` or `parseSubtitle` from `cueshift/media`. [2.0.0 app definition](releases/2.0.0/cueshift-en.yan.json) · [1.0.0 archive](releases/1.0.0/cueshift-en.yan.json). The QR code and `MUYAN_LAUNCH` field point to the same language entry. The card contains no app rules, footage or conversations.

The [06](cards/cueshift-06-en.png) and [05](cards/cueshift-en.png) editions still open the same English version of CueShift.

The [original card](https://raw.githubusercontent.com/riseagain1/CueShift/main/cards/cueshift.png) keeps its legacy route `https://raw.githubusercontent.com/riseagain1/MUYAN/main/start.json#/CueShift`.

[API and formats](docs/engine.md) · [MUYAN entry](https://github.com/riseagain1/MUYAN/blob/main/docs/entry.md) · [App format](https://github.com/riseagain1/MUYAN/blob/main/docs/yan-0.1.md)

CueShift is a MUYAN app by [Muyan Labs](https://muyanlabs.com/). The implementation, tests, examples and development documentation are [MIT licensed](LICENSE). Previously released app files retain their original terms. No rights to branding, trademarks or card artwork are granted.
