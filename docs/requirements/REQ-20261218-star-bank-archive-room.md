# 需求：星光时间银行档案室重构、猫头鹰细化、语音关闭与加号入口

> 提出日期：2026-12-18
> 提出人：用户（验收第二轮室内修订后反馈）
> 需求状态：已确认（2026-12-18；用户确认并调整台面两处可交互摆件位置）
> 实施状态：Implemented（已实现，2026-12-18，`star-bank` 分支，未合并）；验收结果与实现事实见第 6 节
> 2026-12-18 第四轮“钟表大厅”修订：见 `REQ-20261218-star-bank-clock-hall.md`；本文件 §6 的档案室/浅色半圆柜台/领结/owl .93/编号盒/6 挂钟/测试数 506 等为第三轮历史，实际以第四轮 REQ 与当前源码为准（语音静默/加号/GM 口令等仍有效）。
> 2026-12-18 第五轮数字钟“奶油翻页款”改版：见 `REQ-20261218-star-bank-flip-clocks.md`；数字钟已全部改奶油翻页 CanvasTexture（无七段）；旧室内/数字钟描述均为历史，实际以第五轮 REQ 与当前源码为准。
> 2026-12-18 第六轮“深墨绿玻璃数字钟 + 每次入店随机重排”：见 `REQ-20261218-star-bank-glass-clocks.md`；当前为 26 个 ink-glass 数字钟（顶只 1 个 HH:MM:SS）且每次真正入店 24 盒随机重排，**539/37**；此前室内/数字钟描述均为历史。
> 2026-12-19 时间银行完善（统一更名「星光时间银行」/家长后台暂停与独立保存/手动增减星光/默认 7 任务 + 4 成就/奖励 1–100/星羽名牌/小奖章/语音审计）：见 `REQ-20261219-star-time-bank-polish.md`；当前用户可见名称、本轮交互/默认/上限以该 REQ 与当前源码为准，**539/37**；本文件旧默认/旧交互/旧名称仅作历史。
> 风险等级：L2（单场景视觉重构 + 小型 UI/口令/语音变更；不改规则、存档、计时、东岸地形）
> 关联：`REQ-20261217-star-bank.md`、`REQ-20261218-star-bank-visual-revision.md`、`REQ-20261218-star-bank-interior-v2.md`、`docs/03` §10

## 1. 背景与目标

用户对第二轮室内修订提出 6 项修改：

1. 猫头鹰继续细化：圆白、翅膀有羽毛层次、大琥珀圆眼、小羽毛耳簇、**小巧深色银行领结**，神态沉稳温和，会眨眼，白天打瞌睡、晚上精神；
2. 星光时间银行室内重构，**不做室内窗户**：新复古时间银行档案室——居中浅米色木纹弧形柜台、8 件台面物品、后方深色档案柜/时间胶囊/金属编号档案盒、远处圆形挂钟/发光时空传送拱门、浅色方格地砖、角落落地沙漏；
3. 调整门前地面五角星，避免被建筑遮挡；
4. 排查并移除星光时间银行相关语音（含“读给我听”按钮），其余音效/音乐不变；
5. 剩余游玩时间旁新增小加号，点击唤起星光兑换窗口；
6. GM 口令改为 `whosyourdaddy`。

目标：完成室内视觉与交互入口重构、清理星光 TTS，同时保持星光规则/数据/计时与外部建筑/地形不变。

## 2. 已确认方案与用户补充

### 2.1 室内重构（取消室内窗）

- **删除室内窗及窗天空/月亮星/窗光**；保留建筑外立面的两扇圆窗与窗外小猫头鹰。
- **弧形复古柜台**：浅米色木纹，居中（中心 x=0），宽度约 5.2–5.6；猫头鹰站在柜台后正中（x=0）。
- **台面物品次序（用户确认调整）**：
  - 左侧（远→近）：透明大号玻璃沙漏（细金沙缓缓流下）→ 黄铜小座钟 → 卷起的古旧羊皮时间契约卷轴；
  - **中间靠近猫头鹰左侧：待办任务摆台（每日任务，可交互）**；
  - **中间靠近猫头鹰右侧：用书立固定的各色书（成就记录，可交互）**；
  - 右侧（近→远）：银色羽毛钢笔 → 小小的黄铜印章 → 装着星光碎粒的玻璃收纳瓶。
  - 即从左到右：沙漏、座钟、卷轴、任务摆台、成就书、羽毛笔、印章、星光瓶；其余 6 件保持原相对顺序。
- **柜台后方背景**：高大的深色档案柜（整齐存放时间胶囊、金属编号档案盒）；远处墙面有圆形挂钟、发光的时空传送拱门（拱门边缘淡蓝微光缓慢流动，装饰性）；浅色方格地砖；角落两处小型落地沙漏。
- 旧室内条纹墙、成就展墙、左后储蓄罐架、旧任务板、吊灯全部替换/移除；柜台上方无吊灯；室内保持上一轮“与宠物商店同级”的明亮照明，不新增带阴影主光。
- `bankView()` 仍保持动作 `starBank:owl`, `starBank:tasks`, `starBank:achievements`, `outside`；热区：猫头鹰→银行面板，任务摆台→今日任务，成就书→星光成就；标签拟为「每日任务」「成就记录」，aria 说明保持清楚；移动端不遮挡。

### 2.2 猫头鹰细化

- 保持圆润白羽、大琥珀色圆眼、小羽毛耳簇、蜂蜜喙、腮红；**新增小巧深色银行领结**，保留金色星徽（与领结合理共存）。
- 翅膀增加 2–3 层错落羽片/羽尖与细微明暗差，能看出羽毛层次和质感；不写实、不杂乱。
- 神态沉稳温和；保留时不时眨眼、白天打瞌睡（呼吸/Zzz）、夜间清醒、点击短暂醒来；外观圆窗内小猫头鹰共用 `buildOwl`。
- 不戴眼镜/帽子；眼睛仍在脸面前方、无穿模；此前上睑/睫毛弧/羽毛耳簇保持正确。

### 2.3 门前五角星

- 金色星形地垫向前平移并校准（约从本地 z=1.95 到 z≈2.6），完整露在台阶/建筑外，不与建筑/台阶占位重叠；落点仍在星垫上。

### 2.4 星光时间银行语音

- 按用户要求：**星光时间银行相关 TTS 全部关闭**——“读给我听”按钮全部移除；进入银行/星光任务/成就/兑换/流水/任务锁定页不再自动朗读；任务完成、成就达成、兑换、任务取消确认等星光提示不再带 voice。
- 根因：多个入口重复调用 `say()`，而 `say()` 会先 `hush()` 取消上一段，导致语音互相打断、播报不完整。
- 其余音效/音乐与其它非星光内容的朗读逻辑**不变**；`starEarn`、`owl` 等非语音音效保留。

### 2.5 剩余时间加号

- 在左上角「剩余 HH:MM」时间条旁新增小圆形 **＋** 按钮（视觉小巧、点击热区 ≥44px、有 aria-label）。
- 点击打开现有星光兑换窗口；即便未用完/已兑换/余额不足也能打开查看状态（已兑换时选项禁用并说明）。
- 时间条隐藏时（标题、锁定/休息、任务锁定等）加号也隐藏；不遮挡倒计时。

### 2.6 GM 口令

- `GM_PASSCODE` 改为 **`whosyourdaddy`**；旧口令 `qwer` 被拒；错误提示与 GM 其它功能不变；README 与全部文档同步。

### 2.7 不做 / 不变

- 不改星光规则、奖励、任务/成就逻辑、兑换/截止/计时、存档字段、主岛与东岸地形、银行外壳/屋顶/旋转/外部圆窗（门前星位置除外）。
- 不加外部图片/字体/模型/音频；不新增带阴影主光；`prefers-reduced-motion` 继续降级。

## 3. 技术落点（预计）

- `src/starBankInterior.js`、`src/home.js`、`src/indoorWalk.js`：档案室场景、柜台+8 件物品、背景、猫头鹰、可交互热区、光照/材质。
- `src/starBankScene.js`、`test/starBankScene.test.js`：门前星垫位置与无遮挡断言。
- `src/main.js`、`src/confirm.js`、`src/starBankView.js`、`src/playClock.js`、`src/playClock.css`、`src/gm.js` 及对应测试：语音关闭、加号、GM 口令。
- `test/starBankInteriorRevision.test.js`、`test/starBankView.test.js` 等；`docs/03`、`docs/01`、`docs/05`、`docs/08`、`docs/10`、README、本 REQ。

## 4. 验收标准

- 室内：无室内窗；居中浅米色木纹弧形柜台；8 件台面物品齐全、位置顺序符合 2.1；任务摆台在猫头鹰左近中、成就书在右近中且可点；深色档案柜/时间胶囊/金属编号档案盒/挂钟/发光拱门/浅格地砖/角落沙漏完整；有克制动态且降低动态偏好生效；亮度仍与商店同级。
- 猫头鹰：羽毛层次与质感可辨、深色小领结、星徽保留；白天瞌睡、夜间精神、自然眨眼；室内外一致。
- 门前星垫完整可见，不压建筑/台阶；落点正常。
- 星光相关全程无语音（含“读给我听”按钮、自动朗读、完成/成就/兑换/取消提示）；其它音乐/音效/朗读不受影响。
- 剩余时间旁有＋，可唤起兑换窗口；状态切换与隐藏正确；触控/无障碍可用。
- 新 GM 口令 `whosyourdaddy` 可用、`qwer` 被拒；文档同步。
- `npm test` 全量通过（更新旧断言）、`npm run build`、`build:site` 成功；补 1280×800、390×844 白天/夜晚截图并重启 5173 验收。

## 5. 确认记录

- 2026-12-18：用户提出 6 项；Lead 输出理解+方案确认单。
- 2026-12-18：用户补充确认：任务摆台放中间靠近猫头鹰左侧、成就书放中间靠右（两处可交互），其余摆件按顺序；星光时间银行“读给我听”按钮全部去掉，其余音效音乐不变；“其余的都确认”。按此实施。

## 6. 实现与验收结果（2026-12-18）

> 本节记录第三轮“时间档案室”重构、猫头鹰细化、门前星垫、星光语音关闭、剩余时间加号与 GM 口令的实际实现、验证证据与差异。源码改动：`src/starBankInterior.js`、`src/home.js`、`src/indoorWalk.js`、`src/starBankScene.js`、`src/main.js`、`src/confirm.js`、`src/starBankView.js`、`src/playClock.js`、`src/playClock.css`、`src/gm.js`；测试改动：`test/starBankInteriorRevision.test.js`、`test/starBankScene.test.js`、`test/starBankView.test.js`、`test/indoorWalk.test.js` 与新增 `test/starBankPolish.test.js`。未改星光规则/奖励/任务与成就逻辑/兑换/计时/存档字段/主岛与东岸地形；外部建筑/屋顶/旋转/外部圆窗不变（门前星位置除外）；未新增图片/字体/模型/音频，未新增带阴影主光；HarmonyOS 真机未验收、分支未合并。

### 6.1 实际实现（关键数值）

- **室内彻底重构为无窗“时间档案室”**：`bankLayout` 新字段 `wall / counter / owl / counterItems / archive / portal / clocks / floor / cornerHourglasses / pendant:false`（挂 `room.userData.bankLayout`）；旧 `window / stripes / shelf / achievementWall / medals / wallStars / wallDots` 与旧任务板、吊灯全部删除。`bankSpots`：girl `[.15,3.5]`、pet `[-1.55,3.42]`、owl `[0,-.42]`、tasks `[-1.5,1.32]`、achievements `[1.5,1.32]`、left `[-3.3,-1.2]`、right `[4.4,-1.2]`。`indoorWalk.js#plans.bank` 更新为柜台前横道 `z 2.0–3.95`（x −5.65..5.85）+ 左右翼 `x −5.65..−2.85` / `x 2.85..5.85`（z −1.85..3.95）。
- **居中浅米色木纹弧形柜台**：`bankLayout.counter = {x:0,z:-1.55,outerRadius:3.32,innerRadius:2.56,angle:.98,width:5.515,depth:.76,top:1.0}`（x=0；外半径 3.32/内 2.56、±.98 rad；宽 **5.515**、深 .76、台面 y=1.0）。浅米木色：台面 `#fbf3dc`、柜身 `#efdfbe`、木纹 `#f1e3c6`、前沿 `#e2cda2`/`#cba76a`、底座 `#8f6d52`、黄铜边 `#edd7a8`；前脸 12 块竖板 + 4 颗金星 + 中央黄铜钟面徽章。
- **8 件台面物品**（`bankCounterItems`，严格从左到右）：`hourglass (-2.50,.07)` 透明大玻璃沙漏（木/黄铜架、金沙、动态细流 + 7 粒循环）→ `deskClock (-2.22,.44)` 黄铜双铃座钟 → `scroll (-1.93,.72)` 羊皮时间契约卷轴（青绿丝带/红火漆星）→ **`tasks (-1.50,1.32)` 待办任务摆台**（木画架、三行复选框/短横线/圆点占位，无文字/数字；猫头鹰左近中）→ **`books (1.50,1.32)` 成就记录书组**（5 本不同色书 + 黄铜书立 + 斜靠小账本；猫头鹰右近中）→ `quill (1.93,.72)` 银羽笔 + 墨水瓶 → `seal (2.22,.44)` 黄铜印章 + 印泥 + 红蜡星 → `starJar (2.50,.07)` 玻璃星光瓶（星粒/柔光）。`tasks`/`books` 同 z=1.32，是唯二可交互台面物；其余 6 件保持左右顺序。
- **交互/标签/热区**：`bankView()` 动作顺序仍 `starBank:owl, starBank:tasks, starBank:achievements, outside`；可见标签 **「今日任务」「猫头鹰管理员」「成就记录」**；aria 保持 `查看今日星光任务`/`查看星光成就`，旧「星光成就墙」文案已从 UI 移除（无隐藏 HTML 注释；仅源码注释说明旧名）。`bankHotspots`：owl `{x:0,y:1.8,z:-.42,w:1.9,h:2.5}`、tasks `{x:-1.68,y:.34,z:1.32,w:1.4,h:1.9}`、achievements `{x:1.68,y:.34,z:1.32,w:1.4,h:1.9}`。实测 DOM rects（x,y,w,h）：1280 owl `[574,282,131,172]`、tasks `[476,457,97,131]`、ach `[708,457,97,131]`；390 owl `[173,384,44,56]`、tasks `[135,440,44,44]`、ach `[211,440,44,44]`——无重叠、无标签重叠；390 `.at-home` 最小 44px，标签上/下移由 `bankView()` 内联 CSS 适配。
- **后景·深色档案柜/时间胶囊/编号档案盒**：左右柜 `x[-6.05,-1.42]` / `[1.42,6.05]`，`top 3.72`；每柜 4 层 × 4 件 = 32 件：最上层 **8 只时间胶囊**（青/棕/蓝/深木壳体 + 黄铜盖/肩环/星/羊皮窗/编号），其余 **24 只编号档案盒**（全套 **01–32**，彩盒 + 黄铜牌 + 深底七段几何数字 + 金属拉手/角钉）；`shelfY [.48,1.28,2.08,2.88]`、`tierY [.79,1.59,2.39,3.19]`。
- **后景·发光传送拱门**（装饰，不是可走门）：`portal = {x:0,bottom:.2,spring:2.66,outerHalf:1.34,innerHalf:.96,top:4.0,glowInner:.985,glowOuter:1.065,beads:12,beadSpeed:.052,cycle:9}`；石/奶油外框 + 黄铜边 + 6 层深蓝→浅青隧道（`#1f2e4f→#8ac7dc`）+ 漩涡弧 + 10 颗小星 + 拱顶铜星/侧钉。动态 `archive-portal-glow`（`#a9ecff` opacity .30±.16）、`archive-portal-haze`（`#79d6ff` .07±.05 + .035·dark）、12 颗 `archive-portal-bead`（`#fff2c0`/`#c9f5ff`）沿拱边慢流（`beadSpeed .052` → 周期约 19s）；纯装饰、不可进入。
- **后景·挂钟/浅格地砖/角落沙漏**：6 个圆形挂钟 `clocks`：x ±4.60 r .34、±2.92 r .20、±5.82 r .16（y≈4.14–4.18；静态指针/刻度，6 组时间 `10:10/2:35/7:50/4:40/9:15/1:25`）；浅格地砖 `floor = {tile:.68,cols:19,rows:13,colors:[#fbf4e3,#e4f0ec],medallion:{x:0,z:2.65,r:1.5}}`（19×13 两色棋盘 + 入口圆形时间徽章：深青/金/奶白/浅青同心圆 + 12 点 + 8 星 + 中心星）；两角落落地沙漏 `cornerHourglasses [[-5.95,3.35],[5.95,3.35]]`（约 1.08 高、黄铜架 + 玻璃 + 金沙）。
- **光照**：`bankLayout.pendant=false`；无吊灯几何、无 bank 点光、无 `bankLighting`。`STORE_DAY_LIGHT` 不变（`{sun:2.176,sunColor:0xfff0d1,hemi:1.516,hemiSky:0xfffbf5,hemiGround:null,rim:null,rimColor:null,lamp:0,background:0xf5c692}`）；`interiorHasLamp('bank')===false`；`interiorLighting('bank', night)` 与 `interiorLighting('store', night)` 相同（日夜同亮）；bank 夜间仍传 `night=true`，只驱动猫头鹰清醒与拱门雾微亮（`.035*dark`），室内不变暗；home/library 原日夜配方不变；无新增带阴影主光。实测相对亮度均值：**store 176.8；bank day 175.2（−0.9%）、night 175.4**（同级，不偏暗）。
- **猫头鹰**（`buildOwl` 仍导出；`update(t,night,dt)`/`wake()`/`state.open` 不变；室内 `.93` 尺度 `[0,.03,-.42]`，外观右圆窗 `.46` 共用）：
  - 保留圆白羽/大琥珀眼（`ffb42b` 2、`ffd052` 2）/深瞳 `2a1815`/4 白高光/腮红 `ffb19f` 2/奶油眼周 `0xffe6bd`/上眼睑 `fff6e2` 2/半弧 Torus 睫毛 `6b3a27`/每侧 4 片羽毛耳簇/`BirdBeakGeometry` 大尖喙（246 顶点、约 .334×.30、`f3a23c` 1、下喙 `e2a046`/高光 `ffd37a`/鼻孔 `c27c38`）。
  - **新增深靛银行领结**：`2b3358` 两片翅、`3d4a76` 高光、`1d2543` 两条垂带、`1f5a57` 结、`ffd766` 小星扣（1 个，独立金色 token）、`fff2c0` 小高光；位于领口（`y>1.2,<1.6`），在星徽上方且三维不相交。
  - **保留金色星徽**：`#ffbb21` 1 个；移到 torso `y .02→0`、`z .585→.65`（环/星/金球随动），仍在胸口（`min.y>.6,max.y<1.2`）且与领结不重叠。
  - **翼羽分层**：每翼 4 片错落 Extrude 羽片（共 8 片、`owl-wing-feather`，长 .46/.38/.31/.24，色 `#ffe8c8/#fff3de/#ffe0b2/#fff9ef`，每翼至少 3 色）+ 肩羽；静息包围盒约 **1.89 宽 × 2.69 高**；头中心 y≈1.85 / 眼线 y≈1.885 不变。
  - 白天瞌睡/夜间清醒/自然眨眼/点击 `wake()`（2.6s）/Zzz 3 个 Sprite 保留；旧受保护 token 计数不变（`f3a23c=1、ffbb21=1、fff6e2=2、ffffff=4、ffb42b=2` 等）；室内与外观圆窗小猫头鹰共用 `buildOwl` 自动同步。
- **动态/reduced-motion**：`archive-hourglass-glass/stream`、7 粒 `archive-hourglass-mote`、`archive-starlight-glass/glow`、`archive-portal-glow/haze/bead` 均预建；`update` 只改既有对象位置/缩放/材质 opacity，不逐帧新建几何/材质。`prefers-reduced-motion` 或 `buildStarBankInterior(scene,{reducedMotion:true})` 时 `tt=0`：流沙/光珠/雾/沙漏微粒静止、光珠固定半亮；无持续硬闪。`update.reduced` 暴露状态。
- **门前五角星**：`STAR_BANK_DOORMAT = {x:0,z:2.62,r:.62}`（`starBankScene.js` 新导出）；星垫从旧 `z=1.95` 前移到 `z=2.62`，拆为独立合批并命名 `star-bank-doormat`；几何最小 z>1.90、最大 z<3.35，完全避开建筑/台阶占位（旋转局部 z≤1.88）；落点局部≈`[0,2.547]` 仍在星上；外观截图可见完整五角星。
- **星光语音全部关闭**：
  - `starBankView.js#starTasksView` / `starBankView` 移除「读给我听」按钮；任务锁定页本来无朗读按钮；`read` 文本仍返回（仅无障碍/测试）。
  - `main.js#show('bank')` 与 `show('starTasks'/'taskLock'/'starBank')` 不再 `say(read)`；进 bank 的 read 文案改「欢迎来到星光时间银行！点猫头鹰、任务摆台或成就书看看吧。」；`travel('bank')` 到站提示不带 voice；`case 'say'` 对 `room==='bank'` 或星光页面直接 `break` 防御。
  - 任务完成/成就达成/兑换成功（`redeemStarTime` 与 `openRestExchange` 两处）的 `message` 去掉 voice 参数；任务取消确认 `askFirst(...,{speak:false})`（不朗读、不渲染「再听一遍」）。
  - `confirm.js#askFirst(box,prompt,accept,options={})` 新增可选第 4 参数：`speak=options?.speak!==false`；`{speak:false}` 不渲染 `listenAsk`、不调用 `say`；原三参调用默认仍朗读（其它确认框不变）。
  - **根因**：`show` 自动 `say` + 面板「读给我听」+ `message(...,voice)` + `askFirst` 连续调用 `say`，而 `sound.say()` 会先 `hush()` 取消上一段，导致播报被截断/不完整；星光相关全部静默后根除。`starEarn`/`owl` 音效、音乐、其它页面朗读（`claimLogin` 欢迎回来、地图提示、动物/技能等）全部保留。
- **剩余时间加号**：`playClock.js#createPlayClock({onAddTime}={})`；root 内 `.play-clock-row` > `.play-clock-chip` + `button.play-clock-add`（44×44 透明热区，内 `.play-clock-add-face` 32px 蜂蜜圆面；`aria-label="用星光兑换游玩时间"`，`title` 同名，`＋`；`:focus-visible` 4px `#127d71`）；无回调不渲染；点击 `stopPropagation` 后调用 `onAddTime`；`root` / `update(state,show)` 原接口不变；root 隐藏时加号随之隐藏，warning/final 仍可用。`main.js` 传 `onAddTime`：若已有 `dialog[open]` 忽略，否则 `openRestExchange()`；已有兑换/余额不足时打开窗口显示状态与禁用说明。实测 1280 bbox `[168,94,44,44]`、390 `[136,65,44,44]`；点开得到 `.star-exchange-dialog[open]`；e2e 实测兑换成功 **119:29→124:15**、`bonusMs=300000`、`redeemedToday=true`、0 语音；休息页/任务锁定/标题不显示加号。
- **GM 口令**：`GM_PASSCODE='whosyourdaddy'`（原 4 位旧口令被拒，提示“口令不正确，请重试”）；输入框 `maxlength="64"`；新口令可进入 GM 并 +5 星光；其余 GM 功能/入口不变。全部文档与 README 的当前口令同步为 `whosyourdaddy`（仅需求历史处保留旧口令被拒的记录）。

### 6.2 验证结果

| 项 | 结果 / 证据 |
| --- | --- |
| 自动化测试 | 第三轮验收时为 **506 项全部通过、36 个测试文件**（`starBankInteriorRevision` 9/9、`starBankScene` 10/10、`starBankView` 14/14、`starBankPolish` 6/6）；**第四轮“钟表大厅”后为 512 项全部通过、36 个文件**（`starBankInteriorRevision` 11、`playLimit` 28、`starBankPolish` 7；第四轮时；**第六轮后 516/36；2026-12-19 后 539/37**，见 `REQ-20261218-star-bank-glass-clocks.md` §5.2）。 |
| 构建 | `npm run build`（normal）与 `npm run build:site`（`--mode server`）成功：`/tmp/star-v4-interior/build.log`（Vite 7.3.8，102 modules，1.41s）与 `build-site.log`（1.37s）；仓库最新 `dist/index.html` **1,654,138 B（约 1,654.14 kB）**、`play/index.html` **1,432,126 B（约 1,432.13 kB）**（19:21:20–22 最终产物），含 `archive-portal-glow`、`play-clock-add`、`whosyourdaddy` 等新标记。 |
| 截图/亮度 | `/tmp/star-v4-interior/`：`bank-1280x800-day.png`、`bank-1280x800-night.png`、`bank-390x844-day.png`、`bank-390x844-night.png`、`store-1280x800-day.png`、`brightness-compare-1280.png`（store 176.8 / bank day 175.2 / night 175.4）、`counter-closeup-1280.png`、`counter-left/right-closeup-1280.png`、`owl-closeup-1280.png`、`cabinet-left-closeup-1280.png`、`portal-closeup-1280.png`、`exterior-day/night.png`、`exterior-owl-window-day/night.png`、`owl-day-doze/wake`、`owl-night-awake/blink`、`interaction/` **28 张**（`final-{1280x800,390x844}-{day,night}-{owl-panel,tasks-panel,task-lock,task-cancel-confirm,wake,doze-again,achievement-panel}.png`）。`/tmp/star-v4-polish/` **44 张**：`01-island-plus`、`02-exchange-from-plus`、`03-island-after-redeem`、`04-exchange-already-redeemed`、`05-tasks-no-voice`、`06-task-lock-no-plus`、`07-cancel-confirm-silent`、`08-task-done-no-voice`、`09-bank-tasks-no-voice`、`10-bank-ach-no-voice`、`11-bank-ach-after-confirm`、`12-bank-room-plus`、`13-bank-exchange-from-plus`、`14-rest-no-plus`、`15-gm-old-qwer-rejected`、`16-gm-new-passcode-filled/ok`、`17-gm-stars-adjusted`、`18-clock-warning-plus`、`19-clock-final-plus`、`20-rest-after-final-no-plus`、`21-exchange-insufficient` 的 1280/390 版本。 |
| 真实构建交互 | 第三轮时 5177 真实构建跑 `verify.mjs`：三热点→任务锁定→取消确认→出门；`errors=0`（`/tmp/star-v4-interior/http-5177.log`、`vite-5176.log`，`interaction/` 28 张）；`/tmp/star-v4-polish/` 44 张与 Lead 复核 `/tmp/star-v4-lead/` 见第三轮记录。**第四轮后为 512/512、重新构建并升级 `/tmp/star-v5-interior/`、`/tmp/star-v5-lead/`，详见 `REQ-20261218-star-bank-clock-hall.md` §6.2**。 |
| HarmonyOS 真机 | **未做 / 待验收**（本轮无 HAP 构建、安装或真机记录）；`star-bank` 分支仍未合并。 |

### 6.3 与确认单/上一轮的差异与注意

- **标签**：确认单拟「每日任务」「成就记录」；实际沿用既有「今日任务」（aria/动作不变，避免破坏既有 `starBank:tasks` 语义）与「猫头鹰管理员」「成就记录」。旧「星光成就墙」已从 UI 移除（无隐藏注释），成就入口改到台面成就书组。
- **猫头鹰星徽位置**：为给领结/更大喙让位，星徽从 torso `y .02` 下移到 `0`、`z .585` 前移到 `.65`（环/星/金球随动）；样式与颜色不变、`ffbb21` 仍为 1 个，与领结不重叠。眼/睑/耳/喙/腮红等上一轮成果保留。
- **星垫位置**：从 z=1.95 前移到 `z=2.62`（`STAR_BANK_DOORMAT={x:0,z:2.62,r:.62}`），并单独合批；最小 z>1.90 完全避开局部 z≤1.88 的建筑/台阶，落点局部≈`[0,2.547]` 仍在星上。
- **光照联动**：保持上一轮 `STORE_DAY_LIGHT` 不变、`bank=store` 常亮、`interiorHasLamp('bank')===false`；夜间参数不再驱动室内窗（已无窗），只驱动猫头鹰清醒与拱门雾 `.035*dark` 微亮；亮度与商店同级（bank day 175.2 / night 175.4 vs store 176.8）。
- **旧口径作废**：上一轮室内窗/窗天光/右后成就墙/左后 8 储蓄罐/各 4 枚奖章/条纹墙/旧任务板/吊灯/`bankLayout.window` 等已全部被第三轮取代；`bankLayout` 以 `wall/counter/owl/counterItems/archive/portal/clocks/floor/cornerHourglasses` 为准。旧 `REQ-20261218-star-bank-interior-v2.md`、`REQ-20261218-star-bank-visual-revision.md` 与 `REQ-20261217` 的旧室内/语音/口令描述保留为历史，并已加第三轮指向。
- **旧 496→506**：本轮新增/调整测试 +10 项、文件 +1；`test/starBankScene.test.js` 新增门前星垫 1 项，`starBankInteriorRevision.test.js` +2（7→9），`starBankView.test.js` +1（13→14），新增 `starBankPolish.test.js` 6 项；`indoorWalk.test.js` 仍 12 项但断言改为新走道。
- **第四轮 506→512**：`starBankInteriorRevision` 9→11、`playLimit` 25→28、`starBankPolish` 6→7，合计 +6；第三轮的半圆柜台/左右翼走道/领结/`owl .93`/`01–32` 编号盒/6 挂钟等已被第四轮“钟表大厅”取代，以 `REQ-20261218-star-bank-clock-hall.md` 与当前源码为准。
- **截图/构建时间**：`/tmp/star-v4-interior/` 的银行/亮度截图在 19:19–19:20，最终源码在 19:21 做了地板/墙面色调与热区收尾并重新构建（仓库 `dist/play` 19:21:20–22）；如做逐像素对照，以 19:21 后最终构建重拍为准。`/tmp/star-v4-lead/` 是 19:22–19:23 对最终构建的补验。
- **未做/待验收**：HarmonyOS 真机；`star-bank` 分支未合并；本轮文档同步未重跑构建/截图/e2e，核对的是 `/tmp/star-v4-*` 验收产物与仓库最新构建时间戳/内容；5173 开发服务未由文档同步独立复验（验收用 5176 Vite / 5177 真实构建 / 5175 最终复核）。第一轮/第二轮旧室内、旧语音（原读给我听）与旧 GM 口令说明均作历史，以本文与当前源码为准。
