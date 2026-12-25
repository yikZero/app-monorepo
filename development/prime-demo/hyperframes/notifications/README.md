# 提高通知上限：锁屏版

锁屏上四个账户的通知陆续到达，8.5 秒。2026-12-25 替换作废的设置页版（`../notifications-settings-page`，只留源码备查）。

通知卡片是真实截图，放大约 1.5 倍浮出手机，这是演示手法。第 2–4 条从前一条背后升起一格；到达的动画是给视频设计的，没有按 iOS 逐帧量过。

截图是演示模拟器（iOS 27.2）锁屏的真实画面，存在 `$PRIME_DEMO_HOME/output/hyperframes/notifications/stills-20261225/`，用前复制到 `assets/`：

- `aod.png` 息屏、`0.png` 亮屏无通知、`emoji.png` 四条通知（锁屏上滑展开）。
- 壁纸是系统的 Color / Solid 灰绿；Liquid Glass 调到最不透明（截完要调回中间，不然影响别的视频截图）；状态栏时间用 `simctl status_bar override --time` 固定 09:41。
- `push/` 是只申请通知权限的小 App（`main.swift` + `Info.plist`，图标用正式构建的 `Assets.car` 和 `OneKeyLogo60x60`）和推送脚本，用 `simctl push` 发。

推送文案的依据：标题和正文是 onekey-i18n `projects/server` 的 `notifications_*_asset__title`、`notifications_*__desc`；账户名是客户端同步的 `钱包名 / 账户名`（`ServiceNotification.ts` 的 `convertToSyncAccounts`）；跨链只有一行账户和网络（OK-68553 评论 61963）。收款、转出、兑换用的是没有对方地址或协议名时的单行正文（`notifications_receive_without_sender__desc`、`notifications_send_without_recipient__desc`、`notifications_account_network__desc`）；服务端拿得到时，会多一行 `From …` / `To …` / `Via …`。服务端有没有设 APNs 的 `thread-id` 没查到（仓库没有权限）。

没有 `capture.sh`，`hf capture notifications` 不适用，重截按上面的步骤手动做。

系统默认会把同一个 App 的推送叠成一摞，只露最新一条；这里给每条不同的 `thread-id`，得到分开排列的样子。
