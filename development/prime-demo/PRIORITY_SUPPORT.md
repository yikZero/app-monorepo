# 客服优先（Priority support）演示

这条视频对应 Prime 的客服优先权益，只在分支 `yikzero/prime-video-priority-support` 上：它从 `yikzero/prime-video-kit` 拉出，合入了 [#15142](https://github.com/OneKeyHQ/app-monorepo/pull/15142) 的分支 `yikzero/intercom-native-support-ux-review-and-pr`（客服页面改版和 Prime 优先标识），#15142 合进 x 之前不并回 `prime-video-kit`。

## 权益文案（2026-12-11 定稿，与 Gemini 4 Neon 讨论）

| | 中文 | English |
| --- | --- | --- |
| 名称 | 客服优先 | Priority support |
| 一句话描述 | 联系客服时，你的会话会优先接入、优先处理 | Your support conversations get priority access and handling. |

用词限制：只说“优先接入、优先处理”；不提真人客服，不叫 AI 客服，不承诺响应时效。英文名与 App 内标识 "Prime · Priority support" 一致。

## 演示内容

镜头全程固定（viewport `top`，相机只有一个 `{at:0,y:0}` 关键帧），画面里只有页面本身的变化：

| 秒 | 画面 |
| --- | --- |
| 0–2.3 | 客服首页（模态 page sheet 样式），"Send us a message" 卡片第二行是 Prime 标识 |
| 2.3 | 点 Send us a message，对话页横向推入 |
| 2.6–5.0 | 新对话页：顶部 Prime 优先胶囊，下面两个建议问题 |
| 5.0 | 点 "I need help with a transaction"，建议问题收起，消息气泡带转圈出现在原位置 |
| 5.8 | 消息已发出（时间 09:41）：会话建立，Prime 胶囊换成日期 "Today"，标题栏出现头像 |
| 7.5–11.1 | 固定回复出现在下方，最后 3.5 秒静帧 |

第一版（2026-12-11 上午）用全高布局，镜头上下移动两次，产品对话页在消息发出后整页换版（问候区和 Prime 胶囊消失、气泡跳到顶部），观感不稳，已弃用。

## 页面和数据

客服首页是 #15142 的产品页 SupportHome，经 `IntercomRouter` 放在演示的模态导航器里。viewport `top` 时，场景在 393 × 497 的可见区域里自己画出 iPhone page sheet（背后 #CCC，上沿 59 pt，圆角 38），原生 sheet 会盖满整个窗口，不能用。

对话页是演示版 `scenes/prioritySupport/DemoConversation.tsx`，用产品的零件拼成（标题栏头像和名字、`SupportPrimeNote` 胶囊、建议问题按钮、`MessagePart` 气泡、发送中的气泡和转圈、输入框外观）。显示逻辑跟产品一致：Prime 标识只对已登录且订阅有效的用户显示（`useSupportIsPrime`），出现在首页 "Send us a message" 卡片和新对话的问候区；会话建立后（产品里 `conversationId` 有值）问候区连同胶囊消失，标题栏加上头像，列表顶部是日期；已有会话和消息里都没有 Prime 标识。和产品页的区别只在排版：日期占用胶囊的位置，消息依次加在下面，不滚动、不跳动；问候区去掉了头像和标题，首页已经问过 "How can we help?"，这里不再重复，给回复留出位置。它不调用消息会话，节奏由 fixture 的 `sendDelayMs`（转圈时长）和 `replyDelayMs`（回复间隔）决定，回复布局完成时报 `supportReplyDelivered`。

首页读的消息客户端被演示 Metro 换成 `apps/mobile/prime-demo/stubs/intercomClient.ts`：不连 Intercom、不建会话、不发消息，`scenes/prioritySupport/session.ts` 按 fixture 的 `home`、`open`、`inbox` 回答。

Prime 状态由场景写进 `primePersistAtom`（已登录、订阅有效），`useSupportIsPrime` 照常读它。客服身份中性：名字 "OneKey Support"，头像是 OneKey 标志（`assets/onekey-support.png`，由 `components/svg/illus/logo-circular.svg` 转成绿底黑标），没有真实员工的名字和照片。固定回复只说优先处理，不含时效。

## 重录（legacy 实录）

```sh
node development/prime-demo/demo.mjs check priority-support
node development/prime-demo/demo.mjs record priority-support
node development/prime-demo/demo.mjs render priority-support --take latest
```

只改了 JS，不用 `build-ios`（#15142 没有改原生依赖，`doctor record` 显示 `.app` 与 Podfile.lock 一致）。回复出现后画面静止，simctl 原片在最后一次画面变化处结束，所以回复的阅读时间靠 `compose.holdSeconds`（3.5 秒），`endCushionSeconds` 只决定录制多等多久。改回复文案后先在模拟器上量一下：回复底边要在输入框（y 439）之上，四行以内。

## HyperFrames 版（当前交付）

`hyperframes/priority-support/`：`capture.sh`（五个状态）和 `index.html`（时间线），流程和公共层见 [HYPERFRAMES.md](HYPERFRAMES.md)。2026-12-14 交付 `prime-feature-priority-support-20261214.mp4`，已在 x 的 `primeFeatureIntroUtils.ts` 里。

```sh
node development/prime-demo/demo.mjs hf capture priority-support     # 约 2.5 分钟（发送、回复各拉长到 60 秒）
node development/prime-demo/demo.mjs hf render priority-support
```

### 截图

`capture.sh` 跑的是 iOS 版同一个场景（viewport `top`，演示版对话页），只把 fixture 的发送和回复延迟拉长到 60 秒，让「发送中」「已发出」两个中间状态停得住。五张图：

| 文件                 | 状态                                                 |
| -------------------- | ---------------------------------------------------- |
| `1-home`             | 客服首页，卡片第二行 Prime · Priority support        |
| `2-new-conversation` | 新对话：Prime 胶囊 + 两个建议问题                    |
| `3-sending`          | 问题气泡 + 转圈，胶囊还在                            |
| `4-sent`             | 会话建立：胶囊换成 Today，标题栏出现头像，时间 09:41 |
| `5-reply`            | 固定回复                                             |

`layout.js` 是每张图对应的 agent-device 快照里 `support-*` testID 的位置（pt，`measure.mjs ids`），合成时按它切图层；UI 变了重截即可，坐标不用手改。

### 合成

构图、整像素排版、灵动岛和点击提示都在公共层（`lib/stage.css`、`lib/stage.js`、`lib/taps.js`，见 HYPERFRAMES.md）。这个视频自己的：页面 sheet 在状态栏下（59 pt），裁成 48 pt 圆角；每张截图带 sheet 的圆角，推入的页面不能带，所以四角用 `.corner` 盖白。

第二下点击（建议问题）带 `clearBy: T.send`，在问题气泡开始长出前 0.1 秒内淡完：问题气泡就长在点击位置上，提示留着会在气泡左端显成一个深色半圆。

镜头全程不动。节奏：

| 秒        | 动作                                                       | 角色                                         | 时长 / 曲线                                    |
| --------- | ---------------------------------------------------------- | -------------------------------------------- | ---------------------------------------------- |
| 0–2.0     | 首页                                                       | 静止                                         | —                                              |
| 2.0       | 卡片按下：产品的按压底色                                   | 反馈                                         | 100 ms 按下，150 ms 松开，ease-out             |
| 2.25      | 对话页从右推入，首页左移 30% 并压暗                        | 主角（整页一次入场，胶囊和建议问题随页进来） | 500 ms，iOS drawer 曲线                        |
| 4.8       | 建议问题按下                                               | 反馈                                         | 100 ms                                         |
| 4.95      | 建议问题原地淡出；问题气泡从右下角长出，转圈跟着出现       | 气泡主角，建议问题退场更短                   | 气泡 280 ms（y 10 → 0，0.96 → 1），退场 150 ms |
| 4.95–5.75 | 转圈按 iOS 的八辐步进转                                    | —                                            | steps                                          |
| 5.75      | 会话建立：转圈 → 09:41，Prime 胶囊 → Today，标题栏出现头像 | 同一个原因，一起变；胶囊是装饰，只淡入淡出   | 120–240 ms；标题交叉淡化加 2 px 模糊盖住重影   |
| 7.3       | 回复气泡和头像从左下升起，署名晚 60 ms 跟上                | 回复主角，署名配角                           | 300 ms（y 12 → 0，0.97 → 1）/ 250 ms           |
| 7.6–11.1  | 停在回复上                                                 | 静止                                         | —                                              |

曲线用 Emil Kowalski `animate` 技能给的值：入场 `cubic-bezier(0.23, 1, 0.32, 1)`，推页 `cubic-bezier(0.32, 0.72, 0, 1)`。
