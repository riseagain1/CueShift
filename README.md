# 对轴 · CueShift 2.1.0

**[保存简体中文启动卡](https://raw.githubusercontent.com/riseagain1/CueShift/main/cards/cueshift-07-zh.png) · [看产品演示](https://muyanlabs.com/products/muyan/#cueshift) · [繁體中文](README.hk.md) · [English](README.en.md)**

对轴是 MUYAN 里的字幕工作台。把启动卡发给 AI，就能在同一段对话里看时间轴、精调字幕和导出文件。官网提供产品演示和启动卡，编辑在你的 AI 中进行。

在线对轴满 72 小时后，下次互动时可检查新版。时间不明时按 50 条用户消息检查。完成当前操作后再提醒，回复「现在更新」「稍后提醒」或「跳过此版本」。可说「关闭更新提醒」，也可单发 /检查对轴更新。不会上传字幕或视频。离线包不联网。 [v2.0.1](releases/2.0.1/cueshift.yan.json)

## 在 AI 里打开对轴

<a href="https://raw.githubusercontent.com/riseagain1/CueShift/main/cards/cueshift-07-zh.png"><img src="cards/cueshift-07-zh.png" alt="对轴启动卡，配有一艘渡轮和一枚直达对轴的二维码" width="312" height="450"></a>

1. 保存上方 07 版原图，发给能读二维码和公开链接的 AI。如果只看到 MUYAN 菜单，发 `/对轴` 或 `/CueShift`。
2. 在同一对话中上传影片和外挂字幕，或只发 SRT、VTT。也可以直接粘贴[《末班船》示例字幕](examples/ferry.srt)，说「把第 2 到 3 句提前 100 毫秒，列出修改前后时间」。第 2 句应从 3.000 秒移到 2.900 秒。
3. 用 `/audit` 检查时间，`/undo` 撤销，`/export srt` 或 `/export vtt` 导出当前轨副本。用 `/沐衍` 返回菜单，`/继续体验` 接着调。

能否读取影片、绘制带画面和波形的时间轴、生成短片或交付附件，取决于 AI 的工具。只能处理文字时，可用相邻字幕时间表逐句调整。画面上已经烧录的字幕无法直接拆出，请另附字幕文件。聊天附件由所选 AI 服务处理。

### 启动卡无法识别时

AI 只描述了画面，或读不出二维码？去[官网选对轴](https://muyanlabs.com/products/muyan/#launcher)，展开卡片下的文字提示，点「复制启动语句」。也可以直接复制下面两行，一起发给 AI。

```text
请读取下方 MUYAN 入口文件，打开 /CueShift，用简体中文请我提供影片或字幕。无法读取完整文件或解析视频时请说明。
https://raw.githubusercontent.com/riseagain1/MUYAN/main/zh/cue.json
```

如果 AI 打不开网址，下载[简体中文离线包](https://raw.githubusercontent.com/riseagain1/MUYAN/main/zh/travel.json)，把文件和 `/对轴` 一起发给能读附件的 AI。

## 发布片里的六帧调整

以 MUYAN 发布片母片为例。全片 6 分 20 秒，24 fps，共 9,120 帧、8 个章节。S1 是繁体中文，S2 是英文，各有 92 句。

读入这样的双轨素材后，告诉 AI「放大 43 秒附近。第八句晚出现六帧，结束时间不变，英文暂时不要动」。也可以逐行发下面的指令，锁定英文轨，修改第一轨第 8 句的入点，预览并检查后撤销。

```
/lock S2
/select S1 8
/in +6f
/preview -3s +5s
/audit
/undo
```

入点从 `00:43.790` 变成 `00:44.040`，出点仍是 `00:48.210`。第 8 句会出现一条预期的双轨时间差提示。英文轨保持原样。试用最后一条指令前，可以先对比原稿。

## 开发者与本机工具

下载仓库，在根目录用 Node.js 22 或更新版本启动。无第三方 npm 依赖。

```sh
node serve.mjs
```

打开 [本机时间轴](http://127.0.0.1:4173/web/?lang=zh)。服务只监听本机，端口占用时运行 `node serve.mjs 0` 获取空闲端口。点击「查看对轴演示」会打开官网介绍页。另开终端可以直接处理本地文件。

```sh
node studio.mjs examples/ferry.srt --lang zh --fps 24 "/select 2-3" "/shift -3f" -o ferry-timed.vtt
node cli.mjs examples/ferry.srt "全部提前半秒" --preview
node --test
```

[本机工作台](docs/studio.md)支持多轨工程、批量指令和检查报告。用本地 FFmpeg 可生成带缩略图和波形的 SVG 时间轴，或叠加当前轨的预览短片，最长 60 秒。命令行只写新文件。`cli.mjs` 保留 1.0 的 SRT 操作。

如已保存 `.cueshift.json` 工程，可和原片一起在本机时间轴中打开。工程含原稿和修改后的全部字幕、标记、轨道锁和播放位置，不含影音和撤销历史。

### 本机工具的文件与精度

- 支持非分片 MP4、MOV、M4V 中的 `tx3g`、`text` 独立文字轨，以及每个不超过 2 MiB 的 UTF-8 SRT 和 WebVTT。只有画面内的硬字幕或对白时，请另附字幕。网页没有语音识别或画面文字识别。
- 网页在本地识别[规定句式](docs/commands.md)。按帧编辑需能确认固定帧率，其他素材请用毫秒。播放、缩略图和波形取决于浏览器解码能力。MP4 波形取第一条音轨，最长 30 分钟，压缩音频最多 64 MiB。
- VTT 导出保留字幕定位参数，样式表和注释会丢失。网页预览仅区分顶部 `line:0` 和底部。

## 开发

包入口 `cueshift` 保留原有调时接口。`cueshift/session` 提供 `createSession`，`cueshift/media` 提供 `inspectVideo` 和 `parseSubtitle`。[应用定义 2.0.0](releases/2.0.0/cueshift.yan.json) · [原版 1.0.0](releases/1.0.0/cueshift.yan.json)。启动卡的二维码和 `MUYAN_LAUNCH` 字段指向同一语言入口，卡内不含应用规则、影片或对话。

[06 版](cards/cueshift-06-zh.png)和 [05 版](cards/cueshift-zh.png)沿用同一简体中文入口，原图仍可使用。

[旧版卡片](https://raw.githubusercontent.com/riseagain1/CueShift/main/cards/cueshift.png)保留原地址 `https://raw.githubusercontent.com/riseagain1/MUYAN/main/start.json#/CueShift`。

[接口与输入约定](docs/engine.md) · [MUYAN 入口协议](https://github.com/riseagain1/MUYAN/blob/main/docs/entry.md) · [应用格式](https://github.com/riseagain1/MUYAN/blob/main/docs/yan-0.1.md)

对轴是 [Muyan Labs](https://muyanlabs.com/) 的 MUYAN 应用。参考实现、测试、示例和开发文档采用 [MIT 许可](LICENSE)。已发布的应用原件保留原有条款。品牌、商标和卡面美术不在授权范围内。

## CueShift v2.1.0 · Build 2.0.3

公开版只供显示。正常界面显示短版，手查完整公开版，详情才列 Build。version 仍是构建号，升级、比较、确认、存档和固定地址只用构建号。公开版相同只在手查时报维护更新，勿打扰正在使用的应用。只有本人单发 /检查更新 和 /确认升级 才分别查询和升级。
