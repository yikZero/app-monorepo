# 客服优先：HyperFrames 版

同一条「客服优先」视频的第二种做法：先从模拟器截五张固定数据的静态图，再用 [HyperFrames](https://github.com/heygen-com/hyperframes)（Apache 2.0，HTML + GSAP 渲染成 MP4）把它们拆成图层做动画。和 iOS 稳定版（`demo.mjs record priority-support`）用同一个 App 场景、同一份 fixture、同一套构图和点击提示规格，用来比较两种做法。

只用本地 CLI：不登录 HeyGen，不用 cloud render。版本锁在 `package.json` / `package-lock.json`（hyperframes 0.10.33、gsap 3.15.0），依赖装在本目录的 `node_modules/`，不进 monorepo 根目录。

## 做一遍

```sh
cd development/prime-demo/hyperframes/priority-support
npm ci --ignore-scripts

# 1. 截图（约 3.5 分钟）：assets/1-home … 5-reply.png + assets/layout.js
PRIME_DEMO_UDID=<udid> PRIME_DEMO_METRO_PORT=42651 PRIME_DEMO_FIXTURE_PORT=42652 ./capture-stills.sh

# 2. 预览单帧、检查、渲染（渲染约 5 秒）
export HYPERFRAMES_NO_TELEMETRY=1 HYPERFRAMES_SKIP_SKILLS=1 HYPERFRAMES_NO_UPDATE_CHECK=1
npx hyperframes snapshot --at 1,3.6,5.3,9.5
npx hyperframes check --no-contrast --no-craft
npx hyperframes render --fps 30 --quality delivery -o "$PRIME_DEMO_HOME/output/hyperframes/priority-support/<时间>/master.mp4"

# 3. 上传版：和 iOS 版同一个导出
node ../../demo.mjs export <master.mp4> --crf 23
```

`assets/` 和渲染结果都不进 git。第一次渲染会把 HyperFrames 固定版本的 chrome-headless-shell（158.0.8127.107）下载到 `~/.cache/hyperframes/chrome`。

## 截图

`capture-stills.sh` 跑的是 iOS 版同一个场景（viewport `top`，演示版对话页），只把 fixture 的发送和回复延迟拉长到 60 秒，让「发送中」「已发出」两个中间状态停得住。五张图：

| 文件                 | 状态                                                 |
| -------------------- | ---------------------------------------------------- |
| `1-home`             | 客服首页，卡片第二行 Prime · Priority support        |
| `2-new-conversation` | 新对话：Prime 胶囊 + 两个建议问题                    |
| `3-sending`          | 问题气泡 + 转圈，胶囊还在                            |
| `4-sent`             | 会话建立：胶囊换成 Today，标题栏出现头像，时间 09:41 |
| `5-reply`            | 固定回复                                             |

`layout.js` 是每张图对应的 agent-device 快照里 `support-*` testID 的位置（pt），合成时按它切图层；UI 变了重截即可，坐标不用手改。

## 合成

`index.html` 一个文件。画面按 `presets/prime-393x852.json` 的 3 倍搭：渐变 #39DB00 → #00C9A5，机身 x 528 / y 144 / 宽 864 / 圆角 129，外圈 20% 黑描边，屏幕 816 px 宽、圆角 105。整个屏幕按整像素排版（2.0763 px/pt），从同一张图切出的图层和底下的整页落在同一批像素上，边缘没有接缝。截图里没有灵动岛（录屏里有），按 iOS 母版量好补了一个黑色胶囊。

点击提示照 `taps.mjs` 的公式逐帧画在 canvas 上：半径 14 pt，白 0.46，外环 #A8B3AE 0.28，0.85 秒，淡入 0.07、按下收缩 8%、外环放大 1.15 倍、最后 0.24 秒淡出。第二下（建议问题）带 `clearBy: T.send`，在问题气泡开始长出前 0.1 秒内淡完：问题气泡就长在点击位置上，提示留着会在气泡左端显成一个深色半圆。

镜头全程不动。节奏：

| 秒        | 动作                                                       | 角色                                         | 时长 / 曲线                                    |
| --------- | ---------------------------------------------------------- | -------------------------------------------- | ---------------------------------------------- |
| 0–2.0     | 首页                                                       | 静止                                         | —                                              |
| 2.0       | 卡片按下：产品的按压底色                                   | 反馈                                         | 100 ms 按下，150 ms 松开，ease-out             |
| 2.25      | 对话页从右推入，首页左移 30% 并压暗                        | 主角（整页一次入场，胶囊和建议问题随页进来） | 500 ms，iOS drawer 曲线                        |
| 4.8       | 建议问题按下                                               | 反馈                                         | 100 ms                                         |
| 4.95      | 建议问题原地淡出；问题气泡从右下角长出，转圈跟着出现       | 气泡主角，建议问题退场更短                   | 气泡 280 ms（y 10 → 0，0.96 → 1），退场 150 ms |
| 4.95–5.75 | 转圈按 iOS 的八辐步进转                                    | —                                            | steps                                          |
| 5.75      | 会话建立：转圈 → 09:41，Prime 胶囊 → Today，标题栏出现头像 | 同一个原因，一起变；胶囊是装饰，只淡入淡出   | 120–240 ms；标题交叉淡化加 2 px 模糊盖住重影   |
| 7.3       | 回复气泡和头像从左下升起，署名晚 60 ms 跟上                | 回复主角，署名配角                           | 300 ms（y 12 → 0，0.97 → 1）/ 250 ms           |
| 7.6–11.1  | 停在回复上                                                 | 静止                                         | —                                              |

曲线用 Emil Kowalski `animate` 技能给的值：入场 `cubic-bezier(0.23, 1, 0.32, 1)`，推页 `cubic-bezier(0.32, 0.72, 0, 1)`。
