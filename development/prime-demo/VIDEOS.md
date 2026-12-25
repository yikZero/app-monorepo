# Prime 权益视频清单

`packages/kit/src/views/Prime/pages/PrimeFeatures/primeFeatureIntroUtils.ts` 里有视频的 10 个权益（多账户通知用图标，没有视频）。视频从 CDN 读（`PRIME_FEATURE_VIDEO_CDN_BASE_URL` + 文件名），封面打包在 App 里（`packages/kit/assets/prime/<id>_poster.png`，都是 1920×1200）。入口是 Prime 权益页里这个权益的按钮（`PrimeFeatureIntroContent.tsx` 按 `action` 跳转）。

整理于 2026-12-15，对照的是当日的 `upstream/x`。

## 一览

| 权益 | 文件 | 日期 | 做法 | 产品页面与入口（权益页按钮 → 去哪） | 封面 | 和当前 x |
| --- | --- | --- | --- | --- | --- | --- |
| Transaction security check | `prime-feature-transaction-security-check-20260910.mp4` | 2026-09-10 | 实录（`demo.mjs record`，旧版确认页） | `browser`：浏览器 tab；dApp 发起签名时的确认页 SignGuard | `transaction_security_check_poster.png` | 可能过时（已有替换） |
| Bulk send | `prime-feature-bulk-send-20260529.mp4` | 2026-05-29 | 9 月以前外部制作 | `bulkSend`：选模式 → BulkSend 页 | `bulk_send_poster.png` | 可能过时 |
| Receive risk monitoring | `prime-feature-receive-risk-monitoring-20260601.mp4` | 2026-06-01 | 9 月以前外部制作 | `receiveRiskMonitoring`：设置 → 安全防护（SettingProtectModal）；收款记录详情里的资金来源检查 | `receive_risk_monitoring_poster.png` | 可能过时 |
| Address risk check | `prime-feature-address-risk-check-20260617.mp4` | 2026-06-17 | 9 月以前外部制作 | `addressRiskCheck`：AddressRiskCheck 输入页 | `address_risk_check_poster.png` | 可能过时 |
| Enhanced dApp security | `prime-feature-dapp-security-20260529.mp4` | 2026-05-29 | 9 月以前外部制作 | `browser`：浏览器 tab；网页的站点信息面板 | `dapp_security_poster.png` | 可能过时 |
| Bulk revoke | `prime-feature-bulk-revoke-20260604.mp4` | 2026-06-04 | 9 月以前外部制作 | `bulkRevoke`：授权列表（Approval list） | `bulk_revoke_poster.png` | 可能过时 |
| Bulk copy addresses | `prime-feature-bulk-copy-addresses-20260529.mp4` | 2026-05-29 | 9 月以前外部制作 | `bulkCopyAddresses`：BulkCopyAddresses 页（也在钱包「更多」里） | `bulk_copy_addresses_poster.png` | 看起来一致 |
| Export transaction history | `prime-feature-history-export-20260721.mp4` | 2026-07-21 | 9 月以前外部制作 | `historyExport`：BulkExportHistory 页（也在首页 History 设置里） | `history_export_poster.png` | 可能过时 |
| AI translation | `prime-feature-ai-translation-20260529.mp4` | 2026-05-29 | 9 月以前外部制作 | `browser`：浏览器 tab；网页工具栏的翻译 | `ai_translation_poster.png` | 可能过时 |
| Priority support | `prime-feature-priority-support-20261214.mp4` | 2026-12-14 | HyperFrames（`hyperframes/priority-support`） | `support`：客服（Intercom） | `priority_support_poster.png` | 首页下半部分已变（#15334 加了 OneKey Sifu 卡片，2026-12-25 重截时发现），对话部分没有逐页核对 |
| Increase notification limit | `prime-feature-notifications-20261225.mp4` | 2026-12-25 | HyperFrames（`hyperframes/notifications`，锁屏） | `notifications`：通知中心（NotificationsModal） | `notifications_poster.png` | 定稿；没上传 CDN，代码还没引用（现在用图标） |

「9 月以前外部制作」指这套工具出现（2026-09）之前做的视频：仓库里没有它们的场景、fixture 和工程，只能整条重做，不能重渲染。

提高通知上限（`EPrimeFeatures.Notifications`）2026-12-25 由 Yik 定稿，交付文件在 `output/hyperframes/notifications/final/`，mp4 448,880 字节，sha256 `3326bed1045d8fb5144bd7cd0cf70e08a4241a0903df086745754bf778b9caaf`。上传 CDN 后另开 PR，把权益页的图标换成视频并加封面。同一天作废的设置页版、锁屏第一版和没用上的深色壁纸在同级的 `void-20261225-*/`；作废的两版原来也叫这个文件名，按 sha256 认。

交易安全检查的新版 `prime-feature-transaction-security-check-20261214.mp4`（HyperFrames，`hyperframes/transaction-security-check`）已交给运维上传，代码里还没换：要另开 PR 改文件名日期、换封面。

## 8 个旧视频和当前 x

做法：每个视频均匀抽 6 帧看（帧号见下），再和当前 x 对照两样东西：画面里的英文文案在不在 `en_US.json`，以及相关目录在视频日期之后的提交。没有在 App 里逐页截图对照，所以「看起来一致」只说明没找到变化的证据。

| 视频 | 看的帧 | 判断 | 依据 |
| --- | --- | --- | --- |
| Transaction security check 0910 | 148、544 | 可能过时 | 拍的是旧版确认页（Permit2 标题、Security Checks 弹层）；#15129（2026-12-14）起新版确认页是默认。替换版已做好。 |
| Bulk send 0529 | 169、282、394 | 可能过时 | 模式名 "Many-to-One" 现在是 "Many to One"，地址框下的提示 "Supports: Address only OR Address, Amount" 已删；视频里输金额用的是系统键盘，#15157（2026-12-12）起手机上改成 App 内键盘。 |
| Receive risk monitoring 0601 | 108、139 | 可能过时 | 收款记录详情在 #15046 / #15129 里重做；"Fund-source risk check" 标题现在是 "Source of funds check"，"Severe fund-source risk" 等文案也已不在。 |
| Address risk check 0617 | 71、263 | 可能过时 | 按钮 "Check risk" 现在是 "Check for risks"，结果页 "Platform profile" 现在是 "Platforms used"；开头的设置宫格里 "Contact us"、"Preference" 两个文案已不在，入口区也变了。 |
| Enhanced dApp security 0529 | 100、180 | 可能过时 | 视频里是顶部地址栏 + 底部工具栏的旧浏览器；#14156（2026-10-27）起 iPhone 浏览器换成 Telegram 式外壳（左上关闭、右上账户胶囊、底部地址胶囊）。站点信息面板本身的文案还在。 |
| Bulk revoke 0604 | 107、321 | 可能过时 | 授权列表顶部黄色的 "Revoke suggestion" 提示，在 #14934（2026-12-02，提示统一成中性 Notice）之后样式不同；#15215（2026-12-14）还调了授权行高和间距。文案都还在。 |
| Bulk copy addresses 0529 | 168、264 | 看起来一致 | 画面文案（Bulk copy addresses、My accounts、Set range、Export CSV 等）都在；之后 `BulkCopyAddresses` 只有 6 个修复类提交。开头的首页和账户列表没有核对。 |
| Export transaction history 0721 | 242、340 | 可能过时 | "Select networks" 标题已不在；选网络页上的说明框在 #14934 后样式不同。主要文案还在，变化比其他几条小。 |
| AI translation 0529 | 87、192 | 可能过时 | 同 dApp security：旧浏览器外壳，#14156 后变了。翻译面板（Web translation、Translate to、Start translating）的文案还在。 |

另外：这些视频开头多是首页，首页在 5 月以后有 279 个提交（tab、横幅、资产区都改过），开头几秒大概率都和现在不一样，上表没有单独算这一点。

抽帧图（每个视频一行 6 帧）存在做这份清单时的会话证据目录里，不进 git；要复核就按上面的帧号从 CDN 视频里取：

```sh
ffmpeg -i prime-feature-bulk-send-20260529.mp4 -vf "select=eq(n\,394)" -frames:v 1 -fps_mode passthrough frame.png
```
