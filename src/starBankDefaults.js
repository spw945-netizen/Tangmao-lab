// 星光时间银行默认方案（数据模块，便于将来整体替换）。
//
// 来源：用户当前浏览器里的星光配置（2026-12-19 确认；快照 /tmp/current-star-bank-pools.json）。
// 即此前星光花园默认池演化后的「7 个任务 + 4 个成就」；只在新建存档与「恢复默认」时使用，
// 已保存的 config / 进度不受影响。运行时不需要联网或读取外部文件。
//
// 约定（见 docs/requirements/REQ-20261219-star-time-bank-polish.md 2.9）：
//   - 任务、成就的 id / 名称 / 说明 / 奖励 / 顺序 / 启用 / 可重复 / 类型 / 目标 / 星级原样保留；
//   - fixedTaskIds 固定为空：每天从启用的 7 个任务里随机补齐 3 个；
//   - 连续天数成就为手动确认（type:'streak'），由家长每天确认一次；
//   - 默认方案不进入任何运行时会变的配置；starBank.js 会深拷贝这里的值。
// 之后若要替换默认方案：修改本文件的 DEFAULTS_VERSION（递增）与下面的三个数组即可。
//
// 版本：2（2026-12-19，用户当前 7 任务 + 4 成就；v1 为原星光花园默认 18 任务 + 7 成就）。

export const DEFAULTS_VERSION = 2

// 字段顺序沿用用户当前配置：{id,name,desc,reward,enabled,order}。
const tasks = [
  {"id":"chore_dishes","name":"收拾碗筷+擦桌子","desc":"吃完饭把碗筷收进厨房，再用抹布把餐桌擦干净。","reward":5,"enabled":true,"order":0},
  {"id":"chore_laundry","name":"把脏衣服放进洗衣机","desc":"把换下来的脏衣服放进洗衣机或脏衣篮，请家长帮忙开机。","reward":2,"enabled":true,"order":1},
  {"id":"chore_sweep","name":"打扫卫生","desc":"把地面扫干净，给垃圾桶套垃圾袋，把垃圾倒进垃圾桶，擦桌子，擦柜子，打扫灰尘等等。","reward":5,"enabled":true,"order":2},
  {"id":"read_cn","name":"绘本讲书","desc":"找一本绘本，把绘本里面的故事讲给家人或者朋友听。","reward":5,"enabled":true,"order":3},
  {"id":"study_poem","name":"背一首唐诗","desc":"选一首唐诗，读熟后背给家人听。","reward":3,"enabled":true,"order":4},
  {"id":"task_1","name":"画一幅画","desc":"用喜欢的画笔画一幅画，画什么样的都可以","reward":5,"enabled":true,"order":5},
  {"id":"task_2","name":"学习跳绳3分钟","desc":"学习单手拿跳绳一边甩绳一边跳、尝试双腿夹着纸巾无绳原地跳、尝试连跳等等","reward":5,"enabled":true,"order":6}
]

// 字段顺序沿用用户当前配置：{id,name,desc,stars,target,reward,repeatable,enabled,order,type}。
const achievements = [
  {"id":"challenge_pool_mt0xrd3b","name":"大持之以恒","desc":"由家长每天手动确认一次，连续 7 天，每天都要完成当天的3个日常任务；中间漏掉一天，下次从第 1 天重新开始。可重复达成。","stars":3,"target":7,"reward":10,"repeatable":true,"enabled":true,"order":0,"type":"streak"},
  {"id":"ach_1","name":"小持之以恒","desc":"由家长每天手动确认一次，连续 3 天，每天都要完成当天的3个日常任务，中间漏掉一天，下次从第 1 天重新开始。可重复达成。","stars":3,"target":3,"reward":5,"repeatable":true,"enabled":true,"order":1,"type":"streak"},
  {"id":"ach_2","name":"这次我请","desc":"用自己的零花钱请家长吃一顿饭，无论吃了多少钱，都要自己去找服务员或者店老板买单结账。","stars":3,"target":1,"reward":10,"repeatable":false,"enabled":true,"order":2,"type":"single"},
  {"id":"ach_3","name":"我是大厨","desc":"参与家里的做饭烹饪，完成洗菜、切菜、炒菜任意环节均可，包包子、包饺子也行。自己做的就是香～","stars":2,"target":1,"reward":5,"repeatable":false,"enabled":true,"order":3,"type":"single"}
]

function deepFreeze(value) {
  if (value && typeof value === 'object') {
    for (const key of Object.keys(value)) deepFreeze(value[key])
    Object.freeze(value)
  }
  return value
}

// 单一默认方案入口：{ version, tasks, fixedTaskIds, achievements }。
// starBank.js 读取后复制，不会让运行时修改污染这里。
export const STAR_BANK_DEFAULTS = deepFreeze({
  version: DEFAULTS_VERSION,
  tasks,
  fixedTaskIds: [],
  achievements
})
