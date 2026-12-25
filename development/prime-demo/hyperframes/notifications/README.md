# 提高通知上限：锁屏版

锁屏上四个账户的通知陆续到达，8.5 秒。2026-12-25 替换作废的设置页版（素材和工程归档在 `$PRIME_DEMO_HOME/output/hyperframes/notifications/void-20261225-plan-a/`）。

通知卡片是真实截图，放大约 1.33 倍浮出手机，这是演示手法。第 2–4 条从前一条背后升起一格；到达的动画是给视频设计的，没有按 iOS 逐帧量过。

截图是演示模拟器（iOS 27.2）锁屏的真实画面，存在 `$PRIME_DEMO_HOME/output/hyperframes/notifications/stills-20261225/`：

- `aod-*.png` 息屏、`lit-*.png` 亮屏无通知，各截 `wed`（Jan 12）和 `tue`（Jan 11）两张；`emoji.png` 四条通知（锁屏上滑展开），复制到 `assets/`。其余由 `python3 stills.py <截图目录>` 生成 `aod.png`、`lit.png`（去掉时钟的底图）、`clock.png`（时钟层）。
- 日期是 Tue Jan 12（2027）。`simctl status_bar` 固定时间时会丢掉年份，星期按 2000 年算，截不出这一天，所以用两张截图里系统自己的字形拼。
- 比过深色墨绿壁纸（#0F2B21），Yik 定稿保留灰绿；那组截图在 `void-20261225-dark-wallpaper/`。
- 壁纸是系统的 Color / Solid 灰绿；Liquid Glass 调到最不透明（截完要调回中间，不然影响别的视频截图）；状态栏时间用 `simctl status_bar override --time` 固定 09:41。
- `push/` 是只申请通知权限的小 App（`main.swift` + `Info.plist`，图标用正式构建的 `Assets.car` 和 `OneKeyLogo60x60`）和推送脚本，用 `simctl push` 发。

推送文案的依据：标题和正文是 onekey-i18n `projects/server` 的 `notifications_*_asset__title`、`notifications_*__desc`；账户名是客户端同步的 `钱包名 / 账户名`（`ServiceNotification.ts` 的 `convertToSyncAccounts`）；跨链只有一行账户和网络（OK-68553 评论 61963）。收款、转出、兑换用的是没有对方地址或协议名时的单行正文（`notifications_receive_without_sender__desc`、`notifications_send_without_recipient__desc`、`notifications_account_network__desc`）；服务端拿得到时，会多一行 `From …` / `To …` / `Via …`。服务端有没有设 APNs 的 `thread-id` 没查到（仓库没有权限）。

没有 `capture.sh`，`hf capture notifications` 不适用，重截按上面的步骤手动做。

系统默认会把同一个 App 的推送叠成一摞，只露最新一条；这里给每条不同的 `thread-id`，得到分开排列的样子。
