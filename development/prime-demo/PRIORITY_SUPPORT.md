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

## 重录

```sh
node development/prime-demo/demo.mjs check priority-support
node development/prime-demo/demo.mjs record priority-support
node development/prime-demo/demo.mjs render priority-support --take latest
```

只改了 JS，不用 `build-ios`（#15142 没有改原生依赖，`doctor record` 显示 `.app` 与 Podfile.lock 一致）。回复出现后画面静止，simctl 原片在最后一次画面变化处结束，所以回复的阅读时间靠 `compose.holdSeconds`（3.5 秒），`endCushionSeconds` 只决定录制多等多久。改回复文案后先在模拟器上量一下：回复底边要在输入框（y 439）之上，四行以内。

## HyperFrames 版

同一条视频的另一种做法在 `hyperframes/priority-support/`：模拟器截五张固定数据静态图，用 HyperFrames（HTML + GSAP，本地 CLI）拆图层做动画。截图、合成、渲染步骤和镜头节奏见那里的 README。
