// Family debug switch: while on, the game runs on an isolated sandbox copy of
// the save with a max-level child and a full wallet, and the play clock stops
// counting altogether. The real save stays under its own key the whole time, so
// switching off brings everything back exactly as it was — including today's
// remaining play time, which the sandbox never spent.
import {xpThresholds} from './game.js'

export const debugCoins=10000
export const debugXp=xpThresholds.at(-1)
export const debugSaveKey='paw-island.community.debug.v1'
export const debugFlagKey='paw.public.debug.v1'

export function debugEnabled(storage=globalThis.localStorage){
  try{return storage?.getItem(debugFlagKey)==='1'}catch{return false}
}

export function markDebug(on,storage=globalThis.localStorage){
  try{
    if(on)storage.setItem(debugFlagKey,'1')
    else storage.removeItem(debugFlagKey)
    return true
  }catch{return false}
}

// A detached deep copy: whatever the sandbox does to the level, the wallet or
// the bag leaves the real save alone.
export function debugSnapshot(real){
  const copy=JSON.parse(JSON.stringify(real))
  copy.xp=debugXp
  copy.coins=debugCoins
  return copy
}

export function saveKeyFor(debug,key){return debug?debugSaveKey:key}
