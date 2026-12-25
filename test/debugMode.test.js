import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {newGame,validate,playerRank,xpThresholds,key} from '../src/game.js'
import {
  debugCoins,debugXp,debugSaveKey,debugFlagKey,
  debugEnabled,markDebug,debugSnapshot,saveKeyFor
} from '../src/debugMode.js'
import {createPlayLimit} from '../src/playLimit.js'
import {replaceProgress} from '../src/progress.js'
import {clockLabel,playClockStage} from '../src/playClockRules.js'

const min=60000,pin='067523'
const source=name=>readFileSync(new URL('../src/'+name,import.meta.url),'utf8')

function memory(){
  const db=new Map()
  return {db,storage:{
    getItem:k=>db.get(k)??null,
    setItem:(k,v)=>db.set(k,v),
    removeItem:k=>db.delete(k)
  }}
}
const broken={
  getItem(){throw new Error('blocked')},
  setItem(){throw new Error('blocked')},
  removeItem(){throw new Error('blocked')}
}

test('debug mode targets max level and 10000 coins within the normal save limits',()=>{
  assert.equal(debugCoins,10000)
  assert.equal(debugXp,xpThresholds.at(-1))
  const rank=playerRank({xp:debugXp})
  assert.equal(rank.level,xpThresholds.length)
  assert.equal(rank.level,30)
  assert.equal(rank.next,null)
  assert.equal(rank.progress,1)
  assert.equal(rank.remaining,0)
  // validate() rejects out-of-range fields by failing the whole save, so the
  // snapshot has to land inside the same bounds a normal game respects.
  assert.equal(validate(debugSnapshot(newGame())).coins,debugCoins)
})

test('the debug snapshot is a detached copy and never edits the real save',()=>{
  const real=validate(newGame())
  real.xp=120
  real.coins=37
  real.bag.corn=4
  const before=structuredClone(real)
  const snap=debugSnapshot(real)
  assert.notEqual(snap,real)
  assert.equal(snap.xp,debugXp)
  assert.equal(snap.coins,debugCoins)
  assert.deepEqual(real,before)
  assert.notEqual(snap.bag,real.bag)
  snap.bag.corn=9
  snap.coins=0
  assert.equal(real.bag.corn,4)
  assert.equal(real.coins,37)
  assert.equal(playerRank(validate(snap)).level,30)
})

test('the debug flag is remembered in local storage and fails closed',()=>{
  const {db,storage}=memory()
  assert.equal(debugEnabled(storage),false)
  assert.equal(markDebug(true,storage),true)
  assert.equal(storage.getItem(debugFlagKey),'1')
  assert.equal(debugEnabled(storage),true)
  assert.equal(markDebug(false,storage),true)
  assert.equal(storage.getItem(debugFlagKey),null)
  assert.equal(debugEnabled(broken),false)
  assert.equal(markDebug(true,broken),false)
  db.set(debugFlagKey,'yes')
  assert.equal(debugEnabled(storage),false,'only the exact 1 flag counts as on')
})

test('saves route to a separate debug key and switching off restores the real save',()=>{
  const {storage}=memory()
  assert.equal(saveKeyFor(false,key),key)
  assert.equal(saveKeyFor(true,key),debugSaveKey)
  assert.notEqual(debugSaveKey,key)
  const real=validate(newGame())
  real.xp=120
  real.coins=37
  storage.setItem(key,JSON.stringify(real))
  const before=storage.getItem(key)
  assert.equal(markDebug(true,storage),true)
  const sandbox=debugSnapshot(real)
  sandbox.coins-=250
  storage.setItem(saveKeyFor(true,key),JSON.stringify(sandbox))
  assert.equal(storage.getItem(key),before,'the real save never sees sandbox spending')
  assert.equal(markDebug(false,storage),true)
  storage.removeItem(debugSaveKey)
  const restored=validate(JSON.parse(storage.getItem(key)))
  assert.equal(restored.xp,120)
  assert.equal(restored.coins,37)
})

test('importing a progress file while debugging never touches the real save',async()=>{
  const {storage}=memory()
  const real=validate(newGame())
  real.xp=120
  real.coins=37
  storage.setItem(key,JSON.stringify(real))
  const before=storage.getItem(key)
  const imported=validate(newGame())
  imported.xp=debugXp
  imported.coins=debugCoins
  let debug=true
  const state={storageOk:true,hasPin:false,locked:false}
  const result=await replaceProgress({
    next:imported,currentProfile:real.profile,
    control:{snapshot:()=>({...state})},
    authorize:async()=>({ok:true}),
    active:()=>true,
    storage,
    saveKey:()=>saveKeyFor(debug,key)
  })
  assert.equal(result.ok,true)
  assert.equal(storage.getItem(key),before,'the real save stays byte-identical')
  const sandbox=JSON.parse(storage.getItem(debugSaveKey))
  assert.equal(sandbox.coins,debugCoins,'the imported progress lands in the sandbox instead')
  assert.equal(sandbox.xp,debugXp)
  // Switching debugging off drops the sandbox; the untouched real save comes back.
  debug=false
  storage.removeItem(debugSaveKey)
  assert.equal(storage.getItem(key),before)
  assert.equal(validate(JSON.parse(storage.getItem(key))).coins,37)
})

test('debug play time never locks and never spends the real daily budget',async()=>{
  let at=new Date(2026,0,10,8).getTime(),free=false
  const db=new Map()
  const storage={getItem:k=>db.get(k)??null,setItem:(k,v)=>db.set(k,v),removeItem:k=>db.delete(k)}
  const control=createPlayLimit({storage,now:()=>at,autoTick:false,unlimited:()=>free})
  assert.ok((await control.configure({pin,limit:20})).ok)
  control.start()
  at+=5*min
  assert.equal(control.snapshot().usedMs,5*min,'the normal clock still records')
  free=true
  let state=control.snapshot()
  assert.equal(state.unlimited,true)
  assert.equal(state.locked,false)
  assert.equal(state.remainingMs,Infinity)
  // Two hours of sandbox play: far past the 20 minute allowance.
  at+=120*min
  state=control.snapshot()
  assert.equal(state.unlimited,true)
  assert.equal(state.locked,false,'an exhausted allowance cannot lock in debug mode')
  assert.equal(state.lockedReason,null)
  assert.equal(state.remainingMs,Infinity)
  assert.equal(control.redeemStatus().unlimited,true,'the bank reads the same flag')
  free=false
  state=control.snapshot()
  assert.equal(state.unlimited,false)
  assert.equal(state.usedMs,5*min,'the sandbox hours were never written to the clock')
  assert.equal(state.locked,false)
  assert.equal(state.remainingMs,15*min,'the real budget is exactly where it was')
})

test('debug mode also ignores a parent pause and a passed cutoff',async()=>{
  let at=new Date(2026,0,10,8).getTime(),free=false
  const db=new Map()
  const storage={getItem:k=>db.get(k)??null,setItem:(k,v)=>db.set(k,v),removeItem:k=>db.delete(k)}
  const control=createPlayLimit({storage,now:()=>at,autoTick:false,unlimited:()=>free})
  // 8:00 with the cutoff at 08:00 means the cutoff is already reached.
  assert.ok((await control.configure({pin,limit:20,cutoff:480})).ok)
  control.start()
  assert.equal(control.snapshot().locked,true)
  assert.equal(control.snapshot().lockedReason,'cutoff')
  free=true
  const state=control.snapshot()
  assert.equal(state.locked,false,'the cutoff cannot lock while debugging')
  assert.equal(state.lockedReason,null)
  assert.equal(state.remainingMs,Infinity)
  assert.equal(state.cutoffRemainingMs,0,'the parent still sees the real cutoff reading')
  free=false
  assert.equal(control.snapshot().lockedReason,'cutoff')
  // A parent pause (limit 0) is bypassed the same way.
  assert.ok((await control.configure({pin,limit:0})).ok)
  assert.equal(control.snapshot().lockedReason,'parent_paused')
  free=true
  assert.equal(control.snapshot().locked,false)
})

test('a broken store still locks in debug mode and reports unlimited false',()=>{
  const control=createPlayLimit({storage:broken,now:()=>Date.now(),autoTick:false,unlimited:()=>true})
  const state=control.snapshot()
  assert.equal(state.storageOk,false)
  assert.equal(state.unlimited,false,'no storage means no debug escape hatch')
  assert.equal(state.locked,true)
})

test('the unlimited countdown renders as a word instead of Infinity:NaN',()=>{
  assert.equal(clockLabel(Infinity),'不限')
  assert.equal(clockLabel(Number.NaN),'不限')
  assert.equal(playClockStage(Infinity),0,'no reminder bubbles while debugging')
  assert.equal(clockLabel(65000),'01:05','finite readings keep counting down')
})

test('the switch only lives behind the parent PIN and reverts on failure',()=>{
  const parents=source('parents.js')
  assert.ok(parents.includes("mode==='edit'&&typeof onDebug==='function'"),'the row renders only in the verified edit state')
  assert.ok(parents.includes("id=\"family-debug\""),'the checkbox exists')
  assert.ok(parents.includes('debug.checked=!debug.checked'),'a rejected toggle snaps the box back')
  assert.ok(parents.includes('left.textContent=state.unlimited?\'不限\''),'the stats row stops formatting Infinity')
  const css=source('parents.css')
  assert.ok(css.includes('.family-debug'),'parents.css styles the row')
  assert.ok(css.includes('.family-dialog .family-debug input'),'the checkbox is not stretched by the dialog inputs')
})

test('main.js runs the session off the sandbox save while debugging',()=>{
  const main=source('main.js')
  assert.ok(main.includes("import {debugSaveKey,debugEnabled,markDebug,debugSnapshot,saveKeyFor} from './debugMode.js'"),'the module is imported')
  assert.ok(main.includes('debug=debugEnabled()'),'the flag survives a reload')
  assert.ok(main.includes('s=sandbox||validate(debugSnapshot(real||s))'),'a missing sandbox branches off the real save')
  assert.ok(main.includes('localStorage.setItem(saveKeyFor(debug,key),JSON.stringify(s))'),'every write routes by the flag')
  assert.ok(main.includes('createPlayLimit({onChange:syncLimit,unlimited:()=>debug})'),'the clock asks the live flag')
  assert.ok(main.includes('onDebug:on=>setDebugMode(on)'),'the family panel owns the switch')
  assert.ok(main.includes('saveKey:()=>saveKeyFor(debug,key)'),'an imported progress file follows the live flag')
  const fn=main.slice(main.indexOf('function setDebugMode(on)'))
  assert.ok(fn.indexOf('if(loaded)save()')<fn.indexOf('markDebug(true)'),'the real save is flushed before the flag flips')
  assert.ok(fn.includes('playLimit.update()'),'the clock re-reads the flag without waiting a tick')
  assert.ok(fn.includes('try{localStorage.removeItem(debugSaveKey)}catch{}'),'turning off drops the sandbox')
})

test('the play clock chip reads 不限 instead of a countdown',()=>{
  const clock=source('playClock.js')
  assert.ok(clock.includes('const free = !Number.isFinite(remaining)'),'paint() detects the debug reading')
  assert.ok(clock.includes("label.textContent = free ? text : '剩余 ' + text"),'no 剩余 prefix in front of 不限')
  assert.ok(clock.includes('调试模式不限游玩时间'),'the chip announces itself to screen readers')
})
