# CueShift 2.0 · 本地工作台 · 本機工作台 · Local studio

## 简体中文

在仓库根目录使用 Node.js 22 或更高版本，不必安装 npm 依赖。将下面的文件名换成本地文件路径。每条指令单独加引号，按顺序执行。所有目标都应是新文件，目录须已存在。

```sh
node studio.mjs MUYAN-Special-Event.mp4 --lang zh \
  "/lock S2" "/select S1 8" "/in +6f" "/preview -3s +5s" \
  -o revised.srt --project edit.cueshift.json --report audit.json \
  --timeline desk.svg --preview clip.mp4
```

用 MUYAN 的 24 fps 双语母片运行，繁体中文轨第 8 句的入点由 43.790 秒推迟至 44.040 秒，出点仍为 48.210 秒。英文轨锁定。橙色竖线是播放头，停在调整前选择该句时的 43.790 秒，因此预览窗口为 40.790 至 48.790 秒。第 8 句会出现一条预期的双轨时间差提示。

- MP4、MOV 和 M4V 仅支持可直接读取的非分片 MP4 样本表和内嵌文字字幕。已烧录的文字在画面上，无法单独调时。纯字幕文件、工程、导出和常规检查无需 FFmpeg。
- 影片时间轴、短片和可选的全片切点检测使用本地 FFmpeg。时间轴含真实画面抽帧、第一条音轨的单声道峰值、字幕块和标记。短片只叠加当前轨道，最长 60 秒。请安装支持 libass、libx264、AAC 的 FFmpeg 及所需语言的字体。
- 加上 `--cuts` 扫描全片，检查字幕是否跨越候选切点。闪白和快速运动可能误报，渐变可能被漏过。请人工回看。常规检查不会判断说话人口型，也不会自动修改字幕。
- 工程保存原始字幕、修改稿、选区、轨道锁定和标记。它不含视频、声音、逐步撤销历史或媒体路径。将工程和原片一起拖入工作台可继续编辑。检查文件、图表和预览可能含有私人台词或画面，分享前请核对。

## 繁體中文

請在儲存庫根目錄用 Node.js 22 或以上版本執行，毋須安裝 npm 套件。逐條指令加上引號，輸出路徑要使用新檔名。下例從現有專案繼續，明確指定本機原片，鎖定第二軌，只調整第一軌第八句的入點。

```sh
node studio.mjs edit.cueshift.json --video MUYAN-Special-Event.mp4 \
  --lang hk "/鎖定 S2" "/選取 S1 8" "/入點 -2f" \
  --window 00:38..00:49 --timeline review.svg --preview review.mp4 -o review.vtt
```

可單獨打開 UTF-8 SRT、WebVTT，亦可從非分段 MP4 檔讀取內嵌文字字幕。已燒錄在畫面上的文字無法拆出。調時、檢查及匯出字幕不需要 FFmpeg。影片時間軸、最長 60 秒的預覽及可選的全片切點分析需要本機 FFmpeg、libass、libx264、AAC 和合適字型。波形來自第一條音軌，預覽短片會疊加所選字幕。切點只是提示，請逐一核對。

專案包含原稿、修改稿、選區、標記和鎖定狀態。影片、音訊、檔案路徑及逐步復原記錄不會寫入專案。請保留原片，分享專案、圖表或報告前請核對所含台詞和畫面。

## English

Run with Node.js 22+ from the repository root. Use one quoted command per argument. The input is one local subtitle file, movie or saved project. New files only. Use a fresh path for each output.

```sh
node studio.mjs examples/ferry.srt --fps 24 --lang en \
  "/select 2-3" "/shift -3f" "/audit" --timeline ferry.svg -o timed.vtt

node studio.mjs MUYAN-Special-Event.mp4 --lang en \
  "/select S2 8" "/in +6f" "/preview -3s +5s" \
  --cuts --report findings.json --project subtitles.cueshift.json \
  --timeline timeline.svg --preview excerpt.mp4
```

The report is printed as JSON. A final `/export srt` or `/export vtt` without `-o` prints the active subtitles instead. Keep `--report` to save diagnostics separately. The JSON keys remain stable across languages. All timestamps in reports and projects use milliseconds. Subtitle numbers start at 1, frame numbers at 0.

| Option | Meaning |
| --- | --- |
| `--track FILE` | Append another UTF-8 SRT or VTT and select it. Repeat as needed. |
| `--video FILE` | Attach local media to a saved project or external subtitle input. No automatic relinking. |
| `--fps 24` | Give a subtitle-only project a known frame rate. Fractions such as 24000/1001 are allowed. Frame edits require verified constant frame spacing when a movie is attached. |
| `--lang zh`, `--lang hk`, `--lang en` | Localize timeline labels and command help. |
| `--window 00:38..00:49` | Override the last `/preview` window. Otherwise a timeline covers the full project and a clip runs from 3 seconds before to 5 seconds after the playhead. |
| `-o FILE.srt`, `-o FILE.vtt` | Export the active track. |
| `--project FILE.json` | Save a browser-compatible project including original cues, edits, selection, locks and markers. Reattach video separately. No undo stack or media links are stored. |
| `--report FILE.json` | Save the selection with original values by cue index and a full timing audit. After a split or merge, the original cue at that index can be a different line. |
| `--cuts` | Scan all video frames for candidate visual cuts and include possible crossings in the report. This step can take longer than a minute. |
| `--timeline FILE.svg` | Export a self-contained timeline with actual thumbnails and a mono peak display of the first audio track if media is present. Without media it shows cues and markers only. |
| `--preview FILE.mp4` | Render a local, captioned H.264 clip of up to 60 seconds using the selected subtitle track and first audio stream if present. |

Reading ordinary MP4, MOV and M4V sample tables, editing, auditing timing and exporting text need no external tools. Embedded tracks must be readable timed text. Burned-in lettering is part of the picture. Timed text is converted to editable text and timing, without original layout controls. Media rendering and `--cuts` need a local FFmpeg installation with libass, libx264, AAC and suitable fonts. Cut detection uses picture differences, so flashes can be flagged and dissolves missed. The browser and CLI use different scoring methods. Review candidates before acting.

All inputs are local. The tool never executes project text or contacts a transcription service. Review files before sharing, since reports and projects contain subtitles and SVGs may include pictures.

### Reproduce the film test

```sh
CUESHIFT_FILM="$PWD/MUYAN-Special-Event.mp4" \
CUESHIFT_STUDIO_FILM="$PWD/MUYAN-Special-Event.mp4" \
node --test test/media.test.mjs test/session-film.test.mjs test/studio.test.mjs
```

The optional clip test needs FFmpeg and ffprobe. Use the 6:20, 24 fps, 1080p master with both embedded tracks. It checks all 9,120 frame positions, eight chapter markers, 92 cues per track, an independent frame-level edit, unchanged locked subtitles, a visual timeline, and the length and frame count of a rendered excerpt.
