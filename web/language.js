// The attribute names, shortcuts and language-independent slash codes are shared.
const rows = `desk|字幕工作台|字幕工作台|SUBTITLE WORKBENCH
title|让每一句话，~落在恰好的那一帧。|讓每一句話，~落在剛好的一格。|Every line,~right on cue.
intro|打开影片，把画面、波形和字幕放在同一条时间轴上。选中一句，试试「入点晚六帧」。|開啟影片，在同一條時間軸上查看畫面、波形與字幕。選一句，試試「入點延後六格」。|Bring frames, sound and subtitles onto one timeline. Select a line and move its start six frames later.
open|打开|開啟|Open
choose|打开本地文件|開啟本機檔案|Open files
demo|试用 MUYAN 发布片|試用 MUYAN 發布片|Try the MUYAN film
private|可拖入 MP4、SRT、VTT 或工程文件。素材只在当前浏览器处理。|可拖入 MP4、SRT、VTT 或專案檔。素材只在這個瀏覽器處理。|Drop an MP4, SRT, VTT or project here. Your files stay in this browser.
demoHint|载入双语字幕和八个章节|載入雙語字幕及八個章節|Two subtitle tracks · Eight chapters
guide|操作指南|操作指南|Command guide
export|导出|匯出|Export
attach|添加素材|加入素材|Add media
noVideo|字幕模式 · 添加原片即可同步预览|字幕模式 · 加入原片即可同步預覽|Subtitles only · Add the video to preview
play|播放或暂停|播放或暫停|Play or pause
prev|上一帧|上一格|Previous frame
next|下一帧|下一格|Next frame
seek|跳到时间或帧号|跳至時間或格數|Go to time or frame
repeat|循环预览选中字幕|循環預覽所選字幕|Loop the selected cues
captions|显示当前轨字幕|顯示目前字幕軌|Show active subtitles
volume|静音|靜音|Mute
mute|切换静音|切換靜音|Toggle mute
expand|全屏画面|全螢幕畫面|Fullscreen
edit|精调|微調|Inspector
list|字幕|字幕|Cues
markers|标记|標記|Markers
audit|检查|檢查|Review
track|字幕轨|字幕軌|Track
lock|锁定或解锁此轨|鎖定或解鎖這一軌|Lock or unlock track
earlier|上一句|上一句|Previous cue
later|下一句|下一句|Next cue
in|入点|入點|In
out|出点|出點|Out
length|时长|長度|Duration
text|字幕正文|字幕文字|Subtitle text
nudge|选择微调对象|選擇微調對象|Nudge target
move|整句|整句|Both
compare|原稿|原稿|Original
edited|当前稿|目前版本|Edited
apply|应用|套用|Apply
search|搜索台词或编号|搜尋對白或編號|Find text or cue number
place|添加标记|新增標記|Add marker
detect|检测切点|偵測剪接點|Find cuts
cancel|停止检测|停止偵測|Stop scan
timeline|时间轴|時間軸|Timeline
undo|撤销|還原|Undo
redo|重做|重做|Redo
split|在播放头拆分|在播放頭分割|Split at playhead
merge|合并选区或下一句|合併選區或下一句|Merge selection or next cue
fine|逐帧时间轴|逐格時間軸|Frame view
gap|距上一句|距上一句|Gap from previous
ready|试试「第八句晚出现六帧」，然后输入「再提前两帧」。|試試「第 8 句入點延後六格」，再輸入「再提前兩格」。|Try “Cue 8 start 6 frames later”, then “Another 2 frames earlier”.
exit|退出全屏|離開全螢幕|Exit full screen
localDemo|去官网试用发布片 ↗|到官網試用發布片 ↗|Try the film online ↗
tooBig|工程大于 48 MiB，请分别导出字幕。|專案大於 48 MiB，請分別匯出字幕。|Project exceeds 48 MiB. Export each track separately.
zoomIn|放大|放大|Zoom in
zoomOut|缩小|縮小|Zoom out
all|全片|全片|Fit
pan|平移时间轴|平移時間軸|Pan timeline
example|输入「第八句晚出现六帧」或 /in +6f|輸入「第 8 句入點延後六格」或 /in +6f|Try “All 500 ms earlier” or /in +6f
command|编辑指令|編輯指令|Command
run|执行|執行|Run
close|关闭|關閉|Close
loading|正在本机读取素材…|正在本機讀取素材…|Reading media locally…
fetch|正在载入官方示例影片…|正在載入官方示例影片…|Loading the official film…
video|画面|畫面|Video
sound|音频|音訊|Audio
wave|正在解码音频|正在解碼音訊|Decoding audio
frames|正在提取缩略帧|正在擷取縮圖|Sampling frames
noWave|没有可用波形|無可用波形|No waveform
noFrames|未取得缩略帧|未能擷取縮圖|No thumbnails
noSound|无音轨|無音軌|No audio
noTracks|没有可编辑的字幕轨。请添加 SRT、VTT 或用 /add 新建。画面烧字不能直接拆出。|沒有可編輯的字幕軌。請加入 SRT、VTT 或用 /add 新增。燒錄字幕無法直接分離。|No editable tracks. Add SRT or VTT, or use /add. Burned-in text cannot be separated.
loaded|已载入。点击色块选句，拖动边缘调入点或出点，点时间尺定位。|已載入。按色塊選句，拖動邊緣調校入點或出點，按時間尺定位。|Loaded. Click a block to select, drag its edges to trim or scrub the ruler.
cues|条字幕|條字幕|cues
tracks|条字幕轨|條字幕軌|tracks
marks|个标记|個標記|markers
noMarks|还没有标记。定位画面后按 M 添加。|未有標記。定位畫面後按 M 新增。|Press M at the playhead to add a marker.
marker|标记|標記|Marker
cutPoint|候选切点|候選剪接點|Possible cut
cutNotice|画面变化仅供定位，闪光也可能入选。|畫面變化只供定位，閃光亦可能入選。|These are visual changes. Flashes may also appear.
issues|个待复核项|個待覆核項|items to review
auditHint|按时码、阅读速度和轨间差异检查。切点需另行检测，不判断语义和口型。|檢查時間碼、閱讀速度及各軌差異。剪接點須另行偵測，不判斷語意及口形。|Checks timing, reading speed and track offsets. Run Find cuts separately. Speech sync is not scored.
overlap|字幕重叠|字幕重疊|Overlap
short|停留不足 0.7 秒|停留不足 0.7 秒|Under 0.7 seconds
fast|阅读过快|閱讀過快|Reading speed
order|起点倒序|起點倒序|Out of order
cut|跨越切点|跨越剪接點|Crosses cut
offset|两轨时间不一致|兩軌時間不一致|Track offset
invalid|未识别指令。点左侧图标查看支持的句式。|未能識別指令。按左方圖示查看支援句式。|Unknown command. Open the command guide on the left.
format|请检查字幕或工程格式和时间码。|請檢查字幕或專案格式及時間碼。|Check the subtitle or project format and timecodes.
range|请检查编号或选区。|請檢查編號或選區。|Check the cue range.
duration|出点须晚于入点。|出點須遲於入點。|Out must be after in.
bounds|时间超出可用范围。|時間超出可用範圍。|Time outside valid range.
anchors|请选择两个递增的起点。|請選擇兩個遞增的起點。|Choose two increasing start times.
locked|该轨已锁定。|該軌已鎖定。|Track locked.
unlock|锁定此轨|鎖定這一軌|Lock this track
unlocked|已解锁。|已解鎖。|Track unlocked.
fps|未知或可变帧率，请用毫秒操作。|未知或可變幀率，請用毫秒操作。|Unknown or variable frame rate. Use milliseconds.
empty|请先添加或选择字幕。|請先加入或選取字幕。|Add or select a cue first.
mismatch|两轨条数不一致，请先核对。|兩軌條數不同，請先核對。|Tracks have different cue counts.
badFile|无法读取。每次打开一个视频或工程，可附多个 UTF-8 字幕文件。|無法讀取。每次開啟一段影片或一個專案，可附多個 UTF-8 字幕檔。|Open one video or project at a time, plus UTF-8 subtitle files.
cantPlay|浏览器无法播放此视频。可转为 H.264 MP4 后再试。|瀏覽器無法播放這段影片。可轉為 H.264 MP4 再試。|The browser cannot play this video. Try an H.264 MP4.
noMedia|请先添加视频。|請先加入影片。|Add a video first.
failed|读取失败，检查文件格式或浏览器能力。|讀取失敗，請檢查檔案格式或瀏覽器功能。|Could not process media. Check the format and browser support.
saveFirst|这将替换当前工程。未导出的修改会丢失，继续吗？|這會取代目前專案。未匯出的修改將會遺失，繼續嗎？|Replace this project? Unexported edits will be lost.
unsaved|仍有未应用的输入。放弃输入吗？|仍有未套用的輸入。捨棄輸入嗎？|Discard unapplied fields?
done|已执行|已執行|Applied
affected|已修改|已修改|Changed
downloaded|已生成下载文件|已建立下載檔案|Download prepared
project|保存工程|儲存專案|Save project
projectHint|保留所有字幕轨、标记和原稿。重新打开时请一并选择原视频。|保留所有字幕軌、標記及原稿。重開時請同時選取原片。|Keeps all tracks, markers and originals. Reopen with the source video.
exportNote|导出独立字幕，原片不变。VTT 保留常用定位参数，不含样式表和注释。工程文件含台词。|匯出獨立字幕，原片不變。VTT 保留常用位置設定，不含樣式表和註解。專案檔包含對白。|Exports separate subtitles. VTT keeps standard cue placement, without style sheets or comments. Projects include dialogue.
guideNote|点击示例填入命令，按回车执行。字幕从 1 编号，帧从 0 开始。空格播放，左右逐帧，Shift 多选，Ctrl / ⌘ Z 撤销。|按範例填入指令，按 Enter 執行。字幕由 1、影格由 0 開始。空白鍵播放，左右逐格，Shift 多選，Ctrl / ⌘ Z 還原。|Choose a sample and press Enter. Cues start at 1, frames at 0. Space plays. Arrows step. Shift extends selection. Ctrl / ⌘ Z undoes.
guideMore|网页在本机解析支持的句式。若要识别台词、物体或节拍，请在支持的 AI 中使用 /对轴。|網頁在本機解析支援句式。識別對白、物件或節拍，請在支援的 AI 使用 /對軸。|This page parses supported phrases locally. For speech, object or beat recognition, use /CueShift in a capable AI.
time|时间码|時間碼|Timecode
first|第一章|第一章|Chapter 1
hintTime|时间码、秒数或帧号，例如 43.5、00:43.500、#1044|時間碼、秒數或格數，例如 43.5、00:43.500、#1044|Timecode, seconds or frame number, e.g. 43.5, 00:43.500, #1044
synced|同步选区时间到另一轨|同步選區時間至另一軌|Copy timing to a second track
pause|暂停|暫停|Pause
select|选择第 7 至 12 句|選取第 7 至 12 句|Select cues 7–12
trim|入点延后六帧|入點延後六格|Start six frames later
trimEnd|出点提前两帧|出點提前兩格|End two frames earlier
restore|恢复本轨原稿|還原本軌原稿|Restore original track
zoom|放大附近片段|放大附近片段|Zoom around playhead
newCue|新增字幕|新增字幕|Add a cue
placeAt|入点贴齐播放头|入點對齊播放頭|Set in to playhead
before|整轨提前半秒|整軌提前半秒|Move entire track 0.5 s earlier
atMark|移到首个标记后两帧|移到第一個標記後兩格|Two frames after first marker
laterOne|下一帧|下一格|Next frame
delete|删除选区|刪除選區|Delete selection
drift|重算首尾两句起点|重算首尾兩句起點|Retime first and last starts
remove|删除标记|刪除標記|Delete marker
sample|全部提前半秒|全部提前半秒|All 500 ms earlier
match|放大 43 秒附近|放大 43 秒附近|Zoom in around 43s
fix|第八句晚出现六帧|第 8 句入點延後六格|Cue 8 start 6 frames later
unknown|部分媒体信息无法读取，请核对轨道。|部分媒體資料未能讀取，請核對軌道。|Some track information is unavailable. Check the imported tracks.
unlinked|请选取与此工程时长一致的视频。|請選取與專案長度相同的影片。|Select a video matching this project's duration.
helpLink|完整指令表|完整指令表|All commands
none|未选择字幕|未選取字幕|No cue selected
noChange|没有变化|沒有變更|No change
paste|粘贴字幕|貼上字幕|Paste subtitles
noMatch|没有匹配的字幕|沒有符合的字幕|No matching cues
looping|正在循环预览|正在循環預覽|Loop preview
moveHint|拖动字幕块或边缘，双击时间轴放大|拖動字幕塊或邊緣，按兩下時間軸放大|Drag cues or edges. Double-click to zoom.`;
export function words(lang) {
 const col={zh:1,hk:2,en:3}[lang]||1;
 return Object.fromEntries(rows.split('\n').map(line=>{const v=line.split('|');return [v[0],v[col].replaceAll('~','\n')]}));
}
