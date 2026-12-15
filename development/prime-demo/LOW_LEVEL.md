# 低层命令与排查

> Legacy：这里是模拟器实录流程（`demo.mjs record / render / replay`），只用来复现以前这样做的视频。新视频和重做用 HyperFrames，见 [HYPERFRAMES.md](HYPERFRAMES.md)。

日常用 [README](README.md) 里的 `demo.mjs`。这里记录它内部调用的各层，排查或单独跑某一层时用。

流程：固定演示数据 → Detox 点击真实 iOS 组件 → `simctl recordVideo` 录屏 → FFmpeg 合成渐变、手机框、镜头和点击提示 → MP4。演示不创建钱包、不签名、不发送交易。

## 录制编排 run.mjs

`demo.mjs record` 先写配置快照，再调用：

```sh
node development/prime-demo/run.mjs \
  --fixture <fixture.json> --capture-config <capture-config.json> \
  --camera <camera.json> --taps <taps.json> --layout <layout.json> \
  --take-dir <新目录> --hold 1.4
```

它依次：启动专用模拟器 → 浅色外观、关闭 Reduce Motion、状态栏固定 09:41 → 安装 `.app` → 启动 fixture 服务和演示 Metro → 运行 `scripts/capture.js` → 只关闭自己启动的进程组，不关模拟器。

端口被占用时直接退出，不会杀占用者。占用者就是自己手动起的演示服务时可以加 `--reuse-services`；普通钱包 Metro 不能当演示 Metro 用（入口和 stub 不同）。

启动日志在 `$PRIME_DEMO_HOME/output/.startup/<时间>/`（`run.log`、`metro.log`、`fixture.log`、`capture-1.log`），每个 take 目录另有 `capture.log`。失败的录制也会留下 `raw.mp4`，先看它判断卡在哪一屏。

## 单独起服务

```sh
# fixture 服务：fixture.json、/dapp、/assets、/command、/markers
PRIME_DEMO_FIXTURE_PORT=42652 PRIME_DEMO_FIXTURE_PATH=development/prime-demo/features/transaction-security-check/fixture.json \
  node development/prime-demo/scripts/fixture-server.js

# 演示 Metro（在 apps/mobile 下）
cd apps/mobile
ENABLE_NATIVE_BACKGROUND_THREAD=false WITH_ROZENITE=false NODE_OPTIONS=--max_old_space_size=8192 \
  yarn react-native start --config prime-demo/metro.config.js --port 42651 --host 127.0.0.1

# 不启动 App，确认演示 bundle 能打出来（入口应为 prime-demo/entry.ts）
curl -s -o /tmp/demo.bundle -w '%{http_code}\n' \
  'http://127.0.0.1:42651/.expo/.virtual-metro-entry.bundle?platform=ios&dev=true&minify=false'
```

手动启动 App 时也要带同样的启动参数：

```sh
xcrun simctl launch <udid> so.onekey.wallet \
  -RCT_jsLocation localhost:42651 -primeDemoFixtureOrigin http://localhost:42652
```

App 出现启动页（Prime demo / Start）后，`curl -X POST -d '{"action":"start"}' http://localhost:42652/command` 或点 Start 进入场景。

## 合成 compose.mjs

已有原片，只改停留、镜头或点击提示时，`demo.mjs render` 会替你读 `take.json`。手动调用：

```sh
node development/prime-demo/compose.mjs \
  --input <take>/raw.mp4 --output <新目录>/demo.mp4 \
  --start <take.json video.startSeconds> --end <take.json video.actualEndSeconds> \
  --hold 1.4 --camera <camera.json> --taps <taps.json> --take <take>/take.json \
  --layout development/prime-demo/presets/prime-393x852.json --poster <新目录>/demo.png
```

镜头 `moves` 和点击提示的 `marker` 都需要 `--take`，且 `take.json` 的 `rawHash` 要与 `--input` 一致。镜头只移动框内录屏，机框和背景固定，最多下移约 246 设计像素。

模拟器原片是可变帧率，静止时没有新帧。抽帧优先用合成后的 30fps 视频；要看原片某一时刻，先补齐帧：

```sh
ffmpeg -i raw.mp4 -vf "fps=30,select='eq(n,420)'" -frames:v 1 frame-14s.png
```

## 构图

| 构图 | 640×400 设计坐标 | 1920×1200 输出 |
| --- | --- | --- |
| 机身 | 宽 288，x176、y48，圆角 43 | 宽 864，x528、y144，圆角 129 |
| 内边框 | 黑色 8px | 24px |
| 屏幕 | 宽 272，圆角 35 | 宽 816，圆角 105 |
| 外描边 | 黑色 20%，4px，圆角 47 | 12px，圆角 141 |

完整屏幕缩到 816×1770，在固定的 816×1032 窗口内裁切，设备下半部分超出画布。数值来自 `presets/prime-393x852.json`，由 `layout.mjs` 校验和推算。

## 常见问题

| 现象 | 原因 / 处理 |
| --- | --- |
| 等不到 `prime-demo-start` | App 红屏或没连上 Metro。看 `metro.log`，或 `xcrun simctl io <udid> screenshot` 看屏幕 |
| `Missing ready marker` | 场景没报就绪 marker；看失败 take 的 `raw.mp4`。本地 dApp 的 CSP 只允许同源（`'self'`） |
| `doctor record` 报 `.app` 与 Podfile.lock 不匹配 | 原生依赖变了，`demo.mjs build-ios` |
| 启动报 `Trying to load an unsigned library` | 嵌入框架没签名；用 `build-ios`（会逐个修复），不要只 `codesign --deep` 根包 |
| `overlaps previous move` | 两段镜头重叠；加长步骤 `holdMs` 重录，或缩短镜头 `duration` / 提前量后 render |
