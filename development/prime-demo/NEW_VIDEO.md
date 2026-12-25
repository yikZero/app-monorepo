# 新增一个 Prime 视频

一条 Prime 权益视频 = App 里一个演示场景（scene）+ 一份 fixture + `hyperframes/<feature-id>/` 里的截图步骤和时间线。场景决定画面上是哪几个真实页面、各状态有哪些 testID；fixture 是固定数据；截图步骤把场景跑到每个关键状态截一张图；时间线把这些图拆成图层、按产品的动画常量动起来。构图、点击提示、编码都在公共层里，不用动。总体说明见 [HYPERFRAMES.md](HYPERFRAMES.md)。

先判断属于哪种情况：

| 情况 | 要做什么 |
| --- | --- |
| UI 变了，同一个视频重截 | `demo.mjs hf capture <id>`，再 `hf render`；时间线一般不用改，位置都从 `layout.js` 来 |
| 只改节奏、点击、停留 | 改 `hyperframes/<id>/index.html` 的节拍，`hf snapshot` / `hf render`，不用模拟器 |
| 同一套页面换数据 | 改 `features/<id>/fixture.json`，重截 |
| 新页面流程（另一个权益） | 第 1 步写 App 场景，再做第 2～4 步 |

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
    prioritySupport/            产品整页 + 替换掉的外部客户端（stubs/intercomClient.ts）
  stubs/              backgroundApiProxy / appStorage 等内存替身
  assets/             图标，由 fixture 服务按 /assets/<name>.png 提供
```

步骤：

1. 新建 `scenes/<camelCaseName>/`，参照 `transactionSecurityCheck/`：
   - `types.ts`：场景 id（与 fixture.json 的 `scene` 相同，用 kebab-case，一般就是 feature id）和 fixture 类型。
   - `fixture.ts`：`parseFixture(record)`，校验 fixture.json，出错抛 `PrimeDemoFixtureLoadError`。
   - 页面组件：组合真实产品组件（`@onekeyhq/kit`、`@onekeyhq/components`）+ fixture 数据。需要后台数据的地方由 fixture 直接给，不要接真实账户、签名或广播。
   - `index.tsx`：导出 `IPrimeDemoScene`，包括 `id`、`parseFixture`、`initialRoute`、`renderScreens(Stack)`（返回一个 `<Stack.Group>`，路由名加场景前缀，所有场景共用一个导航器）。
2. 在 `scenes/registry.ts` 的 `PRIME_DEMO_SCENES` 里加上它。（legacy 实录还要在 `development/prime-demo/feature.mjs` 的 `RECORDABLE_SCENES` 里加同一个 id。）
3. 报告 marker（`core/reportMarker.ts` 的 `reportPrimeDemoMarker`）：
   - 一个就绪 marker：首屏转场结束、关键控件已有正尺寸布局、图片已加载时再报，例如 `dappVisible`。录制从它开始计时。
   - 需要等待的页面状态各报一个，例如 `securityResultReady`。点击之后的"页面已变化"优先用 testID 出现 / 消失判断，不需要 marker。
   - 每个 marker 带上 `sceneKey`（路由参数里有），工具只认当次场景的 marker。
4. 给要点的控件和要等的内容加 testID。演示自己的控件用 `core/testIDs.ts`；产品组件已有 testID 就直接用（`nav-header-back`、`nav-header-close`、`sign-guard-prime-details`、`sig-confirm-*` 等）。产品组件缺 testID 时只加一个 `testID` 属性，不改行为，并在提交说明里写清楚。
5. 新资源图放 `assets/`，在 `development/prime-demo/scripts/fixture-server.js` 的 `ASSET_FILES` 里登记，用 `core/assetUris.ts` 的地址引用（走本地 fixture 服务，不依赖 Metro 资源 URL）。
6. 想用产品的整页（例如 `MessageConfirm`）而不是拼组件时，页面向后台要的数据由场景回答：在打开页面前调用 `stubs/backgroundApiProxy.ts` 的 `setPrimeDemoServiceOverrides({ serviceXxx: { method: async () => ... } })`，参照 `transactionSecurityCheck/services.ts`。简单库用 `'simpleDb.<entity>'` 作服务名（参照 `notifications/services.ts`）。没回答的方法返回 `undefined`，页面上通常表现为某一行空着。只在开发者设置里打开的产品功能，在 `entry.ts` 的 `__ONEKEY_JOTAI_INIT_STATES__` 里给初始值。
7. 如果新页面引用了会启动后台或读写持久存储的模块，Metro 打包或运行时会报错：在 `metro.config.js` 的 `pickStub` 里加替身，替身放 `stubs/`。
8. 本地端口不要写死：要访问 fixture 服务用 `core/demoFetch.ts` 的 `PRIME_DEMO_LOCAL_ORIGIN` / `PRIME_DEMO_URLS`。

JS 层改动不需要重建 `.app`；只有新场景引入了 App 里还没有的原生模块时，才要 `demo.mjs build-ios`。

## 2. fixture

`development/prime-demo/features/<feature-id>/fixture.json`，顶层 `scene` 是场景 id。

- 接口返回用真实接口的原样返回（测试环境，用 okapi 拉），在 `metadata` 里写抓取日期和来源。服务端结果会变（例如新域名第一次查是 unknown，扫过以后可能变成 Verified），所以存下来用，不在截图时去取。
- 地址、域名用查过没注册、没有链上记录的；不创建钱包，不签名，不广播，不连生产。
- 需要停住的中间状态（检查中、发送中）在截图时用 `capture_start` 的 patch 拉长延迟，fixture 里保持正常节奏；拉长不要超过产品自己的超时（交易安全检查是 10 秒）。

## 3. 截图步骤和时间线

```sh
node development/prime-demo/demo.mjs new <feature-id>
```

生成 `hyperframes/<feature-id>/capture.sh` 和 `index.html`（模板在 `hyperframes/_shared/template/`）。

- `capture.sh`：`capture_start <feature-id> '<fixture patch>' [启动参数…]`，然后每个状态 `shot <名字>`，点击用 `press "$(center <状态> id=<testID>)"`，等待用 `wait_for` / `wait_gone`，最后 `measure ids "$WORK" "$OUT" <testID 前缀>`（或 `measure signguard`）写 `layout.js`。不在无障碍树里的控件从截图像素量，参考 `measure.mjs` 的 `signguard`。
- `index.html`：截图按 `layout.js` 的位置切成 `.sprite`，产品的按下 / hover / 空白用 `.fill`；节拍写在 `T` 里，每帧由 `render(t)` 算出来，时长和曲线用 `lib/motion.js`。参考 `transaction-security-check/index.html`（逐帧计算）和 `priority-support/index.html`（GSAP 补间）。

```sh
node development/prime-demo/demo.mjs hf capture <feature-id>                    # 占用模拟器，35 秒到几分钟
node development/prime-demo/demo.mjs hf snapshot <feature-id> --at 1,3,6 --out <dir>
node development/prime-demo/demo.mjs hf check <feature-id>
node development/prime-demo/demo.mjs hf render <feature-id>
```

第一次截新场景常见的问题：

- `port … is in use`：别的截图或录制在用模拟器和端口，等它结束；不要换到别人的端口。
- 某个状态截到的是下一个状态：中间状态停得太短，拉长 fixture 延迟。
- 页面红屏：多半是缺 stub 或模块引用了后台；按第 1 步第 7 条处理。

## 4. 验收与交付

- 先给 Yik 看关键帧（`hf snapshot`）和预览 master；认可后 `hf export` 出上传版，`hf final --date <master 日期> --poster-frame <结果完整的一帧>` 出交付目录和 zip。
- 交付前看 contact sheet 逐格、ffprobe 参数（1920×1200 / 30fps / H.264 High / yuv420p / BT.709 / 无音轨 / faststart），上传版和 master 逐帧 SSIM / PSNR 比一遍。
- 上线：zip 里只有 mp4，交运维（marulong）上传 CDN；另开 PR 改 `primeFeatureIntroUtils.ts` 的文件名日期、换 `packages/kit/assets/prime/` 的封面。上传和改引用要单独确认。

legacy 实录流程（feature 目录、`capture.steps`、镜头 JSON）见 [FEATURE_GUIDE.md](FEATURE_GUIDE.md) 和 [LOW_LEVEL.md](LOW_LEVEL.md)，只用于复现以前那样做的视频。
