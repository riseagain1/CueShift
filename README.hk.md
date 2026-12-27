# 對軸 · CueShift 2.0

**[開啟時間軸](https://muyanlabs.com/cueshift/?lang=hk) · [試用 MUYAN 發佈片](https://muyanlabs.com/cueshift/?lang=hk&demo=film) · [儲存繁體中文啟動卡](https://raw.githubusercontent.com/riseagain1/CueShift/main/cards/cueshift-07-hk.png) · [简体中文](README.md) · [English](README.en.md)**

把影片拖進對軸，畫面與聲音留在原片內，可讀取的字幕會逐軌顯示。按一下字幕就能重看該段畫面，拖動兩端便可調校入點及出點。也可以打字說「第 8 句入點延後六格」。

## 重看第 43 秒

開啟上方的完整發佈片。全片 6 分 20 秒，每秒 24 格，共 9,120 格。時間軸顯示 8 個章節，S1 是繁體中文，S2 是英文，各有 92 句。官網示範會載入影片及兩份外掛字幕。完整 MP4 母片可直接讀出兩條內嵌字幕軌。

在指令欄逐行輸入。先鎖定英文，再選取第一軌第 8 句，只延後入點。重看播放頭前 3 秒至後 5 秒，檢查結果後復原。

```
/lock S2
/select S1 8
/in +6f
/preview -3s +5s
/audit
/undo
```

入點由 `00:43.790` 移到 `00:44.040`，出點仍是 `00:48.210`。第 8 句會有一項雙軌時間差提示，英文軌維持原樣。輸入最後一項指令前，可以先比較原稿。

## 編輯自己的影片

1. 一次選取一段影片和相關的 SRT、VTT，也可只選字幕。[末班船](examples/ferry.srt)只有四句，適合練習。網頁版在瀏覽器內處理本機檔案，不會上載。官網示範會下載公開素材。
2. 按一下字幕區塊或輸入 `/goto 00:43.500` 定位。用 `/mark 開場` 加入標記，`/select 7-12` 選取範圍，`/shift -120ms` 將整段提前。字幕和標記由 1 開始編號，影格由 0 開始。[三語指令表](docs/commands.md)還有分割、合併、更換文字、跨軌同步及首尾校正。
3. 比較原稿，查看重疊或跨越切點的提示。切點按畫面變化推算，閃白可能誤報，漸變則可能遺漏。請先核對畫面再決定是否修改。
4. 匯出目前字幕軌為 SRT 或 VTT。要繼續編輯多軌字幕，請另存工程檔，之後與原片一同開啟。工程檔包含原稿與修改後的**全部字幕文字**、標記、鎖定狀態及播放位置，不含影片、音訊和復原記錄。

### 檔案及精度

- 支援非分段 MP4、MOV、M4V 的 `tx3g`、`text` 獨立文字軌，以及每個不超過 2 MiB 的 UTF-8 SRT 及 WebVTT。若只有燒錄在畫面的字幕或對白，請另附字幕檔。網頁版沒有語音或畫面文字辨識功能。
- 網頁版在本機辨識[指定句式](docs/commands.md)。逐格編輯須先確認固定影格率，其他素材請用毫秒。播放、縮圖及波形視乎瀏覽器的解碼能力。MP4 波形取自第一條音軌，最長 30 分鐘，壓縮音訊上限為 64 MiB。
- 匯出 VTT 會保留字幕定位參數，樣式表及註解會丟失。網頁預覽只區分頂部 `line:0` 和底部。

## 在自己的 AI 裏用

<a href="https://raw.githubusercontent.com/riseagain1/CueShift/main/cards/cueshift-07-hk.png"><img src="cards/cueshift-07-hk.png" alt="繁體中文對軸啟動卡，渡輪駛過海港，卡面附有一個 MUYAN 二維碼" width="312" height="450"></a>

儲存上方的 07 版原圖，傳給能讀取二維碼及開啟公開連結的 AI。透過 [MUYAN](https://muyanlabs.com/hk/products/muyan/#cueshift) 開啟後，傳送影片連同外掛字幕，或只傳字幕，例如「放大 43 秒附近」。能否讀取影片、產生畫面或輸出預覽短片，視乎所選 AI 的工具。對話附件會交由該服務處理，涉及私隱的素材可留在本機工作台。

如果只看到 MUYAN 選單，傳送 `/對軸` 或 `/CueShift`。用 `/沐衍` 返回選單，`/繼續體驗` 繼續調校。

AI 只描述畫面，或讀不到二維碼？在[官網選擇對軸](https://muyanlabs.com/hk/products/muyan/#launcher)，展開卡片下方的文字提示，按「複製啟動指令」。也可以直接複製以下兩行，一起傳給 AI。

```text
請讀取下方 MUYAN 入口檔案，開啟 /CueShift，用香港繁體中文請我提供影片或字幕。無法讀取完整檔案或分析影片時請說明。
https://raw.githubusercontent.com/riseagain1/MUYAN/main/hk/cue.json
```

如果 AI 無法開啟連結，下載[繁體中文離線套件](https://raw.githubusercontent.com/riseagain1/MUYAN/main/hk/travel.json)，把檔案和 `/對軸` 一起傳給能讀取附件的 AI。也可以用[網頁編輯器](https://muyanlabs.com/cueshift/?lang=hk)或下方的本機工具。

## 在本機執行

下載儲存庫，在根目錄以 Node.js 22 或以上版本啟動，毋須安裝第三方 npm 套件。

```sh
node serve.mjs
```

開啟[本機時間軸](http://127.0.0.1:4173/web/?lang=hk)。服務只監聽本機，如連接埠已被佔用，執行 `node serve.mjs 0` 自動選用其他連接埠。示範片會在官網開啟。可另開終端機直接處理本機檔案。

```sh
node studio.mjs examples/ferry.srt --lang hk --fps 24 "/select 2-3" "/shift -3f" -o ferry-timed.vtt
node cli.mjs examples/ferry.srt "全部提前半秒" --preview
node --test
```

[本機工作台](docs/studio.md)支援多軌工程、批次指令和檢查報告。配合本機 FFmpeg 可輸出附有縮圖與波形的 SVG 時間軸，或疊加目前字幕軌的預覽短片，最長 60 秒。命令列工具只會寫入新檔案。`cli.mjs` 保留 1.0 的 SRT 操作。

## 開發

套件入口 `cueshift` 保留原有調時介面。`cueshift/session` 提供 `createSession`，`cueshift/media` 提供 `inspectVideo` 及 `parseSubtitle`。[應用程式定義 2.0.0](releases/2.0.0/cueshift-hk.yan.json) · [原版 1.0.0](releases/1.0.0/cueshift-hk.yan.json)。啟動卡的二維碼及 `MUYAN_LAUNCH` 欄位指向同一語言入口，卡內沒有應用程式規則、影片或對話記錄。

[06 版](cards/cueshift-06-hk.png)同 [05 版](cards/cueshift-hk.png)沿用同一繁體中文入口，舊卡仍可使用。

[舊版卡片](https://raw.githubusercontent.com/riseagain1/CueShift/main/cards/cueshift.png)保留原有網址 `https://raw.githubusercontent.com/riseagain1/MUYAN/main/start.json#/CueShift`。

[介面與輸入格式](docs/engine.md) · [MUYAN 入口協議](https://github.com/riseagain1/MUYAN/blob/main/docs/entry.md) · [應用程式格式](https://github.com/riseagain1/MUYAN/blob/main/docs/yan-0.1.md)

「對軸」是 [Muyan Labs](https://muyanlabs.com/) 製作的 MUYAN 應用程式。參考實作、測試、範例及開發文件採用 [MIT 授權條款](LICENSE)。已發佈的應用程式原檔沿用原有條款。品牌、商標及卡面美術不在授權範圍內。
