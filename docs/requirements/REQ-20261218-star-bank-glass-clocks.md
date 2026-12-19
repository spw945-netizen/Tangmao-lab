# 需求：星光时间银行数字钟实装（深墨绿玻璃 + 加大间距）与每次入店随机重排

> 提出日期：2026-12-18
> 提出人：用户（认可静态参考图后确认）
> 需求状态：已确认（2026-12-18，“认可参考图…可以开始实装样式效果”）
> 实施状态：Implemented（已实现，2026-12-18，`star-bank` 分支，未合并）；验收结果与实现事实见第 5 节
> 2026-12-19 时间银行完善（统一更名「星光时间银行」/家长后台暂停与独立保存/手动增减星光/默认 7 任务 + 4 成就/奖励 1–100/星羽名牌/小奖章/语音审计）：见 `REQ-20261219-star-time-bank-polish.md`；当前用户可见名称、本轮交互/默认/上限以该 REQ 与当前源码为准，**539/37**；本文件旧默认/旧交互/旧名称仅作历史。
> 风险等级：L2（数字钟视觉重做 + 入店随机行为；不改其它规则、存档、交互）
> 关联：静态参考图 `/tmp/star-clock-reference/digital-clocks-reference.png`、`REQ-20261218-star-bank-flip-clocks.md`、`docs/03` §10、`docs/11` §6 第 8 条

## 1. 背景

用户否定了“奶油翻页款”，要求并为美术视觉修改建立新流程：**先给静态参考图（仅图片，不再附 HTML）确认，再改代码**。

本轮用户认可了“深墨绿/黑玻璃底 + 暖金/薄荷暖白数字、粗体、加大字距与分组间距”的静态参考，并要求：

1. 按该参考实装数字钟样式；
2. 每个数字钟整体间距扩大，避免数字挤在一起；
3. 后墙顶部数字钟只保留 **1 个带秒实时数字钟 HH:MM:SS**（移除顶部 HH:MM）；
4. 每次进入银行内部时，除实时本地时钟不变外，其余随机时钟（24 只档案盒数字钟）的时间都重新随机一次。

## 2. 已确认方案

### 2.1 样式（按参考图实装）

- 全部 26 个数字钟（顶部 1 个 HH:MM:SS、桌面 1 个 HH:MM、24 只档案盒 HH:MM）弃用奶油翻页卡，改为**深墨绿→近黑玻璃底**、内沿柔和高光、**黄铜细框 + 深木外框**。
- 字体：粗体圆润字栈（`Arial Rounded MT Bold` / `Avenir Next` / `Trebuchet MS` / `Segoe UI` / Arial），700 字重；数字用高分辨率 CanvasTexture 绘制，清晰不粘连。
- 颜色：主数字暖金 `#ffe2a0`；秒数与右柜档案盒数字薄荷暖白 `#b8f3dc`；冒号为黄铜金（`#f6d488` 系）。可保留玻璃/木/黄铜色：`#0b1e1b`、`#3a261b`、`#c99c55`。
- 间距扩大：同组两位数字间留约 0.15em；HH / MM / SS 之间用独立冒号占位并留足左右空隙；面板四周内边距加厚；24 盒屏幕内数字不贴边。
- 无翻页动画、无七段块、无扫描线/强闪；reduced-motion 下仍走时。

### 2.2 顶部只留一个带秒实时钟

- 移除顶部 `wallHM`（HH:MM）数字钟；`HH:MM:SS` 居中放大（约 2.0–2.2 宽 × .66–.70 高），暖金 HH:MM + 薄荷秒数。
- 保留 10 个指针挂钟（含 ±2.18 两侧小钟）与桌面 HH:MM 实时数字钟；桌面钟略放大/加宽（约 1.2 × .48），保持左端位置与清晰间距。
- 24 只档案盒继续各 4 列×3 行（两柜共 24），盒子/屏幕可略放大以容纳间距，不碰邻盒、胶囊、柜体。

### 2.3 每次进入银行重新随机档案盒时间

- 实时本地时钟（顶部 HH:MM:SS、桌面 HH:MM、摆钟、传送门钟）不变，始终按本地时间走。
- **24 只档案盒的随机 HH:MM**：每次进入银行内部时全部重新生成一次——24 个仍互不相同、合法 24h 时间、与上一次集合不同；更新对应 CanvasTexture 与所有可检查文本元数据（`group.userData.text`/`mesh.userData.text`/`bankLayout.archive.boxClocks`/clock 列表）。
- 触发边界：从岛/地图等进入 `room='bank'` 时触发一次；在银行内打开/关闭银行面板、任务弹窗、成就页、任务锁定页不触发；离开银行再进入会再次触发。首次进入银行即触发一次。
- 随机源可注入（`opts.random`，测试用）；默认 `Math.random`；不进入存档、不影响规则/计时/成就/星光。
- 指针挂钟/座钟/摆钟/传送门钟/沙漏/柜台/猫头鹰/交互/布局其余不变。

### 2.4 不做 / 不变

- 不改星光规则、存档结构/键、计时、GM、语音、加号；不改外部建筑/东岸地形；不新增外部图片/字体/素材/音频；不新增带阴影主光。
- 后续参考阶段只提供参考图片（无交互），不再提供 HTML 页面。

## 3. 验收

- 顶部只剩 1 个居中 HH:MM:SS 深色玻璃实时钟（无顶部 HH:MM）；桌面 HH:MM、24 盒随机 HH:MM 全部深墨绿/黑玻璃 + 粗体暖金/薄荷数字 + 金冒号，间距明显舒展、1280×800 一眼可读、390×844 不溢出。
- 实时本地钟继续走；24 盒静态/随机；每次进入银行重新随机（首次进入也随机），离开再进再变；银行内开/关面板不重随机；无旧奶油翻页/七段残留。
- `npm test` 全量通过、`npm run build`、`build:site` 成功；1280×800/390×844 day/night 截图、盒钟/顶部/桌面特写；重启 5173。

## 4. 确认记录

- 2026-12-18：用户反馈所有数字钟太丑、字体不清晰；确认“奶油翻页款”。
- 2026-12-18：用户进一步否定奶油翻页款，并建立“美术视觉修改先出静态参考图（仅图片）”的流程；确认默认“深墨绿/黑玻璃底 + 暖金/薄荷暖白数字、粗体、加大间距”，顶部只留 1 个带秒实时钟。
- 2026-12-18：Lead 生成 `/tmp/star-clock-reference/digital-clocks-reference.png` 静态参考图；用户回复“认可参考图…可以开始实装样式效果”，并要求每次进入银行内部时随机时钟重新随机一次。按此实装。

## 5. 实现与验收结果（2026-12-18）

> 本节记录第六轮“深墨绿玻璃数字钟 + 每次入店随机重排”的实际实现、验证证据与差异。源码改动：`src/starBankInterior.js`、`src/home.js`、`src/world.js`；测试改动：`test/starBankInteriorRevision.test.js`。未改星光规则/存档结构/计时/GM/语音/加号/外部建筑与东岸地形；未改 10 只指针挂钟/摆钟/传送门钟/沙漏/柜台/猫头鹰/交互；未新增外部字体/图片/音频/灯/投影；HarmonyOS 真机未验收、`star-bank` 分支未合并。

### 5.1 实际实现（关键数值）

- **范围：26 个数字钟**（顶部 1 个居中 `HH:MM:SS` + 桌面 1 个 `HH:MM` + 24 只档案盒 `HH:MM`）：全部由奶油翻页/七段改为 **`ink-glass` 深墨绿玻璃 CanvasTexture 卡**；旧 `wallHM`（顶部 `HH:MM`）删除、顶部只留 `wallHMS`；旧奶油翻页 `FLIP_*`/`flipClocks` 字段与 `flip/FLIP` 全部移除，旧奶油色 `#f8eedb/#fff8ea/#e8d7bb/#3a281b/#bca98a/#2b1c13` 在室内合批 chroma=0；`room.userData.flipClocks`/`bankLayout.flipClocks` 不存在。
- **导出**：`GLASS_FONT='"Arial Rounded MT Bold","Avenir Next","Trebuchet MS","Segoe UI",Arial,sans-serif'`、`GLASS_CLOCKS='ink-glass'`、`GLASS_COLORS={gold:'#ffe2a0',mint:'#b8f3dc',colon:'#f6d488',glass:'#0b1e1b',glassTop:'#143b34',glassDeep:'#050d0b',wood:'#3a261b',brass:'#c99c55'}`、`GLASS_STYLE={style,font,...colors}`、`GLASS_SPECS`：`wallHMS 2.16×.66 / canvas 1024×322`、`deskHM 1.2×.48 / canvas 640×256`、`box .98×.40 / canvas 512×209`。
- **深墨绿玻璃样式**：玻璃渐变 `#143b34→#0d2722(40%)→#081815(78%)→#050d0b`（左上→右下方向）；中心柔光（`rgba(92,164,136,.22)`→透明）、克制斜高光、底部暗角（bottom shade .35）、内沿柔光边 + 黄铜 hairline（`#c99c55` .82 / `#f6d488` .22 双线）；**暖金主数字 `#ffe2a0`**、**薄荷暖白秒数与右柜 `#b8f3dc`**、**黄铜金冒号 `#f6d488`**；黄铜细框 + 深木外框（`#3a261b`/`#c99c55`）；粗体 `GLASS_FONT`（700）；无翻页动画/扫描线/强闪，无外部字体/图片。
- **更大间距（纹理排版）**：同组两位之间 `.15em`；冒号独立 `.24em` 宽、两金点半径 `.105em`、上下 `±.17em`；冒号两侧各 `.30em` 留空；外内边距 `W×.035`（墙 36px / 桌 22px / 盒 18px canvas）；三位组（HH/MM/SS）之间用同一冒号占位；全部纹理绘制，无贴边/粘连。
- **2 个实时数字钟**：顶部 `wallHMS` 居中 x=0,y=4.33,z=-4.26，**2.16×.66**、canvas 1024×322（暖金 `HH:MM` + 薄荷 `SS`，`tone:'mixed'`）；桌面 `deskHM` x=-4.93,y=1.33,z=.40，**1.2×.48**、canvas 640×256（暖金，`tone:'gold'`）；顶钟深木壳 y3.96..4.70、z=-4.26。两者 `opts.now || (()=>new Date())` 设备本地时间，每秒更新（`clockStrings`），仅文本变化时重绘该 CanvasTexture；跨午夜/分时/reduced-motion 仍走时；`bankLayout.digitalClocks` 只有 `wallHMS` 与 `deskHM`（2 项），`bankLayout.glassClocks` 共 26 项（2 live + 24 box）。
- **24 只档案盒**：盒体 **1.05×.54**（原 1.0×.50）；4 列中心 **±1.645/±.548**、列间隙 .046、两列外缘 2.17 < 柜内 2.175；屏 **.98×.40**、canvas **512×209**、z=-3.963；**左柜 12 只暖金、右柜 12 只薄荷暖白**；4 层结构（顶 8 胶囊 + 24 盒）不变；8 胶囊无编号（小星 + 三点沙漏纹章）；`archiveClockTimes` 首建一组随机值、每次真正入店重排（见下）；`bankLayout.archive.boxClocks` 按阅读顺序（左柜上→下 3 行×4，再右柜）保留 `{x,y,time}`。
- **每次入店随机重排**：
  - `world.js` 导出纯状态机 **`createBankEntryGate()`**（记录 `insideRoom`；`enter(state,room)` 仅在首次进入 `bank` / 离开后再进 / 从别的室内进入 bank 时返回 true；`state=null` 重置）；`world.js#setHome(state,night,room)` 在 `enter(state,room)` 为 true 时调用 `inside.rerollBankClocks?.()` 一次；同一个 `room='bank'` 内反复 `setHome`（打开/关闭猫头鹰/成就/任务/锁定页、`redraw()`、night、commit）不重排。
  - `home.js#makeHome` 返回对象新增 **`rerollBankClocks(){if(bank)tick?.rerollClocks?.()}`**；`buildStarBankInterior` 返回的 `tick` 新增 **`rerollClocks(random?)`**（默认 `opts.random||Math.random`，测试可注入），并导出 **`pickBoxTimes(prev,excludeHM,rand=Math.random)`**：生成 24 个合法且互不相同的 `HH:MM`、避开当前本地分钟、集合 ≠ 上一次集合；退化随机源有 +17min 确定性 fallback。
  - 重排后：浏览器重绘 24 张玻璃屏纹理；同步原地更新 `bankLayout.archive.boxClocks[].time`、`archiveClockTimes`、`bankLayout.glassClocks` box 项、`room.userData.glassClocks` box 项与 `mesh.userData.text`；2 个 live 文本不变。`bankView()` 的 `.bank-world` 增加不可见 **`data-glass-clocks="<24 times>"`**（仅 e2e 元数据，可见 UI/标签/热区不变）。重排只影响显示，不写存档、不影响规则/计时/成就/星光。
- **其余不变**：10 只指针挂钟原样（含 ±2.18 两侧小钟）；摆钟/传送门钟/14 星/沙漏/柜台/猫头鹰/热区/标签/交互/`STORE_DAY_LIGHT`/`interiorHasLamp('bank')===false`/无吊灯无新灯不变。装饰物让位微调：`bankCounterItems` x = `hourglass -3.93 / deskClock -3.33 / scroll -2.70 / tasks -1.50 / books 1.50 / quill 2.70 / seal 3.33 / starJar 3.93`（z=.10）；`decor.pocketWatches=[[-6.05,.14],[6.05,.14]]`、`decor.miniHourglasses=[[-5.70,.16],[5.70,.16]]`；`bankSpots` 其余不变（owl [0,-1.15]、tasks [-1.5,.1]、achievements [1.5,.1]、left [-4.6,2.4]、right [4.6,2.4]）。
- **Node fallback / 浏览器纹理**：无 `document` 时 `glassCanvas` 返回 null → `makeGlassTexture` 用 **2×2 深绿 DataTexture fallback**（`[11,30,27,255]`），构建不崩，文本/tone/尺寸元数据仍可检查；浏览器用 `CanvasTexture`：`colorSpace=SRGB`、`minFilter=LinearMipmapLinearFilter`、`magFilter=LinearFilter`、`generateMipmaps=true`、`anisotropy=8`、材质 `toneMapped:false`；`opts.createCanvas` 可注入；每帧不新分配 geometry/material。

### 5.2 验证结果

| 项 | 结果 / 证据 |
| --- | --- |
| 自动化测试 | `npm test`：**516 项全部通过、36 个测试文件**（2026-12-18 实跑，Node 24.19.0）；`test/starBankInteriorRevision.test.js` **15/15**（新增 4 项：26 个 ink-glass 钟元数据/无奶油残留/左金右薄荷/盒列不碰；顶部唯一居中 `wallHMS` 2.16×.66 与桌面 1.2×.48；2 live fake-now 走时/跨午夜/reduced-motion/Node DataTexture fallback；`pickBoxTimes`、`rerollClocks`、`createBankEntryGate` 序列、`world.setHome`/`home.rerollBankClocks` 接线、`bankView` 的 `data-glass-clocks`）。其余：`starBankScene` 10、`starBankView` 14、`starBankPolish` 7、`playLimit` 28、`indoorWalk` 12（5 顶层）均通过。较上轮 512：仅 `starBankInteriorRevision` 11→15（+4），文件仍 36（2026-12-18 时；2026-12-19 后 539/37，见 `REQ-20261219-star-time-bank-polish.md` §5）。 |
| 构建 | `npm run build` 成功：`/tmp/star-v7-interior/build.log`（Vite 7.3.8，102 modules，1.21s，**1,670.85 kB**，gzip 647.70 kB）；`npm run build:site` 成功：`build-site.log`（1.29s，**1,448.84 kB**，gzip 480.05 kB + manifest/4 图标）；仓库最新 `dist/index.html` **1,670,849 B**、`play/index.html` **1,448,837 B**（22:49:26–28）。 |
| 截图/亮度 | `/tmp/star-v7-interior/`：`bank-1280x800-day/night.png`、`bank-390x844-day/night.png`、`store-1280x800-day.png`、`brightness-compare-1280.png`（store 176.8 / bank day **169.4** / night **169.6**，约 −4.2%）、`top-clock-closeup-1280.png`、`top-clock-wide-1280.png`、`top-clock-night-closeup-1280.png`、`desk-clock-closeup-1280.png`、`archive-boxes-left/right-closeup-1280.png`、`clock-wall-closeup-1280.png`、`counter-closeup-1280.png`、`owl-closeup-1280.png`、`reroll-first-entry-1280.png`、`reroll-reentry-1280.png`、`reroll-archive-compare-1280.png`、`interaction/` **28 张**（`final-{1280x800,390x844}-{day,night}-{owl-panel,tasks-panel,task-lock,task-cancel-confirm,wake,doze-again,achievement-panel}.png`）。 |
| 真实构建交互 | 5179 真实构建 4 套（1280×800 / 390×844 × day/night）全流程：三热点/任务锁/取消/出门，`errors=0`、DOM 无重叠。`/tmp/star-v7-interior/reroll-e2e.mjs`（`reroll-e2e.log`）：首进 24 个唯一且 ≠ 初始默认（sample `12:30,15:34,02:37,07:27`）；开 owl/成就/tasks→taskStart→锁→取消→exit 后 `sameAsA=true`（不重排）；出门再进 `differentFromA=true`、24 唯一（sample `19:08,04:00,23:51,01:04`）；再进后开/关面板 `sameAsE=true`；第三进 `differentFromE=true`、`differentFromA=true`、24 唯一（sample `19:54,23:29,21:53,00:25`）；archive 区域截图 byte-diff **23429/405000**（确有变化）；`ok:true`、`errors:[]`。 |
| HarmonyOS 真机 | **未做 / 待验收**（本轮无 HAP 构建、安装或真机记录）；`star-bank` 分支仍未合并。 |

### 5.3 与确认单/参考图阶段的差异与注意

- **参考流程（用户新要求）**：本轮先由 Lead 生成并仅提供静态参考图 `/tmp/star-clock-reference/digital-clocks-reference.png`（**仅图片，不提供 HTML 原型**）；用户回复“认可参考图…可以开始实装样式效果”后，才按参考实装。该流程已补入 `docs/11-AI协作规范.md` §6；参考图不进入运行时素材、不改变“无外部素材”约束。
- **亮度**：实测 bank day 169.4 / night 169.6 vs store 176.8，约 **−4.2%**（深墨绿玻璃底色更暗；光照参数/灯具未改、无新灯）；仍保持商店级同亮，不复用旧“−1.8%”。
- **尺寸/数量**：顶部只 1 个 `wallHMS`（2.16×.66，确认单约 2.0–2.2×.66–.70）；桌面 1.2×.48；24 盒屏 .98×.40、盒体 **1.05×.54**（比上一轮 1.0×.50 再略大）；数字钟总数 **26**（旧 27 = 3 live + 24，现 2 live + 24，顶部 `wallHM` 移除）；四列中心 ±1.645/±.548（间隙 .046、外缘 2.17 < 2.175）。
- **坐标微调**：为放大玻璃钟，台面物 x=-3.93/-3.33/-2.70/-1.50/1.50/2.70/3.33/3.93；怀表 ±6.05、小沙漏 ±5.70；`bankSpots`/热区/标签/DOM rects 不变。
- **`archiveClockTimes` 语义变化**：不再是一组固定不变的常量/固定 seed 集合；首建给初始随机值，**每次真正进入银行内部重排**，原地更新（可变 export）。开/关面板等 `setHome` 不触发；离开再进再变；重排只影响显示与 `data-glass-clocks` 元数据，不写存档。`pickBoxTimes` 保证 24 个合法唯一、避开当前本地分钟、集合≠上一次；退化随机源有 +17min 确定性 fallback。
- **`data-glass-clocks`**：`.bank-world` 上不可见字符串属性（当前 24 盒时间逗号连接），仅供 e2e/调试读取；不改变可见 UI、aria、热区或布局。
- **旧口径作废**：第五轮奶油翻页（`FLIP_*`、`flipClocks`、旧 27 钟、1.43×.58/1.78×.58/1.0×.44、盒 1.0×.50/屏 .92×.36、±1.55/±.52、±1.72 等）及更早七段/暗屏数字钟描述全部被第六轮取代；`flip-clocks`、`clock-hall`、`archive-room`、`interior-v2`、`visual-revision`、`20261217` 的旧数字钟/固定随机/坐标/亮度描述保留为历史并已加第六轮指向；当前测试 2026-12-19 后为 **539/37**。
- **未做/待验收**：HarmonyOS 真机；`star-bank` 未合并；本轮文档同步未重跑构建/截图/e2e（`npm test` 已实跑 516），核对的是 `/tmp/star-v7-interior/` 验收产物、构建日志与仓库最新 `dist/play` 时间戳/内容；5173 未由文档同步独立复验（真实构建用 5179 静态服务）。以本文与当前源码为准。
