// 体验模式：构造一份"满级满金币、全内容解锁"的合法存档。
// 仅用于本地体验全部功能，正常游玩请勿带 demo 参数访问。
import {newGame, validate, animals, gear, names, today} from './game.js'
import {linkLevels} from './link.js'
import {mushroomLevels} from './mushroom.js'

const week = 7 * 24 * 60 * 60 * 1000

export function makeDemoSave(now = Date.now()) {
  const s = newGame()
  // 等级与财富：满级 30、金币上限
  s.coins = 9999999
  s.xp = 3000
  s.xpDay = {date: today(), count: 0}
  s.group = 'p' // 小学段：年级题库
  s.difficulties = {k: '100', p: 'g1a'} // 各学段分别保存难度，默认展示一年级上册
  s.level = '100' // 出题数字范围与年级难度一致
  // 海洋与探险全解锁
  s.ownsShip = true
  s.reefStars = 7
  // 全部伙伴：满亲密度、满饱食、满心情，并穿上不同装饰
  const ids = Object.keys(animals)
  const outfits = {dog: 'scarf', cat: 'bow', bunny: 'bee', fox: 'flower', parrot: 'cape', penguin: 'none'}
  s.friends = Object.fromEntries(ids.map(id => [id, {
    name: animals[id].name,
    affection: 999,
    fullness: 100,
    moodUntil: now + week,
    outfit: outfits[id],
    fed: 99,
    played: 99
  }]))
  s.active = 'dog'
  s.residents = ids.slice(0, 5) // 小屋最多 5 位
  // 背包：所有已知物品备足（食材、材料、珍宝、玩具、装饰）
  s.bag = Object.fromEntries(Object.keys(names).map(k => [k, 99]))
  // 关卡进度全通
  s.pool = {cleared: linkLevels.length, board: null}
  s.mushroom = {level: mushroomLevels.length, tickets: 9999, invitation: true}
  // 每日计数与答题记录保持初始，满足存档交叉校验
  return validate(s)
}
