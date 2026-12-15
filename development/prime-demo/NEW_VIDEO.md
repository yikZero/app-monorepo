# 新增一个 Prime 视频

一条 Prime 权益视频 = App 里一个可录的演示场景（scene）+ 工具里一个 feature 目录。场景决定画面上是哪几个真实页面、点哪里、什么时候算就绪；feature 决定数据、节奏、镜头和点击提示。构图、背景、编码沿用现有 preset 和导出参数，不用动。

先判断属于哪种情况：

| 情况 | 要做什么 |
| --- | --- |
| 同一套页面，只换数据或节奏（例如换金额、换风险文案） | 只复制 feature 目录，`scene` 不变，跳到第 2 步 |
| 新页面流程（另一个权益、另一组页面） | 第 1 步写 App 场景，再做第 2 步 |

复制 JSON 本身驱动不了新页面：`record` 只接受 `feature.mjs` 里 `RECORDABLE_SCENES` 列出的场景。

## 1. 写 App 场景（新页面流程才需要）

场景代码都在 `apps/mobile/prime-demo/`，只会被演示 Metro 打包，钱包的正常入口 `apps/mobile/index.ts` 不引用这个目录。

```text
apps/mobile/prime-demo/
  entry.ts            演示 Metro 入口（polyfill、lockdown、registerRootComponent），一般不改
  index.tsx           根 Provider（浅色、en-US、Dialog/Popover 宿主），一般不改
  PrimeDemoApp.tsx    启动页 + 导航；从 scenes/registry.ts 读场景，一般不改
  metro.config.js     包装 App 的 Metro 配置：换入口、stub 后台服务；新场景缺 stub 时才改
  core/               fixture 读取、marker 上报、本地 origin、testID、资源地址
  scenes/
    types.ts          IPrimeDemoScene 接口
    registry.ts       场景注册表 ← 新场景在这里登记
    transactionSecurityCheck/   现有完整示例
    prioritySupport/            产品整页 + 替换掉的外部客户端（stubs/intercomClient.ts），只在 prime-video-priority-support 分支
  stubs/              backgroundApiProxy / appStorage 等内存替身
  assets/             图标，由 fixture 服务按 /assets/<name>.png 提供
```

步骤：

1. 新建 `scenes/<camelCaseName>/`，参照 `transactionSecurityCheck/`：
   - `types.ts`：场景 id（与 feature.json 的 `scene`、fixture.json 的 `scene` 三处相同，用 kebab-case）和 fixture 类型。
   - `fixture.ts`：`parseFixture(record)`，校验 fixture.json，出错抛 `PrimeDemoFixtureLoadError`。
   - 页面组件：组合真实产品组件（`@onekeyhq/kit`、`@onekeyhq/components`）+ fixture 数据。需要后台数据的地方由 fixture 直接给，不要接真实账户、签名或广播。
   - `index.tsx`：导出 `IPrimeDemoScene`，包括 `id`、`parseFixture`、`initialRoute`、`renderScreens(Stack)`（返回一个 `<Stack.Group>`，路由名加场景前缀，所有场景共用一个导航器）。
2. 在 `scenes/registry.ts` 的 `PRIME_DEMO_SCENES` 里加上它；在 `development/prime-demo/feature.mjs` 的 `RECORDABLE_SCENES` 里加同一个 id。
3. 报告 marker（`core/reportMarker.ts` 的 `reportPrimeDemoMarker`）：
   - 一个就绪 marker：首屏转场结束、关键控件已有正尺寸布局、图片已加载时再报，例如 `dappVisible`。录制从它开始计时。
   - 需要等待的页面状态各报一个，例如 `securityResultReady`。点击之后的"页面已变化"优先用 testID 出现 / 消失判断，不需要 marker。
   - 每个 marker 带上 `sceneKey`（路由参数里有），工具只认当次场景的 marker。
4. 给要点的控件和要等的内容加 testID。演示自己的控件用 `core/testIDs.ts`；产品组件已有 testID 就直接用（`nav-header-back`、`nav-header-close`、`sign-guard-prime-details`、`sig-confirm-*` 等）。产品组件缺 testID 时只加一个 `testID` 属性，不改行为，并在提交说明里写清楚。
5. 新资源图放 `assets/`，在 `development/prime-demo/scripts/fixture-server.js` 的 `ASSET_FILES` 里登记，用 `core/assetUris.ts` 的地址引用（走本地 fixture 服务，不依赖 Metro 资源 URL）。
6. 想用产品的整页（例如 `MessageConfirm`）而不是拼组件时，页面向后台要的数据由场景回答：在打开页面前调用 `stubs/backgroundApiProxy.ts` 的 `setPrimeDemoServiceOverrides({ serviceXxx: { method: async () => ... } })`，参照 `transactionSecurityCheck/services.ts`。没回答的方法返回 `undefined`，页面上通常表现为某一行空着。只在开发者设置里打开的产品功能，在 `entry.ts` 的 `__ONEKEY_JOTAI_INIT_STATES__` 里给初始值。
7. 如果新页面引用了会启动后台或读写持久存储的模块，Metro 打包或运行时会报错：在 `metro.config.js` 的 `pickStub` 里加替身，替身放 `stubs/`。
8. 本地端口不要写死：要访问 fixture 服务用 `core/demoFetch.ts` 的 `PRIME_DEMO_LOCAL_ORIGIN` / `PRIME_DEMO_URLS`。

JS 层改动不需要重建 `.app`；只有新场景引入了 App 里还没有的原生模块时，才要 `demo.mjs build-ios`。

## 2. 建 feature 目录

```sh
cp -R development/prime-demo/features/transaction-security-check development/prime-demo/features/<feature-id>
```

逐个文件改（相对路径以 `feature.json` 所在目录为起点）：

| 文件 | 改什么 |
| --- | --- |
| `feature.json` | `id`（= 目录名）、`title`、`scene`；`capture.readyMarker` / `startMarker` / `endMarker`；`capture.steps`（见下）；`compose.holdSeconds`。同一流程的另一个版本新建目录，写 `"extends": "../<原 feature>/feature.json"` 加不同的字段（`capture`、`compose` 按键合并，其余整项替换，路径相对写它的那个文件） |
| `fixture.json` | 新场景的固定数据，顶层 `scene` 与场景 id 相同 |
| `capture.viewport` | `top`：演示在 393×517 视口里排版，镜头可以不动；`full`（缺省）：真实 393×852 布局。场景要自己处理两种布局（参考 transactionSecurityCheck 的 `isPrimeDemoTopViewport`） |
| `camera.json` | 默认固定 `{ "keyframes": [{ "at": 0, "y": 0 }] }`：演示在 393×517 的视口里排版（`core/viewport.ts`），内容都在可见区，不用移动镜头。确实要移动时，每个 move 绑定一个步骤 id 或 marker，曲线用 `smootherstep`、1.0s |
| `taps.json` | 每个点击步骤一条事件，`marker` 写步骤 id；样式块原样保留（半径 14、0.46、涟漪 `#A8B3AE` 0.28、0.85s） |
| `layout` | 保持 `../../presets/prime-393x852.json`，不要复制改 preset |

`capture.steps` 每一步：

```json
{
  "id": "showDetails",
  "testID": "some-row-test-id",
  "waitForTestID": "details-content-test-id",
  "holdMs": 3000
}
```

- 点击位置默认是控件中心；`point` 指定控件内坐标；WebView 里的按钮用 `pointMarker`（页面通过 marker 的 `extra.localPoint` 报告位置）。
- 等待条件三选一：`waitForMarker`、`waitForTestID`、`waitForGoneTestID`。不要用固定延时代替"页面已出现"。
- `holdMs` 是等到之后留给观众看的时间。步骤 `id` 同时是镜头和点击提示能引用的节点名。

## 3. 命令顺序

在仓库根目录执行。Gooko 上先设好数据目录和本 session 的端口（见 `skill/onekey-prime-video/SKILL.md`）。

```sh
node development/prime-demo/demo.mjs check <feature-id>        # 配置预检
node development/prime-demo/demo.mjs doctor record             # 工具、模拟器、.app、端口
node development/prime-demo/demo.mjs record <feature-id>       # 真实录制 + 合成，打印成片路径
node development/prime-demo/demo.mjs render <feature-id> --take latest   # 只改镜头 / 提示 / 停留时
node development/prime-demo/demo.mjs export <认可的 demo.mp4> --crf 23    # 上传版 + 封面 + 记录
```

第一次录新场景常见的问题：

- `Missing ready marker`：就绪 marker 没报。看 `output/takes/<时间>/raw.mp4` 的画面（失败也会留下原片）和 `output/.startup/<时间>/metro.log`。
- `overlaps previous move`：两段镜头时间重叠。加长中间步骤的 `holdMs`（重录）或缩短 `duration` / 提前量（只需 render）。
- 页面红屏：多半是缺 stub 或模块引用了后台；按第 1 步第 6 条处理。

## 3.5 录制前看静态图

改开场、页面或数据时，先截图确认再录。手动起服务和启动 App 的命令见 `LOW_LEVEL.md`，`xcrun simctl io <udid> screenshot shot.png` 截原生分辨率，再合成进 1920×1200 画面：

```sh
node development/prime-demo/still.mjs --input shot.png --output still.png          # 镜头在顶部
node development/prime-demo/still.mjs --input shot.png --output still.png --y 230  # 同 camera.json 的下移
```

走的是同一个 compose 流程（渐变、机框、镜头裁切），和成片里同一时刻的画面一致，只是没有点击提示。

## 4. 验收与交付

- 看 contact sheet 或逐段抽帧：首帧完整、每一步点到了、等待的内容出现了、结尾停在想要的画面。
- 成片规格由 export 保证：1920×1200 / 30fps / H.264 High / yuv420p / BT.709 / 无音轨 / faststart。现有线上视频 0.45～1.43 MB，超出时先看是不是有大面积动画（遮罩、模糊），再考虑 `--crf 25`。
- 上线：把 `video.mp4` 按 `prime-feature-<id>-<yyyymmdd>.mp4` 命名上传 CDN，在 `packages/kit/src/views/Prime/pages/PrimeFeatures/primeFeatureIntroUtils.ts` 引用。上传和改引用要单独确认。
