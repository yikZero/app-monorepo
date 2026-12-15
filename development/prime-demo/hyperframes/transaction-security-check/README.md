# Transaction security check：HyperFrames 版

Prime「交易安全检查」权益视频的当前交付版（2026-12-14 起）。做法和[客服优先 HyperFrames 版](../priority-support/README.md)一样：从模拟器截五张固定数据的真实组件静态图，再用 [HyperFrames](https://github.com/heygen-com/hyperframes)（HTML + GSAP 渲染成 MP4）拆成图层，按产品自己的动画常量做动画。构图、点击提示和上传规格都和 iOS 录屏版相同。确认页是 x 上 #15129 之后的默认新版页面。

只用本地 CLI。版本锁在 `package.json` / `package-lock.json`（hyperframes 0.10.33、gsap 3.15.0），依赖装在本目录的 `node_modules/`。

## 做一遍

```sh
cd development/prime-demo/hyperframes/transaction-security-check
npm ci --ignore-scripts

# 1. 截图（约 35 秒）：assets/1-dapp … 5-back.png + assets/layout.js
PRIME_DEMO_UDID=<udid> PRIME_DEMO_METRO_PORT=42651 PRIME_DEMO_FIXTURE_PORT=42652 ./capture-stills.sh

# 2. 预览单帧、检查、渲染（渲染约 6 秒）
export HYPERFRAMES_NO_TELEMETRY=1 HYPERFRAMES_SKIP_SKILLS=1 HYPERFRAMES_NO_UPDATE_CHECK=1
npx hyperframes snapshot --at 2.9,4.6,5.4,6.2,8.6 --no-end
npx hyperframes check --no-contrast --no-craft
npx hyperframes render --fps 30 --quality delivery -o "$PRIME_DEMO_HOME/output/hyperframes/transaction-security-check/<时间>/master.mp4"

# 3. 上传版
node ../../demo.mjs export <master.mp4> --crf 23
```

`export` 自带的 `poster.png` 是第一帧（dApp 页）。这条片子的封面按 Yik 的要求取结果卡片完整出现的第 135 帧（4.5 秒），从上传版里取：

```sh
ffmpeg -i video.mp4 -an -vf "select=eq(n\,135)" -frames:v 1 -fps_mode passthrough transaction_security_check_poster.png
```

权益页播放时封面在 220 ms 内淡出、露出视频第一帧，所以起播时会从卡片淡到 dApp 页。

`assets/` 和渲染结果都不进 git。

## 截图

`capture-stills.sh` 跑的是 `demo.mjs record transaction-security-check` 的同一个场景（viewport `top`，自绘浮动 sheet），和录屏有两处不同：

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

`measure.mjs` 写 `layout.js`（pt）：页头站点名、sheet 顶边、返回键、Claim 来自 agent-device 快照；SignGuard 的页脚（按钮、卡片、结果行）不在无障碍树里，从像素量：按钮是 #f0f0f0 的胶囊，卡片是 1 px 的 borderSubdued 描边（亮度 224），结果行按有墨迹的像素行分组（同一条结果里行距 9–10 pt，两条之间 16 pt 以上）。UI 变了重截即可。

## 合成

`index.html` 分层和时间轴，`beam.js` 流光，`taps.js` 点击提示和曲线（和客服优先同一套参数）。屏幕按整像素排版（2.0763 px/pt），补了灵动岛。sheet 里的一切按 (393−16)/393 缩放，坐标都用画面上的实际位置。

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
