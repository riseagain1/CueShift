# CueShift 2.0 · 指令表 · 指令表（繁中） · Commands

[简体中文](../README.md) · [繁體中文](../README.hk.md) · [English](../README.en.md)

把指令发到已打开对轴的 AI 对话里。每行执行一条。字幕、标记从 1 开始编号，帧从 0 开始。先选择字幕，再调入点或出点。
在已開啟對軸的 AI 對話中傳送指令。每行執行一項。字幕和標記由 1 開始編號，影格由 0 開始。先選字幕，再調整入點或出點。
Send one command at a time in your CueShift chat. Cues and markers start at 1. Frames start at 0. Select the cues before trimming.

## 本机时间轴 · 本機時間軸 · Local timeline

| 指令 | 简体中文 | 繁體中文 | English |
| --- | --- | --- | --- |
| `/timeline` | 全片 | 全片 | Fit the whole film |
| `/zoom 43` | 放大 43 秒附近 | 放大 43 秒附近 | Zoom in around 43s |
| `/frames` | 逐帧查看相邻画面 | 逐格檢視相鄰畫面 | Inspect adjacent frames |
| `/help` | 点指令填入输入框 | 按指令填入輸入框 | Pick a command to edit |

## 调整第八句 · 調整第八句 · Trim cue 8

| 简体中文 | 繁體中文 | English |
| --- | --- | --- |
| 第八句晚出现六帧 | 第 8 句入點延後六格 | Cue 8 start 6 frames later |
| 再提前两帧 | 再提前兩格 | Another 2 frames earlier |
| 第 2 到 3 句提前 100 毫秒 | 第 2 至 3 句提前 100 毫秒 | Lines 2–3 100 ms earlier |
| 把所有字幕提前半秒 | 全部提前半秒 | All 500 ms earlier |

下面五条指令可在 24 fps 的发布片里逐条试用。第 8 句入点从 43.790 秒移至 44.040 秒，出点和英文轨保持原样。
以下五個指令可在每秒 24 格的發佈片中逐一試用。第 8 句入點由 43.790 秒移至 44.040 秒，出點及英文軌維持原樣。
Try these commands in the 24 fps release film. Cue 8 starts at 44.040 s instead of 43.790 s. The end and English track stay in place.

```text
/lock S2
/select S1 8
/in +6f
/preview -3s +5s
/undo
```

## 时间轴 · 時間軸 · Timeline

| Command | 简体中文 | 繁體中文 | English |
| --- | --- | --- | --- |
| `/goto 00:43.500` | 前往 43.5 秒 | 前往 43.5 秒 | Jump to 43.5 seconds |
| `/frame 1044` | 定位第 1044 号帧 | 定位第 1044 號影格 | Jump to frame 1044 |
| `/step -1f` | 后退一帧 | 後退一格 | Step back one frame |
| `/track S2` | 切轨并保留播放位置 | 轉軌並保持播放位置 | Switch tracks at the current position |
| `/select S1 7-12` | 选中第一轨第 7 至 12 句 | 選取第一軌第 7 至 12 句 | Select cues 7 through 12 on S1 |
| `/select 8` | 选中当前轨第 8 句 | 選取本軌第 8 句 | Select cue 8 on this track |
| `/select all` | 选中当前整轨 | 選取本軌全部字幕 | Select the entire active track |
| `/lock S2` / `/unlock S2` | 锁定或解锁第二轨 | 鎖定或解鎖第二軌 | Lock or unlock the second track |
| `/mark 00:43.625 Intro` | 在指定位置加标记 | 在指定位置加入標記 | Place a named marker |
| `/mark Intro` | 标记当前位置 | 標記目前位置 | Mark the playhead |
| `/goto @1` | 跳到第一个标记 | 跳到第一個標記 | Jump to the earliest marker |
| `/unmark 1` | 按时间顺序删除第一个标记 | 按時間順序刪除第一個標記 | Remove the earliest marker |
| `/preview -3s +5s` | 预览播放头前 3 秒到后 5 秒 | 預覽播放頭前 3 秒至後 5 秒 | Preview from 3 s before to 5 s after the playhead |
| `/compare` | 对比原稿 | 比較原稿 | Compare with the original |
| `/audit` | 查看待复核项 | 查看待複核項目 | Review timing warnings |

## 精细编辑 · 精細編輯 · Precision edits

| Command | 简体中文 | 繁體中文 | English |
| --- | --- | --- | --- |
| `/shift -120ms` | 选区提前 120 毫秒 | 選區提前 120 毫秒 | Shift the selected cues 120 ms earlier |
| `/in +6f` | 只延后入点六帧 | 只延後入點六格 | Delay starts by six frames |
| `/out -2f` | 只提前出点两帧 | 只提前出點兩格 | End two frames earlier |
| `/in 00:43.500` | 设定单句入点 | 設定單句入點 | Set one cue’s start time |
| `/out here` | 单句出点贴齐播放头 | 單句出點貼齊播放頭 | Set one cue’s end at the playhead |
| `/in @1+2f` | 入点设在首个标记后两帧 | 入點設於首個標記後兩格 | Start two frames after marker 1 |
| `/add 00:01 00:03 Hello` | 新建一句字幕 | 新增一句字幕 | Insert a cue |
| `/text Hello` | 替换单句文字 | 更換單句文字 | Replace a single cue’s text |
| `/split 00:45.200` | 在指定位置拆分，保留两份文字待编辑 | 指定位置分割，兩段保留原文供編輯 | Split one cue, keeping the text on both sides for revision |
| `/merge 8-9` | 合并两句，连续重复文字仅保留一份 | 合併兩句，相鄰重複文字只保留一份 | Merge the range and collapse consecutive duplicate text |
| `/delete` | 删除选区字幕 | 刪除選區字幕 | Delete selected cues |
| `/sync S2` | 将选区时间写入等长的第二轨，保留文字 | 將選區時間寫入句數相同的第二軌，保留文字 | Copy selected timings by cue number to an equal-count track, preserving its text |
| `/calibrate 00:02.100 06:15.000` | 按首尾两句的新入点校正全轨 | 依首尾兩句的新入點校正全軌 | Fit the whole track to new first and last cue **start** times |
| `/undo` / `/redo` | 撤销或重做 | 復原或重做 | Undo or redo |
| `/reset` | 恢复当前轨原稿 | 還原目前字幕軌 | Restore this track’s original cues |
| `/export srt` / `/export vtt` | 导出当前字幕轨 | 匯出目前字幕軌 | Export the active subtitle track |

## 边界 · 限制 · Limits

**简体中文**　本机工具支持固定句式。按帧操作需要已知的固定帧率，其他素材请用毫秒。常用时间写法包括 `43.5`、`00:43.500`、`00:00:43,500` 和 `#1044`。时间码和导出精确到毫秒，逐帧微调保留舍入余量。重叠会提示，越界或时长非正会取消整次编辑。请先确认两轨逐句对应，再同步。保存工程保留原稿、当前字幕、标记、锁和位置，不包含视频和撤销历史。字幕内容会随工程保存。

**繁體中文**　本機工具支援指定句式。逐格操作須已知固定影格率，其他素材請用毫秒。時間碼及匯出精確至毫秒，逐格微調保留捨入餘量。遇到重疊會提示，時間超出範圍或時長不大於零會取消整項編輯。同步前請確認兩軌字幕逐句對應。儲存工程會保留原稿、目前字幕、標記、鎖及位置，並不包含影片或復原記錄。工程包含字幕內容。

**English**　The local editor recognises a fixed set of phrases. Use milliseconds unless a constant frame rate is known. Enter `43.5`, `00:43.500`, `00:00:43,500`, or `#1044` for a frame. Exports use integer milliseconds. Frame nudges retain the rounding remainder. Overlaps are reported. Invalid intervals or out-of-bounds changes cancel the whole edit. Check cue correspondence before syncing tracks. A project contains the original and edited subtitle text, markers, locks and playhead. It excludes the media file and undo history.

### JavaScript

```js
import { readFileSync } from 'node:fs';
import { parseSrt } from './src/cue-engine.mjs';
import { createSession } from './src/cue-session.mjs';

const cues = parseSrt(readFileSync('examples/ferry.srt', 'utf8'));
const session = createSession({ tracks: [{ name: 'Ferry', cues }], fps: 24 });
session.run('/select 2-3');
session.run('/shift -2f');
const snapshot = JSON.stringify(session.snapshot());
const restored = createSession(JSON.parse(snapshot));
console.log(restored.run('/export srt').content);
```

Read `session.active` as a zero-based track index and `session.selection` as an inclusive one-based cue range. Pass integer milliseconds to `session.editCue({start,end,text})` for one undoable edit. Use `session.addTrack({name,cues})` to import another subtitle track. Treat returned tracks and cues as read-only. `/preview` returns a time range for the player. `/compare` requests a view change. `/export` returns text in `content`.

`session.audit()` checks overlaps, reversed cue order, media bounds, durations below 700 ms, estimated speed above 20 weighted characters per second, and unequal endpoints between matching cue numbers on equal-count tracks. Han, kana and Hangul characters count twice. `session.setCuts(times)` supplies candidate transitions in milliseconds. Only transitions strictly inside a cue trigger warnings. These checks cannot establish speech alignment.

### Reproduce the film check

Use the 6 min 20 s master with two embedded text tracks. The test walks 9,120 frame positions, runs all three sets of localized examples, checks locking and synchronization, reopens a saved project, and reimports both subtitle formats. The source file stays unmodified.

```sh
CUESHIFT_FILM=/path/to/MUYAN-Special-Event.mp4 node --test test/session-film.test.mjs
```
