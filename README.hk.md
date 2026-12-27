# 對軸 · CueShift

**[儲存繁體中文啟動卡](https://raw.githubusercontent.com/riseagain1/CueShift/main/cards/cueshift-07-hk.png)　·　[試用網頁版](https://muyanlabs.com/hk/products/muyan/#cueshift)　·　[简体中文](README.md)　·　[English](README.en.md)**

「人都跑出鏡頭了，字幕才出『跑吧』。」

把 SRT 字幕檔傳給「對軸」，告訴它字幕遲了多久。全片慢半秒，就將每句都提前半秒。如果片頭時間剛好，愈到片尾卻愈對不上，只要找出第一句和最後一句實際開口的時間，就能調校整段字幕。

## 在自己的 AI 裏用

<a href="https://raw.githubusercontent.com/riseagain1/CueShift/main/cards/cueshift-07-hk.png"><img src="cards/cueshift-07-hk.png" alt="繁體中文對軸啟動卡，渡輪駛過海港，卡面附有一個 MUYAN 二維碼" width="312" height="450"></a>

1. 儲存[對軸 07 的 PNG 原圖](https://raw.githubusercontent.com/riseagain1/CueShift/main/cards/cueshift-07-hk.png)，把整張大圖傳給能讀取二維碼和開啟公開連結的 AI。透過 [MUYAN](https://muyanlabs.com/hk/products/muyan/) 開啟後，對軸會用香港繁體中文請你提供字幕。
2. 上載 UTF-8 格式的 SRT 檔案，或直接貼上原文。可以先用[尾班船的四句對白](examples/ferry.srt)試試。
3. 說「全部提前半秒」。第一句應該由 `00:00:01,200` 移至 `00:00:00,700`。核對後說「匯出 SRT」。

| 想怎樣調校 | 可以這樣說 |
| --- | --- |
| 只有中間兩句出得太早 | 第 2 至 3 句延遲 200 毫秒 |
| 愈近片尾偏差愈大 | 校準 00:00:00,700 00:00:06,640 |
| 核對剛才的修改 | 查看 2-3 |
| 退回上一步 | 復原 |
| 交給網頁播放器 | 匯出 VTT |

想轉用[簡體中文](README.md)或[英文](README.en.md)對話？換一張卡就可以了。試試用同一份雙語字幕調校時間，中英文對白都會原樣保留。

如果只看到 MUYAN 選單，傳送 `/對軸` 或 `/CueShift`。用 `/沐衍` 返回選單，`/繼續體驗` 繼續調校。

AI 只描述畫面，或讀不到二維碼？在[官網選擇對軸](https://muyanlabs.com/hk/products/muyan/#launcher)，展開卡片下方的文字提示，按「複製啟動指令」。也可以直接複製以下兩行，一起傳給 AI。

```text
請讀取下方 MUYAN 入口檔案，開啟 /CueShift，用香港繁體中文請我提供 SRT 檔案或字幕原文。如果無法讀取完整檔案，請告訴我。
https://raw.githubusercontent.com/riseagain1/MUYAN/main/hk/cue.json
```

如果 AI 無法開啟連結，下載[繁體中文離線套件](https://raw.githubusercontent.com/riseagain1/MUYAN/main/hk/travel.json)，把檔案和 `/對軸` 一起傳給能讀取附件的 AI。也可以用[網頁編輯器](https://muyanlabs.com/hk/products/muyan/#cueshift)或下方的本機工具。

**對白涉及私隱？** 傳到對話裏的字幕會交由你選用的 AI 處理。網頁版在瀏覽器內調校時間，命令列工具亦可離線使用。只需提供字幕，影片可以留在自己的電腦裏。

## 在本機核對時間

[![CueShift · 第一句字幕提前 500 毫秒，由 1.200 秒移至 0.700 秒](docs/timing.svg)](https://muyanlabs.com/hk/products/muyan/#cueshift)

下載原始碼後，在根目錄用 Node.js 22 或更新版本執行以下指令，毋須安裝其他套件。

```sh
node cli.mjs examples/ferry.srt "全部提前半秒" --preview
node cli.mjs examples/ferry.srt "第 2 至 3 句延遲 200 毫秒" -o cut.srt
node cli.mjs examples/ferry.srt "校準 00:00:00,700 00:00:06,640" -o synced.vtt
node --test
```

三次操作各自讀取原稿。最後一條調時指令以**首句和尾句的開始時間**為準。比較[原稿](examples/ferry.srt)與[校正後的字幕](examples/ferry.synced.vtt)，就會看到中間兩句按比例移動。若輸出檔案已存在，工具會停止，以免覆寫。

| 在哪裏使用 | 支援範圍 |
| --- | --- |
| MUYAN 裏的「對軸」 | AI 按[繁體中文版規則](releases/1.0.0/cueshift-hk.yan.json)理解日常用語。附件、計算精度、長稿處理和保留修改記錄的能力視乎所用的 AI。 |
| [網頁版](https://muyanlabs.com/hk/products/muyan/#cueshift) | 按範例句式調校時間、校正偏移、預覽、復原和匯出。輸入上限為 2 MiB。 |
| [命令列工具](cli.mjs)及 [JavaScript 模組](src/cue-engine.mjs) | 採用固定句式及整數毫秒計算，適合在本機批量處理或接入剪接流程。 |

## 開發

[繁體中文啟動卡](cards/cueshift-07-hk.png)上唯一的二維碼指向 `https://raw.githubusercontent.com/riseagain1/MUYAN/main/hk/cue.json`。PNG 的 `MUYAN_LAUNCH` 欄位只載有一句附上同一網址的啟動要求。MUYAN 會上網讀取[對軸 1.0.0 繁體中文版](releases/1.0.0/cueshift-hk.yan.json)。卡內沒有調時規則、字幕或對話記錄。

[06 版](cards/cueshift-06-hk.png)同 [05 版](cards/cueshift-hk.png)沿用同一繁體中文入口，舊卡仍可使用。

[舊版卡片](https://raw.githubusercontent.com/riseagain1/CueShift/main/cards/cueshift.png)保留原有網址 `https://raw.githubusercontent.com/riseagain1/MUYAN/main/start.json#/CueShift`。

[介面與輸入格式](docs/engine.md) · [MUYAN 入口協議](https://github.com/riseagain1/MUYAN/blob/main/docs/entry.md) · [應用程式格式](https://github.com/riseagain1/MUYAN/blob/main/docs/yan-0.1.md)

「對軸」是 [Muyan Labs](https://muyanlabs.com/) 製作的 MUYAN 應用程式。參考實作、測試、範例及開發文件採用 [MIT 授權條款](LICENSE)。已發佈的應用程式原檔沿用原有條款。品牌、商標及卡面美術不在授權範圍內。
