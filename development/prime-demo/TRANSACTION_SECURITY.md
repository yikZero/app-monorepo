# Transaction security check 演示

这条视频对应 Prime 的 Transaction security check 权益。2026-12-11 起演示的是 x 上的新版确认页（SignGuard，[#15046](https://github.com/OneKeyHQ/app-monorepo/pull/15046)）：真实 iOS WebView 发起请求，确认 sheet 里是产品的 `MessageConfirm` 整页，包括 SignGuard 检查按钮、风险卡片、Transaction security check 详情页和底部按钮。

2026-12-14 起交付的是 HyperFrames 版（`hyperframes/transaction-security-check/`，见下面「HyperFrames 版」和 [HYPERFRAMES.md](HYPERFRAMES.md)）：同一个场景和 fixture 截五张静态图，按产品的动画常量合成，加了「检查范围」（依次提亮站点行和风险行）、结尾返回确认页，详情页完整停 3.45 秒。下面两个录屏版本留作对照和备用。

同一套 fixture 和 `capture.steps` 出两个版本，构图都用 `presets/prime-393x852.json`：

| feature | 布局 | 镜头 |
| --- | --- | --- |
| `transaction-security-check`（上方视角版） | `capture.viewport: top`：393×517pt 演示视口，确认 sheet 由演示自己画 | 固定不动 |
| `transaction-security-check-full`（全高版） | `capture.viewport: full`：完整 393×852 真实布局，确认 sheet 是和 App 相同选项的原生 form sheet，dApp 带浏览器底栏 | 点 Claim 后 0.4 秒起步、1.0 秒 `smootherstep` 下移到 246 设计像素（上限），停在那里到结尾 |

全高版的 `feature.json` 只写 `extends: ../transaction-security-check/feature.json` 和与之不同的 `camera`、`capture.viewport`，其余（fixture、taps、步骤、停留）都从上方视角版继承，改一处两版同时生效。全高版到 246 之后，结果卡片、底部按钮和详情页都在可见区里：详情页 sheet 比确认页矮，底边仍在屏幕底，往回移会切掉详情下半部分，所以结尾不回移。

## HyperFrames 版（当前交付）

```sh
node development/prime-demo/demo.mjs hf capture transaction-security-check   # 约 50 秒
node development/prime-demo/demo.mjs hf render transaction-security-check
node development/prime-demo/demo.mjs hf export transaction-security-check
```

`export` 自带的 `poster.png` 是第一帧（dApp 页）。这条片子的封面按 Yik 的要求取结果卡片完整出现的第 135 帧（4.5 秒），从上传版里取：

```sh
node development/prime-demo/demo.mjs hf final transaction-security-check --date 20261214 --poster-frame 135
```

权益页播放时封面在 220 ms 内淡出、露出视频第一帧，所以起播时会从卡片淡到 dApp 页。


### 截图

`capture.sh` 跑的是 `demo.mjs record transaction-security-check` 的同一个场景（viewport `top`，自绘浮动 sheet），和录屏有两处不同：

- 启动参数 `-primeDemoStills YES`：演示 Metro 把 `SignGuardFooter` 引用的流光组件换成 `apps/mobile/prime-demo/stubs/signGuardBorderBeam.tsx`，带这个参数时不画流光，检查中的按钮截出来是干净的灰底。不带参数（录屏）时原样渲染产品组件。
- 检查时长 `scanDelayMs` 设为 9 秒，够截下检查中的状态。产品在 10 秒时放弃检查（`useTransactionSecurityCheck` 的超时），显示「Transaction security check incomplete」，所以不能再长。

截图走 agent-device（`--pixel-density 3`）。别的会话占着这台模拟器的状态栏时，agent-device 会先等它释放，检查中的状态可能等没了，脚本会报错退出。

| 文件         | 状态                                                                                     |
| ------------ | ---------------------------------------------------------------------------------------- |
| `1-dapp`     | dApp 页，Claim 按钮                                                                      |
| `2-checking` | 确认 sheet，SignGuard 按钮检查中（无流光）                                               |
| `3-result`   | 结果卡片：风险行、站点行、Proceed at my own risk、Confirm / Reject；页头站点名前多了标记 |
| `4-details`  | Transaction security check 详情页，sheet 变矮                                            |
| `5-back`     | 返回后的确认页（和 `3-result` 的 PSNR 62.8 dB）                                          |

`measure.mjs signguard` 写 `layout.js`（pt）：页头站点名、sheet 顶边、返回键、Claim 来自 agent-device 快照；SignGuard 的页脚（按钮、卡片、结果行）不在无障碍树里，从像素量：按钮是 #f0f0f0 的胶囊，卡片是 1 px 的 borderSubdued 描边（亮度 224），结果行按有墨迹的像素行分组（同一条结果里行距 9–10 pt，两条之间 16 pt 以上）。UI 变了重截即可。

### 合成

`index.html` 只有这个视频的图层和节拍；sheet 弹出 / 变高、卡片长出、推入 / 返回、流光、点击提示都在公共层（`lib/motion.js`、`lib/beam.js`、`lib/taps.js`）。sheet 里的一切按 (393−16)/393 缩放，坐标都用画面上的实际位置。

- sheet：dApp 静图 + 20% 黑遮罩在下；sheet 自带白底，每一页只裁 sheet 那一块（8 pt 内缩、到 509 pt），四角是 48 pt 的圆，比 iOS 38 pt 的连续圆角略靠里，页面跟着 sheet 顶边移动时不会把截图里 sheet 外的灰底带进来。
- 流光：产品 Web 版的画法（`SignGuardBorderBeam.tsx`），颜色、窗口、线宽取自 `signGuardBeam.ts`；光晕按手机原生版画（12 pt 描边加 blur 5，Web 版用叠描边近似只是因为 Safari 不支持 canvas filter），淡入淡出用原生的 `bezier(0.25, 0.1, 0.25, 1)`。和真机录屏的对比见 VALIDATION.md。
- 卡片长出：产品 `SURFACE` 的白底、发丝描边和两层阴影，从按钮的位置和大小长到卡片（`signGuardCard.ts` GROW），上面一层按钮灰在 210 ms 里变淡；按钮上的标志 120 ms 上移 6 pt 淡出；卡片内容（取自 `3-result`）175 ms 后上移 6 pt 淡入。
- 检查范围：结果出来后先提亮站点行，再提亮风险行，用的是结果行自己的 hover 样式（`$bgHover`，圆角 20）。按下风险行是整行 0.6 透明度（产品的 `pressStyle`）；按下返回键是 `$bgActive`。
- 推入和返回（`SignGuardPush.tsx`）：sheet 顶边按 `ConfirmSheet` 的曲线 300 ms 移到新高度，两页都跟着顶边走。推入时详情上升 16 pt、140 ms 淡入，确认页 100 ms 淡出；返回时详情下沉 8 pt、两页 140 ms 交叉。交叉的约 3 帧里两页文字重叠，这是产品本身的样子。

镜头全程不动。节奏（秒）：

| 秒        | 动作                                                     |
| --------- | -------------------------------------------------------- |
| 0–1.2     | dApp 页                                                  |
| 1.2       | 点 Claim（提示在 sheet 滑到点击位置前淡完）              |
| 1.5       | sheet 420 ms 滑入，流光 600 ms 淡入、1.96 秒一圈         |
| 3.6       | 检查结束：流光 160 ms 淡出，卡片长出，页头站点名出现标记 |
| 5.0 / 5.8 | 提亮站点行 / 风险行，各 200 ms                           |
| 6.6       | 按下风险行                                               |
| 6.75      | 推入详情页，7.05 起完整停 3.45 秒                        |
| 10.5      | 按下返回                                                 |
| 10.65     | 回到确认页，停到 12.5                                    |

## 演示内容

dApp 页面 → 点 Claim → Permit2 签名请求弹出 → SignGuard 检查（扫光按钮）→ 风险卡片 "Address flagged for malicious activity" → 打开 Transaction security check 详情，停在详情页结束（只停一段，够读完）。"Proceed at my own risk" 保持未勾选，不点 Confirm。

[#15129](https://github.com/OneKeyHQ/app-monorepo/pull/15129) 起新版确认页是默认（旧版只能用开发者设置 `legacyConfirmLayout` 切回），`newConfirmLayout` 设置已删除。演示入口 `apps/mobile/prime-demo/entry.ts` 不再注入任何开发者设置，和普通用户的 App 一样。

页面要的后台数据由场景按 fixture 回答（`scenes/transactionSecurityCheck/services.ts`，经 `stubs/backgroundApiProxy.ts` 的 `setPrimeDemoServiceOverrides`）：

| 页面调用 | fixture 字段 | 说明 |
| --- | --- | --- |
| `serviceSignatureConfirm.parseMessage` | `signatureParse` | 按 `pageModel/__fixtures__/permit2_eoa.json` 等录下的 parse-signature 真实返回格式写 |
| `serviceSignatureConfirm.checkTransactionSecurity` | `securityResponse` | 等 `scanDelayMs` 后返回；开始时报 `securityPending`，结果画出后报 `securityResultReady` |
| `serviceDiscovery.checkUrlSecurity` | `siteSecurity` | 站点检查 |
| `servicePrime.getLocalUserInfo` | 固定 Prime 有效 | 让页面跑 Prime 检查 |
| `serviceAccount.getAccount` / `getWallet` 等 | `accountAddress`、`accountLabel` | From 行显示 "Wallet 1 / Account #1"，钱包已备份 |

开场由 `fixture.json` 的 `opening` 决定：

| `opening` | 首帧 | 怎么进入签名 |
| --- | --- | --- |
| `browser`（缺省，9 月版本） | Browser 首页书签 | 点书签 → dApp → 点 Claim |
| `dapp`（当前） | dApp 页面 | 点 Claim |
| `request` | dApp 页面 | 0.4 秒后页面自己按下 Claim（同一条请求路径，没有点击提示） |

换开场要同时改 `feature.json`：`browser` 的就绪 marker 是 `browserReady`，要加回 `openDapp` 步骤；`dapp` / `request` 用 `dappVisible`（`request` 还要删掉 `requestSignature` 步骤，改为等 `securityResultReady`）。

dApp 页面（`dapp/index.html`）是白底单屏：品牌标记、奖励金额、一个主按钮和一行小字，内容都在机框可见区（屏幕上方约 497pt）内。浏览器外壳（`BrowserChrome.tsx`）是 x 上 iPhone 内置浏览器的静态复刻：左上关闭、右上账户胶囊、底部地址栏，用的是同一个 `BrowserChromeCapsule`；真实组件要读后台的标签页和连接账户，演示里不跑后台。

## 上方视角版：固定镜头和演示视口

成片只露出手机屏幕上方约 497pt（画布高 400，屏幕从 y=56 开始，272 宽对应 393pt）。上方视角版镜头不移动，所有内容都排在这一块里。录制时 `capture.viewport` 作为启动参数 `-primeDemoViewport top` 传给 App，`core/viewport.ts` 读到后才收窄；不传或传 `full` 就是完整布局：

- 演示根节点（`apps/mobile/prime-demo/index.tsx`）只渲染 393×517pt 的容器，`core/viewport.ts` 把 `Dimensions` 的 window 高度改成 517，容器里的 SafeAreaProvider 底部 inset 为 0。Dialog / Toast 的宿主也在容器里。
- 确认 sheet 不走 iOS 原生 form sheet（UIKit 总是铺满整屏），由 `ConfirmSheet.tsx` 按 iOS 26 浮动 sheet 的样子自己画：左右和底部各缩进 8pt、按 (393-16)/393 缩小、圆角、grabber、背后 20% 黑色遮罩、0.42 秒滑入，高度变化时 0.3 秒缓动。里面仍是 `ConfirmSheetHeightProvider` + 模态导航 + 真实 `MessageConfirm`，sheet 多高由页面自己定。
- 517 的由来：浮动 sheet 底边在容器底上方 8pt，即 509pt，比可见区多 12pt，看起来是贴着屏幕底边延伸下去；底部按钮离 sheet 底 20pt，下沿在 489pt，可见区内还留 8pt。
- dApp 的浏览器底栏在真实屏幕上也在可见区以下，上方视角版不画（全高版画）。
- `camera.json` 只有一个 `{ at: 0, y: 0 }` 关键帧。

和真实 App 的差异：等于把页面放在一台只有 517pt 高的 iPhone 上。确认 sheet 的最大高度是窗口的 85%（约 458pt），比 iPhone 15 Pro 上矮，风险结果出现后正文要在 sheet 里滚动，卡片上方只露出 Network 和 From 两行（真机上能看到 Approve to 和到期时间）。sheet 是 JS 画的，滑入和高度动画用的是近似曲线，不是系统的弹簧；遮罩、圆角、缩进按 iOS 26 的数值。页面内容、文字、按钮和交互本身都是产品组件。

## 数据

全部是本地固定数据，检查结果由 fixture 注入，不证明线上服务能检出这个站点或地址。不创建钱包，不签名，不广播。

- 站点 `https://rewards-season3.app`（2026-12-14 起）：查过未注册（RDAP 404、无 NS 记录）。名字贴合页面上的 "Season 3 rewards"。之前用的 `season3-rewards.com` 在 2026-12-14 用测试环境 check-host 查，被 Blockaid 判为 high（"Malicious site"），和 fixture 写的 unknown 对不上，所以换掉。
- 账户 `0x3389…37D8`、spender `0x4b77…fE32`：随机生成的 EIP-55 校验和地址，2026-12-11 在以太坊主网查过无代码、nonce 0、余额 0，不是任何已知合约或攻击者地址。
- 授权：Ethereum 上 USDC（主网合约）经 Permit2 无限额授权，签名截止 2027-01-10、授权到期 2027-03-11，钱包 USDC 余额 4,820.35。spender 标签只有 "Initial interact"（首次交互），不带 EOA 告警，让红色结论只来自 Prime 检查。
- 检查结果：`level: high`、`known_malicious_interaction`、"Address flagged for malicious activity / An address in this transaction is associated with risk."，取自 `shared/src/utils/transactionSecurityUtils.test.ts` 里标注为线上接口格式的返回；特征行用 Blockaid `KNOWN_MALICIOUS_ADDRESS` 的原文 "This address has recorded malicious activity"（[Blockaid 返回示例](https://docs.fordefi.com/developers/transaction-screening)）。
- 站点检查 `siteSecurity`：测试环境 `GET /utility/v1/discover/check-host`（okapi，借托管 Chrome 里 OneKey Web 的登录态）对 `rewards-season3.app` 第一次查询的原样返回，2026-12-14：`level: unknown`，scam-sniffer / goplus / blockaid 三个来源都是 unknown，`detail` 为 "Unknown Site"。"rewards-season3.app isn't verified" 这一行的文字、灰色问号图标和位置都是产品代码画的（`signGuardVerdict.ts`：站点结果不是 critical / warning 时就是这条中性行，`sign_guard_site_not_verified__title`），不是演示另外造的；它表示站点没有被认证过，不是检查失败。风险行排第一时站点行只留标题；风险检查失败时站点行排第一，会带上 `detail` 的说明。
- 服务端行为（2026-12-14 观察）：一个新域名第一次查是 unknown，Blockaid 扫过后再查会变（`season3-rewards.app`、`claim-season3-rewards.xyz`、`rewards-season3.net` 第二次都成了 security / "Verified Site"，尽管都没注册）。所以站点结果固定成首查的那份返回，不在录制时去取。
- 新版页面没有旧版的「检查范围」弹层；HyperFrames 版用卡片里已有的两条结果行（站点、交易）表达检查范围。

风险重点是 spender 的恶意活动和盗币行为，不能把无限授权本身等同于恶意。选材依据和其他适合演示的场景见 [Blockaid 风险示例](BLOCKAID_EXAMPLES.md)。官方案例中的 EIP-2612 Permit 与本场景的 Permit2 是不同协议；这里复用的是风险故事，数据仍为合成 fixture。

## 重录和微调（legacy 实录）

在仓库根目录执行：

```sh
node development/prime-demo/demo.mjs check transaction-security-check
node development/prime-demo/demo.mjs record transaction-security-check
node development/prime-demo/demo.mjs render transaction-security-check --take latest
node development/prime-demo/demo.mjs render transaction-security-check --take latest --hold 4 --no-taps
```

模拟器包默认是 `$PRIME_DEMO_HOME/native/OneKeyWallet.app`，也可用 `PRIME_DEMO_APP_PATH` 指定。原生依赖变化时 `doctor record` 会提示重建。

| 调整内容 | 文件 | 是否需要重录 |
| --- | --- | --- |
| 奖励、签名请求、风险原因、地址、检测等待 | `features/transaction-security-check/fixture.json` | 是 |
| 点击顺序、控件、阅读停留 | 同目录 `feature.json` 的 `capture.steps` | 是 |
| 镜头目标、移动时长、曲线、提前到位时间 | 同目录 `camera.json` | 否 |
| 点击提示样式、时间偏移、显示开关 | 同目录 `taps.json` | 否 |
| 结果追加停留 | `compose.holdSeconds` 或命令的 `--hold` | 否 |
| 背景、手机框、输出尺寸 | `presets/prime-393x852.json` | 否 |

`dapp` 开场直接显示 dApp，网页画出第一帧（两次 `requestAnimationFrame`）且转场结束后报 `dappVisible`，所以成片首帧就有页面内容；领取按钮坐标来自网页自己报告的 `dappReady`。风险行点击用 `sign-guard-line-<finding id>`（产品里唯一加的 testID），详情页等 `sign-guard-prime-details` 出现后结束。上方视角版的自绘 sheet 里，详情页页头的 `nav-header-back` Detox 判定为不可见（等 15 秒超时），这也是录屏版不录“返回卡片”的原因之一；HyperFrames 版用 agent-device 按坐标点返回，返回后的画面截成 `5-back`。点击提示只是后期叠加，关闭提示不会跳过真实操作。

步骤等待页面反馈、目标出现或消失后才继续，`holdMs` 负责留给观众阅读。镜头和提示引用当次录制的步骤节点，因此加载快慢改变时无需重填绝对秒数。镜头目标位置仍由作者指定；页面结构变化后应检查构图。

## 权益页视频节奏

HyperFrames 版的节奏（2026-12-14 交付，12.5 秒）：dApp 1.2 秒后点 Claim，sheet 0.3 秒后滑入；检查 2.1 秒；结果卡片停约 1 秒，再依次提亮站点行、风险行各 0.8 秒；点风险行进详情，详情完整停 3.45 秒；点返回，确认页停 1.5 秒到结尾。逐秒见下面「HyperFrames 版」。

录屏版新版确认页的节奏（2026-12-11 定稿录制）：dApp 首屏停 1.2 秒后点 Claim；`scanDelayMs` 1600ms 让 SignGuard 扫光看得见；结果出现后停 3.5 秒再点风险行；详情页从点击起录 3 秒（`endCushionSeconds`），再加 1.5 秒静帧（`compose.holdSeconds`），详情可读约 4 秒、只有这一段。两版成片都是 10.267 秒。

以下是旧版确认页（9 月到 2026-12-10）的记录。这版用于看懂风险和检查范围；等待时长按信息量安排，优先缩短操作铺垫与重复返回。以下是额外等待配置，不含原生转场、控件查询和反馈等待，实际画面停留以每次成片为准。

| 阶段 | 2026-09 前一版 | 2026-09 定稿 | 2026-12 新 x |
| --- | --- | --- | --- |
| 首页就绪后 | 1200ms | 650ms | 650ms |
| dApp 展示后 | 1600ms | 900ms | 900ms |
| 模拟检测 | 1400ms | 1000ms | 1000ms |
| 风险结果出现后 | 2400ms | 2200ms | 2500ms |
| 风险详情出现后 | 3200ms | 3200ms | 4150ms |
| 关闭风险详情后 | 1500ms | 650ms | 1400ms |
| 检查范围出现后 | 3200ms | 2600ms | 3150ms |
| 结束追加停留 | 2s | 1.4s | 1.4s |

2026-12 的变化：新 x 的 Dialog / Popover 改为原生宿主，弹出和收起都比 9 月快；检查范围的等待目标也从演示专用 testID 换成了 Popover 自带的 `popover-btn-close`（出现得更早）。原样沿用 9 月的 `holdMs`，节点间隔会缩短 0.3～1 秒，镜头还会在点击前就开始移动（closeCoverage 那段直接重叠报错）。所以只调了这四个 `holdMs`，让各节点间隔回到 9 月定稿：结果→查看详情 2.88s（9 月 2.79s）、详情打开→关闭 4.69s（4.74s）、关闭详情→打开检查范围 2.02s（2.02s）、检查范围打开→关闭 3.67s（3.65s）。`camera.json` 和 `taps.json` 没改。两次重录成片 19.23 秒和 20.53 秒（9 月 19.83 秒），差别来自 Detox 查询控件的耗时抖动。

镜头使用 1 秒 `smootherstep` 五次 S 曲线，起步和停下更柔和；检查范围镜头仍提前 2.5 秒到位，关闭检查范围后 1.2 秒回到卡片。相比原先 0.8 秒镜头，只提前 0.2 秒出发，到位时刻、后续阅读停留和总片长保持不变。风险详情保留阅读时间，不整片倍速。要让观众逐字阅读，需延长该段停留，或允许暂停视频。

这些秒数是本片的编辑选择，不是通用注意力阈值。[Brysbaert 的阅读速度综述](https://biblio.ugent.be/publication/8647789) 汇总了 190 项研究，成人英文非虚构文字平均默读约 238 词/分钟，并存在语言与个体差异。本片风险详情的标题和正文共约 60 词，按该均值粗算读完约 15 秒，尚未计入定位界面和阅读地址；短片的数秒停留用于扫读标题与重点，不代表所有人能读完整段。[Wistia 的视频长度分析](https://wistia.com/blog/optimal-video-length) 也按传播目标区分视频时长，不能据此推导每个画面固定要停几秒。

## 复现边界

每次 take 保存原片、事件、固定数据和配置快照。`render` 应用当前配置；`replay <历史输出目录>` 使用当次冻结配置。只重新合成不会改变视频中的金额或风险内容。

产品卡片、详情、检查项内部的 UI 调整会随重录更新。演示入口、浏览器外壳及确认页字段组合属于独立场景；产品导航或字段结构调整后仍要同步场景。当前覆盖 iOS 的 main 演示运行时，钱包 background 关闭，存储使用演示内存适配器。

验收应同时查看 Browser 首页与 Rewards 书签、真实 WebView 领取页、检查中状态、风险详情文本、三项检查结果，以及成片中对应内容是否位于可见窗口内。风险复选框应保持未勾选。仅有 testID 或节点日志不能替代这些检查。

检查帧时优先从已经合成的 30fps 视频取帧。模拟器原片是可变帧率，静止期间可能没有新帧；直接用 `-ss` 跳转原片会取到后续更新，不能据此判断目标时刻的画面。需要核对原片第 14 秒时，先补齐帧再选择：

```sh
ffmpeg -i raw.mp4 -vf "fps=30,select='eq(n,420)'" -frames:v 1 frame-14s.png
```

这里的时间是原片时间。与成片比较时，还需扣除该次 take 的裁剪起点；结束时的静止停留由合成参数补齐。
