# Prime 权益演示视频

Prime 权益页的介绍视频：设备 iPhone 15 Pro（393×852），成片 1920×1200 / 30fps；渐变、手机框、点击提示和编码沿用已确认的效果。现在的做法是模拟器截固定数据的真实组件静态图，再用 HyperFrames 按产品的动画常量合成（[HYPERFRAMES.md](HYPERFRAMES.md)）。

[HyperFrames 流程](HYPERFRAMES.md) · [新增一个 Prime 视频](NEW_VIDEO.md) · [视频清单](VIDEOS.md) · [上传规格](UPLOAD.md) · [Transaction security check](TRANSACTION_SECURITY.md) · [客服优先](PRIORITY_SUPPORT.md) · [换机与恢复](PORTABILITY.md) · [验收记录](VALIDATION.md) · [Blockaid 风险示例](BLOCKAID_EXAMPLES.md) · legacy：[配置与 feature 字段](FEATURE_GUIDE.md)、[低层命令](LOW_LEVEL.md)

个人维护的长期分支 `yikZero/app-monorepo:yikzero/prime-video-kit`，不向上游提交 PR。每个视频从它拉分支，做完 merge 回来（不 rebase），定期 merge 最新 `upstream/x`。9 月的旧分支 `yikzero/prime-transaction-security-video` 保留作历史参考。

## 日常命令

在仓库根目录运行。数据目录和端口通过环境变量指定（见下文“数据与端口”）。

```sh
node development/prime-demo/demo.mjs doctor record                     # 截图前：工具、模拟器、.app
node development/prime-demo/demo.mjs new <feature-id>                  # 新视频
node development/prime-demo/demo.mjs hf capture <feature-id>           # UI 或数据变了：重截
node development/prime-demo/demo.mjs hf snapshot <feature-id> --at 1,3 --out <dir>
node development/prime-demo/demo.mjs hf render <feature-id>            # 改了节奏：只重渲染
node development/prime-demo/demo.mjs hf export <feature-id>            # 认可后：上传版
node development/prime-demo/demo.mjs hf final <feature-id> --date YYYYMMDD --poster-frame N
```

### Legacy：模拟器实录

只用来复现 2026-09～12 用实录做的视频（交易安全检查 20260910 等），新视频不用：

```sh
node development/prime-demo/demo.mjs list
node development/prime-demo/demo.mjs check transaction-security-check
node development/prime-demo/demo.mjs record transaction-security-check
node development/prime-demo/demo.mjs render transaction-security-check --take latest
node development/prime-demo/demo.mjs export APPROVED_MASTER.mp4 --crf 23
node development/prime-demo/demo.mjs replay HISTORICAL_RENDER_DIRECTORY --take MATCHING_TAKE_DIRECTORY
```

实录命令每次输出到新目录，不覆盖旧版本，命令结束打印产物位置。`record` 自己启动并关闭演示 Metro 和 fixture 服务；只合成时不启动 App。`latest` 是该 feature 最近成功的原片，不是最近认可的成片，“最终版”压缩用明确的 MP4 路径。

## 数据与端口

| 变量 | 作用 | 默认 |
| --- | --- | --- |
| `PRIME_DEMO_HOME` | 数据根目录：`output/`（原片、成片、交付、启动日志、`.environment.json`）和 `native/OneKeyWallet.app` | 本目录（两个子目录都被 Git 忽略） |
| `PRIME_DEMO_METRO_PORT` | 演示 Metro 端口 | 8081 |
| `PRIME_DEMO_FIXTURE_PORT` | fixture 服务端口 | 4737 |
| `PRIME_DEMO_UDID` / `PRIME_DEMO_APP_PATH` | 覆盖 setup 保存的模拟器 / `.app` | — |
| `PRIME_DEMO_DERIVED_DATA` | `build-ios` 的 Xcode DerivedData | `~/Library/Caches/onekey-prime-demo/native-build` |

端口在运行时传给 App（启动参数），不进 JS bundle，换端口不会让 Metro 缓存失效。同一台机器上多个 checkout 同时录制时，各用各的端口；专用模拟器只有一个，一次只录一条。

Gooko 主机（Zero-Macmini）上的数据目录是 `$GOOKO_SHARED_DATA_DIR/prime-video/`（`/Users/yikzero/.gooko/users/uc6c4a185/data/prime-video/`）：

```text
prime-video/
  output/hyperframes/<feature-id>/<时间>/master.mp4, deliveries/   HyperFrames 母版和上传版
  output/hyperframes/<feature-id>/final/   交付：上传版、封面、zip
  output/features/<feature-id>/{takes,renders,deliveries}/   legacy 实录的原片、母版、上传版
  output/references/                    线上已有的参考视频
  output/.environment.json              setup 写的模拟器 UDID / runtime
  native/OneKeyWallet.app, build.json   专用模拟器包和构建记录
  restore/                              9 月 Release 归档（tar.gz + sha256）和 legacy 素材
  prime-video-kit-20261210.zip          9 月工具包快照
```

## 配置如何组织

```text
development/prime-demo/
  demo.mjs                 日常命令入口（new、hf 交给 hyperframes/_shared/hf.mjs）
  hyperframes/             HyperFrames：_shared/ 公共层 + 每个视频的 capture.sh / index.html（见 HYPERFRAMES.md）
  presets/prime-393x852.json   共用构图（hyperframes/_shared/stage.css 是它的 3 倍）
  features/<feature-id>/   fixture.json；legacy 实录另有 feature.json / camera.json / taps.json
  dapp/index.html          Rewards 本地 dApp（fixture 服务提供）
  run.mjs, scripts/        录制编排、Detox 点击、fixture 服务
  compose.mjs, export.mjs  合成与导出（只依赖 Node + FFmpeg）
  still.mjs                截图合成进 1920×1200 画面，录制前看设计用
apps/mobile/prime-demo/    App 内演示壳：入口、Metro 配置、场景、stub（见 NEW_VIDEO.md）
```

legacy 实录的配置：

| 要调整什么 | 改哪里 | 是否重录 |
| --- | --- | --- |
| 金额、站点、账户展示数据 | `fixture.json` | 是 |
| 真实操作及等待时间 | `feature.json` 的 `capture.steps` | 是 |
| 结果停留时间 | `feature.json` 的 `compose`，或 `--hold` | 否 |
| 镜头速度、距离、加减速 | `camera.json` | 否 |
| 点击提示位置、轻重、时长、开关 | `taps.json`，临时隐藏用 `--no-taps` | 否 |
| 渐变、手机位置、边框、圆角 | preset | 否 |
| 页面结构或交互 | `apps/mobile/prime-demo/scenes/` | 是 |

Rewards 的书签、dApp 页头和签名页图标共用 `apps/mobile/prime-demo/assets/rewards.png`；编辑同目录 SVG 后导出为 512×512 PNG，再重录。

客服优先 `priority-support` 见 PRIORITY_SUPPORT.md。Transaction security check 的录屏从 2026-12-11 起有两个版本：上方视角版镜头固定，演示在 393×517pt 的视口里排版；全高版 `transaction-security-check-full` 用真实布局、镜头下移（见 TRANSACTION_SECURITY.md）。需要移动镜头的 feature 仍可用 moves：镜头绑定实际操作节点：配置移动时长和事件前后到位时间，脚本从每次原片的节点推算开始时间。`arriveBefore` 提前到位，`arriveAfter` 事件后到位，二选一。

## App 接入方式

演示壳完全由单独的 Metro 配置驱动，钱包本身的代码路径不变：

- 截图（`hf capture`）和实录（`record`）都在 `apps/mobile` 下运行 `yarn react-native start --config prime-demo/metro.config.js`。这份配置包装 App 的 Metro 配置，把 App 请求的入口换成 `prime-demo/entry.ts`，并把 `backgroundApiProxy`、`appStorage` 等换成内存 stub，缓存单独命名。
- 专用 `.app` 是普通 Debug 模拟器包（`demo.mjs build-ios`，用仓库自己的 Podfile.lock）。Detox 启动它时带 `-RCT_jsLocation localhost:<Metro 端口>` 和 `-primeDemoFixtureOrigin http://localhost:<fixture 端口>`，所以 App 连到演示 Metro、演示 JS 连到 fixture 服务。
- 截图时 agent-device 用同样的启动参数打开 App，另加 `-primeDemoStills YES`（检查按钮不画流光，由合成画）。
- 产品代码只加了一个 testID：新版确认页风险行 `sign-guard-line-<line.id>`（`SignGuardFindingDetails.tsx`），不影响行为。`apps/mobile/index.ts`、`metro.config.js`、`package.json`、环境变量都没有改。

JS / TS 页面改动直接重录；React Native、Expo 或原生依赖变化（`doctor record` 会提示 `.app` 与 Podfile.lock 不匹配）时先 `build-ios`。

## 复现历史版本

HyperFrames 视频：同一份截图（`assets/`）和同一版 `index.html` 渲染出来逐帧一致；截图不进 git，要复现就留着那次的 `assets/`，或在同一 App 版本上重截（重截的图和原图逐像素一致或 PSNR 100 dB 以上，见 VALIDATION.md 2026-12-15）。

legacy 实录：`render` 用当前 feature 配置；`replay <render 目录>` 用那次冻结的配置和原片，输出到新目录，原片摘要会校验。跨机器重放画面一致，但 x264 线程数随 CPU 核数变化，文件字节不保证相同（见 VALIDATION.md 2026-12-10）。

旧 SignGuard / Permit2 场景只保留合成兼容：它的 take 和 render 快照仍可 `render` / `replay`，App 里已没有这个场景，`record` 会拒绝。

## Skill

Skill 源在 `skill/onekey-prime-video/`，面向 Gooko 编写（数据目录、端口取自 Gooko 环境变量），只写决策和规范；脚本与参数只在本仓库维护。Gooko 共享技能 `~/.gooko/shared/skills/onekey-prime-video/` 要由 Yik 审过后同步成同一份。
