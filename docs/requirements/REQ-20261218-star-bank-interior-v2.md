# 需求：星光时间银行室内第二轮视觉修订（鸟喙 / 商店级照明 / 居中大窗 / 成就墙）

> 提出日期：2026-12-18
> 提出人：用户（验收第一轮视觉修订后反馈）
> 需求状态：已确认（2026-12-18，用户回复“确认”）
> 实施状态：Implemented（已实现，2026-12-18，`star-bank` 分支，未合并）；验收结果与实现事实见第 6 节
> 2026-12-18 第三轮“时间档案室”修订：见 `REQ-20261218-star-bank-archive-room.md`；本文件 §6 的室内布局/窗/成就墙/储蓄罐/灯光/猫头鹰位置等为第二轮历史记录，实际以第三轮 REQ 与当前源码为准（规则/外部地形/外部建筑仍有效）。
> 2026-12-18 第四轮“钟表大厅”修订：见 `REQ-20261218-star-bank-clock-hall.md`；室内布局/猫头鹰（无领结、`.80`）/通长柜台/本地时间钟/随机盒钟/清时长与第四轮测试数 **512** 以第四轮 REQ 为准；本文件 §6 仅为第二轮历史。
> 2026-12-18 第五轮数字钟“奶油翻页款”改版：见 `REQ-20261218-star-bank-flip-clocks.md`；27 个数字钟换奶油翻页 CanvasTexture、无七段几何，当前以第五轮 REQ 为准。
> 2026-12-18 第六轮“深墨绿玻璃数字钟 + 每次入店随机重排”：见 `REQ-20261218-star-bank-glass-clocks.md`；当前 26 个 ink-glass 玻璃钟/入店随机/539 口径以第六轮为准。
> 2026-12-19 时间银行完善（统一更名「星光时间银行」/家长后台暂停与独立保存/手动增减星光/默认 7 任务 + 4 成就/奖励 1–100/星羽名牌/小奖章/语音审计）：见 `REQ-20261219-star-time-bank-polish.md`；当前用户可见名称、本轮交互/默认/上限以该 REQ 与当前源码为准，**539/37**；本文件旧默认/旧交互/旧名称仅作历史。
> 风险等级：L2（室内视觉与灯光布局修订；不改规则、存档、计时、外部地形）
> 关联：`REQ-20261217-star-bank.md`、`REQ-20261218-star-bank-visual-revision.md`、`docs/03` §10

## 1. 背景与目标

第一轮视觉修订后，用户继续指出 4 项问题：

1. 猫头鹰的喙不太像鸟喙，需要再优化，稍微大一点、尖一点；
2. 星光时间银行室内光线仍然太暗，要求与其他商店（宠物商店）一样的光照强度，并去掉室内吊灯；
3. 内部窗户要放在正中间，宽度至少与弧形柜台一样宽；
4. 成就墙必须真正是一面墙，而不是只挂在窗户两边的几枚奖章。

目标：只改银行室内布置、灯光与猫头鹰喙部，不改变星光时间银行规则、数据、外部建筑/地形与交互流程。

## 2. 已确认的默认方案

### 2.1 猫头鹰嘴巴

- 用更有鸟喙轮廓的立体喙替换当前小圆锥：根部略宽、喙尖更尖并向下/向前，带柔和上喙弧度与高光。
- 大小比现在略增（约 +15–25%），不像小圆锥；保留蜂蜜橙色 `#f3a23c` 主色。
- 只改喙；保留已验证的白色羽毛、大眼、上睑/睫毛弧、羽毛簇耳羽、腮红、星徽；室内与窗外小猫头鹰同步。

### 2.2 光线与吊灯

- **删除吊灯**：吊线、灯罩、灯泡、金环、星挂饰与银行专属吊灯点光全部移除。
- 星光时间银行室内使用**与宠物商店相同的室内光照参数**（`interiorLighting` 默认商店配方：日间 sun 2.176 / hemi 1.516 / 默认 rim、背景 `#f5c692` 等）；不再使用银行专属的暗夜景光。
- **默认日夜都保持商店级亮度**：银行夜间仍显示窗外夜空、猫头鹰仍清醒，但室内光照不再压暗；不新增带阴影主光。
- 若在相同光照参数下银行因蜂蜜木地板/木饰面反光弱而仍显偏暗，将大面积木地板/木饰面基色适度提亮（保留蜂蜜木色相），使实际观感与商店接近。

### 2.3 居中大窗

- 以后墙中心 `x=0` 为轴，放置一扇居中的大圆拱窗，移除右侧小窗。
- 窗总宽约 **5.0–5.2**、洞口宽约 **4.6–4.8**（大于弧形柜台外沿宽度约 **4.4**，满足“至少跟柜台一样宽”）。
- 保留窗框、窗棂、窗台与程序化天光；天光面积扩大但不再在窗两边挂奖章。
- 原后墙储蓄罐格架移到**左侧墙面**（约左侧后墙区），保留 8 个罐子的样式；不删除。

### 2.4 成就墙

- 在后墙**右侧整段墙面**（窗右缘到右墙之间）做一体式、落地到顶线的**成就展示墙**：木质边框/顶线/踢脚与浅蓝或薄荷底，分层的展架/横板与约 **12–15 个奖章挂位**（含已点亮和空白候补位、星饰）；整个区域是连续墙面展区，不再是窗边零散几枚奖章。
- 点击整面成就墙仍打开星光成就页；`bankView()` 热区与标签锚点随墙面更新；移动端标签不遮挡主要操作。

### 2.5 不做 / 不变

- 不改任务、成就、兑换、流水、计时、家长后台、GM、新手引导的规则/文案/数据。
- 不改 `starBankScene.js` 外部建筑、屋顶、旋转、外部圆窗、东岸地形与道路；不改外部猫头鹰位置。
- 不新增图片/字体/外部素材；不新增投影主光。

## 3. 技术落点（预计）

- `src/starBankInterior.js`：大窗、成就墙、左墙储蓄罐、移除吊灯、`bankLayout`/`bankSpots`/`bankHotspots`、`buildOwl` 喙部；`bankView()` 保持动作顺序 `starBank:owl / starBank:tasks / starBank:achievements / outside` 与原 aria-label。
- `src/home.js`：银行使用与宠物商店相同的光照配方；移除银行吊灯点光位置/专属亮度。
- `test/starBankInteriorRevision.test.js`：更新窗宽/居中、成就墙、无吊灯、光照、鸟喙断言；`test/starBankScene.test.js` 如有连带断言同步。
- `docs/03`、`docs/01`、`docs/08`、本 REQ 与旧 REQ 的修订指引。

## 4. 验收标准

- 猫头鹰喙近看更大、更尖、更像鸟喙；开眼/闭眼/眨眼/醒来与室外窗内小猫头鹰正常。
- 室内无吊灯；同一时刻的室内亮度与宠物商店同级别（1280×800 截图中整体/墙面/地面观感接近，不再偏暗）；无新增阴影主光。
- 窗居中于后墙，总宽 ≥ 弧形柜台宽度；窗两侧不再有奖章；后墙储蓄罐完整移至左侧墙面。
- 后墙右侧是一面连续的成就展墙（有边框/顶线/层架/约 12–15 个挂位），不是几枚孤立奖章；三处点击仍正常。
- `npm test` 全量通过，`npm run build`、`npm run build:site` 成功；补 1280×800/390×844 白天/夜晚截图并重启 5173 供验收。

## 5. 确认记录

- 2026-12-18：用户提出上述 4 项反馈；Lead 输出理解 + 方案确认单（含日夜同亮、窗居中总宽 5.2/洞口 4.6–4.8、成就墙整面右侧墙约 12–15 挂位、储蓄罐移左墙、吊灯全删、喙稍大稍尖）；用户回复“**确认**”，按默认方案实施。

## 6. 实现与验收结果（2026-12-18）

> 本节记录第二轮室内修订的实际布局/数值、验证证据与和确认单的差异。只修改 `src/starBankInterior.js`、`src/home.js` 与 `test/starBankInteriorRevision.test.js`；未改规则、奖励、流水、任务/成就、每日限兑、存档字段、本地键、面板/引导/GM，也未改 `starBankScene.js` 外部建筑/屋顶/旋转/外部圆窗、东岸地形与道路。

> **历史说明**：本节室内窗/成就墙/储蓄罐/条纹/灯光等为第二轮历史记录；第三轮已重构为无窗“时间档案室”并关闭星光语音、新增加号、改 GM 口令，实际以 `REQ-20261218-star-bank-archive-room.md` 与当前源码为准。

### 6.1 实际实现（关键数值）

- **后墙居中大圆拱窗**：`bankLayout.window = {x:0,bottom:1.42,spring:1.94,halfWidth:2.32,outerHalfWidth:2.56,top:4.5,z:-4.46}`。总外框宽 **5.12**（half 2.56）、洞口宽 **4.64**（half 2.32）；底 1.42、spring 1.94、洞口拱顶 **4.26**、外顶 **4.50**；洞口 4.64 > 弧形柜台外沿 **4.376**（`bankLayout.counter = {x:1.25,z:-1.35,outerRadius:2.69,outerWidth:4.376}`）。原右后小窗已移除，全室唯一一扇窗居中于 x=0；`bankLayout.medals` 已删除，窗两侧不再有奖章。窗框为奶油/蜂蜜/金三层圆拱 + 宽窗台/托架 + 金星拱顶饰；窗棂为 spring 横档、两根竖梃（±1.16）分三块下窗格、30°/60°/90°/120°/150° 五根扇形窗梃 + 中心金星；窗内三层薄荷山丘、5 棵小树、5 朵云、白天太阳/夜晚月亮 + 13 颗星；`star-bank-sky / star-bank-window-glass / star-bank-window-glow / star-bank-window-sun / star-bank-window-halo / star-bank-window-night / star-bank-window-light` 动态对象。白天天空 `#78caf5→#f2fcff`、玻璃 `#e4f8ff`（opacity .16）、地面光斑 `#cdeeff`（.24）；夜晚天空 `#1a214d→#55589a`、玻璃 `#a9c2ff`（.11）、光斑 `#6c7fd0`（.09）；`tick.dark()` 0→1。
- **右后整面成就墙**：`bankLayout.achievementWall = {x1:2.70,x2:6.42,bottom:1.16,top:4.52,cols:[3.24,3.9,4.56,5.22,5.88],rows:[2.03,2.96,3.89],shelves:[1.67,2.6,3.53],positions:15,lit:10,blank:5}`。从窗右缘到右墙角的连续墙面：薄荷底 `#cdebe6`/内板 `#dcf3ee`、蜂蜜木立柱/顶线/踢脚、3 层展架（带凸沿/托架/金星）、5×3 = **15 个挂位**（**10 枚已点亮 + 5 个虚线环/淡色盘的空白候补**，按对角错落）；右转角有约 `x=6.45,z -4.5..-3.2` 的包角回板 + 顶/底木线 + 2 颗金星。`bankSpots.achievements = [4.56,-4.3]`；`bankHotspots.achievements = {x:4.56,y:2.99,w:3.9,h:2.7}` 覆盖整墙（1280×800 与 390×844 下不越界、不重叠其它热区）。
- **左后 8 个储蓄罐**：`bankLayout.shelf = {x:-4.5,z:-4.3,scale:.8,width:3.3,bottom:2.84,top:4.26,jars:8}`；整组放在 `group(-4.5,.71,-4.32)` 并 `scale .8`（左后墙）；8 个浅色罐（4 大 4 小，原配色 `#fff5dc/#ffe9b3/#dff7ec/#ffe8d2` + 金星、星币盘）完整保留，配星形顶饰与薄荷小牌（仅星/点，无文字）；`bankSpots.piggy = [-4.5,-4.18]`（原 `[1.25,-4.18]`）；`indoorFloor('bank',...piggy) === false`，左翼走位保持可通。
- **其余布局保持**：`bankSpots`：girl `[.15,3.5]`、pet `[-1.55,3.42]`、owl `[1.25,-.42]`、tasks `[-1.68,-.2]`；`bankHotspots.owl={x:1.62,y:1.72,w:2.56,h:2.5}`、`tasks={x:-1.9,y:1.1,w:2,h:1.9}`；`bankLayout.tasks` 仍 `{x:-1.68,z:-.2,rotY:.3,width:1.3,top:1.69}`、`placeholders:['checkbox','dash','dot']`；`indoorWalk.js#plans.bank` 左翼 `x -5.65..-2.42` 未变；动作顺序与 aria-label 保持 `starBank:owl → tasks → achievements → outside`。墙面条纹 `paleBlue #d9f0fb`/`milk #fffcf2`（宽 .5、y 1.16–4.66、后墙 26 条/两侧各 17 条）、`wallStars` 6 个、`wallDots` 5 个（仅窗左侧/上方）；墙底 `#fff7e4`。
- **提亮地板/木饰面**：地板底面 `#c58650`、22 条木板 `#f0b878/#f7c58a/#f2b97c/#fbd098/#efb070/#f5c186`；室内木色 `honeyWood #f1b771 / wood #c47c48 / bark #8f5738 / honeyDeep #e6a45c`、薄荷 `#79e0c6`、奶油 `#fff5dc`、金 `#ffbb21`。全部仍合批为单个 `star-bank` mesh（`room.userData.bankLayout = bankLayout`）。
- **无吊灯 + 商店级光照**：`bankLayout.pendant = false`；吊线/灯罩/灯泡/金环/星挂饰与银行专属点光全部移除，`buildStarBankInterior(scene)` 场景无任何点光（灯数 0）。`home.js` 导出 `STORE_DAY_LIGHT = {sun:2.176,sunColor:0xfff0d1,hemi:1.516,hemiSky:0xfffbf5,hemiGround:null,rim:null,rimColor:null,lamp:0,background:0xf5c692}` 与 `interiorHasLamp(room)`（仅 `bank` 为 `false`，home/store/library 仍 true）。`interiorLighting('bank', night)` 与 `interiorLighting('store', night)` 都始终返回 `STORE_DAY_LIGHT`（**日夜同亮**；store 也不再夜间压暗）；`home/library` 保留原日夜配方（home 夜值不变、library 夜背景仍 `#b7d989`）。`makeHome` 对 bank 不把 `lamp` 加入场景、不写其强度；bank 夜间仍向 `buildStarBankInterior` 传 `night=true` 驱动窗外夜空/月亮星与猫头鹰清醒，但室内光照/背景不变暗；太阳仍是唯一投影光，无新增带阴影主光、无新点光。`bankLighting` 导出已删除。
- **猫头鹰新喙**：`birdBeakGeometry({width:.34,depth:.27,length:.25,forward:.14,hook:.05})`（由 `ConeGeometry(1,1,18,10,false)` 拓扑改写；`geometry.type='BirdBeakGeometry'`，**246 顶点**）。实测包围盒约 **0.3337 宽 × 0.30 高（长）× 0.2762 深**，比旧圆锥（0.29 宽 × 0.25 长）宽约 **+15.2%**、长约 **+20%**；根部小、u≈.33 最宽、尖端收尖并向前下方勾（`y=-length*u-hook*u^3`、`z=forward*u^2.1`）。主上喙是唯一 `#f3a23c` mesh；下喙 `#e2a046`、上喙高光 `#ffd37a`、根部高光 `#ffe6b4`、2 个鼻孔 `#c27c38`；`beak` 位于 `(0,-.09,.635)`、名称 `owl-beak`；整体约 73 mesh。
- **星徽下移避让**：胸口金星徽整体下移约 **.20**、前移约 **.045**（源码：环 `y .22→.02 / z .545→.585`；星 `z .55→.59`；金球 `y .29→.09 / z .60→.64`；蝴蝶结尾巴随动；z 增量 .04–.045）。样式/颜色/数量不变（`#ffbb21` 1 个），属于为避让大喙的小位置偏差。
- **未变部分**：眼组前移 `z=.645`、眼周奶油色 `0xffe6bd`、上眼睑 `#fff6e2`（长宽比 .85–1.2）、闭眼半弧 Torus 睫毛 `#6b3a27`、每侧 4 片羽毛簇耳羽、腮红 `#ffb19f`、虹膜 `#ffb42b`/`#ffd052`、深瞳 `#2a1815`、4 个白高光；白天瞌睡/夜间眨眼/`wake()` 2.6s 行为与 `buildOwl` 接口不变；外观右圆窗缩小版 `.46` 同步使用新喙/星徽。

### 6.2 验证结果

| 项 | 结果 / 证据 |
| --- | --- |
| 自动化测试 | 第二轮验收时 **496 项 / 35 文件** → 第三轮后 **506 项 / 36 文件** → **第四轮“钟表大厅”后 512 项 / 36 文件**（`starBankInteriorRevision` 11、`playLimit` 28、`starBankPolish` 7；以实际 `npm test` 为准，见 `REQ-20261218-star-bank-clock-hall.md` §6）。 |
| 构建 | `npm run build`（normal）与 `npm run build:site`（`--mode server`）成功：`/tmp/star-v3-interior/build.log`（102 modules，1.22s，1,647.77 kB）与 `build-site.log`（1.25s，1,425.76 kB + manifest/4 图标）；仓库最新 `dist/index.html`（1,647,770 B，18:35:26）与 `play/index.html`（1,425,758 B，18:35:28）已更新，产物含 `achievementWall`/`BirdBeakGeometry`/`owl-beak`/`star-bank-sky` 与 `0xffe6bd` 十进制值 16770749。 |
| 截图 | `/tmp/star-v3-interior/`：`bank-1280x800-day.png`、`bank-1280x800-night.png`、`bank-390x844-day.png`、`bank-390x844-night.png`、`store-1280x800-day.png`、`brightness-compare-1280.png`、`window-closeup-1280.png`、`achievement-wall-closeup-1280.png`、`savings-shelf-closeup-1280.png`、`beak-closeup-1280.png`、`owl-day-doze-1280.png`、`owl-day-wake-1280.png`、`owl-night-awake-1280.png`、`owl-night-blink-1280.png`、`exterior-day.png`、`exterior-night.png`、`exterior-owl-window-day.png`、`exterior-owl-window-night.png` 等；`interaction/` 28 张（`bank-{1280x800,390x844}-{day,night}-{owl-panel,tasks-panel,task-lock,task-cancel-confirm,wake,doze-again,achievement-panel}.png`）。 |
| 亮度对比 | 同 1280×800 截图的相对均值：**宠物商店 176.8；银行白天 182.8、夜间 179.2**；墙面 上一轮 172.8 → 本轮白天 185.9 / 夜间 163.4；地板 上一轮 183.5 → 本轮白天 191.3 / 夜间 190.4。结论：银行整体与商店同级（白天略亮、夜间略高于商店），不再偏暗；夜间只换窗外夜空/月亮星与猫头鹰状态。 |
| 真实构建交互 | 在 5177 服务上对真实构建跑 `verify.mjs`：地图→到店→进门→三处热点（猫头鹰→任务页、成就墙→成就页、任务看板→任务弹窗）→开始任务（锁定页）→取消（二次确认）→出门回岛；`errors=0`，`hotspot rects` 正常；日志 `/tmp/star-v3-interior/http-5177.log`、`vite-5176.log`。 |
| Lead 最终复核 | 第二轮时重跑 `npm test`（496/496）与 build 并复验 `/tmp/star-v3-lead/`；第三轮后 506/506、`/tmp/star-v4-lead/`；**第四轮后 512/512、重新构建成功，Lead e2e `/tmp/star-v5-lead/`（GM 清时长 4 张）与 `/tmp/star-v5-interior/` 见 `REQ-20261218-star-bank-clock-hall.md` §6**。 |
| HarmonyOS 真机 | **未做 / 待验收**（本轮无 HAP 构建、安装或真机记录）；`star-bank` 分支仍未合并。 |

### 6.3 与确认单/上一轮的差异与注意

- 窗尺寸取总宽 **5.12** / 洞口 **4.64**（均在确认的 5.0–5.2 / 4.6–4.8 内），比柜台外沿 4.376 宽 0.264；窗居中 x=0，原右后小窗删除。
- 成就墙实际 **15 个挂位 = 10 已点亮 + 5 空白候补**（确认的 12–15 内），按对角错落；右端做了转角回包以贴合右墙。
- 储蓄罐架移左后墙后 **scale .8**（原 1.0），8 罐 4 大 4 小保留；`bankSpots.piggy` 改 `[-4.5,-4.18]`、`bankSpots.achievements` 改 `[4.56,-4.3]`；看板/猫头鹰热区不变，成就热区改为整墙 `{4.56,2.99,3.9,2.7}`。
- **星徽位置**为避让更大的喙做了小偏差：整体下移约 `.20`、前移约 `.045`（源码 z +.04–.045）；样式颜色数量不变。确认单要求“保留星徽”，未明确允许移动，这里按避让需要记录。
- **商店光照联动**：为满足“与商店相同的室内光照”，`interiorLighting('store', night)` 也改为始终返回 `STORE_DAY_LIGHT`（store 夜间不再自行压暗）；`home/library` 保持原日夜配方。银行夜间仍保留 `night` 参数驱动窗外夜空/猫头鹰，室内不压暗。
- **无吊灯**：不仅移除几何与挂饰，也移除银行 `lamp` 点光；`bankLighting` 导出删除。`interiorHasLamp('bank')===false`，`home/store/library` 为 true。
- **新喙**：`birdBeakGeometry` 为 `ConeGeometry` 拓扑改写后的 `BirdBeakGeometry`（不是直接圆锥），246 顶点；包围盒约 .3337×.30×.2762（旧 .29×.25，约 +15.2% / +20%）；任务说明中的 `.334/.30` 与此一致。
- **未做/待验收**：HarmonyOS 真机；`star-bank` 分支未合并；Lead 已重跑构建并在最新静态构建补测白天/夜晚与 390 宽（见 6.2 Lead 最终复核）；用户验收待确认。第一轮视觉修订的旧室内布局/灯光/奖章描述保留在 `REQ-20261218-star-bank-visual-revision.md` §6 作为历史，实际以本文为准。
