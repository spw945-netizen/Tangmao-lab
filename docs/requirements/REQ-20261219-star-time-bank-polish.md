# 需求：星光时间银行改名、家长后台与星光流水完善（第六轮）

> 提出日期：2026-12-18（深夜）至 2026-12-19
> 提出人：用户（多轮补充后最终确认）
> 需求状态：已确认（2026-12-19，“确认，开始实施”）
> 实施状态：Implemented（已实现，2026-12-19，`star-bank` 分支，未合并）；验收结果与实现事实见第 5 节
> 风险等级：L2（跨模块标准修订：改名、家长计时、配置编辑、流水、默认配置、图标、语音审计）
> 关联：`docs/01` §11、`docs/03` §10、`docs/04` §8、`docs/05`、`docs/06`、`docs/07`、`docs/08`、`docs/10`、`docs/11`、`REQ-20261217-star-bank.md`

## 1. 背景与范围

用户经过多轮确认，最终确定以下 10 组修改；确认前未改代码。全部改动只涉及星光时间银行（原名星光银行）及家长后台/语音，不改游戏核心数值规则、存档结构（仅新增可选流水字段/默认配置版本）。

## 2. 最终确认方案

### 2.1 整体更名：统一为“星光时间银行”

- 所有用户可见名称统一为「**星光时间银行**」：地图/门/区域/房间标题、面板标题与 aria、到达提示、任务/成就/兑换/流水文案、新手引导、家长后台入口与设置标题、GM 相关文案、错误信息、测试断言。
- **「星光」简称保留**（星光余额、星光值、星光任务、星光成就、星光流水、星光加时等）。
- 内部代码标识 `starBank`、`starBank:*` 动作、存档键、CSS 类、文件名不变。
- 文档同步更新名称；历史需求保留并注明原名/新名。

### 2.2 家长后台暂停倒计时

- 正确输入家长口令进入家长后台设置界面后，调用 `playLimit.hold('family')` 暂停倒计时/已玩时长累计；从家长后台打开的星光时间银行设置、GM、兑换弹窗期间保持暂停。
- 关闭/退出家长后台时 `release('family')` 恢复计时；若剩余为 0 则按既有规则进入休息页。
- 仅打开家长 PIN 验证页、首次设置密码（无口令）时不暂停；因设置变化被重置回 PIN 页时释放暂停。
- 不改计时公式、休息/截止/任务 hold 规则与存档。

### 2.3 任务编辑勾选框顶部对齐

- 任务池「编辑任务 / 新增任务」中，「启用这个任务」的**勾选框顶部**与左侧「星光值」**输入框顶部**对齐（不是与上方标签对齐）；桌面与 390 宽都对齐。

### 2.4 任务池保存与成就池保存相互独立

- 去掉两个保存入口的跨池未保存警告。保存任务只校验/应用任务池（沿用今日/次日 + 是否重置已完成两步确认）；保存成就只校验/应用成就池（立即生效）。
- 保存成功后**不关闭设置面板**，只刷新被保存那一边的草稿/脏状态；另一边草稿（含正在编辑的字段）原样保留，不被重载覆盖。
- 设置面板显示清晰的保存成功反馈；关闭时若仍有任一边未保存，照旧提示放弃确认。
- 「恢复默认配置」仍同时影响任务池与成就池，保留未保存提醒；不属于“独立保存”范围。
- 验收：两边都编辑 → 保存任务无成就警告且成就仍在 → 保存成就无任务警告 → 两边均生效。

### 2.5 ID 说明直白化

- 把“同 id 的已有进度、连续确认日期与完成次数会保留”等说明改成：
  - **继续编辑同一条星光成就，已有进度、连续确认日期与完成次数会保留；删掉重建就算新的一条，进度从 0 开始。**
- 成就配置页说明、成就编辑页说明、恢复默认确认等同类文案同步；不再向用户解释“ID/隐藏编号”。
- 任务相关的“删掉重建视为新任务”也使用直白说法。

### 2.6 星光时间银行房间交互

- 柜台左侧**沙漏下方增加「星光流水」界面按钮**；**点击沙漏本体也打开星光流水页**。新增沙漏热区 + 按钮，不新增 3D 摆件；1280 与 390 下不与现有按钮/标签重叠。
- 房间内星光流水页**只读**，不出现手动增减按钮。
- 猫头鹰管理员名牌改为**「星羽」**：
  - 名牌仅文字「星羽」，**无图标**；浅色底、深色字，位于猫头鹰头顶上方；
  - 名牌自身**无点击交互**（`pointer-events:none`，不是按钮、无焦点）；
  - **猫头鹰本体仍可点击**：点击只做短促的眨眼/轻微晃动（约 0.6–0.9 秒）和现有 owl 轻音效；**不打开任何界面**、不弹提示、不切换页面、不改状态；不再有“点击猫头鹰打开银行面板”的入口。
  - 外观/体型/位置、白天瞌睡/夜间清醒/自然眨眼/夜醒保持；`bankView` 不再出现「猫头鹰管理员」文字按钮。
- 现有今日任务、成就记录、出门入口保留；任务/成就/兑换/流水仍可从各自入口进入。

### 2.7 家长后台星光流水页：手动增减星光

- **银行内流水页只读**；**家长后台 → 星光时间银行设置 → 星光流水页**增加手动增减按钮与表单：
  - 两个按钮「手动增加星光」「手动减少星光」；家长后台已通过家长口令，不再二次验证密码。
  - 家长填写**数量**（1–100 整数）与**原因**（必填，1–100 字）；确认后立即更新余额并追加流水。
  - 新流水：标题为「手动增加星光」/「手动减少星光」；描述为家长填写的原因；来源 `manual`；带时间、变更后余额；现有流水照常显示。
  - 减少不能超过当前余额、不能为负；非法数量/空原因/异常不得修改余额或写流水。
  - 家长后台流水页与原银行只读流水页都正确显示新流水的标题+描述；银行只读页无操作按钮。
  - 数据：流水可选新增 `title` 字段（旧流水无该字段照常显示）；`source` 允许 `manual`；现有流水/存档校验兼容。新增核心函数 `manualAdjustStars`。

### 2.8 上限：手动增减 ≤100；可配置奖励 1–100

- 手动增减每次数量 **1–100**。
- 可配置的每日任务星光值、星光成就奖励值统一为 **1–100**：
  - 设置界面输入 `min=1 max=100`、校验、提示；`REWARD_MAX=100`。
  - `starBank.js` 核心校验（默认/保存/读取/校验）全部改 1–100；默认配置与当前配置均 ≤10，不受影响。
  - 如旧存档有 >100 历史奖励，按新规则不合法，需改回 1–100。

### 2.9 默认配置＝用户当前配置

将用户当前浏览器的星光 `config` 原样写入 `src/starBankDefaults.js`，`DEFAULTS_VERSION` 递增为 **2**，`fixedTaskIds: []`：

- 任务 7 项：`chore_dishes` 收拾碗筷+擦桌子(5)、`chore_laundry` 把脏衣服放进洗衣机(2)、`chore_sweep` 打扫卫生(5)、`read_cn` 绘本讲书(5)、`study_poem` 背一首唐诗(3)、`task_1` 画一幅画(5)、`task_2` 学习跳绳3分钟(5)。
- 成就 4 项：`challenge_pool_mt0xrd3b` 大持之以恒(streak 7 天, 3星, 10, 可重复)、`ach_1` 小持之以恒(streak 3 天, 3星, 5, 可重复)、`ach_2` 这次我请(single, 3星, 10)、`ach_3` 我是大厨(single, 2星, 5)。
- 保留名称/说明/奖励/顺序/启用/可重复/类型/ID；只影响新存档与今后恢复默认；当前已保存配置/进度不动。

### 2.10 星光成就图标：蝴蝶 → 小奖章

- 新增小奖章图标（圆形金质奖章 + 短绶带 + 星心，SVG 风格与现有 icons 一致），不使用外部素材。
- 所有代表“星光成就”的蝴蝶 `starwing` 图标替换为小奖章：银行面板星光成就页签、成就卡片/奖章位、看星光成就入口、成就空状态、成就奖励流水来源、家长后台成就配置页签。
- 与成就无关的星光蝶图形（主岛寻宝/祈福/海底收藏等）保留。

### 2.11 语音审计与修复

- 逐项审计所有 `say()`、自动朗读、`读给我听`/`再听一遍` 按钮、`message(...,voice)`、确认框朗读、海底/采蘑菇/海边/宠物/装扮/数学等；使用浏览器 `speechSynthesis` 探针。
- 已发现并修复：
  1. 上一轮 `room==='bank'` 静音守卫误伤在银行房间内打开的非星光页面（如设置）的“读给我听”；改为仅禁 `bank/starTasks/taskLock/starBank` 页面，星光页面仍静默。
  2. 声音关闭时玩具箱“再听一遍”和通用确认弹窗“再听一遍”不发声（未像其它朗读按钮启用声音）；统一为点击朗读时启用声音并刷新设置。
- 继续验证语音开关、`hush`、本地中文语音优先、不选网络语音、音乐压低恢复、延迟 voice 就绪、隐藏页不朗读；如发现其它实际故障一并修复并报告。
- 星光时间银行相关 TTS 仍保持关闭；其余音效/音乐不变。

## 3. 验收 / 证据

- 全量 `npm test`、`npm run build`、`npm run build:site`；浏览器实测所有修改；1280×800 / 390×844 截图；重启 5173。
- 文档同步：`docs/01/02/03/04/05/07/08/10/11`、旧 REQ 指引、本 REQ 实现结果。
- 未做：HarmonyOS 真机验收；未合并 `main`/`harmony-pad`。

## 4. 确认记录

- 2026-12-18：用户提出 9 项；Lead 输出理解确认单与多项默认，用户逐项修正：流水按钮放沙漏下并点沙漏也可开；猫头鹰改「星羽」；手动按钮只在家长后台流水页（银行只读）；手动/奖励上限 100；默认用当前配置。
- 2026-12-19：用户再修正：名牌仅放头顶、浅底深字、无交互；猫头鹰本体可点，仅眨眼/动一动不弹界面；ID 文案直接写“同一条星光成就；删掉重建就算新的一条、进度从 0 开始”；星光成就图标蝴蝶→小奖章。
- 2026-12-19：用户回复“确认，开始实施”。按本文件实施。

## 5. 实现与验收结果（2026-12-19）

> 本节记录本轮 10 组修改的实际实现、验证证据、差异与未做项。源码改动：`src/starBank.js`、`src/starBankDefaults.js`、`src/starBankSettings.js`、`src/starBankSettings.css`、`src/starBankView.js`、`src/starBankInterior.js`、`src/starBank.css`、`src/parents.js`、`src/main.js`、`src/world.js`、`src/home.js`、`src/icons.js`、`src/atlas.js`、`src/journey.js`、`src/game.js`、`src/onboarding.js`（仅更名/接线）；测试改动：`test/starBank.test.js`、`test/starBankSettings.test.js`、`test/starBankView.test.js`、`test/starBankInteriorRevision.test.js`、`test/starBankScene.test.js`、`test/starBankPolish.test.js`、`test/icons.test.js`、`test/game.test.js`、`test/journey.test.js`，新增 `test/parents.test.js`。未改游戏核心数值规则、存档结构（仅新增可选流水 `title` 与允许 `source:'manual'`、默认配置版本 2）、外部地形/建筑、音效/音乐；HarmonyOS 真机未验收；`star-bank` 未合并 `main`。

### 5.1 实际实现（关键事实）

- **统一更名**：所有用户可见名称统一为「**星光时间银行**」（`places`/地图 pin/门/区域按钮/到站提示/面板标题与 aria/任务与成就/兑换/流水/引导/家长后台入口/错误/测试断言等）；简单简称「星光」保留；内部 `starBank`、`starBank:*` 动作、`paw.*` 键、CSS 类、文件名不变。文档同步替换；旧名称仅在 §1「原名」说明中保留 1 处；无重复“时间”字样。
- **默认配置＝用户当前配置**：`src/starBankDefaults.js` 深冻结默认改为 **7 任务 + 4 成就**、`DEFAULTS_VERSION=2`、`fixedTaskIds:[]`；只在新建存档与恢复默认时使用，已保存配置/进度不动。7 任务：`chore_dishes` 5、`chore_laundry` 2、`chore_sweep` 5、`read_cn` 5、`study_poem` 3、`task_1` 5、`task_2` 5（名称/说明/顺序原样）；4 成就：`challenge_pool_mt0xrd3b` 大持之以恒（streak 7 天，3 星，10，可重复）、`ach_1` 小持之以恒（streak 3 天，3 星，5，可重复）、`ach_2` 这次我请（single，3 星，10）、`ach_3` 我是大厨（single，2 星，5）。`test/starBank.test.js` 逐项断言 ID/名称/说明/奖励/顺序/启用/可重复/类型/目标。
- **奖励上限 1–100 / 手动上限 1–100**：`REWARD_MIN=1`、`REWARD_MAX=100`、`MANUAL_ADJUST_MIN=1`、`MANUAL_ADJUST_MAX=100`、`MANUAL_REASON_MIN=1`、`MANUAL_REASON_MAX=100`、`MANUAL_TITLES`、`LEDGER_TITLE_MAX=40`；核心校验/表单 `min=1 max=100`/草稿/预检/默认/保存/读取全部按 1–100；0/101 被拒。旧存档 >100 历史奖励按新规则不合法，需改回 1–100。
- **家长后台暂停倒计时**：`parents.js` 导出 `createFamilyTimerHold(control)`（`pause/resume/holding`，幂等；无 hold/release stub 安全）；`familyPanel` 仅在**正确输入家长 PIN → render('edit')** 后 `timerHold.pause()`→`playLimit.hold('family')`；`close()`（X/取消/保存后关闭/Esc）与 `reset()`（含 GM 重置回首次设置页）`resume()`→`release('family')`；PIN 验证页/首次设置页（无口令）不暂停；设置/GM/兑换弹窗叠在编辑态期间保持暂停；退出/重置后恢复计时（若耗尽按既有规则进休息页）。不改计时公式/其它 hold。
- **任务编辑对齐**：任务池编辑/新增中「启用这个任务」勾选框顶部与左侧「星光值」输入框顶部对齐（CSS `.sb-task-grid`/`.sb-enable-cell` padding 抵消标签行高，字段顺序未变）；实测 1280×800 差 **−0.02px**、390×844 差 **+0.02px**，390 无横向溢出。
- **任务池/成就池独立保存**：去掉跨池未保存警告；`afterTaskSaved(text)`/`afterAchievementsSaved(text)` 只 `commit()`+刷新被保存侧 `refreshTaskDraft`/`refreshAchDraft`+清该侧 dirty+`showSuccess`（`.sb-success`，`role=status`，可见并聚焦）+`render()`，**不关闭面板、不切页签**，另一侧草稿/正在编辑字段原样保留；关闭时若有任一边未保存仍提示放弃确认；`恢复默认配置` 仍同时影响两池、成功后关闭（`finishClose('restored')`）；成功提示文案：任务「任务配置已保存，今天未完成的任务已更新」/成就「成就配置已保存，立即生效」。
- **ID 说明直白化**：成就配置页/编辑说明/删除确认/恢复默认警告改为“**继续编辑同一条星光成就，已有进度、连续确认日期与完成次数会保留；删掉重建就算新的一条，进度从 0 开始**”；任务删除确认使用“删掉后重新新增，就算名字一样，也算一条新任务”；源码/测试无“同 id”技术文案（`test/starBankSettings.test.js` 断言）。
- **房间入口/沙漏/星光流水按钮**：`bankView()` 增加 `starBank:ledger` 的可见「星光流水」按钮（沙漏下方，`aria-label="打开星光流水"`）与透明沙漏热区（`aria-label="点击沙漏查看星光流水"`）；点击任一 → `show('starBank','ledger')`；**银行内流水只读**、无手动按钮。**2026-12-19 后续尺寸跟进**：按钮改用与「宝石柜」相同的 `.at-home .furniture span` 胶囊（`class="furniture ledger-btn"`，1280 `100×27.2` / 390 `85.1×23.5`），见 `REQ-20261219-star-bank-button-size.md`。`bankHotspots`：`owl {x:0,y:1.9,z:-.42,w:1.6,h:1.48}`、`tasks {x:-2.05,y:1.066,z:.10,w:2.0,h:1.4}`、`achievements {x:2.05,y:1.066,z:.10,w:2.0,h:1.4}`、`hourglass {x:-4.12,y:1.78,z:.10,w:1.0,h:1.25}`、`ledger {x:-3.93,y:.117,z:.10,w:1.6,h:.66}`；动作顺序 `starBank:owl → tasks → achievements → ledger（按钮）→ ledger（沙漏）→ outside`；实测 DOM 1280：owl `[585,312,110,102]`、tasks `[430,382,138,97]`、ach `[712,382,138,97]`、ledger 热区 `[314,456,110,48]`、hourglass `[321,349,69,86]`；390：owl `[173,388,44,44]`、tasks `[127,410,45,44]`、ach `[219,410,45,44]`、ledger 热区 `[60,462,94,44]`、hourglass `[81,391,44,44]`；0 重叠、390 ≥44px、名牌无交互/无焦点。**注：按钮尺寸已按 2026-12-19 跟进需求改为宝石柜同款胶囊，桌面/手机热区数字以新 REQ 为准。**
- **「星羽」名牌 + 轻互动**：猫头鹰头顶上方纯文字名牌「星羽」：`.owl-nameplate` 是普通 `div`，**无图标、无 `button`/`data-act`/`tabindex`、`pointer-events:none`、`aria-hidden="true"`**；浅底 `#fff8daee`、深字 `#633720`、白边圆角。旧「猫头鹰管理员」文字按钮删除；猫头鹰本体仍是 `starBank:owl` 透明热区（`aria-label="摸摸星羽"`），点击 `main.js` 只调用 `world.nudgeOwl()` + `play('owl')`，**不再 `show('starBank','tasks')`**。`buildOwl` 新增 `nudge()`/`state.nudgeStart`：约 **0.75s** 轻眨眼 + 轻跳（hop .085）+ 轻晃（sway .13）/轻 roll .055 + 轻微 wing flap；可重复；**不改 awake/wake 状态、不开面板、不弹提示、不改存档**；`tick.nudgeOwl` → `home.nudgeOwl` → `world.nudgeOwl` 接线；`reducedMotion` 下动作幅度 `.45`（眨眼仍执行）。白天瞌睡/夜间清醒/自然眨眼/`wake()`/Zzz 保留；室内 `.80`/星徽/翼羽等不变。
- **家长后台手动增减星光（仅流水页）**：`starBank.js` 新增 `manualAdjustStars(sb,{direction:'add'|'reduce',amount,reason,date,now?})`：数量 1–100 整数、原因 trim 后 1–100 字、减少不能超过余额、状态/日期/时间戳校验；成功 `balance ± amount`、追加 `type:'earn'|'spend'`、`source:'manual'`、`amount` 有符号、`refId:null`、`title:'手动增加星光'|'手动减少星光'`、`note=原因`；失败 `{ok:false,error}` 不改余额/不写流水/不递增 `ledgerSeq`。`starBankSettings.js` 导出 `validateManualForm`/`applyManualAdjust`，`LEDGER_SOURCE_LABELS` 增 `manual:'手动调整'`；仅家长后台流水页渲染两个按钮 + 页内表单（无二次 PIN）；成功后 `commit()`+成功提示「已手动增加/减少 N 颗星光，并记入星光流水。」+留在流水页+置顶；失败 `role=alert`、表单保留；银行只读页 `manualBtns=0`、不渲染表单。`starBankView` 流水行支持 `title` + 原因描述 + 来源「手动调整」+ 时间 + 变更后余额；旧流水无 `title` 继续按 `note`/来源显示；`validateStarBank` 允许 `source:'manual'` 与可选 `title`（≤40 字）。
- **小奖章 `medal`**：`icons.js` 新增 `artwork.medal`（圆形金质奖章 + 对称短双绶带 + 星心 + 高光，`brass/gold/sunshine/jade` 渐变，本地内联 SVG，无外链）；`artwork` 共 **103** 键；`starBankView` 成就页签/「看星光成就」/成就卡/成就空态/成就奖励流水、`starBankSettings` 成就配置页签、成就空态均改用 `medal`；与成就无关的 `starwing`（主岛寻宝/祈福/任务空态/流水空态/兑换提示等）保留；`test/icons.test.js` 断言 `medal` 注册/本地渐变/双绶带/星心并保留 `starwing`/`bank`/`owl`。
- **语音审计修复（两处已确认）**：① `main.js` `case 'say'` 静默守卫去掉 `room==='bank'`，改为仅 `['bank','starTasks','taskLock','starBank'].includes(page)` 时 `break`；银行房间内打开设置等非星光页面可正常「读给我听」，星光页面/提示仍全静默。② 声音关闭时玩具箱「再听一遍」（`toyAction('toyVoice')`）与通用确认框 `askFirst` 的「再听一遍」不再静默：前者先 `if(!s.sound){s.sound=true;configureAudio(s);commit()}` 再 `say(toyRead)`；后者 `main.js` 在 `askBox` 捕获阶段监听 `[data-act="listenAsk"]`，同样先启用声音再让 `confirm.js` 的 `say(line)` 朗读。`confirm.js` 未改，`{speak:false}` 仍不渲染「再听一遍」/不朗读。星光时间银行相关 TTS 仍全静默；其它自动朗读/按钮/音乐压低/本地中文语音/隐藏页静默保留。逐项审计的最终清单与探针结论见 5.2（Lead 语音探针）。
- **兼容/不变**：`title` 是可选字段，旧流水/旧存档无它照常合法；`source` 新增 `manual` 不改已有 task/achievement/redeem/gm 记录；默认只影响新建存档/恢复默认，旧存档 `config` 与进度保持原样；`config.version`/`daily`/成就/兑换/GM/清时长/定时公式均未变；JS 内部标识与 CSS 类未改。

### 5.2 验证结果

| 项 | 结果 / 证据 |
| --- | --- |
| 自动化测试 | `npm test`：**539 项全部通过、37 个测试文件**（2026-12-19 实跑，Node 24.19.0）。`starBank.test.js` **48**（默认 7+4/DEFAULTS_VERSION=2、奖励 1–100、`manualAdjustStars`/`title`/旧流水兼容等）、`starBankSettings.test.js` **30**（手动表单/应用、独立保存、对齐/文案/更名/源码约束）、`starBankView.test.js` **18**（手动流水只读、更名、`medal`、无障碍）、`starBankInteriorRevision.test.js` **16**（星羽/nudge/ledger/五热区/DOM）、`starBankScene` 10、`starBankPolish` 7（含语音审计修复）、`starBankHud` 2、`starBankSettings` 30、`parents.test.js` **4**（新增）、`icons.test.js` **3**（含 `medal`）、`game.test.js` 67、`journey.test.js` 122、`playLimit.test.js` 28、`indoorWalk.test.js` 12（5 顶层）。较上轮 516：+20（`starBank` +4、`starBankSettings` +6、`starBankView` +4、`starBankInteriorRevision` +1、`icons` +1、`parents` +4）；文件 36→37。 |
| 构建 | `npm run build` 成功：`/tmp/star-v8-interior/build.log`（Vite 7.3.8，102 modules，1.85s，`dist/index.html` **1,684.59 kB**，gzip 651.44 kB）；`npm run build:site` 成功：`build-site.log`（1.86s，`play/index.html` **1,462.57 kB**，gzip 483.93 kB）；仓库最新 `dist/index.html` **1,684,586 B**、`play/index.html` **1,462,574 B**（07:22:17–19）。 |
| 家长后台/设置 e2e | `/tmp/star-v8-settings/README.md` + `pause-e2e-log.txt`/`e2e-log.txt`/`harness-e2e-log.txt`/`onboarding-v8-log.txt`：PIN 验证页 2.6s 已玩 +2002ms；正确 PIN 进入编辑态 3.2s +0ms、倒计时隐藏；设置/GM 弹窗期间 0ms；关闭家长后台 2.6s +3002ms；GM 重置回首次设置页 2.6s +3003ms、setup 页 1.8s +2003ms；`ALL HOLD CHECKS OK: True`、page errors=[]。任务编辑对齐 1280 `-0.02px`/390 `+0.02px`、390 无横向溢出。独立保存：保存任务无成就警告/不关面板/成功提示/成就编辑器保留；保存成就无任务警告/不关/任务草稿保留；关闭仍有未保存确认；恢复默认仍影响两池并关闭。手动增加 10（余额 0→10 / 49→59）、减少 5（10→5 / 59→54）、空/0/101/-3/空原因/余额不足均错误且余额/流水/ledgerSeq 不变；旧流水正常；`validateStarBank` 通过；390 无溢出。截图 `/tmp/star-v8-settings/01..42*.png`。 |
| 房间/交互/语音 e2e | `/tmp/star-v8-interior/`（`verify8.mjs` 5179/`http-5180.log`、`log-final-*.txt`）：1280×800 / 390×844 × day/night 四套全流程 `errors=[]`；动作顺序 `owl,tasks,achievements,ledger,ledger,outside`；`星羽` nameplate `hasButton:false`/`pointerEvents:none`/`icons:0`/`ariaHidden:true`；ledger 按钮与 hourglass 两个入口打开 `section='ledger'`，`manualBtns=0`、`htmlHasOld:false`；`afterOwl.panel=false/bank=true/page='home'`、`afterNudge.panel=false`、`afterRapid.panel=false`；owl `[585,312,110,102]`/390 `[173,388,44,44]` 等 DOM 与 0 重叠；`afterOwl` 轻互动后无面板/无状态变化。截图 `bank-1280x800-day/night.png`、`bank-390x844-day/night.png`、`final-*`、`xiyu-*`、`ledger-*`、`xiyu-ledger-mobile-390.png`、`xiyu-nameplate-closeup-1280.png`。`/tmp/task30-snap/` 有任务/成就/流水 1280/390 截图。 |
| 语音审计证据 | **Lead 语音探针（2026-12-19，真实 5173 源码页，1280×800，Chrome headless，`speechSynthesis` spy 只记录文本不发声）**：小岛进入 `message` 语音、地图自动朗读、设置页「读给我听」、商店自动朗读均正常；**从银行房间内打开设置**后「读给我听」读到「这里可以选择题目难度，打开或关闭声音。」（修复①回归）；声音关闭时 `askFirst` 确认打开 0 次朗读，点「再听一遍」读出「要开始答题吗？」并开启声音（修复②）；声音关闭时玩具箱打开 0 次朗读，点「再听一遍」读出「选一个玩具，陪伙伴玩一玩吧！」并开启声音（修复②）；银行房间进入/点星羽/流水/任务/成就 0 次朗读；page errors `[]`。日志 `/tmp/voice-audit/audit-log.txt`。`test/starBankPolish.test.js` 断言 `main.js` 不含 `room==='bank'` 守卫、含 `toyVoice`/`askBox listenAsk` 先启用声音。其余入口仍由既有 `test/sound.test.js` 与静态审计覆盖。 |
| HarmonyOS 真机 | **未做 / 待验收**（无 HAP 构建、安装或真机记录）；`star-bank` 分支未合并。 |

### 5.3 差异、边界与未做项

- **名称**：文档全部用户可见名称为「星光时间银行」；旧名在本文 §1 作为“原名”保留一处，其它文档为 0 处（历史 REQ 已统一改名并加本轮指引）；内部标识/键/类名不动，避免破坏存档与动作。
- **默认与上限**：`DEFAULTS_VERSION` 由 1→**2**；默认由 18 任务/7 成就改为 **7 任务/4 成就**、`fixedTaskIds=[]`；奖励与手动数量统一 **1–100**（旧 1–9999 作废）；旧存档含 >100 历史奖励不合法，需改回 1–100；默认只影响新建与恢复默认，已保存配置/进度不迁移。
- **独立保存 vs 恢复默认**：保存任务/成就只影响各自池、不关面板、不清另一侧草稿；`恢复默认配置` 是唯一同时影响两池并关闭的入口（仍保留未保存提醒）；关闭若任一边 dirty 仍有放弃确认。
- **银行内流水只读**：手动增减只在家长后台 → 星光时间银行设置 → 星光流水页；银行房间仅通过沙漏下「星光流水」按钮/沙漏热区查看，无手动按钮；不再次验证 PIN（家长后台已验）。
- **猫头鹰**：名牌「星羽」不是按钮、无图标、无焦点；点击本体只轻互动 .75s，不打开银行面板（旧入口移除）；`read` 欢迎语改为“摸一摸星羽…”；`wakeOwl` 保留但点击路径改走 `nudgeOwl`。
- **语音**：仅改静默范围与静音时「再听一遍」启用声音两处；`askFirst` 的 `{speak:false}` 静默不变；星光相关 TTS 仍全静默；其它自动朗读/按钮/音乐压低/本地中文语音/隐藏页静默未改。Lead 已用 `speechSynthesis` spy 在真实 5173 源码页实测小岛进入 `message`、地图自动朗读、设置页「读给我听」（含银行房间内打开）、商店自动朗读、静音时 `askFirst`「再听一遍」与玩具箱「再听一遍」，结果见 5.2 与 `docs/07`；其余入口由 `test/sound.test.js` 与静态审计覆盖。
- **参考流程**：本轮沿袭 `docs/11` §6 第 8 条“美术视觉修改先出静态参考图（PNG/图片，无交互），不要 HTML 原型；用户认可后再实装”；上一轮星光时间银行深墨绿玻璃数字钟即按此流程；本轮无新增运行素材/外链。
- **未做/待验收**：HarmonyOS 真机；`star-bank` 未合并 `main`/`harmony-pad`。文档同步阶段核对的是 `/tmp/star-v8-settings/`、`/tmp/star-v8-interior/`、`/tmp/task30-snap/` 产物与日志；Lead 最终复跑 `npm test` **539/539**、`npm run build`/`build:site` 成功（2026-12-19 07:30，日志 `/tmp/star-v8-final/`），并在重启后的 5173 开发服务上完成语音探针（`/tmp/voice-audit/audit-log.txt`）。以本文与当前源码为准。

### 5.4 2026-12-19 后续：按钮尺寸与「宝石柜」对齐

- 追加需求与实施见 `REQ-20261219-star-bank-button-size.md`：星光流水从 110×48 / 81×44 的大药丸改为与「宝石柜」相同的 `.furniture span` 胶囊；今日任务/成就记录去掉手机 10px/17.9px 专属缩小，与宝石柜同为 12px/23.5 高（1280 高 27.2）。手机 ledger 热区 4.2u（`[60,462,94,44]`）、hourglass 上移 -.30u（`[81,391,44,44]`），其余几何/动作/功能不变。
- 复测：`npm test` 539/539、37 files；`build`/`build:site` 成功；1280/390 DOM 与点击 e2e 通过（`/tmp/star-v9-buttons/`）。

### 5.5 2026-12-19 后续：全语音静默修复与三按钮顶端对齐

- 追加需求与实施见 `REQ-20261219-voice-fix-and-button-top-align.md`：真实 Chrome 语音由同 tick cancel→speak 卡死问题修复（120ms 冷却 + token + paused 时 `resume()` + 语音等待 3000ms）；三颗按钮在保持宝石柜同款胶囊/高度的前提下顶端对齐（1280 y≈472.4，390 y≈437.1；390 星光流水左移并允许与沙漏热区同动作重叠）。
- 当前全量测试：**539/539、37 个测试文件**；`build`/`build:site` 成功；视觉/点击复测通过。
