# 换机与恢复

工具源码在 `yikZero/app-monorepo` 的 `yikzero/prime-video-kit` 分支（公开 fork），大文件不进 Git：原片、母版、上传版、模拟器 `.app` 放在数据目录 `PRIME_DEMO_HOME`。9 月的素材归档在同一 fork 的 Draft Release `prime-video-kit-2026-09-10`。

## 平台边界

| 操作 | 需要什么 | 已验收 |
| --- | --- | --- |
| `record`、`build-ios` | macOS、Xcode + iOS Simulator runtime、CocoaPods、applesimutils、仓库依赖 | Apple Silicon Mac（Xcode 27.2 / iOS 27.2） |
| `list` / `check` | Node | Mac |
| `render` / `replay` / `export` | Node、FFmpeg / ffprobe（libx264 和 `doctor post` 列出的滤镜）、POSIX `sh` | Mac，不启动 App |

录制用 `xcrun simctl` 和 Detox 的 iOS 模拟器驱动，只能在 Mac 上。后期只依赖 Node 和 FFmpeg，`FFMPEG` / `FFPROBE` 可指定路径；Linux / WSL 未验收。

## 从零搭建（Mac）

```sh
git clone --branch yikzero/prime-video-kit --single-branch \
  https://github.com/yikZero/app-monorepo.git app-monorepo-prime-video
cd app-monorepo-prime-video
yarn install --immutable

brew install ffmpeg cocoapods
brew tap wix/brew && brew trust --formula wix/brew/applesimutils && brew install applesimutils

export PRIME_DEMO_HOME=<数据目录>          # 不设则用 development/prime-demo/ 下的 output/ 和 native/
export PRIME_DEMO_METRO_PORT=<空闲端口>    # 默认 8081
export PRIME_DEMO_FIXTURE_PORT=<空闲端口>  # 默认 4737

node development/prime-demo/demo.mjs doctor post
node development/prime-demo/demo.mjs setup               # 找或建 "OneKey Prime Demo 393x852"（iPhone 15 Pro）
node development/prime-demo/demo.mjs build-ios           # Mac mini 首次约 8 分钟（含 pod install）
node development/prime-demo/demo.mjs doctor record
node development/prime-demo/demo.mjs record transaction-security-check
```

`setup` 默认用 iOS 27.2 runtime，不下载 runtime、不启动模拟器，UDID 写进 `$PRIME_DEMO_HOME/output/.environment.json`（机器本地，不要复制到别的机器）。换 runtime 用 `setup --runtime <id>`，之后重新检查画面。

`build-ios` 的做法：

1. `apps/mobile/scripts/build-mobile-dev-shell.js install-pods`：用仓库自己的 `apps/mobile/ios/Podfile.lock` 做 `pod install --deployment`。这个包装会把 CocoaPods 等价重写的 `project.pbxproj` 恢复成原字节，工作区保持干净。不再保存演示专用的锁文件。
2. 普通 Debug 模拟器构建（arm64，`ENABLE_NATIVE_BACKGROUND_THREAD=false`、`SENTRY_DISABLE_AUTO_UPLOAD=true`，不带 `ONEKEY_DEV_SHELL`、不嵌 dev vendor）。Debug 构建本来就跳过 JS 打包，JS 在录制时由演示 Metro 提供。
3. 用 App 自己的 `ios-simulator-signing.js` 做 ad-hoc 签名和校验（包括 GPChannelSDKCore 等嵌入框架）。
4. 产物复制到 `$PRIME_DEMO_HOME/native/OneKeyWallet.app`，旁边写 `build.json`（git HEAD、Podfile.lock SHA-256、Xcode 版本）。`doctor record` 用它判断 `.app` 是否还匹配当前 checkout 的 Podfile.lock。

`.app` 只在原生依赖变化时重建：JS / TS 改动、fixture、场景代码都不需要。

## 恢复 9 月素材

```sh
mkdir -p "$PRIME_DEMO_HOME/restore" && cd "$PRIME_DEMO_HOME/restore"
gh release download prime-video-kit-2026-09-10 --repo yikZero/app-monorepo \
  --pattern 'prime-video-media-20260910.*' --dir .
shasum -a 256 -c prime-video-media-20260910.sha256
tar -xzf prime-video-media-20260910.tar.gz
mv prime-video-media/current/output "$PRIME_DEMO_HOME/output"   # 目标目录已存在时改成逐项合并
```

`current/output/` 是 Transaction security check（以及旧 SignGuard）的原片、快照、母版和上传版；`legacy/` 是更早的 SignGuard 素材，单独保留，用时按明确的 take 路径。

旧快照里存的是旧机器的绝对路径，重放时用 `--take` 指向搬迁后的同一份原片（SHA-256 必须一致）：

```sh
F=$PRIME_DEMO_HOME/output/features/transaction-security-check
node development/prime-demo/demo.mjs replay $F/renders/2026-09-10T01-23-04-569Z \
  --take $F/takes/2026-09-10T01-01-27-342Z
```

## 已保存的构建依据

- `environment/reference.json`：这次跑通的版本组合（参考，不是最低要求）。
- `$PRIME_DEMO_HOME/native/build.json`：当前 `.app` 对应的提交和 Podfile.lock。
- [VALIDATION.md](VALIDATION.md)：每次环境变化后的实际验收结果。

环境预检只说明检查项满足，不能代替真实录制。新机器第一次录制后要看：首帧、SignGuard 检查、风险卡片、Transaction security check 详情、结尾没有确认签名，以及 Metro / fixture 端口已释放。
