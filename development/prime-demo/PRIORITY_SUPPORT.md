# 客服优先（Priority support）演示

这条视频对应 Prime 的客服优先权益，只在分支 `yikzero/prime-video-priority-support` 上：它从 `yikzero/prime-video-kit` 拉出，合入了 [#15142](https://github.com/OneKeyHQ/app-monorepo/pull/15142) 的分支 `yikzero/intercom-native-support-ux-review-and-pr`（客服页面改版和 Prime 优先标识），#15142 合进 x 之前不并回 `prime-video-kit`。

## 权益文案（2026-12-11 定稿，与 Gemini 4 Neon 讨论）

| | 中文 | English |
| --- | --- | --- |
| 名称 | 客服优先 | Priority support |
| 一句话描述 | 联系客服时，你的会话会优先接入、优先处理 | Your support conversations get priority access and handling. |

用词限制：只说“优先接入、优先处理”；不提真人客服，不叫 AI 客服，不承诺响应时效。英文名与 App 内标识 "Prime · Priority support" 一致。

## 演示内容

客服首页（"Send us a message" 卡片第二行是 Prime 标识）→ 点 "Send us a message" → 新对话页（团队头像、"How can we help?"、Prime 优先标识胶囊、两个建议问题）→ 点 "I need help with a transaction" → 消息发出 → 约 2 秒后出现固定回复 → 停在回复上。

| 秒 | 画面 | 镜头 |
| --- | --- | --- |
| 0–2.4 | 客服首页 | 顶部 |
| 2.4 | 点 Send us a message，新对话页推入 | 1 秒 smootherstep 下移到 172，框住头像、标题、Prime 胶囊和建议问题 |
| 2.4–5.3 | 新对话页 | 172 |
| 5.3 | 点建议问题，消息发送中 | 1 秒回到顶部 |
| 6.3 | 消息已发出，对话页换成已有会话的样子（Prime 胶囊是新对话专属，随之消失） | 顶部 |
| 8.1–11.7 | 固定回复，最后 3.5 秒静帧 | 顶部 |

## 页面和数据

页面全部是 #15142 的产品组件（`packages/kit/src/views/Intercom` 的 SupportHome / SupportConversation，经 `IntercomRouter` 放在 iPhone 的模态 page sheet 里，和 App 的 `ERootRoutes.Modal` 一样）。它们读的消息客户端被演示 Metro 换成 `apps/mobile/prime-demo/stubs/intercomClient.ts`：不连 Intercom、不建会话、不发消息，会话由场景按 fixture 回答（`scenes/prioritySupport/session.ts`）：

| 页面调用 | fixture 字段 |
| --- | --- |
| `getHome` / `getOpen` / `listConversations` | `home`、`open`、`inbox` |
| `createConversation` | 等 `sendDelayMs` 后在内存里建会话，消息时间按 `clock`（09:41，与状态栏一致） |
| 固定回复 | `replyDelayMs` 后加上 `reply`，并像推送一样发 `SupportConversationUpdated`，页面自己刷新；回复首次被读到时报 `supportReplyDelivered` |

Prime 状态由场景写进 `primePersistAtom`（已登录、订阅有效），`useSupportIsPrime` 照常读它。客服身份中性：名字 "OneKey Support"，头像是 OneKey 标志（`assets/onekey-support.png`，由 `components/svg/illus/logo-circular.svg` 转成绿底黑标），没有真实员工的名字和照片。首页文章列表的顺序让画面底边落在两行之间，不切文字。

## 重录

```sh
node development/prime-demo/demo.mjs check priority-support
node development/prime-demo/demo.mjs record priority-support
node development/prime-demo/demo.mjs render priority-support --take latest
```

只改了 JS，不用 `build-ios`（#15142 没有改原生依赖，`doctor record` 显示 `.app` 与 Podfile.lock 一致）。回复出现后画面静止，simctl 原片在最后一次画面变化处结束，所以回复的阅读时间靠 `compose.holdSeconds`（3.5 秒），`endCushionSeconds` 只决定录制多等多久。
