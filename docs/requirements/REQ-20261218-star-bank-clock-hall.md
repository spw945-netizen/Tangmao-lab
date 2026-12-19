# 需求：星光时间银行钟表大厅（去领结/人物体型、通长深棕柜台、数字钟与传送门钟、GM 清时长）

> 提出日期：2026-12-18
> 提出人：用户（验收第三轮时间档案室后反馈）
> 需求状态：已确认（2026-12-18，用户确认并追加数字钟、传送门钟、随机数字钟与 GM 清除时长）
> 实施状态：Implemented（已实现，2026-12-18，`star-bank` 分支，未合并）；验收结果与实现事实见第 6 节
> 2026-12-18 第五轮数字钟“奶油翻页款”改版：见 `REQ-20261218-star-bank-flip-clocks.md`；本文件 §6 的七段数字钟尺寸/坐标/配色/亮度、台面物与小挂钟坐标等为第四轮历史，实际数字钟与相关微调以第五轮 REQ 与当前源码为准（钟表大厅结构/摆钟/传送门钟/猫头鹰/清时长仍有效；第五轮时 512/36）。
> 2026-12-18 第六轮“深墨绿玻璃数字钟 + 每次入店随机重排”：见 `REQ-20261218-star-bank-glass-clocks.md`；旧七段/奶油翻页数字钟、固定随机、旧尺寸坐标与 512 口径均为历史；当前数字钟 26 个玻璃钟、入店随机、**539/37** 以第六轮 REQ 与当前源码为准（钟表大厅结构/摆钟/传送门钟/猫头鹰/清时长仍有效）。
> 2026-12-19 时间银行完善（统一更名「星光时间银行」/家长后台暂停与独立保存/手动增减星光/默认 7 任务 + 4 成就/奖励 1–100/星羽名牌/小奖章/语音审计）：见 `REQ-20261219-star-time-bank-polish.md`；当前用户可见名称、本轮交互/默认/上限以该 REQ 与当前源码为准，**539/37**；本文件旧默认/旧交互/旧名称仅作历史。
> 风险等级：L2（单场景视觉/动线重构 + 小范围计时 GM 工具；不改星光规则、存档结构、外部建筑与地形）
> 关联：`REQ-20261218-star-bank-archive-room.md`、`docs/03` §10、`docs/10-GM工具.md`

## 1. 背景与目标

用户对第三轮“时间档案室”提出以下修改并确认：

1. 去掉猫头鹰的领结；猫头鹰体型偏大，要跟人物体型一样大；
2. 柜台做成深棕色木纹；柜台加长横放铺满从左到右，完全把房间分隔成两部分；
3. 空间多放一些挂钟、钟表，并且不只指针钟，也要增加数字时钟；
4. 猫头鹰旁放一个摆钟，时针/分针/秒针按本地时间走动；
5. 传送门也有一个显示当前时间、正在走的指针钟；钟整体随后方飘动的星光有节律上下晃动；
6. 后方货柜上盒子（01–32）的数字全部改成数字时钟，显示随机时间；
7. GM 工具增加“清除当日已游玩时间记录”功能。

## 2. 已确认方案

### 2.1 猫头鹰

- 整个删除深靛领结（领结翅、垂带、结、星扣）；保留胸前金色星徽（回到胸口居中）。
- 室内猫头鹰从 `scale=.93` 缩到约 **.80**（约 −14%）：含耳簇高约 **2.15**、宽约 **1.51**；人物含帽高约 2.38、宽约 1.44，观感同量级、不再压过人物。
- 耳簇/眼/喙/星徽/翼羽层/阴影/热区按比例适配；保持白天瞌睡、夜间精神、自然眨眼、点击醒来。
- 只缩室内猫头鹰；外窗小猫头鹰原尺寸不变。

### 2.2 柜台与房间分隔

- 半圆弧柜台改为**深棕色木纹通长柜台**（深胡桃木/深棕，木纹条带、木结/年轮、黄铜包边与复古线脚；程序化材质，无外部贴图）。
- 柜台横向铺满左右：两端接侧墙/护墙板，无绕行缝隙；从碰撞与视觉上把房间分成入口侧顾客区（女孩/宠物可走）与柜台后员工区（猫头鹰/摆钟/档案柜，不可进入）。删除原左右绕行走道，`indoorWalk` 同步。
- 8 件台面物保持从左到右相对顺序：沙漏、黄铜座钟、卷轴、**任务摆台（猫头鹰左侧近中）**、**成就书组（右侧近中）**、羽毛笔、印章、星光瓶；6 件非交互摆件沿加长柜台适度拉开间距。
- 柜台主体横平通长；可有轻微弧线/圆角收边，但不得形成绕行缺口。

### 2.3 钟表（指针 + 数字）

- **指针挂钟约 10 个**：原 6 个保留，新增约 4 个不同尺寸的圆挂钟，分布在拱门两侧/上方与柜顶空白处，不遮挡猫头鹰、传送门钟和主物品。
- **新增 3 个实时数字钟**：2 个壁挂（分别 `HH:MM`、`HH:MM:SS`）+ 1 个柜台端桌面小数字钟（`HH:MM`）；均按设备**本地时间**实时更新，深色底+暖金/薄荷七段数码，深木/黄铜框；不跟随游戏内昼夜。
- 原指针挂钟、座钟保留为装饰、时间错落；只有摆钟、传送门钟、新实时数字钟按本地时间运行（除非用户另行要求全部同步）。
- 柜台两端补充 2 个黄铜小座钟/怀表与 1–2 个小沙漏/怀表点缀；不堆到遮挡主物件与标签。

### 2.4 猫头鹰旁的摆钟

- 位于**猫头鹰右侧、柜台后方**（表盘高于柜台面、清晰可见、不被猫头鹰/成就书遮挡）；深色木壳 + 黄铜/米白表盘 + 下方摆锤，约 1.6–2.0 高。
- 表盘有时针/分针/秒针，按设备**本地时间**实时走动（秒针每秒进，分/时联动）；下方摆锤缓慢摆动；不发声；装饰性不可点击。
- `prefers-reduced-motion` 下摆锤可静止，表针仍显示本地时间。

### 2.5 传送门中央钟

- 传送拱门中央增加大号**模拟指针钟**：深色表盘、黄铜外框、米白/浅金刻度、时针/分针/秒针；三针按本地时间同步走动。
- 时钟整体（表盘、外框、指针）随后方星光**有节律上下浮动**：约 ±0.06–0.08 世界单位（画面约 ±4–6px）、周期约 2.6–3.0s；拱门内/钟后增加约 12–16 颗浮动星光点，与钟体同节拍上下/明暗起伏（原有漩涡、流光珠保留）。
- 摆幅克制、表盘可读；`prefers-reduced-motion` 时停止上下浮动与星光漂移，但表针继续按本地时间走。

### 2.6 货柜档案盒 → 随机时间数字钟

- 24 只金属档案盒原 `01–32` 黄铜编号全部去掉，改成数字时钟 `HH:MM`（深色小屏 + 七段发光数字，保留黄铜边框）。
- 每盒一个**随机时刻**（24 小时制、互不相同、非顺序、非本地当前时间、静态不走）；固定随机种子，每次进入同一组随机时间，便于测试。
- 上层 8 只时间胶囊不再保留数字编号（可改成小星/沙漏纹章）；胶囊造型不变。
- 这些为静态随机数字钟，不与本地时间、摆钟、传送门钟联动。

### 2.7 GM：清除当日已游玩时间记录

- `playLimit` 新增 `clearTodayUsage()`：只清空今日 `ranges`（已游玩时长归零），**保留**家长上限、今日星光加时 `bonusMs`、已兑换 `redeemedToday`、截止时间、家长暂停/任务 hold 等其它规则。
  - 清除后 `usedMs=0`；若当前可玩，`remainingMs=每日上限+今日加时`；若处于截止/家长暂停，仍然保持锁定（只清记录，不绕过规则）。
  - 若因“时间用完”被锁，清除后解锁并通过既有 `syncLimit`/`family.update` 自动关闭休息页、恢复游戏与计时；若正在游玩，清除后从当前时刻继续累计，不把清除前的时间重新计入。
  - 存储失败则不清除并返回错误；写入仍通过 `playLimit` 的 clockKey，不绕过统一存储。
- GM 面板新增「游玩时间」区：显示今日已玩/剩余；按钮「清除今日已游玩时间」立即清除（无需二次确认，属于测试工具即时动作），通过 `clearPlaytime` 回调注入；成功后报告清除的已玩分钟数与恢复后的剩余时间；失败显示错误。
- 入口仍为家长后台 → GM 口令 `whosyourdaddy`；其它 GM 功能不变。

### 2.8 不做 / 不变

- 不改星光规则、任务/成就数据、兑换/截止/计时公式、存档结构/键、主岛与东岸地形、银行外壳/屋顶/旋转/外窗。
- 不改语音静默策略、剩余时间加号、GM 口令；不新增语音/音效、外部图片/字体/模型/音频；不新增带阴影主光。
- 外窗小猫头鹰不缩放。

## 3. 技术落点（预计）

- `src/starBankInterior.js`、`src/home.js`、`src/indoorWalk.js`、`test/starBankInteriorRevision.test.js`、`test/indoorWalk.test.js`：猫头鹰去领结/缩小、通长深棕柜台、动线、数字钟/指针钟/摆钟/传送门钟、24 盒随机数字钟。
- `src/playLimit.js`、`src/gm.js`、`src/main.js`、`test/playLimit.test.js`、`test/starBankPolish.test.js`：`clearTodayUsage()` + GM 按钮/回调/刷新/测试。
- `docs/03`、`01`、`05`、`08`、`10`、`02`、`07` 与旧 REQ 指引；新 REQ 实施结果。

## 4. 验收标准

- 猫头鹰无领结、星徽保留；室内含耳簇高约 2.1–2.2、与人物同量级；热区覆盖、眨眼/瞌睡/夜醒正常；外窗不变。
- 柜台深棕木纹、通长接两侧、无绕行缝；顾客区可走、后方不可走；8 件台面物顺序/位置与两处交互正确，标签不重叠。
- 指针挂钟约 10 个；3 个数字钟按本地时间实时走；摆钟三针本地时间+摆锤；传送门钟三针本地时间+整钟与星光同步上下浮动；reduced-motion 正确；24 盒均为不同随机 `HH:MM`，无 01–32 残留；8 胶囊无编号。
- GM：清除今日已玩时长后 `usedMs=0`、保留 bonus/redeemed/limit/cutoff/paused；时间耗尽锁可解除并关休息页；截止/暂停仍锁；当前游玩从清除时刻续算；存储失败提示；其它 GM 功能不变。
- `npm test` 全量通过、`npm run build`、`build:site` 成功；1280×800、390×844 白天/夜晚截图；重启 5173 验收。

## 5. 确认记录

- 2026-12-18：用户提出去领结/缩小猫头鹰、深棕通长柜台、更多钟表、本地时间摆钟；Lead 输出确认单，默认 `.80`、通长柜台、摆钟右侧、外窗不变。
- 2026-12-18：用户补充数字时钟、传送门中央指针钟与星光同步上下浮动、货柜盒编号全改随机时间数字钟；Lead 输出更新确认单，默认 3 个实时数字钟、24 盒随机 `HH:MM`、传送门钟浮动参数。
- 2026-12-18：用户回复“确认上述内容。再在GM工具中增加一个清除当日已游玩时间记录的功能。”；Lead 将 GM 清除范围定为只清今日已玩时长、保留加时/兑换/截止/暂停规则，并纳入实施。

## 6. 实现与验收结果（2026-12-18）

> 本节记录第四轮“钟表大厅”重构（去领结/人物体型猫头鹰、通长深棕柜台与完全分隔、10 指针挂钟 + 3 实时数字钟 + 摆钟 + 传送门钟 + 24 盒随机数字钟）与 GM「清除今日已游玩时间」的实际实现、验证证据与差异。源码改动：`src/starBankInterior.js`、`src/indoorWalk.js`、`src/playLimit.js`、`src/gm.js`、`src/main.js`；测试改动：`test/starBankInteriorRevision.test.js`、`test/indoorWalk.test.js`、`test/playLimit.test.js`、`test/starBankPolish.test.js`。未改星光规则/奖励/任务与成就数据/兑换/计时公式/存档结构/主岛与东岸地形/银行外壳与屋顶/外窗；未改语音静默、剩余时间加号与 GM 口令；未新增外部图片/字体/模型/音频/带阴影主光；HarmonyOS 真机未验收、分支未合并。

### 6.1 实际实现（关键数值）

- **猫头鹰：去领结 + 缩到人物体型**：整组深靛领结（两片翅/高光/垂带/结/星扣）全部删除，`buildOwl` 不再产出 `bowtie/bowStar`，owl 组件中 `2b3358/1f5a57/1d2543/3d4a76/ffd766` 计数为 0。金色星徽回到胸口居中：`torso` 局部 `x=0,y=.08,z=.66`（环 `#fff0b0` r=.155、星 `#ffbb21` r=.135、金球 .04；`ffbb21=1`，世界约 `(0,.93,-.62)`）。室内 `owl={x:0,y:.08,z:-1.15,scale:.80}`：世界包围盒约 **1.51 宽 × 2.15 高**（旧 `.93` 时 1.89×2.69；未缩放 `buildOwl` 静息包围盒约 1.89×2.69）；`head` y≈1.85 / 眼线 y≈1.885 锚点不变，外观右圆窗 `.46` 缩放不变。翼羽 8 片 + 肩羽、眼/睑/喙/耳簇/腮红与受保护 token（`f3a23c=1、ffbb21=1、fff6e2=2、ffffff=4、ffb42b=2` 等）保留；白天瞌睡/夜间清醒/眨眼/`wake()` 2.6s/Zzz 3 Sprite 保留。
- **通长深棕木纹柜台（完全分隔）**：旧半圆柜台删除；`bankLayout.counter = {x:0,z:.10,depth:.92,length:13.0,x1:-6.5,x2:6.5,top:1.0,back:-.36,front:.56}`——13.0 宽横贯左右、接侧墙，台面 y=1.0。程序化深胡桃木：柜体 `#8a6248`、台面 `#866249`/`#a57c5c`、木纹条带/嵌板 `#9c7458/#64483a/#7d5c47/#97705a/#8d6a50/#b58c6b`、底座 `#6b5140`/踢脚 `#4c392b`；9 根壁柱（x −6.02/−4.50/−3.0/−1.5/0/1.5/3.0/4.50/6.02）+ 8 块内凹嵌板（−5.26..5.26）+ 横带 + 5 处年轮木结（x −5.75/−2.78/−.42/2.62/5.55）；黄铜顶/腰/底轨 `#d9ae5d/#e0bc78`、端柱/铆钉、中央黄铜钟徽（x=0,y=.53）；台面木纹 + 黄铜嵌条 + 9 条横缝。
- **动线：仅顾客区可走**：`indoorWalk.js#plans.bank = [[-5.75,5.75,.86,3.95]]`——只保留柜台前顾客区（x −5.75..5.75、z .86..3.95）；柜台后（猫头鹰/摆钟/档案柜/传送门）全部封住、无左右绕行/无缝隙。`bankSpots`：girl `[.15,3.5]`、pet `[-1.55,3.42]`、owl `[0,-1.15]`、tasks `[-1.5,.1]`、achievements `[1.5,.1]`、left `[-4.6,2.4]`、right `[4.6,2.4]`。
- **8 件台面物（新 x 位置，全 z=.10）**：`bankCounterItems`：`hourglass -4.25` → `deskClock -3.55` → `scroll -2.90` → **`tasks -1.50`**（木画架、三行复选框/短横线/圆点占位，无文字/数字）→ **`books 1.50`**（5 本彩书 + 黄铜书立 + 斜靠小账本）→ `quill 2.90` → `seal 3.55` → `starJar 4.25`。`tasks` 在猫头鹰左近中、`books` 在右近中，是唯二可交互台面物；其余 6 件沿通长柜台拉开间距，造型/颜色沿用上一轮。端头装饰：`decor.pocketWatches=[[-6.02,.14],[6.02,.14]]`、`decor.miniHourglasses=[[-5.66,.16],[5.66,.16]]`；第 3 只数字钟（桌面 `HH:MM`）在 x=-4.95,y=1.19,z=.10。
- **10 只指针挂钟（静态）**：`bankLayout.clocks` = 原 6（±4.60 r.34 y4.14、±2.92 r.20 y4.18、±5.82 r.16 y4.18）+ 新 4（±3.75 r.26 y4.13、±1.72 r.15 y4.18）；木圈/黄铜环/奶油盘/12 刻度，`10:10/2:35/7:50/4:40/9:15/1:25` 六组静态指针循环；分布在拱门两侧/上方与柜顶空白处。
- **3 个实时数字钟（设备本地时间）**：`bankLayout.digitalClocks`：`wallHM` 壁挂 `HH:MM` x=-.72,y4.27,w1.06,h.40、暖金 `#ffe08a`；`wallHMS` 壁挂 `HH:MM:SS` x=.72,y4.27,w1.20,h.40、薄荷 `#9df2d8`；`deskHM` 桌面 `HH:MM` x=-4.95,y1.19,z=.10,w.70,h.28、暖金。均为深底 `#262a36/#171b23` + 木/黄铜框 + 七段数码（`bank-digital-wallHM/wallHMS/deskHM`）；`opts.now || (()=>new Date())` 驱动，每秒更新（`update.clockText()`/`update.clockNow()` 可读）；不是游戏时间、不随游戏内昼夜；`clockAngles(date)` / `clockStrings(date)` 导出。
- **猫头鹰旁摆钟**：`bankLayout.pendulumClock = {x:2.2,z:-1.55,height:1.95,dialY:1.57,dialR:.28,amp:.14,period:2.4,bobLen:.58,bobR:.105}`；组 `bank-pendulum-clock`，位于猫头鹰右侧、柜台后方（表盘高于台面可见）；深木壳 + 黄铜/奶油盘 + 时/分/秒针（`pendulum-hour/minute/second`）按设备本地时间（`clockAngles`）；摆锤 `pendulum-bob` amp .14 rad、周期 2.4s 缓慢摆；纯装饰、无热区/无音效、不可点击；`prefers-reduced-motion` 摆锤停、表针继续走。
- **传送门中央钟 + 14 星**：保留 `portal` 基础（x=0,bottom.2,spring2.66,outerHalf1.34,innerHalf.96,top4.0,glowInner.985,glowOuter1.065,beads12,beadSpeed.052）；新增 `clock:{x:0,y:1.62,r:.56}`、`bob:{amp:.07,period:2.8,stars:14}`。组 `bank-portal-clock` 中心约 `(0,1.62,-4.33)`：深盘 `#151b2a` + 黄铜圈 `#e1b768/#e0bc78/#8c6a35` + 米白/浅金刻度 + 时/分/秒针（`portal-clock-hour/minute/second`）按本地时间；整组随 `2πt/2.8` 上下浮动 **±.07**；拱门内 **14 颗 `portal-star`**（`#ffe08a`/`#9fe8ff`）同相位上下浮动、透明度 `.58±.32`、缩放 `1±.16`；原 12 颗 `archive-portal-bead` rim 流光珠（约 19s）/`archive-portal-glow`（`#a9ecff` .30±.16）/`archive-portal-haze`（`#79d6ff` .07±.05 + .035·dark）/漩涡弧/小星保留，漩涡成为钟外光环。`prefers-reduced-motion`：bob=0、星固定 `.85` 与基准缩放、珠子/光雾静止，**表针继续本地时间**。
- **24 只档案盒 → 固定随机 `HH:MM` 数字钟；8 胶囊无编号**：`archiveClockTimes`（`randomSequence(0x51A7C0DE)` + `minutesToHM`）在模块加载时生成 24 个 `HH:MM`：24 个全异、非顺序、避开加载时的当前与下一分钟；`bankLayout.archive.boxClocks` 按阅读顺序（左柜上→下 3 行×4，再右柜）存 `{x,y,time}`。每盒：黄铜框 `.86×.372` + 深屏 `.78×.28` + 七段 `.22` 高、暖金/薄荷交替（`#ffe08a`/`#9df2d8`），**静态不走**；原 `01–32` 黄铜编号全部删除。上层 8 只时间胶囊去编号牌/数字，改小星 + 三点沙漏纹章（`#ffd86a`），造型不变。
- **交互/标签/热区**：`bankView()` 动作顺序仍 `starBank:owl, starBank:tasks, starBank:achievements, outside`；可见标签仍「今日任务」「猫头鹰管理员」「成就记录」；aria 不变，旧「星光成就墙」不在 UI。`bankHotspots`：owl `{x:0,y:1.9,z:-.42,w:1.6,h:1.48}`、tasks `{x:-2.05,y:1.066,z:.10,w:2.0,h:1.4}`、achievements `{x:2.05,y:1.066,z:.10,w:2.0,h:1.4}`；实测 DOM rects：1280 owl `[585,312,110,102]`、tasks `[430,382,138,97]`、ach `[712,382,138,97]`；390 owl `[173,388,44,44]`、tasks `[127,410,45,44]`、ach `[219,410,45,44]`——0 重叠/0 标签重叠，390 `.at-home` ≥44px；`bankView()` 内联 CSS 按新锚点移动标签。
- **光照/亮度**：`STORE_DAY_LIGHT` 不变、`interiorHasLamp('bank')===false`、无吊灯/无新灯（仅既有 sun/hemi/rim）；bank=store 日夜同亮（夜间仍传 `night`，只醒猫头鹰 + 拱门雾微亮）；实测均值：store **176.8**；bank day **172.3**、night **172.4**（约 −2.5%，仍同级）。
- **动态/reduced-motion**：本地时钟三针/数字钟每秒走；摆锤 2.4s；传送门钟 + 14 星 2.8s 同相位 bob/闪烁/轻缩放；其余沙漏细流/7 粒、星瓶柔光、12 rim 光珠、glow/haze 保留；全部预建，不逐帧新建几何/材质。`prefers-reduced-motion`（或 `buildStarBankInterior(scene,{reducedMotion:true})`）只停摆锤/ bob /星漂移/流珠/光雾/流沙；表针与数字钟仍按本地时间走；无持续硬闪。
- **GM「游玩时间」/ `clearTodayUsage()`**：
  - `playLimit.clearTodayUsage()`：只清今日 `ranges`（`usedMs→0`），写 clockKey `{day,ranges:[],bonusMs,redeemedToday}`，保留 `limit/bonusMs/redeemedToday/cutoff/holds/paused`；若当前活跃，`cursor` 重置到当前时刻并继续累计（存储立即出现新的 <几秒 ranges）；因耗尽 `locked` 时清除后解锁，经 `syncLimit`/`family.update` 关闭休息页并恢复计时；`cutoff`/`parent_paused` 仍锁；存储失败返回 `{ok:false,code:'storage',error}` 且 `usedMs` 保持原值。
  - `src/gm.js`：`installGm({get, commit, family, clearPlaytime})` 新增「游玩时间」区（`data-gm="playtime"` 显示「已玩 X 分钟 · 可用 Y 分钟」，`X=floor(usedMs/60000)`、`Y=ceil((budgetRemainingMs ?? remainingMs)/60000)`；存储异常加前缀「暂时无法读取 · 」）；按钮 `data-gm="clear-playtime"`「清除今日已游玩时间」（`gm-warn`），`!fam.storageOk` 或未注入 `clearPlaytime` 时 `disabled`；点击即时执行、无二次确认；成功 `report`「已清除今日已游玩时间（原已玩 X 分 Y 秒）；剩余可用 Z 分钟」并 `refresh()`，失败显示错误；`main.js` 注入 `clearPlaytime:()=>playLimit.clearTodayUsage()`。
  - 其它 GM 功能/口令（`whosyourdaddy`）不变；不新增独立存档字段。

### 6.2 验证结果

| 项 | 结果 / 证据 |
| --- | --- |
| 自动化测试 | `npm test`：**512 项全部通过、36 个测试文件**（2026-12-18 实跑，Node 24.19.0）；`node --test test/starBankInteriorRevision.test.js` **11/11**、`test/playLimit.test.js` **28/28**、`test/starBankPolish.test.js` **7/7**、`test/starBankScene.test.js` **10/10**、`test/starBankView.test.js` **14/14**、`test/indoorWalk.test.js` **12/12**（5 个顶层用例）。较上轮 506/36：`starBankInteriorRevision` 9→11（+2）、`playLimit` 25→28（+3）、`starBankPolish` 6→7（+1），合计 +6 = 512、文件仍 36（第四轮时）；**第六轮后 516/36；2026-12-19 后 539/37**（`starBankInteriorRevision` 15，见 `REQ-20261218-star-bank-glass-clocks.md` §5.2）。 |
| 构建 | `npm run build` 与 `npm run build:site` 成功：`/tmp/star-v5-interior/build.log`（Vite 7.3.8，102 modules，1.32s，1,665.26 kB）与 `build-site.log`（1.34s，1,443.25 kB + manifest/4 图标）；仓库最新 `dist/index.html` **1,665,259 B（约 1,665.26 kB）**、`play/index.html` **1,443,247 B（约 1,443.25 kB）**（21:15:32–33）。 |
| 截图/亮度 | `/tmp/star-v5-interior/`：`bank-1280x800-day/night.png`、`bank-390x844-day/night.png`、`store-1280x800-day.png`、`brightness-compare-1280.png`（store 176.8 / bank day 172.3 / night 172.4）、`counter-closeup-1280.png`、`counter-left/right-closeup-1280.png`、`owl-closeup-1280.png`、`clock-wall-closeup-1280.png`、`digital-wall-clocks-closeup-1280.png`、`desk-digital-clock-closeup-1280.png`、`pendulum-clock-closeup-1280.png`、`portal-clock-closeup-1280.png`、`archive-box-clocks-closeup-1280.png`、`exterior-day/night.png`、`exterior-owl-window-day/night.png`、`owl-day-doze/wake`、`owl-night-awake/blink`、`interaction/` **28 张**（`final-{1280x800,390x844}-{day,night}-{owl-panel,tasks-panel,task-lock,task-cancel-confirm,wake,doze-again,achievement-panel}.png`）。 |
| 真实构建交互 | 5177 真实构建跑 4 套（1280×800 / 390×844 × day/night）`verify.mjs`：三热点（猫头鹰→任务页、任务摆台→任务弹窗、成就书→成就页）→任务锁定→取消确认→出门；`errors=0`（`/tmp/star-v5-interior/http-5177.log`、`interaction/` 28 张）。Lead 最终复核 `/tmp/star-v5-lead/`：`room_check.mjs`（`bank-room-1280.png`、`arrival-1280.png`、`island-plus-1280.png`、`exchange-from-plus-1280.png`）。 |
| GM e2e（Lead，`/tmp/star-v5-lead/`） | `gm_clear_e2e.py`：`limit=20 / used≈10min / bonus=5min` → GM 显示「已玩 10 分钟 · 可用 15 分钟」→ 点「清除今日已游玩时间」→ 报告「已清除今日已游玩时间（原已玩 10 分 46 秒）；剩余可用 25 分钟」、显示「已玩 0 分钟 · 可用 25 分钟」、存储 `bonusMs=300000`/`redeemedToday=true`、旧 10 分钟消失且只剩新 <10s ranges；截图 `gm-before-clear.png`、`gm-after-active-clear.png`。`limit=20 / used=20min`：休息页「今天游玩时间用完啦」→ 家长 PIN → GM → 清除 → 报告「已清除今日已游玩时间（原已玩 20 分 0 秒）；剩余可用 20 分钟」、休息页关闭、倒计时恢复、存储 `ranges` 空、随后活跃续算、无 page error；截图 `exhausted-before-clear.png`、`exhausted-after-clear.png`（另有 `exhausted-after-all-closed.png`）。 |
| HarmonyOS 真机 | **未做 / 待验收**（本轮无 HAP 构建、安装或真机记录）；`star-bank` 分支仍未合并。 |

### 6.3 与确认单/上一轮的差异与注意

- **标签**：沿用既有「今日任务」「猫头鹰管理员」「成就记录」（动作/aria 不变）；确认单拟「每日任务」未改。旧「星光成就墙」已从 UI 移除。
- **猫头鹰星徽**：回胸口居中 `torso y .08 / z .66`（世界约 `(0,.93,-.62)`，环 .155/星 .135、`ffbb21=1`）；不再有领结。室内 `.80` 后约 1.51×2.15（确认单约 2.1–2.2 高）；未缩放 `buildOwl` 仍 1.89×2.69，外窗 `.46` 不变。
- **柜台**：确认单称“可有轻微弧线/圆角收边”；实际为横平通长直线（x −6.5..6.5），无弧线、无绕行缺口；两端端柱在 ±6.40、端头装饰在 ±6.02/±5.66。`indoorWalk.bank` 仅顾客区。
- **随机数字钟**：`archiveClockTimes` 用固定种子 `0x51A7C0DE`，但会跳过**模块加载时**当前与下一分钟（防止看起来像当前时间）；因此若在另一分钟加载，被跳过的时刻可能不同，其余仍由固定种子唯一确定；24 个全异、非顺序、静态；测试不依赖固定钟点本身。
- **原 6 挂钟静态**；10 只指针挂钟都静态；只有 3 数字钟、摆钟、传送门钟按本地时间走。`portal.cycle` 字段不再在 `bankLayout.portal` 中（旧字段移除；`beadSpeed` 仍约 19s）；`archive.firstNumber/lastNumber` 编号字段已删除，`boxClocks` 24 项替代。
- **GM 清时长**：只清 `ranges`；不清 `bonusMs/redeemedToday/cutoff/holds/paused/limit`；活跃时存储立即会出现新的 <几秒 ranges（不是永久空）；耗尽锁解除但 cutoff/parent_paused 仍锁；存储失败不清并返回错误；按钮在 `!fam.storageOk` 或无回调时 disabled。e2e 报告中的秒数（10 分 46 秒）取决于点击时实际已玩时长，不是固定值。
- **旧口径作废**：第三轮的浅米色半圆柜台、左右翼绕行、领结、`owl .93`、`y 0 / z .65` 星徽、01–32 编号盒、6 挂钟等描述已被第四轮取代；`archive-room`/`interior-v2`/`visual-revision`/`20261217` 的旧室内/钟表/测试数 506 描述保留为历史，并已加第四轮指向与 512 当前口径。
- **未做/待验收**：HarmonyOS 真机；`star-bank` 分支未合并；本轮文档同步未重跑构建/截图/e2e（`npm test` 已实跑 512），核对的是 `/tmp/star-v5-interior/`、`/tmp/star-v5-lead/` 验收产物与仓库最新构建/时间戳；5173 未由文档同步独立复验（验收用 5177 真实构建、5175 复核）。截图 21:14 → 最终构建 21:15:32–33（源码 21:11:57）一致；Lead 复核 21:23–21:29。以本文与当前源码为准。
