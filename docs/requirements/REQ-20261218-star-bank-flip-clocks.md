# 需求：星光时间银行数字钟改版（奶油翻页款）

> 提出日期：2026-12-18
> 提出人：用户（验收第四轮钟表大厅后反馈）
> 需求状态：已确认（2026-12-18，用户回复“确认，用奶油翻页款”）
> 实施状态：Implemented（已实现，2026-12-18，`star-bank` 分支，未合并）；验收结果与实现事实见第 4 节
> 2026-12-18 第六轮“深墨绿玻璃数字钟 + 每次入店随机重排”改版：见 `REQ-20261218-star-bank-glass-clocks.md`；**本文件记录的奶油翻页款/27 钟/固定随机/旧尺寸坐标与亮度已被取代，仅作历史**；当前数字钟与入店随机以第六轮 REQ 与当前源码为准，测试 **539/37**。
> 2026-12-19 时间银行完善（统一更名「星光时间银行」/家长后台暂停与独立保存/手动增减星光/默认 7 任务 + 4 成就/奖励 1–100/星羽名牌/小奖章/语音审计）：见 `REQ-20261219-star-time-bank-polish.md`；当前用户可见名称、本轮交互/默认/上限以该 REQ 与当前源码为准，**539/37**；本文件旧默认/旧交互/旧名称仅作历史。
> 风险等级：L1（纯数字钟视觉与字形修复；不改时间逻辑、布局、规则与存档）
> 关联：`REQ-20261218-star-bank-clock-hall.md`、`docs/03` §10、`docs/08`

## 1. 背景

用户反馈：所有数字钟样式太丑、字体不清晰。当前 27 个数字钟使用手工七段几何块，存在缺段/比例失衡、3/5/8/0 等难辨、尺寸过小的问题。

## 2. 已确认方案：奶油翻页数字钟

- 范围：**全部 27 个数字钟**——2 个壁挂（`HH:MM`、`HH:MM:SS`）、1 个柜台端桌面 `HH:MM`、24 只档案盒上的随机 `HH:MM`。
- 样式：**复古奶油翻页款**——米白/奶油数字卡、深棕粗体等宽数字、清晰冒号、极浅的横向翻页缝与卡片分隔；黄铜细边框/深木外壳，统一三处；不做翻页动画、不做扫描线或强闪。
- 字体：程序化高分辨率画布纹理 + 系统粗体等宽/无衬线字栈（不引入外部字体/图片），抗锯齿、线性过滤，确保 1280×800 与 390×844 下不糊、不缺段。
- 放大与清晰度：
  - 壁挂 `HH:MM` 约 1.4–1.45 宽 × .58 高；`HH:MM:SS` 约 1.7–1.85 × .58；必要时微调两侧小挂钟位置（保持 10 个指针挂钟）。
  - 桌面数字钟约 1.0 × .44。
  - 档案盒数字屏约 .92 × .36、数字高约 .25；4 列排布不碰撞邻盒/胶囊/挂钟；24 个随机时刻、固定种子与顺序不变。
- 行为不变：3 个实时数字钟按设备本地时间（`opts.now||new Date()`）每秒更新；24 盒保持固定随机静态时间；`reduced-motion` 不影响数字钟走时；原指针钟、摆钟、传送门钟、沙漏、柜台、猫头鹰、房间布局均不变。
- 测试/验收：重写数字钟相关断言（由七段可见性改为文本/样式/尺寸/走时断言）；全量测试、`build`、`build:site`；1280×800 / 390×844 白天/夜晚截图；重启 5173。

## 3. 确认记录

- 2026-12-18：用户反馈“所有的数字钟样式都太丑了，字体不清晰”；Lead 输出重做确认单（默认深色玻璃粗体数码、备选奶油翻页款）。
- 2026-12-18：用户回复“确认，用奶油翻页款”；按奶油翻页款实施。

## 4. 实现与验收结果（2026-12-18）

> 本节记录第五轮数字钟“奶油翻页款”改版的实际实现、验证证据与差异。源码改动仅 `src/starBankInterior.js`；测试改动仅 `test/starBankInteriorRevision.test.js`。未改时间逻辑（本地时间/随机时刻/每秒走时不变）、不走时规则、布局/走道/柜台/猫头鹰/摆钟/传送门钟/沙漏、星光规则/存档/语音/加号/GM；未新增外部字体/图片/音频，未新增灯或投影；HarmonyOS 真机未验收、`star-bank` 分支未合并。

### 4.1 实际实现（关键数值）

- **范围**：全部 **27 个数字钟**（2 壁挂 + 1 桌面 + 24 档案盒）全部由手工七段几何改为 **高清 CanvasTexture 奶油翻页卡**；旧 `DIGIT_ON/SEG7/segTime/segNumber` 与 `decodeDisplay/SEG_PATTERN`（测试）删除，旧暗屏 token `#262a36/#1a1e27/#171b23` 与旧数字色 `#ffe9b0` 在室内合批中计数为 0；**没有**翻页动画/扫描线/强闪，无外部字体/图片。
- **导出**：`FLIP_FONT='"Arial Rounded MT Bold","Avenir Next","Trebuchet MS","Segoe UI",Arial,sans-serif'`、`FLIP_CLOCKS='cream-flip'`、`FLIP_CLOCK_STYLE={style,font,ink:'#3a281b',card:'#f8eedb',cardTop:'#fff8ea',cardBottom:'#e8d7bb',seam:'#bca98a',brass:'#e1b768',case:0x4a3022}`、`FLIP_SPECS`：`wallHM 1.43×.58 / canvas 1024×416`、`wallHMS 1.78×.58 / canvas 1024×334`、`deskHM 1.0×.44 / canvas 640×282`、`box .92×.36 / canvas 384×150 / digitH .25`。
- **样式**：深胡桃底 `#2b1c13→#1b110b` + 奶油圆角数字卡（`#fff8ea→#f8eedb→#f2e5cf→#e8d7bb` 渐变、极浅横向翻页中缝 `#bca98a` 的 .20 暗线 + .42 亮线、深色卡槽分隔、轻微下半阴影/顶部高光）+ **深棕粗体数字 `#3a281b`**（700，`FLIP_FONT` 系统栈）+ **大号黄铜金冒号 `#f6d488`**（深棕描边 `rgba(28,17,10,.95)` + 高光，`rr=min(colonW*.34,ch*.12)`）+ 黄铜细框/深木壳；桌面钟为深木 mantel 壳 1.12 宽 + 黄铜细框/顶线/星；档案盒为加宽盒体 + 黄铜细框 + 深木壳 + 奶油翻页屏。
- **3 个 live 数字钟尺寸/位置**（`bankLayout.digitalClocks`）：`wallHM` 壁挂 `HH:MM` 中心 x=-1.03,y=4.32,z=-4.28，1.43×.58，canvas 1024×416；`wallHMS` 壁挂 `HH:MM:SS` 中心 x=.86,y=4.32,z=-4.28，1.78×.58，canvas 1024×334；`deskHM` 桌面 `HH:MM` x=-4.95,y=1.30,z=.40，1.0×.44，canvas 640×282。数码面板前移贴墙 `z=-4.28`（桌面 face z=.40），不遮拱门。
- **24 只档案盒数字钟**：盒体由 .92×.44 加宽为 **1.0×.50**；4 列中心 **±1.55/±.52**（列间隙 .03，中心竖棂后移）；翻页屏 **.92×.36**、canvas **384×150**、数字高约 **.25**，每盒一张静态 CanvasTexture 只绘制一次；4 层结构（顶 8 胶囊 + 24 盒）不变；`archiveClockTimes`（seed `0x51A7C0DE`）仍为 24 个全异/非顺序/避开加载时当前与下一分钟的固定随机 `HH:MM`，**静态不走**；8 只时间胶囊仍无编号（小星 + 三点沙漏纹章）。
- **10 只指针挂钟 / 台面物微调**：两侧小挂钟由 ±1.72 外移到 **±2.18**（r .15,y4.18；其余 8 只不变，共 10 只静态）；8 件台面物 x 改为 **hourglass -4.05、deskClock -3.42、scroll -2.82、tasks -1.50、books 1.50、quill 2.82、seal 3.42、starJar 4.05**（z=.10），顺序/交互/热区/标签不变；端头 `decor.pocketWatches=[[-6.04,.14],[6.04,.14]]`、`decor.miniHourglasses=[[-5.72,.16],[5.72,.16]]`。`bankHotspots` 与实测 DOM rects 不变：1280 owl `[585,312,110,102]`、tasks `[430,382,138,97]`、ach `[712,382,138,97]`；390 owl `[173,388,44,44]`、tasks `[127,410,45,44]`、ach `[219,410,45,44]`；0 重叠。
- **走时/元数据**：3 个 live 仍由 `opts.now || (()=>new Date())` 设备**本地时间**驱动，每秒更新（`clockStrings`），**只在文本变化时重绘该 CanvasTexture**；24 盒保持 `archiveClockTimes` 静态值；`prefers-reduced-motion` / `reducedMotion:true` 下数字钟仍走时（只停摆锤/传送门 bob/星漂移等）。文本同时写在 `group.userData.text`、`mesh.userData.text`、`room.userData.flipClocks` 与 `bankLayout.flipClocks`；两处 `flipClocks` 共 **27 项**（3 live + 24 box，均 `style:'cream-flip'`、`font`/`ink`/`card`/`digits`/`w`/`h`/`canvasW`/`canvasH`/`text` 等元数据）；`bank-flip-archive` 组 24 张静态屏，`bank-digital-wallHM/wallHMS/deskHM` 各 1 张 live 屏（`flip-face` 单 PlaneGeometry，不再是多段几何块）；`room.userData.flipClockStyle=FLIP_CLOCK_STYLE`；`update.clockText()`/`update.clockNow()` 保持可用；跨分钟/跨午夜/同秒重复 tick 均有测试。
- **Node fallback / 浏览器 CanvasTexture**：`flipCanvas` 浏览器用 `document.createElement('canvas')`（或 `opts.createCanvas`）；**无 `document` 时返回 null → `makeFlipTexture` 用 2×2 奶油色 DataTexture fallback**，构建不崩、文本/样式元数据仍可检查；浏览器用 `CanvasTexture`：`colorSpace=SRGB`、`minFilter=LinearMipmapLinearFilter`、`magFilter=LinearFilter`、`generateMipmaps=true`、`anisotropy=4`、材质 `toneMapped=false`、`renderOrder=4`。全部预建，每帧不新分配 geometry/material。
- **不变**：`bankLayout` 其它字段（`counter`/`owl`/`archive` 4 层、`portal` 钟与 14 星 bob、`pendulumClock`、`floor`、`cornerHourglasses`、`bankSpots` 等）与 `STORE_DAY_LIGHT`/`interiorHasLamp('bank')===false`/无吊灯无新灯不变；`FLIP_SPECS`/`FLIP_CLOCK_STYLE` 只用于三处数字钟，不影响指针钟/摆钟/传送门钟。

### 4.2 验证结果

| 项 | 结果 / 证据 |
| --- | --- |
| 自动化测试 | `npm test`：**512 项全部通过、36 个测试文件**（2026-12-18 实跑，Node 24.19.0）；`test/starBankInteriorRevision.test.js` **11/11**（数字钟断言重写：27 项 cream-flip 元数据/无七段残留/新尺寸与新坐标/3 live 文本与 `opts.now` 假时钟/跨分钟跨午夜/24 盒静态/`reduced-motion` 仍走/Node DataTexture fallback；并保留钟表大厅/柜台/摆钟/传送门钟/猫头鹰/热区/光照）。第五轮时测试数 512/36、无新增文件；第六轮后 516/36（`starBankInteriorRevision` 15）；2026-12-19 后 539/37，见 `REQ-20261218-star-bank-glass-clocks.md` §5.2。 |
| 构建 | `npm run build` 成功：`/tmp/star-v6-interior/build.log`（Vite 7.3.8，102 modules，1.25s，**1,669.25 kB**，gzip 647.02 kB）；`npm run build:site` 成功：`build-site.log`（1.24s，**1,447.24 kB**，gzip 479.30 kB + manifest/4 图标）；仓库最新 `dist/index.html` **1,669,249 B**、`play/index.html` **1,447,237 B**（22:28:23–25）。 |
| 截图/亮度 | `/tmp/star-v6-interior/`：`bank-1280x800-day/night.png`、`bank-390x844-day/night.png`、`store-1280x800-day.png`、`brightness-compare-1280.png`（store 176.8 / bank day **173.7** / night **173.8**，约 −1.8%）、`wall-flip-clocks-closeup-1280.png`、`wall-flip-clocks-wide-1280.png`、`wall-flip-clocks-night-1280.png`、`desk-flip-clock-closeup-1280.png`、`archive-flip-boxes-left-closeup-1280.png`、`archive-flip-boxes-right-closeup-1280.png`、`clock-wall-closeup-1280.png`、`counter-closeup-1280.png`、`owl-closeup-1280.png`、`interaction/` **28 张**（`final-{1280x800,390x844}-{day,night}-{owl-panel,tasks-panel,task-lock,task-cancel-confirm,wake,doze-again,achievement-panel}.png`）。 |
| 真实构建交互 | 5177 真实构建 4 套（1280×800 / 390×844 × day/night）`verify.mjs`：三热点（猫头鹰→任务页、任务摆台→任务弹窗、成就书→成就页）→任务锁定→取消确认→出门；三处热点/标签在 1280/390 下均正常、`errors=0`（`/tmp/star-v6-interior/http-5178.log`、`interaction/` 28 张）。 |
| HarmonyOS 真机 | **未做 / 待验收**（本轮无 HAP 构建、安装或真机记录）；`star-bank` 分支仍未合并。 |

### 4.3 与确认单/上一轮的差异与注意

- **样式落点**：确认单为“复古奶油翻页款——奶油数字卡、深棕粗体数字、清晰大金冒号、极浅翻页中缝、黄铜细框/深木壳”；实际采用深胡桃底 + 奶油圆角卡片渐变 + 深棕 `#3a281b` 700 数字 + 黄铜金 `#f6d488` 冒号（带深棕描边/高光）+ `#bca98a` 极浅中缝；未做翻页动画/扫描线/强闪。字体不落盘，仅系统字体栈 `FLIP_FONT`（无外部字体/图片）。
- **尺寸/坐标**：确认范围“约 1.4–1.45×.58 / 1.7–1.85×.58 / 桌面约 1.0×.44”；实际 **1.43×.58 / 1.78×.58 / 1.0×.44**；档案盒屏 **.92×.36**、盒体 **1.0×.50**、数字高 **.25**；为放大钟让位，两侧小挂钟 ±1.72→**±2.18**、台面物 x/端头怀表/小沙漏按 4.1 微调；四列中心/间隙不变，胶囊层不变。
- **实时/随机**：3 个 live 仍是设备本地时间（`opts.now` 可注入、每秒走，跨午夜/分联动），24 盒仍是固定种子静态；`reduced-motion` 仍走时；旧“每帧重绘全部数字段”改为**只在该屏文本变化时重绘其 CanvasTexture**。`archiveClockTimes` 仍会按模块加载分钟跳过当前/下一分钟（与第四轮一致）。
- **Node 测试环境**：无 `document`，不渲染 Canvas，只走奶油 DataTexture fallback 并保留完整文本/样式元数据；真实浏览器截图/哈希由 `/tmp/star-v6-interior/` 验收证据提供；`test/starBankInteriorRevision.test.js` 不依赖 Canvas。
- **旧口径作废**：第四轮的数字钟 1.06×.40 / 1.20×.40 / .70×.28、深底七段、±1.72 小挂钟、台面物 -4.25/-3.55/-2.90/2.90/3.55/4.25 等已被第五轮取代；`REQ-20261218-star-bank-clock-hall.md`、`archive-room`、`interior-v2`、`visual-revision`、`20261217` 中的旧数字钟/坐标/亮度描述保留为历史并已加第五轮指向；测试数当前仍 **512/36**。
- **未做/待验收**：HarmonyOS 真机；`star-bank` 未合并；本轮文档同步未重跑构建/截图/e2e（`npm test` 已实跑 512），核对的是 `/tmp/star-v6-interior/` 验收产物、构建日志与仓库最新 `dist/play` 时间戳/内容；5173 未由文档同步独立复验（真实构建用 5177/5178 静态服务）。以本文与当前源码为准。
