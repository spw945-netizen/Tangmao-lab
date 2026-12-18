import {key as saveKey} from './game.js'

// 本机全部由游戏写入的浏览器存储：游戏进度、家长设置（密码/每日上限）、当日游玩时长。
export const cacheKeys=[saveKey,'paw.public.family.v1','paw.public.minutes.v1']

// 清除本机存档缓存；只移除本游戏写入的键，不触碰同域其他数据。
export function clearCache(storage=globalThis.localStorage){
  if(!storage)return false
  let ok=true
  for(const name of cacheKeys){
    try{storage.removeItem(name)}catch{ok=false}
  }
  return ok
}
