# 对轴 · CueShift

**[保存简体中文启动卡](https://raw.githubusercontent.com/riseagain1/CueShift/main/cards/cueshift-07-zh.png)　·　[试用网页版](https://muyanlabs.com/products/muyan/#cueshift)　·　[繁體中文](README.hk.md)　·　[English](README.en.md)**

「人都跑出画面了，字幕才说『跑吧』。」

把 SRT 发给对轴，告诉它晚了多久。整部片慢半秒，就让每句都提前半秒。如果片头刚好，片尾却越差越远，只需对准首尾两次开口的时间。

## 在自己的 AI 里用

<a href="https://raw.githubusercontent.com/riseagain1/CueShift/main/cards/cueshift-07-zh.png"><img src="cards/cueshift-07-zh.png" alt="对轴启动卡，配有一艘渡轮和一枚直达对轴的二维码" width="312" height="450"></a>

1. 保存[对轴 07 的 PNG 原图](https://raw.githubusercontent.com/riseagain1/CueShift/main/cards/cueshift-07-zh.png)，把完整大图发给能读二维码、能访问公开链接的 AI。通过 [MUYAN](https://muyanlabs.com/products/muyan/) 打开后，对轴会用简体中文向你要字幕。
2. 上传 UTF-8 的 SRT 文件或粘贴原文。可以用[末班船的四句对白](examples/ferry.srt)试一次。
3. 说「全部提前半秒」。第一句应该从 `00:00:01,200` 移到 `00:00:00,700`。核对后说「导出 SRT」。

| 遇到什么 | 可以这样说 |
| --- | --- |
| 只有中间两句太早 | 第 2 到 3 句推迟 200 毫秒 |
| 越到片尾偏得越多 | 校准 00:00:00,700 00:00:06,640 |
| 想核对修改 | 查看 2-3 |
| 想退回一步 | 撤销 |
| 交给网页播放器 | 导出 VTT |

卡片决定对话语言。试试[繁体中文版](README.hk.md)或[英文版](README.en.md)，同一份中英双语字幕会原样保留，只改时间。

如果只看到 MUYAN 菜单，发 `/对轴` 或 `/CueShift`。用 `/沐衍` 返回菜单，`/继续体验` 接着调。

AI 只描述了画面，或读不出二维码？去[官网选对轴](https://muyanlabs.com/products/muyan/#launcher)，展开卡片下的文字提示，点「复制启动语句」。也可以直接复制下面两行，一起发给 AI。

```text
请读取下方 MUYAN 入口文件，打开 /CueShift，用简体中文向我要 SRT 文件或字幕原文。如果无法读取完整文件，请告诉我。
https://raw.githubusercontent.com/riseagain1/MUYAN/main/zh/cue.json
```

如果 AI 打不开网址，下载[简体中文离线包](https://raw.githubusercontent.com/riseagain1/MUYAN/main/zh/travel.json)，把文件和 `/对轴` 一起发给能读附件的 AI。也可以用[网页编辑器](https://muyanlabs.com/products/muyan/#cueshift)或下面的本地工具。

**有私密台词？** 发进对话的字幕会交给你选用的 AI 处理。网页在浏览器内完成调时，下面的命令行工具也能离线使用。对轴只需要字幕，视频可以留在本机。

## 用本地工具复核

[![CueShift · 让第一句字幕提前 500 毫秒，从 1.200 秒移到 0.700 秒](docs/timing.svg)](https://muyanlabs.com/products/muyan/#cueshift)

下载仓库，在根目录用 Node.js 22 或更新版本运行。没有第三方依赖。

```sh
node cli.mjs examples/ferry.srt "全部提前半秒" --preview
node cli.mjs examples/ferry.srt "第 2 到 3 句推迟 200 毫秒" -o cut.srt
node cli.mjs examples/ferry.srt "校准 00:00:00,700 00:00:06,640" -o synced.vtt
node --test
```

三次操作各自读取原稿。最后一条调时命令以**首句和末句的开始时间**为准。比对[原始字幕](examples/ferry.srt)与[校正结果](examples/ferry.synced.vtt)，中间两句也会按比例移动。文件已存在时工具会停止，避免覆盖。

| 运行方式 | 支持范围 |
| --- | --- |
| MUYAN 里的对轴 | AI 按[应用原件](releases/1.0.0/cueshift.yan.json)理解自然语言，接受字幕文本。附件、计算精度、长稿处理和上下文保留取决于 AI。 |
| [网页版](https://muyanlabs.com/products/muyan/#cueshift) | 按示例句式调时、校正漂移、预览、撤销和导出，输入上限 2 MiB。 |
| [命令行](cli.mjs)与 [JavaScript 模块](src/cue-engine.mjs) | 确定的句式与整数毫秒计算，可在本机批量处理或接入剪辑流程。 |

## 开发

[简体中文启动卡](cards/cueshift-07-zh.png)上唯一的二维码指向 `https://raw.githubusercontent.com/riseagain1/MUYAN/main/zh/cue.json`。PNG 的 `MUYAN_LAUNCH` 字段只含一条带相同网址的启动请求。MUYAN 联网读取[对轴 1.0.0 原件](releases/1.0.0/cueshift.yan.json)。卡里没有调时规则、字幕或对话。

[06 版](cards/cueshift-06-zh.png)和 [05 版](cards/cueshift-zh.png)沿用同一简体中文入口，原图仍可使用。

[旧版卡片](https://raw.githubusercontent.com/riseagain1/CueShift/main/cards/cueshift.png)保留原地址 `https://raw.githubusercontent.com/riseagain1/MUYAN/main/start.json#/CueShift`。

[接口与输入约定](docs/engine.md) · [MUYAN 入口协议](https://github.com/riseagain1/MUYAN/blob/main/docs/entry.md) · [应用格式](https://github.com/riseagain1/MUYAN/blob/main/docs/yan-0.1.md)

对轴是 [Muyan Labs](https://muyanlabs.com/) 的 MUYAN 应用。参考实现、测试、示例和开发文档采用 [MIT 许可](LICENSE)。已发布的应用原件保留原有条款。品牌、商标和卡面美术不在授权范围内。
