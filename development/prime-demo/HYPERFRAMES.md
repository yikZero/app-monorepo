# Prime 权益视频：HyperFrames 流程

现在做 Prime 权益视频都用这一套（2026-12 起）：在模拟器上把演示场景跑到每个关键状态各截一张图（真实产品组件、固定数据），再用 [HyperFrames](https://github.com/heygen-com/hyperframes)（HTML + GSAP，本地 CLI 渲染成 MP4）把这些图拆成图层，按产品自己的动画常量做动画。镜头稳，节奏能逐帧调，改节奏不用回模拟器。

模拟器实录流程（`demo.mjs record / render / replay`，feature 目录）保留为 legacy，只用来复现以前那样做的视频，见 [FEATURE_GUIDE.md](FEATURE_GUIDE.md)。

## 目录

```text
development/prime-demo/hyperframes/
  package.json, package-lock.json   hyperframes 0.10.33、gsap 3.15.0，锁版本，只装这一份
  node_modules/                     npm ci --ignore-scripts（不进 git）
  _shared/                          公共层
    hf.mjs                          命令入口
    capture.sh                      截图脚本的公共部分（被各视频的 capture.sh source）
    measure.mjs                     从快照和截图像素量坐标，写 assets/layout.js
    stage.css, stage.js             构图（preset prime-393x852 的 3 倍）和排版、时间轴挂载
    motion.js                       产品曲线和转场：sheet 弹出 / 变高、SignGuard 卡片长出、推入 / 返回、iOS 导航推入
    taps.js                         点击提示
    beam.js                         SignGuard 检查中的流光
    hyperframes.json, template/     每个视频的 HyperFrames 配置和新视频模板
  <feature-id>/                     一个视频
    capture.sh                      截图步骤
    index.html                      图层和时间线
    assets/                         截图 + layout.js（capture.sh 生成，不进 git）
    lib/, hyperframes.json          hf.mjs 每次运行前从 _shared 和 node_modules 复制（不进 git）
```

每个视频目录只有「截图步骤 + 时间线」。场景代码在 `apps/mobile/prime-demo/scenes/`，fixture 在 `development/prime-demo/features/<feature-id>/fixture.json`。

为什么要复制 `lib/`：HyperFrames 渲染时会排除项目目录以外的脚本（符号链接也按真实路径算），`check` 和单文件 `snapshot` 也只认视频自己的目录。所以共享代码在 git 里只放 `_shared/` 一份，运行前复制进去。

## 命令

在仓库根目录运行（`demo.mjs hf …` 和直接跑 `hyperframes/_shared/hf.mjs …` 一样）：

```sh
cd development/prime-demo/hyperframes && npm ci --ignore-scripts && cd -   # 第一次

node development/prime-demo/demo.mjs new <feature-id>              # 从模板建视频目录
node development/prime-demo/demo.mjs hf capture <feature-id>       # 截图 + layout.js（占用模拟器）
node development/prime-demo/demo.mjs hf snapshot <feature-id> --at 1,3.5,6 --out <dir>
node development/prime-demo/demo.mjs hf check <feature-id>
node development/prime-demo/demo.mjs hf render <feature-id>        # $PRIME_DEMO_HOME/output/hyperframes/<id>/<时间>/master.mp4
node development/prime-demo/demo.mjs hf export <feature-id>        # 最新 master 的上传版（CRF 23），deliveries/<时间>/
node development/prime-demo/demo.mjs hf final <feature-id> --date <master 的日期 YYYYMMDD> --poster-frame <帧号>
```

`capture` 的端口默认取 `$GOOKO_PORT` 段（+1 Metro、+2 fixture），模拟器取 `PRIME_DEMO_UDID` 或 `demo.mjs setup` 存的那台。只有一台演示模拟器：同一时间只能有一个截图或录制，两个端口被占用时脚本直接退出。

`final` 把上传版和封面按 App 的命名放进 `output/hyperframes/<id>/final/`，再打一个只含 mp4 的 zip（交运维传 CDN；封面打包在 App 里，跟改引用的 PR 走），打印大小、sha256 和 ffprobe 参数。命名对不上 `primeFeatureIntroUtils.ts` 时会警告，以代码为准。

渲染确定：同一份截图和时间线，同一 GPU 模式下渲染两次 MP4 字节一致（`--no-browser-gpu` 的软件渲染和默认 GPU 模式不同，PSNR 约 53 dB）。两次渲染的 MD5 不同就是有帧没画全，要查，不要重渲碰运气。静态图因此用 `<img decoding="sync">`：以前的 CSS 背景图异步解码，图层缩放、旋转时偶尔整层空白一帧，关键帧抽查看不出来。

## 新视频

1. 场景：`apps/mobile/prime-demo/scenes/<scene>/`，登记到 `scenes/registry.ts`，写法见 [NEW_VIDEO.md](NEW_VIDEO.md) 第 1 节。要截的控件和状态都给 testID；产品组件缺 testID 时只加 testID，不改行为。
2. fixture：`features/<feature-id>/fixture.json`。数据用真实接口的原样返回（测试环境，okapi），注明抓取日期和来源；不连生产，不签名，不广播。
3. `demo.mjs new <feature-id>`，在 `capture.sh` 写步骤：`capture_start` → `shot` / `press` / `wait_for` → `measure`。中间状态停不住时，在 `capture_start` 的 fixture patch 里把延迟拉长（不要超过产品自己的超时）。
4. 在 `index.html` 写图层和时间线：截图切成 `.sprite`，产品的按下 / hover / 空白效果用 `.fill`，不手画界面；时长和曲线从 `lib/motion.js` 拿，动画是 t 的函数（`PrimeStage.mount({ end, onFrame })`）。
5. `hf snapshot` 先看关键帧，`hf render` 出预览，给 Yik 看过再出上传版。

## 公共层

| 文件 | 提供 |
| --- | --- |
| `stage.css` | `#root`、`.phone-stroke`、`.phone-body`、`#screen`、`#island`、`#taps`，以及 `.full`（整张截图）、`.layer`（全屏空层）、`.sprite`（截图里原位的一块）、`.fill`（纯色层） |
| `stage.js` | `PrimeStage`：`K`（px/pt）、`SCREEN`、`px`、`place(el, rect, radius)`、`fill(el, rect, color, radius)`、`centerOf`、`loadStills()`、`mount({ end, onFrame, timeline })`（返回时间轴，页面自己登记到 `window.__timelines.main`，HyperFrames 的 lint 在页面里找这一句） |
| `motion.js` | `PrimeMotion.CURVES`（easeOut、drawer、demoSheet、signGuardGrow、fadeIn、cross、outQuad）、`seg(t, start, duration, ease)`、`demoSheet`（弹出 420 ms、变高 300 ms、遮罩 0.2）、`signGuardCard(t, start, button, card, scale)`、`signGuardPush(t, push, back, scale)`、`navPush`、`sheetDismiss`（上层 sheet 收起、下层回到前面）、`quick(t, start)`（Tamagui 原生 `quick`：折叠、箭头、行透明度）；全局 `cubicBezier` |
| `taps.js` | `createTapGuide({ canvas, taps, screen, k })`，`taps` 每项 `{ at, x, y, clearBy? }`（pt）；`clearBy` 让提示在有东西长到它下面之前淡完 |
| `beam.js` | `createSignGuardBeam({ canvas, width, height, scale, on, off })`：产品 Web 版的画法，光晕按手机原生版（12 pt 描边 + blur 5） |
| `measure.mjs` | `center`（快照里某个 testID / label 的中心）、`ids`（某前缀的 testID 位置，按状态）、`signguard` / `signguard-line`（SignGuard 确认页：按钮、卡片、结果行从像素量） |
| `capture.sh` | `capture_start <feature-id> '<fixture patch>' [启动参数…]`、`shot`、`press`、`wait_for`、`wait_gone`、`center`、`measure`；退出时关会话、停 Metro 和 fixture 服务 |

演示 App 的启动参数：`-primeDemoViewport top`（393×517 视口，镜头不用动）由 `capture_start` 传，页面在系统自己的 sheet 里时先设 `CAPTURE_VIEWPORT=full`（见 `notifications-settings-page/capture.sh`）；`-primeDemoStills YES` 让 SignGuard 检查按钮不画流光（合成时由 `beam.js` 画）。

## 规范

- 手机上媒体区固定高 400pt、宽度撑满，视频 cover 居中裁：430 / 393 / 375 / 360pt 屏只看得到中间 1290 / 1179 / 1125 / 1080px。要看清的内容放在中间 1080px 以内；左上角返回按钮到 93pt（279px），封面上的内容避开它。检查时按这个裁，不要把整张缩到 393pt。
- 构图、点击提示、上传编码不随视频改（`stage.css`、`taps.js`、`demo.mjs export --crf 23`，见 [UPLOAD.md](UPLOAD.md)）。
- 画面上的界面都来自截图。动画只用产品的常量；产品里没有的动作（如「检查范围」的提亮）用产品已有的样式（hover、按下）表达。
- 镜头不动；一个容器一次入场；交叉淡化的几帧不要拿来做封面。
- 封面取结果完整出现的一帧（`hf final --poster-frame`），1920×1200，进 `packages/kit/assets/prime/`。

现有视频：[交易安全检查](TRANSACTION_SECURITY.md)、[客服优先](PRIORITY_SUPPORT.md)。全部视频的清单和是否过时见 [VIDEOS.md](VIDEOS.md)。
