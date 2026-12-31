# 對軸 · CueShift 2.1.0

**[儲存繁體中文啟動卡](https://raw.githubusercontent.com/riseagain1/CueShift/main/cards/cueshift-07-hk.png) · [觀看產品示範](https://muyanlabs.com/hk/products/muyan/#cueshift) · [简体中文](README.md) · [English](README.en.md)**

對軸是 MUYAN 裏的字幕工作台。將啟動卡傳給 AI，就能在同一段對話中查看時間軸、微調字幕和匯出檔案。官網提供產品示範和啟動卡，編輯在你的 AI 裏進行。

網上版在 72 小時後的下次互動檢查更新，沒有可靠時間則按 50 則用戶訊息檢查。完成目前操作後才提示，可回覆「立即更新」「稍後提醒」或「略過此版本」。可說「關閉更新提醒」，亦可傳送 /檢查對軸更新。不會上載字幕或影片。離線套件不連線。 [v2.0.1](releases/2.0.1/cueshift-hk.yan.json)

## 在 AI 裏開啟對軸

<a href="https://raw.githubusercontent.com/riseagain1/CueShift/main/cards/cueshift-07-hk.png"><img src="cards/cueshift-07-hk.png" alt="繁體中文對軸啟動卡，渡輪駛過海港，卡面附有一個 MUYAN 二維碼" width="312" height="450"></a>

1. 儲存上方的 07 版原圖，傳給能讀取二維碼及開啟公開連結的 AI。如只看到 MUYAN 選單，傳送 `/對軸` 或 `/CueShift`。
2. 在同一段對話上載影片及外掛字幕，或只傳送 SRT、VTT。也可以貼上[《末班船》示例字幕](examples/ferry.srt)，說「將第 2 至 3 句提前 100 毫秒，列出修改前後的時間」。第 2 句應由 3.000 秒移至 2.900 秒。
3. 用 `/audit` 檢查時間，`/undo` 復原，`/export srt` 或 `/export vtt` 匯出目前字幕軌的副本。用 `/沐衍` 返回選單，`/繼續體驗` 繼續調校。

能否讀取影片、繪製附有畫面及波形的時間軸、產生預覽短片或提供附件，視乎所選 AI 的工具。如只能處理文字，可用相鄰字幕的時間表逐句調整。已燒錄在畫面上的字幕無法直接分拆，請另附字幕檔。對話附件會交由所選 AI 服務處理。

### 無法辨識啟動卡時

AI 只描述畫面，或讀不到二維碼？在[官網選擇對軸](https://muyanlabs.com/hk/products/muyan/#launcher)，展開卡片下方的文字提示，按「複製啟動指令」。也可以直接複製以下兩行，一起傳給 AI。

```text
請讀取下方 MUYAN 入口檔案，開啟 /CueShift，用香港繁體中文請我提供影片或字幕。無法讀取完整檔案或分析影片時請說明。
https://raw.githubusercontent.com/riseagain1/MUYAN/main/hk/cue.json
```

如果 AI 無法開啟連結，下載[繁體中文離線套件](https://raw.githubusercontent.com/riseagain1/MUYAN/main/hk/travel.json)，把檔案和 `/對軸` 一起傳給能讀取附件的 AI。

## 發佈片裏的六格調整

以 MUYAN 發佈片母片為例。全片 6 分 20 秒，每秒 24 格，共 9,120 格、8 個章節。S1 是繁體中文，S2 是英文，各有 92 句。

讀入這類雙軌素材後，告訴 AI「放大 43 秒附近。第 8 句入點延後六格，結束時間不變，英文暫時不要動」。也可逐行傳送以下指令，鎖定英文軌，調整第一軌第 8 句的入點，預覽及檢查後復原。

```
/lock S2
/select S1 8
/in +6f
/preview -3s +5s
/audit
/undo
```

入點由 `00:43.790` 移到 `00:44.040`，出點仍是 `00:48.210`。第 8 句會有一項雙軌時間差提示，英文軌維持原樣。輸入最後一項指令前，可以先比較原稿。

## 開發者與本機工具

下載儲存庫，在根目錄以 Node.js 22 或以上版本啟動，毋須安裝第三方 npm 套件。

```sh
node serve.mjs
```

開啟[本機時間軸](http://127.0.0.1:4173/web/?lang=hk)。服務只監聽本機，如連接埠已被佔用，執行 `node serve.mjs 0` 自動選用其他連接埠。按「觀看對軸示範」會開啟官網介紹頁。可另開終端機直接處理本機檔案。

```sh
node studio.mjs examples/ferry.srt --lang hk --fps 24 "/select 2-3" "/shift -3f" -o ferry-timed.vtt
node cli.mjs examples/ferry.srt "全部提前半秒" --preview
node --test
```

[本機工作台](docs/studio.md)支援多軌工程、批次指令和檢查報告。配合本機 FFmpeg 可輸出附有縮圖與波形的 SVG 時間軸，或疊加目前字幕軌的預覽短片，最長 60 秒。命令列工具只會寫入新檔案。`cli.mjs` 保留 1.0 的 SRT 操作。

如已儲存 `.cueshift.json` 工程，可在本機時間軸中連同原片一起開啟。工程包含原稿與修改後的全部字幕、標記、軌道鎖及播放位置，不含影音和復原記錄。

### 本機工具的檔案及精度

- 支援非分段 MP4、MOV、M4V 的 `tx3g`、`text` 獨立文字軌，以及每個不超過 2 MiB 的 UTF-8 SRT 及 WebVTT。若只有燒錄在畫面的字幕或對白，請另附字幕檔。網頁版沒有語音或畫面文字辨識功能。
- 網頁版在本機辨識[指定句式](docs/commands.md)。逐格編輯須先確認固定影格率，其他素材請用毫秒。播放、縮圖及波形視乎瀏覽器的解碼能力。MP4 波形取自第一條音軌，最長 30 分鐘，壓縮音訊上限為 64 MiB。
- 匯出 VTT 會保留字幕定位參數，樣式表及註解會丟失。網頁預覽只區分頂部 `line:0` 和底部。

## 開發

套件入口 `cueshift` 保留原有調時介面。`cueshift/session` 提供 `createSession`，`cueshift/media` 提供 `inspectVideo` 及 `parseSubtitle`。[應用程式定義 2.0.0](releases/2.0.0/cueshift-hk.yan.json) · [原版 1.0.0](releases/1.0.0/cueshift-hk.yan.json)。啟動卡的二維碼及 `MUYAN_LAUNCH` 欄位指向同一語言入口，卡內沒有應用程式規則、影片或對話記錄。

[06 版](cards/cueshift-06-hk.png)同 [05 版](cards/cueshift-hk.png)沿用同一繁體中文入口，舊卡仍可使用。

[舊版卡片](https://raw.githubusercontent.com/riseagain1/CueShift/main/cards/cueshift.png)保留原有網址 `https://raw.githubusercontent.com/riseagain1/MUYAN/main/start.json#/CueShift`。

[介面與輸入格式](docs/engine.md) · [MUYAN 入口協議](https://github.com/riseagain1/MUYAN/blob/main/docs/entry.md) · [應用程式格式](https://github.com/riseagain1/MUYAN/blob/main/docs/yan-0.1.md)

「對軸」是 [Muyan Labs](https://muyanlabs.com/) 製作的 MUYAN 應用程式。參考實作、測試、範例及開發文件採用 [MIT 授權條款](LICENSE)。已發佈的應用程式原檔沿用原有條款。品牌、商標及卡面美術不在授權範圍內。

## CueShift v2.1.0 · Build 2.0.3

公開版本只供顯示。平日顯示短版，手動查完整公開版，詳情才列 Build。version 仍是構建號，升級、比較、確認、存檔及固定網址只用構建號。同公開版只在手動檢查時列維護更新。只按用戶單獨傳送的 /檢查更新 和 /確認升級 分別查詢及升級。
