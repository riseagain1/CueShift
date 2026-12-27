# 对轴 · CueShift 2.0

**[打开时间轴](https://muyanlabs.com/cueshift/?lang=zh) · [用 MUYAN 发布片试一遍](https://muyanlabs.com/cueshift/?lang=zh&demo=film) · [保存简体中文启动卡](https://raw.githubusercontent.com/riseagain1/CueShift/main/cards/cueshift-07-zh.png) · [繁體中文](README.hk.md) · [English](README.en.md)**

把影片拖进对轴，画面和声音留在原片里，能读取的字幕会各自展开成一条轨道。点一句字幕就能回看那一刻，拖动边缘调整入点和出点，也能直接打字说「第八句晚出现六帧」。

## 看看第 43 秒

打开上面的完整发布片。片长 6 分 20 秒，每秒 24 帧，共 9,120 帧。时间轴上有 8 个章节，S1 是繁体中文，S2 是英文，各有 92 句。官网演示载入视频和两份外挂字幕，完整版 MP4 母片的两轨文字可直接从文件提取。

在指令栏逐行输入。先锁定英文，再选中第一轨第 8 句，只推迟入点。回看播放头前 3 秒至后 5 秒，检查结果后撤销。

```
/lock S2
/select S1 8
/in +6f
/preview -3s +5s
/audit
/undo
```

入点从 `00:43.790` 变成 `00:44.040`，出点仍是 `00:48.210`。第 8 句会出现一条预期的双轨时间差提示。英文轨保持原样。试用最后一条指令前，可以先对比原稿。

## 编辑自己的影片

1. 一次选择一段视频和相关的 SRT、VTT，也可以只选字幕。[末班船](examples/ferry.srt)只有四句，适合练习。网页在浏览器内处理本地素材，不会上传。打开官网演示会下载公开素材。
2. 点击字幕块或输入 `/goto 00:43.500` 定位。用 `/mark 开场` 添加标记，`/select 7-12` 选择范围，`/shift -120ms` 整段提前。字幕与标记从 1 开始编号，帧从 0 开始。[三语指令表](docs/commands.md)还包括拆分、合并、替换、跨轨同步和首尾校准。
3. 对照原稿，查看重叠或跨切点提示。切点来自画面变化，闪白可能误报，渐变可能遗漏。先核对画面再决定是否修改。
4. 导出当前轨为 SRT 或 VTT。要继续编辑多轨，请另存工程，之后和原片一起打开。工程包含原始和修改后的**全部字幕文字**、标记、轨道锁和播放位置，不含视频、音频和撤销历史。

### 文件与精度

- 支持非分片 MP4、MOV、M4V 中的 `tx3g`、`text` 独立文字轨，以及每个不超过 2 MiB 的 UTF-8 SRT 和 WebVTT。只有画面内的硬字幕或对白时，请另附字幕。网页没有语音识别或画面文字识别。
- 网页在本地识别[规定句式](docs/commands.md)。按帧编辑需能确认固定帧率，其他素材请用毫秒。播放、缩略图和波形取决于浏览器解码能力。MP4 波形取第一条音轨，最长 30 分钟，压缩音频最多 64 MiB。
- VTT 导出保留字幕定位参数，样式表和注释会丢失。网页预览仅区分顶部 `line:0` 和底部。

## 在自己的 AI 里用

<a href="https://raw.githubusercontent.com/riseagain1/CueShift/main/cards/cueshift-07-zh.png"><img src="cards/cueshift-07-zh.png" alt="对轴启动卡，配有一艘渡轮和一枚直达对轴的二维码" width="312" height="450"></a>

保存上面的 07 版原图，发给能识别二维码、打开公开链接的 AI。通过 [MUYAN](https://muyanlabs.com/products/muyan/#cueshift) 打开后，发来影片和外挂字幕，或只发字幕，例如「放大 43 秒附近」。能否读取视频、生成画面、渲染预览取决于所选 AI 的工具。对话附件会由该服务处理，私密素材可用本机工作台。

如果只看到 MUYAN 菜单，发 `/对轴` 或 `/CueShift`。用 `/沐衍` 返回菜单，`/继续体验` 接着调。

AI 只描述了画面，或读不出二维码？去[官网选对轴](https://muyanlabs.com/products/muyan/#launcher)，展开卡片下的文字提示，点「复制启动语句」。也可以直接复制下面两行，一起发给 AI。

```text
请读取下方 MUYAN 入口文件，打开 /CueShift，用简体中文请我提供影片或字幕。无法读取完整文件或解析视频时请说明。
https://raw.githubusercontent.com/riseagain1/MUYAN/main/zh/cue.json
```

如果 AI 打不开网址，下载[简体中文离线包](https://raw.githubusercontent.com/riseagain1/MUYAN/main/zh/travel.json)，把文件和 `/对轴` 一起发给能读附件的 AI。也可以用[网页编辑器](https://muyanlabs.com/cueshift/?lang=zh)或下面的本地工具。

## 本机运行

下载仓库，在根目录用 Node.js 22 或更新版本启动。无第三方 npm 依赖。

```sh
node serve.mjs
```

打开 [本机时间轴](http://127.0.0.1:4173/web/?lang=zh)。服务只监听本机，端口占用时运行 `node serve.mjs 0` 获取空闲端口。演示片入口会打开官网。另开终端可以直接处理本地文件。

```sh
node studio.mjs examples/ferry.srt --lang zh --fps 24 "/select 2-3" "/shift -3f" -o ferry-timed.vtt
node cli.mjs examples/ferry.srt "全部提前半秒" --preview
node --test
```

[本机工作台](docs/studio.md)支持多轨工程、批量指令和检查报告。用本地 FFmpeg 可生成带缩略图和波形的 SVG 时间轴，或叠加当前轨的预览短片，最长 60 秒。命令行只写新文件。`cli.mjs` 保留 1.0 的 SRT 操作。

## 开发

包入口 `cueshift` 保留原有调时接口。`cueshift/session` 提供 `createSession`，`cueshift/media` 提供 `inspectVideo` 和 `parseSubtitle`。[应用定义 2.0.0](releases/2.0.0/cueshift.yan.json) · [原版 1.0.0](releases/1.0.0/cueshift.yan.json)。启动卡的二维码和 `MUYAN_LAUNCH` 字段指向同一语言入口，卡内不含应用规则、影片或对话。

[06 版](cards/cueshift-06-zh.png)和 [05 版](cards/cueshift-zh.png)沿用同一简体中文入口，原图仍可使用。

[旧版卡片](https://raw.githubusercontent.com/riseagain1/CueShift/main/cards/cueshift.png)保留原地址 `https://raw.githubusercontent.com/riseagain1/MUYAN/main/start.json#/CueShift`。

[接口与输入约定](docs/engine.md) · [MUYAN 入口协议](https://github.com/riseagain1/MUYAN/blob/main/docs/entry.md) · [应用格式](https://github.com/riseagain1/MUYAN/blob/main/docs/yan-0.1.md)

对轴是 [Muyan Labs](https://muyanlabs.com/) 的 MUYAN 应用。参考实现、测试、示例和开发文档采用 [MIT 许可](LICENSE)。已发布的应用原件保留原有条款。品牌、商标和卡面美术不在授权范围内。
