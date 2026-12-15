# feature 配置说明

> Legacy：这里是模拟器实录流程（`demo.mjs record / render / replay`），只用来复现以前这样做的视频。新视频和重做用 HyperFrames，见 [HYPERFRAMES.md](HYPERFRAMES.md)。

一个 feature 目录对应一条演示视频。内容和节奏放在这里，共用的设备构图放在 `presets/`。新页面流程先按 [NEW_VIDEO.md](NEW_VIDEO.md) 写 App 场景；同一套页面换数据或节奏只需复制 feature 目录。

## 文件

| 文件 | 保存什么 | 修改后做什么 |
| --- | --- | --- |
| `feature.json` | 场景、文件引用、操作步骤与等待、裁剪节点、结束停留 | 步骤变化重录；结束停留只需合成 |
| `fixture.json` | 固定金额、文案、站点、账户和检测结果 | 重录 |
| `camera.json` | 移动时间、距离、曲线 | 重新合成 |
| `taps.json` | 提示开关、位置、时间、时长、颜色和不透明度 | 重新合成 |
| `presets/prime-393x852.json` | 渐变、画布、手机位置、边框和圆角 | 重新合成 |

统一使用 393×852 逻辑尺寸、30fps、H.264 / yuv420p。构图以 640×400 为设计坐标，`outputScale: 3` 输出 1920×1200；屏幕和外边框宽度由脚本推算。共享 preset 影响所有 feature，确实只改一条时才复制到该 feature 目录并改 `layout` 引用。文件路径相对于 `feature.json`。

## feature.json

以 [transaction-security-check](features/transaction-security-check/feature.json) 为例：

| 字段 | 含义 |
| --- | --- |
| `id` | 与目录名一致，小写字母、数字和连字符 |
| `scene` | App 场景 id，必须在 `feature.mjs` 的 `RECORDABLE_SCENES` 和 App 的 `scenes/registry.ts` 里 |
| `capture.readyMarker` | 场景何时可以开始操作，例如 `dappVisible` |
| `capture.requiredMarkers` | 就绪时还要具备的其他节点；没有就留空数组 |
| `capture.waitAfterReadyMs` | 就绪后等多久开始第一步 |
| `capture.startMarker` / `endMarker` | 裁剪起止节点，可以是 marker 或步骤 id |
| `capture.startOffsetSeconds` / `endCushionSeconds` | 起点偏移（负数保留提前量）；终点后多录的时间（按实际可用帧裁剪） |
| `capture.steps` | 真实点击步骤，见下 |
| `capture.interaction` | 旧 SignGuard 的单次勾选，新配置填 `null` |
| `compose.holdSeconds` | 最后一帧追加停留，可用 `--hold` 临时覆盖 |

## 多步点击

```json
{
  "id": "showRiskDetails",
  "testID": "sign-guard-line-tx-security-known_malicious_interaction",
  "waitForTestID": "sign-guard-prime-details",
  "holdMs": 4150
}
```

这一步等风险行可点，读取控件在设备上的位置，点击中心，等真实详情出现，再留 4.15 秒。每步必须有一个等待条件：`waitForMarker`（场景报告的事件）、`waitForTestID`（控件出现）、`waitForGoneTestID`（控件消失）。不要用固定延时代替“页面已出现”。

默认点控件中心。`point: {"x": 10, "y": 20}` 指定控件内位置；`pointMarker: "dappReady"` 从网页就绪事件读 `extra.localPoint`，用于 WebView 里的按钮。两者不能同时写。实际设备坐标写进 take，镜头和点击提示不用另填。

步骤 `id` 同时是镜头和提示可引用的节点名，记录的是主机发出点击的时刻，和设备实际显示可能差几帧；页面变化由等待条件验证。

`holdMs` 是“等到之后”的阅读时间。2026-12 换到新 x 后，Dialog / Popover 改为原生宿主，出现得比 9 月快，为保持 9 月的点击与镜头节奏，几个步骤的 `holdMs` 相应加长（见 [TRANSACTION_SECURITY.md](TRANSACTION_SECURITY.md#权益页视频节奏)）。

## 镜头

```json
{
  "marker": "closeRiskDetails",
  "arriveBefore": 2.8,
  "duration": 1.0,
  "y": 230,
  "easing": "smootherstep"
}
```

用 1 秒在 `closeRiskDetails` 前 2.8 秒到达 `y: 230`，开始时间由本次原片的事件时间倒推。只改 `duration` 就能变快或变慢，到位时间不变。`y` 是设计像素，最大约 246。

`arriveBefore` / `arriveAfter` 二选一；`arriveAfter` 用来在操作后再移回去。曲线可选 `linear`、`ease-in`、`ease-out`、`ease-in-out`、`smootherstep`（五次 S 曲线，起停速度和加速度都为零，已确认的默认选择）。多个 move 按时间顺序写，区间不能重叠；推算出的开始时间早于裁剪起点会报错。

旧版 `keyframes`（绝对秒数）继续支持，一个配置只用 `moves` 或 `keyframes` 其中一种。

## 点击提示

`taps.json` 每个事件用 `marker` 指向步骤 id，默认用录制时记录的触点位置；手填 `x` / `y`（设备逻辑像素 393×852，含状态栏）只改气泡位置，不改真实点击。`offset` 提前或延后，`duration` 控制时长，`enabled: false` 可写在顶层或单个事件。

已确认的样式：`radius: 14`、`opacity: 0.46`、涟漪 `#A8B3AE` / `ringOpacity: 0.28`、`duration: 0.85`。录制时关闭 Detox 自带的触点圈，原片里没有圆圈。

## 历史版本

原片、节点和每次合成的配置快照随输出目录保存。`render` 读当前 feature 配置；`replay` 读那次输出里的快照，不依赖当前配置文件。重录得到的是当前 UI；仅凭配置无法恢复旧版 App 的画面。

## 认可后导出

对认可的合成 MP4 执行 `demo.mjs export`，一次生成上传视频、首帧封面和交付记录。导出不读 feature 配置，不会把未认可的参数混进成片。参数见 [UPLOAD.md](UPLOAD.md)。
