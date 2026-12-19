# 需求：全语音静默修复 + 星光时间银行三按钮顶端对齐

> 提出日期：2026-12-19 09:34
> 提出人：用户
> 需求状态：已确认（用户回复“确认”，2026-12-19）
> 实施状态：Implemented
> 风险等级：L2（语音恢复逻辑 + 房间按钮几何）
> 关联：`REQ-20261219-star-bank-button-size.md`、`docs/03`、`docs/07`、`docs/08`

## 1. 用户原话

> 1. 现在所有的语音播报都不播了，有点问题，修复一下吧。
> 2. 同时星光时间银行内部，星光流水、今日任务、成就记录三个交互按钮的按照顶端对齐，保持高度一致。

确认单默认：以**可见按钮**顶端对齐（连同热区一起移动，热区仍 ≥44×44）；保持三者高度一致、宽度按字数（均 4 字，同宽）；高度已经是 27.2（1280）/23.5（390），只做顶端对齐。

## 2. 语音排查与修复

### 2.1 排查证据

- 同机 Chrome：191 个语音、21 个本地中文语音（默认 `婷婷`/zh-CN）；用户当前存档 `sound=true, music=true`，不是声音开关关闭。
- 全新页面用真实 `speechSynthesis`（不替换）：`speak → start → end` 正常；但代码审计发现：
  - `say()` 每次都先 `hush()`（`speechSynthesis.cancel()`）再**同一轮同步 `speak()`**；
  - `show()` 切页时先 `hush()`，随后自动 `say(read)`，同样是同一轮 cancel→speak；
  - 已知 macOS Chromium 的语音服务问题：`cancel()` 后同一 tick `speak()` 会间歇性把整个浏览器进程的语音服务卡死，之后全部语音静默，需刷新/重启浏览器；另外 `speechSynthesis.paused` 未 `resume()`，首次 voices 列表只等 1400ms。
- 与“之前有、后来所有语音都不播了”的症状吻合。该问题不能被 speech spy 发现（spy 不经过真实语音服务）。

### 2.2 实现（`src/sound.js`）

- 新增 `SPEECH_CANCEL_COOLDOWN_MS = 120`、`SPEECH_VOICE_WAIT_MS = 3000`。
- `hush()`：递增 `speechToken`；真正 cancel 时记录 `lastCancelAt`。
- `say()`：`hush()` 后若刚发生 cancel，则等待剩余冷却（120ms）再 `speak`；等待结束后若 `speechToken` 已变（新 `say`/`hush` 到来）、静音或页面隐藏则放弃——**只有最新一句会播**。这也覆盖 `show()` 里先 `hush()` 再 `say()` 的路径。
- `attempt()` 校验 token；在 `speak()` 前若 `synth.paused` 则 `resume()`（从不调用 `pause()`）；语音就绪等待改为 3000ms（`voiceschanged` 仍会立即重试）。
- 保持：只选本地中文语音、不选网络默认语音；星光时间银行 TTS 全静默；音乐压低/恢复/隐藏页静默不变。
- 如果某个标签页此前已被旧代码卡死：需刷新；刷新仍无效则完全退出 Chrome 再开（该服务卡死是进程级，网页无法重启它）。新代码防止再次进入该状态。

### 2.3 验证

- `test/sound.test.js` 新增 3 项（共 13）：cancel 后必须等冷却、连续打断只保留最新句；`show()` 的 hush→say 同样冷却且 `paused` 队列会 `resume()`；语音列表 1500ms 后才就绪仍能读（旧 1400ms 已失效）。
- 真实 Chrome `speechSynthesis` 事件探针（不替换语音）：
  - 进入自动朗读 `speak → start`；
  - 点击地图打断：`cancel at …989669 → speak at …989790`（间隔 **121ms**）→ `start …989792`；
  - 设置页「读给我听」→ `start`；无 page errors；
  - 公开语音探针（spy）全流程与上一轮一致：小岛/地图/商店/设置朗读正常，银行房间/流水/任务/成就 0 次朗读，静音时 `askFirst` 与玩具箱「再听一遍」先开声音再读。
- 日志：`/tmp/voice-audit/audit-log-after-cooldown.txt`、`/tmp/voice-realapp.mjs` 输出；`/tmp/star-v10-final/test.log`。

## 3. 三按钮顶端对齐

### 3.1 调整前

- 高度已一致：1280 均 100×27.2；390 均 85.1×23.5（与宝石柜同款 `.furniture span` 胶囊）。
- 顶端：1280 今日任务/成就记录 472.4，星光流水 498.2（低 25.8）；390 今日任务/成就记录 437.1，星光流水 489.5（低 52.4）。

### 3.2 实现（`src/starBankInterior.js`）

- 1280：`.bank-world .spot-ledger{top:calc(50% + var(--y)*var(--u) - .371 * var(--u))}`——星光流水按钮及热区上移约 25.6px；x 不变。
- 手机（≤640）：
  - `.spot-ledger{left:calc(50% + var(--x)*var(--u) - 2.20 * var(--u)); top:calc(50% + var(--y)*var(--u) - .73 * var(--u)); width:max(44px,4.2*var(--u))}`；
  - 上移约 52.4px 到同一行，并向左平移约 49.3px；否则 85px 宽的星光流水会与今日任务重叠。
  - 三颗按钮同排：星光流水 x 15–100、今日任务 x 106.5–191.6、成就记录 x 198.4–283.5；间距约 6px；均高 23.5。
- 手机端星光流水热区（x 10.5–104.6, y 409.6–453.6）与沙漏热区（x 80.6–124.6, y 390.8–434.8）有一小块重叠（x 80.6–104.6, y 409.6–434.8）；两者是**同一个 `starBank:ledger` 动作**，无冲突。除该对外，其余热区/标签保持不重叠。
- 按钮样式、宽度、图标、文案、点击入口、星羽、只读流水均未改。

### 3.3 调整后实测（真实 5173 源码页 DOM）

| 视口 | 今日任务 | 成就记录 | 星光流水 | 顶端差 | 高度 |
| --- | --- | --- | --- | --- | --- |
| 1280×800 | y 472.4 | y 472.4 | y 472.6 | ≤0.2px | 27.2 |
| 390×844 | y 437.1 | y 437.1 | y 437.0 | ≤0.1px | 23.5 |

热区：1280 ledger `[313.8,430.4,110.3,48]`（原 y456），hourglass 不变 `[321,349,69,86]`；390 ledger `[10.5,409.6,94.1,44]`（原 `[60,462,94,44]`），hourglass `[81,391,44,44]`，owl/tasks/ach 不变。三颗可见按钮宽度 1280 为 100、390 为 85.1；可点热区均 ≥44×44。

## 4. 验证 / 证据

- `npm test`：**539 / 539 通过，37 个测试文件**（原 536 + sound 3）；`starBankInteriorRevision` 16/16、`sound` 13/13。
- `npm run build` 成功：`dist/index.html` 1,684.40 kB（gzip 651.37 kB）；`npm run build:site` 成功：`play/index.html` 1,462.39 kB（gzip 483.85 kB）。
- 1280/390 真实页面：DOM 测量（`/tmp/star-v9-buttons/align-1280.txt`、`align-390.txt`）；`verify8` 点击流程（`align-e2e-1280.log`、`align-e2e-390.log`）`errors=[]`：owl 无面板、ledger 按钮与 hourglass 两入口打开 `section='ledger'`、tasks/lock/achievements 正常；截图 `bank-1280x800.png`、`bank-390x844.png`。
- 语音探针：`/tmp/voice-audit/audit-log-after-cooldown.txt`（spy 全流程）、真实 `speechSynthesis` 事件输出（间隔 121ms、start 正常）。
- 未做：HarmonyOS 真机；未改任何数据/规则/存档/默认池/图标/语音开关；`star-bank` 未合并。

## 5. 确认记录

- 2026-12-19：Lead 输出排查结果与两项实施确认单（语音冷却/恢复方案、按钮顶端对齐与手机左移方案）；用户回复 **“确认”**。按本文件实施。
