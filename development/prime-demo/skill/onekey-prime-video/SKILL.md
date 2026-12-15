---
name: onekey-prime-video
description: 制作和维护 OneKey Prime 权益介绍页的演示视频（模拟器截真实组件静态图 → HyperFrames 按产品动画常量合成 1920×1200 绿底手机框 MP4）：新增权益视频、UI 变了重截、只改节奏重渲染、出上传版和交付 zip、复现历史版本。在 Gooko 的 app-monorepo session 里用。不用于 Prime 数据报表或线上安全检测验收。
---

# OneKey Prime 权益视频

工具在 app-monorepo 的 `development/prime-demo/`（`hyperframes/` 合成，`features/<id>/fixture.json` 数据）和 `apps/mobile/prime-demo/`（App 内演示场景），只维护在 fork 的长期分支 `yikZero/app-monorepo:yikzero/prime-video-kit`，不提上游 PR。本技能只管选操作和守规范；命令参数以 checkout 里的 `HYPERFRAMES.md`、`NEW_VIDEO.md`、`UPLOAD.md` 为准。

## 1. 准备 checkout 和环境

- 从 `yikzero/prime-video-kit` 拉一个分支做这个视频，做完 merge 回去（不 rebase，签名提交，推 fork）。要在最新 x 上做时先 merge `upstream/x`；x 带进原生改动时跑 `demo.mjs doctor record`，提示 `.app` 与 Podfile.lock 不匹配才 `build-ios`。
- 依赖：仓库 `node_modules` 由 Gooko setup 装；HyperFrames 只装一份：`cd development/prime-demo/hyperframes && npm ci --ignore-scripts`。
- 每个命令前：

```sh
export PRIME_DEMO_HOME="$GOOKO_SHARED_DATA_DIR/prime-video"
export PRIME_DEMO_METRO_PORT=$((GOOKO_PORT + 1)) PRIME_DEMO_FIXTURE_PORT=$((GOOKO_PORT + 2))
```

- 大文件（截图、母版、上传版、交付、`.app`）都在 `$PRIME_DEMO_HOME`，不进 git。
- 读 `development/prime-demo/HYPERFRAMES.md`；新权益再读 `NEW_VIDEO.md`；全部视频的现状在 `VIDEOS.md`。

## 2. 按要改什么选操作

| 要做什么 | 操作 |
| --- | --- |
| 新权益 | 写场景（`apps/mobile/prime-demo/scenes/`，登记 `registry.ts`）和 fixture，`demo.mjs new <id>`，写 `capture.sh` 步骤和 `index.html` 时间线，`hf capture` → `hf snapshot` → `hf render` |
| UI、文案、数据变了 | 改场景或 fixture，`hf capture <id>` 重截，`hf render`；位置都从 `layout.js` 来，时间线一般不用动 |
| 只改节奏、停留、点击时机 | 改 `index.html` 的节拍，`hf snapshot` / `hf render`，不用模拟器 |
| 出上传版和交付 | 对认可的母版 `hf export <id>`，再 `hf final <id> --date <母版日期> --poster-frame <帧号>` |
| 复现历史 | HyperFrames 视频：同一份 `assets/` + 同一版 `index.html` 渲染逐帧一致，没有原图就在同一 App 版本上重截。2026-09～12 的实录视频用 legacy 的 `demo.mjs replay`；9 月以前外部做的视频没有工程，只能重做 |

都用 `node development/prime-demo/demo.mjs new|hf …`。改完一个视频，主动看一眼 `VIDEOS.md` 并更新那一行。

## 3. 不变的规范

- 上传规格：H.264 High L5.0、1920×1200、30fps、yuv420p tv、BT.709 三项、无音轨、faststart，只用 `demo.mjs export --crf 23`（`hf export`）。体积超出现有区间（约 0.45～1.43 MB）先缩短停留，再考虑改 CRF，改要问 Yik。
- 构图和点击提示在公共层（`_shared/stage.css`、`taps.js`），不按视频改；不取旧片的色，不调色。
- 画面上的界面全部来自截图；只允许画产品自己的按下、hover、空白和灵动岛。动画只用产品的常量（`_shared/motion.js` 里的曲线和时长，新动作先去产品代码里找）；产品里没有的动作（如「检查范围」）用产品已有的样式表达，不发明 UI。镜头不动，一个容器一次入场。
- fixture：接口数据用测试环境真实接口的原样返回（okapi），在 `metadata` 注明抓取日期和来源；服务端结果会变，存下来用，不在截图时去取。地址和域名用查过未注册、无链上记录的。
- 安全：不建真实钱包，不签名，不广播，不连生产；确认页上不勾风险、不点确认。不把 fixture 说成线上检测结果。
- 权益名和界面词用 App 的 i18n 文案（`primeFeatureIntroUtils.ts` 里的 title key，例如 Transaction security check / 交易安全检查、Priority support / 客服优先）。新文案走 i18n 流程定稿，不在视频里自造。

## 4. 验收与交付

1. 先给 Yik 关键帧（`hf snapshot`，拼成一张）和预览母版，他认可节奏后再出上传版。
2. contact sheet 逐格看：`agent-device record contact-sheet <mp4> --out $GOOKO_EVIDENCE_DIR/<名字>.png`，看首帧、每一步、转场中间、结尾。
3. 上传版对母版逐帧 SSIM / PSNR，原尺寸裁图看转场、流光这类细节；ffprobe 核对规格和 moov 在 mdat 前。
4. 文件名按 `primeFeatureIntroUtils.ts`：视频 `prime-feature-<id>-<母版日期>.mp4`，封面 `<id 下划线>_poster.png`，对不上以代码为准并告诉 Yik。
5. 封面 1920×1200 8-bit RGB，取结果完整出现的一帧，避开推入 / 返回交叉淡化的几帧和点击提示；进 `packages/kit/assets/prime/`。权益页起播时封面 220 ms 淡到视频第一帧。
6. `hf final` 的 zip 里只放 mp4，交 marulong 上传 CDN（经 Oki 或 Yik，不自己发）。
7. 另开 PR 改 `primeFeatureIntroUtils.ts` 的文件名日期并换封面；CDN 上线、下载回来 sha256 和交付文件一致之后，才在 #app-review 发 review。上传、改引用、发消息都等 Yik 明确要。
8. 汇报：zip / mp4 / 封面的绝对路径、大小、ffprobe 参数、抽帧检查结果；在 `VALIDATION.md` 顶部记一笔。

## 5. 踩过的坑

- 新域名第一次查 check-host 是 unknown（三个来源都没记录），Blockaid 扫过之后再查可能变 security / "Verified Site"，未注册的也一样；要「未验证站点」就用首查的原样返回。旧的 `season3-rewards.com` 现在被判 malicious，不要再用。
- 中间状态拉长不能超过产品自己的超时：交易安全检查 10 秒放弃，检查中最多拉到 9 秒，否则截到 "incomplete"。
- 推入 / 返回的交叉淡化有约 3 帧两页文字叠在一起，是产品本身的样子，不要去掉，也不要拿来当封面或关键帧。
- 截图在 sheet 外带着灰色遮罩：页面跟着 sheet 顶边移动时只裁 sheet 那一块（到 509 pt），四角用比 iOS 圆角略靠里的圆。
- 点击提示叠在随后长出来的元素上会显成深色半圆或残影：给它 `clearBy`。
- 演示模拟器全机只有一台（`OneKey Prime Demo 393x852`）：Booted 而且不是你开的，就是别的 session 在用，等它结束，不要关。端口只用 `$GOOKO_PORT` 段，不用 8081 / 4737。
- agent-device 截图要等模拟器状态栏空闲，别的会话占着时会等很久，短暂的中间状态可能等没了；`capture.sh` 失败先看是不是有人在用。
- yarn 起的 Metro 会留下 node 进程占着端口，`capture.sh` 退出时按端口清理；手动起的服务结束后自己停。
- SignGuard 卡片、按钮不在无障碍树里，位置从截图像素量（`measure.mjs signguard`）；selector 点击在演示视口里会被判成被工具栏挡住，按坐标点。
- HyperFrames 不执行项目目录外的脚本（符号链接也不行），所以公共层由 `hf.mjs` 复制进每个视频的 `lib/`，不要改成 `../` 引用。
- 全目录跑 `oxfmt` 会把老文档的表格重新对齐，只格式化改过的文件；cspell 不认识的词改措辞，不加进词表。
