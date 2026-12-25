# 提高通知上限：锁屏版（关键帧草稿）

2026-12-25 起，替换作废的设置页版（`../notifications`）。`index.html` 里 `PLAN` 切 A（通知按手机里的真实比例）和 B（通知放大浮出手机）。

截图是演示模拟器（iOS 27.2）锁屏的真实画面，存在 `$PRIME_DEMO_HOME/output/hyperframes/notifications-lock-screen/stills-20261225/`，用前复制到 `assets/`：

- `aod.png` 息屏、`0.png` 亮屏无通知、`emoji.png` 四条通知（锁屏上滑展开）。
- 壁纸是系统的 Color / Solid 灰绿；Liquid Glass 调到最不透明（截完要调回中间，不然影响别的视频截图）；状态栏时间用 `simctl status_bar override --time` 固定 09:41。
- `push/` 是只申请通知权限的小 App（`main.swift` + `Info.plist`，图标用正式构建的 `Assets.car` 和 `OneKeyLogo60x60`）和推送脚本，用 `simctl push` 发。

推送文案的依据：标题和正文是 onekey-i18n `projects/server` 的 `notifications_*_asset__title`、`notifications_*__desc`；账户名是客户端同步的 `钱包名 / 账户名`（`ServiceNotification.ts` 的 `convertToSyncAccounts`）；跨链只有一行账户和网络（OK-68553 评论 61963）。四条都用了只有「账户 · 网络」一行正文的类型。服务端有没有设 APNs 的 `thread-id` 没查到（仓库没有权限）。

系统默认会把同一个 App 的推送叠成一摞，只露最新一条；这里给每条不同的 `thread-id`，得到分开排列的样子。
