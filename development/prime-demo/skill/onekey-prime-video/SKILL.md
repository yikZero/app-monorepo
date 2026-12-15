---
name: onekey-prime-video
description: 制作和维护 OneKey Prime 权益介绍页的演示视频（iPhone 15 Pro 真实组件录屏 → 1920×1200 绿底手机框 MP4）：新增权益视频、UI 更新后重录、调镜头和点击提示、压缩导出上传版、复现历史版本。在 Gooko 的 app-monorepo session 里用。不用于 Prime 数据报表或线上安全检测验收。
---

# OneKey Prime 权益视频

工具在 app-monorepo 的 `development/prime-demo/`（录制、合成、导出）和 `apps/mobile/prime-demo/`（App 内演示场景），只维护在 fork 分支 `yikZero/app-monorepo:yikzero/prime-video-kit`，不提上游 PR。本 skill 只负责选操作和准备环境；脚本、参数和详细说明以 checkout 里的文件为准，不在这里复制。

## 1. 准备 checkout

需要一个 `yikzero/prime-video-kit` 分支的 worktree：

- 当前 session 的 worktree 已经是这个分支（`git branch --show-current`），直接用。
- 否则在本 session 的 worktree 里 `git fetch origin yikzero/prime-video-kit` 后合并或切过去；任务要求在最新 x 上做时，先 `git fetch upstream x` 再把 x 合进来，冲突集中在 `apps/mobile/prime-demo/` 和 `SignGuardFindingDetails.tsx` 的一个 testID；合完先用 still.mjs 截图看确认页有没有变。
- 依赖：`node_modules` 由 Gooko 的 setup 装好；缺了就 `yarn install --immutable`。

然后读 `development/prime-demo/README.md`，新增视频再读 `NEW_VIDEO.md`。

## 2. 环境变量（每个命令前都要）

```sh
export PRIME_DEMO_HOME="$GOOKO_SHARED_DATA_DIR/prime-video"
export PRIME_DEMO_METRO_PORT=$((GOOKO_PORT + 1))
export PRIME_DEMO_FIXTURE_PORT=$((GOOKO_PORT + 2))
```

- `PRIME_DEMO_HOME` 放所有大文件：`output/`（原片、母版、上传版、启动日志、模拟器 UDID）、`native/OneKeyWallet.app`（专用模拟器包和 `build.json`）、`restore/`（9 月 Release 归档）。Yik 的路径是 `/Users/yikzero/.gooko/users/uc6c4a185/data/prime-video`。这些文件不进 Git。
- 端口用本 session 的 `$GOOKO_PORT` 段，不要用 8081 / 4737。
- 专用模拟器 `OneKey Prime Demo 393x852`（iPhone 15 Pro，iOS 27.2）全机只有一个：`xcrun simctl list devices | grep "OneKey Prime Demo"` 显示 Booted 且不是你启动的，就是别的 session 在录，等它结束，不要关它。

## 3. 按改动选操作

| 要做什么 | 操作 |
| --- | --- |
| 新权益、新页面流程 | 按 `NEW_VIDEO.md` 写 App 场景 + feature 目录，然后 `record` |
| UI、文字、金额、图标、真实操作或等待变化 | 改场景 / fixture / `capture.steps` 后 `record` |
| 镜头快慢、距离、点击气泡、结束停留 | 改 camera / taps / compose 后 `render --take latest`（或指定 take） |
| 已认可画面，要上传版 | 对认可的母版 `export --crf 23` |
| 复现历史画面 | `replay <render 目录> [--take <take 目录>]` |
| 原生依赖变了（`doctor record` 报 `.app` 与 Podfile.lock 不匹配） | `build-ios`（约 8 分钟） |

```sh
node development/prime-demo/demo.mjs list
node development/prime-demo/demo.mjs check <feature-id>
node development/prime-demo/demo.mjs doctor record
node development/prime-demo/demo.mjs record <feature-id>
node development/prime-demo/demo.mjs render <feature-id> --take latest
node development/prime-demo/demo.mjs export <母版 demo.mp4> --crf 23
```

`latest` 是最近成功的原片，不是最近认可的成片；Yik 说“最终版”时用他给的或 VALIDATION.md 里写明的那个 MP4。录制失败时 take 目录里仍有 `raw.mp4`，先看它卡在哪一屏，再看 `$PRIME_DEMO_HOME/output/.startup/<时间>/metro.log`。

Transaction security check 有两个版本，同一套 fixture 和步骤：`transaction-security-check`（上方视角版，`capture.viewport: top`，393×517 演示视口、镜头固定）和 `transaction-security-check-full`（全高版，`extends` 前者，`viewport: full` 真实布局 + 原生 sheet，镜头下移到 246）。改数据、步骤、停留只改前者，两版都要重录；只改全高版镜头就 `render transaction-security-check-full --take latest`。说明见 `TRANSACTION_SECURITY.md`。

客服优先 `priority-support` 只在分支 `yikzero/prime-video-priority-support`（合了 #15142），说明见 `PRIORITY_SUPPORT.md`；#15142 合进 x 之前在那个分支上重录。

## 4. 不要改的东西

- 构图 preset `presets/prime-393x852.json`（渐变 `#39DB00 → #00C9A5`、机身位置、圆角、描边）、点击提示样式（半径 14、0.46、涟漪 `#A8B3AE` 0.28、0.85s）、镜头曲线 `smootherstep` / 1.0s、上传规格（H.264 High、CRF 23、faststart、无音轨、BT.709）。任务明确要改时才动。
- 不从旧片取色替换背景，不加调色。
- 演示场景只用固定数据：不接真实账户、不签名、不广播；Transaction security check 结尾不勾选风险、不点确认。不把本地 fixture 说成线上检测结果。
- 镜头和提示时间绑定实际操作节点；要改点击时机就改 `capture.steps` 并重录，不手填绝对秒数凑。

## 5. 验收和交付

- 看成片：`agent-device record contact-sheet <demo.mp4> --out $GOOKO_EVIDENCE_DIR/<名字>.contact-sheet.png`，用 read 工具打开逐格看首帧、每一步、结尾。需要对比时用 ffmpeg 在同一节点时刻各抽一帧 `hstack`。原片是可变帧率，抽帧用合成后的 30fps 母版。
- 上传版用 ffprobe 核对 1920×1200 / 30fps / High / yuv420p / BT.709 / 无音轨，以及 moov 在 mdat 前；报文件大小和时长（线上现有 0.45～1.43 MB）。
- 交付：母版、上传版、封面的绝对路径，contact sheet，和这次改了哪些配置。每次环境或节奏变化在 `VALIDATION.md` 顶部加一段记录。
- 提交到 `yikzero/prime-video-kit` 并推 fork（`git push origin`）；上传 CDN、改 `primeFeatureIntroUtils.ts` 的引用、提上游 PR，都要 Yik 明确要求才做。
