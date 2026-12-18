import test from 'node:test'
import assert from 'node:assert/strict'
import {
  newGame,validate,ballGemMax,ballGemStreak,ballGemInfo,ballGemCount,ballHitRewards,recordBallResult,
  startBallPlay,setSail,textLines,moodValue,treasureValues,today
} from '../src/game.js'

const reload=s=>validate(JSON.parse(JSON.stringify(s)))
const low=()=>0
const treasures=()=>Object.keys(treasureValues)

test('点击小球的宝石提示按每日上限 3 颗、破纪录额外一颗与已破纪录分三种情况', t=>{
  let now=new Date(2028,4,12,10,0,0).getTime()
  t.mock.method(Date,'now',()=>now)
  const s=newGame()
  assert.equal(ballGemMax,3)
  assert.equal(ballGemStreak,10)
  assert.equal(ballGemInfo(s).text,'连击次数达到10次以上可获得一颗随机宝石，你今天还可以获得3颗')
  s.ballDay.gems=1
  assert.equal(ballGemInfo(s).text,'连击次数达到10次以上可获得一颗随机宝石，你今天还可以获得2颗')
  s.ballDay.gems=3
  assert.equal(ballGemInfo(s).text,'你今日已获得3颗宝石，每次首次破最高连击记录还可额外获得一颗')
  assert.equal(ballGemInfo(s).kind,'record')
  s.careDay.record=true
  assert.equal(ballGemInfo(s).text,'击球游戏每日获取宝石已上限，继续为明天获取练习吧！')
  assert.equal(ballGemInfo(s).kind,'capped')
  // 次日重置随机宝石次数与每日破纪录状态。
  now+=24*60*60*1000
  assert.equal(ballGemInfo(s).text,'连击次数达到10次以上可获得一颗随机宝石，你今天还可以获得3颗')
  assert.equal(s.ballDay.gems,0)
  assert.equal(s.careDay.record,false)
})

test('连击达到 10 的倍数且当日随机宝石未满时奖励一颗宝石，每日最多 3 颗', t=>{
  let now=new Date(2028,4,12,10,0,0).getTime()
  t.mock.method(Date,'now',()=>now)
  const s=newGame()
  assert.deepEqual(ballHitRewards(s,9,low,now),[])
  assert.equal(s.ballDay.gems,0)
  assert.deepEqual(ballHitRewards(s,10,low,now),[{type:'streak',gem:'silver'}])
  assert.equal(s.ballDay.gems,1)
  assert.equal(s.bag.silver,1)
  assert.deepEqual(ballHitRewards(s,11,low,now),[])
  assert.deepEqual(ballHitRewards(s,20,low,now),[{type:'streak',gem:'silver'}])
  assert.deepEqual(ballHitRewards(s,30,low,now),[{type:'streak',gem:'silver'}])
  assert.equal(s.ballDay.gems,3)
  // 当日随机宝石已满，后续连击里程碑不再给随机宝石。
  assert.deepEqual(ballHitRewards(s,40,low,now),[])
  assert.equal(s.ballDay.gems,3)
  assert.equal(s.bag.silver,3)
  assert.doesNotThrow(()=>reload(s))
  for(const bad of [-1,4,1.5,'2',null])assert.throws(()=>reload({...s,ballDay:{...s.ballDay,gems:bad}}))
})

test('游戏中创纪录不立即给宝石，本局结束时才发额外宝石并加心情；当天第一局只刷新今日最高连击', t=>{
  let now=new Date(2028,4,12,10,0,0).getTime()
  t.mock.method(Date,'now',()=>now)
  const s=newGame()
  const p=s.friends.dog
  p.moodUntil=now
  // 当天第一局：连击 10 得连击宝石，连击 12 也不算创纪录、没有额外宝石。
  assert.deepEqual(ballHitRewards(s,10,low,now),[{type:'streak',gem:'silver'}])
  assert.deepEqual(ballHitRewards(s,12,low,now),[])
  assert.equal(s.careDay.record,false)
  assert.equal(s.ballDay.gems,1)
  assert.equal(moodValue(p,now),0)
  assert.deepEqual(recordBallResult(s,12,now,low),{record:false,best:12,mood:0,first:false,gem:''})
  assert.equal(s.ballPlayed,true)
  assert.equal(s.ballDay.plays,1)
  assert.equal(s.ballBest,12)
  assert.equal(s.careDay.record,false)

  // 当天第二局连击 13 次超过 12：游戏中不立即发创纪录宝石，结束时才结算一颗并 +10 心情。
  assert.deepEqual(ballHitRewards(s,12,low,now),[])
  assert.deepEqual(ballHitRewards(s,13,low,now),[])
  assert.equal(s.careDay.record,false)
  assert.equal(s.bag.silver,1)
  assert.equal(moodValue(p,now),0)
  assert.equal(s.ballDay.gems,1)
  assert.deepEqual(recordBallResult(s,13,now,low),{record:true,best:13,mood:10,first:true,gem:'silver'})
  assert.equal(s.careDay.record,true)
  assert.equal(s.bag.silver,2)
  assert.equal(moodValue(p,now),10)
  assert.equal(s.ballDay.gems,1)
  // 同一天再次刷新纪录不再额外给宝石或心情。
  assert.deepEqual(ballHitRewards(s,14,low,now),[])
  assert.deepEqual(recordBallResult(s,14,now,low),{record:true,best:14,mood:0,first:false,gem:''})
  assert.equal(s.bag.silver,2)

  // 次日重置今日最高连击、击球次数、连击宝石与创纪录状态。
  now+=24*60*60*1000
  assert.equal(ballGemInfo(s).left,3)
  assert.equal(s.ballBest,0)
  assert.equal(s.ballDay.plays,0)
  s.ballDay.gems=ballGemMax
  assert.equal(ballGemInfo(s).kind,'record')
  // 次日第一局即使连击 15 也只刷新今日最高连击，不给额外宝石。
  assert.deepEqual(ballHitRewards(s,15,low,now),[])
  assert.deepEqual(recordBallResult(s,15,now,low),{record:false,best:15,mood:0,first:false,gem:''})
  assert.equal(s.ballDay.plays,1)
  assert.equal(s.careDay.record,false)
  assert.equal(s.ballDay.gems,3)
  assert.equal(s.bag.silver,2)
  // 次日第二局连击 16 超过今日最高：随机宝石已满仍可在结束时领创纪录额外一颗。
  assert.deepEqual(ballHitRewards(s,16,low,now),[])
  assert.deepEqual(recordBallResult(s,16,now,low),{record:true,best:16,mood:10,first:true,gem:'silver'})
  assert.equal(s.ballDay.gems,3)
  assert.equal(s.ballDay.plays,2)
  assert.equal(s.bag.silver,3)
})

test('当日第二次以后刷新今日最高连击但连击不超过 10 次不算创纪录，超过 10 次才在本局结束时给额外宝石', t=>{
  let now=new Date(2028,4,12,10,0,0).getTime()
  t.mock.method(Date,'now',()=>now)
  const s=newGame()
  s.friends.dog.moodUntil=now
  // 当天第一局基线 3 次。
  assert.deepEqual(recordBallResult(s,3,now,low),{record:false,best:3,mood:0,first:false,gem:''})
  assert.equal(s.ballDay.plays,1)
  // 第二局 8 次：刷新今日最高，但没有超过 10 次，不给额外宝石也不显示创纪录。
  assert.deepEqual(ballHitRewards(s,8,low,now),[])
  assert.deepEqual(recordBallResult(s,8,now,low),{record:false,best:8,mood:0,first:false,gem:''})
  assert.equal(s.ballBest,8)
  assert.equal(s.careDay.record,false)
  assert.equal(s.bag.silver??0,0)
  // 第三局 11 次：超过今日最高且超过 10 次；游戏中不发，结束时首次创纪录额外一颗。
  assert.deepEqual(ballHitRewards(s,11,low,now),[])
  assert.equal(s.careDay.record,false)
  assert.deepEqual(recordBallResult(s,11,now,low),{record:true,best:11,mood:10,first:true,gem:'silver'})
  assert.equal(s.careDay.record,true)
  assert.equal(s.bag.silver,1)
  assert.equal(s.friends.dog.fullness,80)
})

test('连击里程碑宝石立即发放，创纪录额外宝石延迟到本局结算，同一次击球两颗宝石不重复', t=>{
  let now=new Date(2028,4,12,10,0,0).getTime()
  t.mock.method(Date,'now',()=>now)
  const s=newGame()
  s.friends.dog.moodUntil=now
  // 先建立 12 次的当日基线（第一局）。
  recordBallResult(s,12,now,low)
  // 第二局一次击中同时达到连击 20 与刷新 12 次纪录：游戏中只发连击宝石，创纪录宝石等结束。
  const rewards=ballHitRewards(s,20,low,now)
  assert.deepEqual(rewards,[{type:'streak',gem:'silver'}])
  assert.equal(s.bag.silver,1)
  assert.equal(s.ballDay.gems,1)
  assert.equal(s.careDay.record,false)
  assert.equal(s.friends.dog.fullness,80)
  const res=recordBallResult(s,20,now,low)
  assert.deepEqual(res,{record:true,best:20,mood:10,first:true,gem:'silver'})
  assert.equal(s.bag.silver,2)
  assert.equal(s.careDay.record,true)
  assert.equal(s.ballDay.gems,1)

  // 直接结算（未走游戏中的实时奖励）也会在结束时发当天的创纪录宝石。
  const d=newGame()
  d.friends.dog.moodUntil=now
  recordBallResult(d,5,now,low)
  const res2=recordBallResult(d,12,now,low)
  assert.equal(res2.record,true)
  assert.equal(res2.first,true)
  assert.equal(res2.gem,'silver')
  assert.equal(res2.mood,10)
  assert.equal(d.ballDay.plays,2)
  assert.equal(d.bag.silver,1)
  assert.equal(d.careDay.record,true)
})

test('旧存档补全今日击球次数与首次基线字段，并校验字段合法性', ()=>{
  const s=newGame()
  const old=JSON.parse(JSON.stringify(s))
  delete old.ballPlayed
  delete old.ballDay.gems
  delete old.ballDay.plays
  old.ballBest=7
  const migrated=reload(old)
  assert.equal(migrated.ballPlayed,true)
  assert.equal(migrated.ballDay.gems,0)
  assert.equal(migrated.ballDay.plays,1)
  const fresh=JSON.parse(JSON.stringify(s))
  delete fresh.ballPlayed
  delete fresh.ballDay.gems
  delete fresh.ballDay.plays
  fresh.ballBest=0
  const migratedFresh=reload(fresh)
  assert.equal(migratedFresh.ballPlayed,false)
  assert.equal(migratedFresh.ballDay.gems,0)
  assert.equal(migratedFresh.ballDay.plays,0)
  assert.throws(()=>reload({...s,ballPlayed:'yes'}))
  assert.throws(()=>reload({...s,ballBest:-1}))
  for(const bad of [-1,1.5,'2',null])assert.throws(()=>reload({...s,ballDay:{...s.ballDay,plays:bad}}))
})

test('宝石提示与奖励在所有宝石种类下都能存档且名字合法', ()=>{
  for(const gem of treasures()){
    const value=treasureValues[gem]
    assert.ok(value>0)
  }
  const s=newGame()
  s.ballDay.gems=2
  s.ballDay.plays=1
  s.ballPlayed=true
  s.ballBest=3
  const rewards=ballHitRewards(s,20,()=>0.999999,Date.now())
  assert.equal(rewards.length,1)
  const record=recordBallResult(s,20,Date.now(),()=>0.999999)
  assert.equal(record.first,true)
  assert.equal(record.gem,'diamond')
  for(const gem of [...rewards.map(r=>r.gem),record.gem])assert.ok(Object.hasOwn(treasureValues,gem))
  assert.doesNotThrow(()=>reload(s))
  assert.equal(today().length>0,true)
})

test('击球提示文案 10 字以内一行，超过 10 字优先在逗号处拆成两行', ()=>{
  assert.deepEqual(textLines('十个字以内的短句'),['十个字以内的短句'])
  assert.deepEqual(textLines('一二三四五六七八九十'),['一二三四五六七八九十'])
  const s=newGame()
  const info=ballGemInfo(s)
  assert.deepEqual(info.lines,['连击次数达到10次以上可获得一颗随机宝石，','你今天还可以获得3颗'])
  assert.equal(info.text,info.lines.join(''))
  s.ballDay.gems=3
  assert.deepEqual(ballGemInfo(s).lines,['你今日已获得3颗宝石，','每次首次破最高连击记录还可额外获得一颗'])
  s.careDay.record=true
  assert.deepEqual(ballGemInfo(s).lines,['击球游戏每日获取宝石已上限，','继续为明天获取练习吧！'])
  // 没有标点时从中间均分两行。
  assert.deepEqual(textLines('一二三四五六七八九十一二'),['一二三四五六','七八九十一二'])
  assert.deepEqual(textLines('一二三四五六七八九十一'),['一二三四五六','七八九十一'])
})

test('今日已获宝石数包含连击宝石与每日首次创纪录额外一颗，跨天清零', t=>{
  let now=new Date(2028,4,12,10,0,0).getTime()
  t.mock.method(Date,'now',()=>now)
  const s=newGame()
  s.ballPlayed=true
  s.ballBest=10
  s.ballDay.plays=1
  assert.equal(ballGemCount(s),0)
  ballHitRewards(s,10,low,now)
  assert.equal(s.ballDay.gems,1)
  assert.equal(s.careDay.record,false)
  assert.equal(ballGemCount(s),1)
  // 游戏中超过今日最高连击 10 次：不立即给创纪录宝石，本局结束才计入总数。
  ballHitRewards(s,11,low,now)
  assert.equal(s.careDay.record,false)
  assert.equal(ballGemCount(s),1)
  const res=recordBallResult(s,11,now,low)
  assert.equal(res.first,true)
  assert.equal(s.ballDay.gems,1)
  assert.equal(s.careDay.record,true)
  assert.equal(ballGemCount(s),2)
  // 连击宝石封顶后总数保持 3 颗连击 + 1 颗额外 = 4 颗。
  ballHitRewards(s,20,low,now)
  ballHitRewards(s,30,low,now)
  assert.equal(s.ballDay.gems,3)
  assert.equal(ballGemCount(s),4)
  ballHitRewards(s,40,low,now)
  assert.equal(ballGemCount(s),4)
  now+=24*60*60*1000
  assert.equal(ballGemCount(s),0)
})

test('每次开始击球游戏扣 2 点饱食并返回显示用的饱食与心情，饱食低于 10 不允许开始', t=>{
  const now=new Date(2028,4,12,10,0,0).getTime()
  t.mock.method(Date,'now',()=>now)
  const s=newGame()
  const p=s.friends.dog
  assert.equal(p.fullness,80)
  const start=startBallPlay(s,now)
  assert.equal(start.cut,2)
  assert.equal(p.fullness,78)
  assert.equal(start.fullness,78)
  assert.equal(start.mood,100)
  assert.equal(start.allowed,true)
  assert.equal(p.resting,false)
  // 12 → 扣 2 到 10 仍可开始；11 → 扣 2 到 9 自动回家休息并禁止开始。
  p.fullness=12
  assert.equal(startBallPlay(s,now).allowed,true)
  assert.equal(p.fullness,10)
  p.fullness=11
  const tired=startBallPlay(s,now)
  assert.equal(tired.cut,2)
  assert.equal(p.fullness,9)
  assert.equal(tired.fullness,9)
  assert.equal(tired.resting,true)
  assert.equal(tired.allowed,false)
  assert.equal(p.resting,true)
  // 已回家休息：再开始不扣饱食。
  const again=startBallPlay(s,now)
  assert.equal(again.cut,0)
  assert.equal(p.fullness,9)
  assert.equal(again.allowed,false)
  // 出海扣 2 点后跌破 10 也不带宠物上船。
  const b=newGame()
  b.friends.dog.fullness=11
  const sail=setSail(b,now)
  assert.deepEqual(sail,{fullness:-2,mood:0,first:false,withPet:false})
  assert.equal(b.friends.dog.fullness,9)
  assert.equal(b.friends.dog.resting,true)
  assert.equal(b.careDay.boat,false)
})

test('今日最高连击每晚 0 点重置，次日第一局刷新今日纪录、第二局超过 10 次创纪录才额外得宝石', t=>{
  let now=new Date(2028,4,12,10,0,0).getTime()
  t.mock.method(Date,'now',()=>now)
  const s=newGame()
  const p=s.friends.dog
  p.moodUntil=now
  // 当天第一局建立今日基线 12。
  ballHitRewards(s,10,low,now)
  recordBallResult(s,12,now,low)
  assert.equal(s.ballBest,12)
  assert.equal(s.ballPlayed,true)
  assert.equal(s.ballDay.plays,1)
  assert.equal(s.ballDay.gems,1)
  // 同一天第二局未超过 12 不算创纪录。
  ballHitRewards(s,5,low,now)
  assert.deepEqual(recordBallResult(s,12,now,low),{record:false,best:12,mood:0,first:false,gem:''})
  assert.equal(s.ballDay.plays,2)
  // 跨天：今日最高连击、击球次数、连击宝石与每日创纪录状态重置。
  now+=24*60*60*1000
  ballGemInfo(s)
  assert.equal(s.ballBest,0)
  assert.equal(s.ballDay.plays,0)
  assert.equal(s.ballDay.gems,0)
  assert.equal(s.careDay.record,false)
  assert.equal(s.ballPlayed,true)
  // 次日第一局连击 11：只刷新今日最高连击，不算创纪录、不给额外宝石。
  p.moodUntil=now
  assert.deepEqual(ballHitRewards(s,11,low,now),[])
  assert.deepEqual(recordBallResult(s,11,now,low),{record:false,best:11,mood:0,first:false,gem:''})
  assert.equal(s.ballBest,11)
  assert.equal(s.ballDay.plays,1)
  assert.equal(s.careDay.record,false)
  // 前一天连击宝石已给过 1 颗银币，次日第一局不再增加。
  assert.equal(s.bag.silver,1)
  // 次日第二局连击 12 超过 11 且超过 10：游戏中不发，结束时首次创纪录额外一颗与 10 心情。
  assert.deepEqual(ballHitRewards(s,12,low,now),[])
  assert.equal(s.careDay.record,false)
  assert.deepEqual(recordBallResult(s,12,now,low),{record:true,best:12,mood:10,first:true,gem:'silver'})
  assert.equal(s.bag.silver,2)
  assert.equal(s.careDay.record,true)
  assert.equal(s.ballDay.gems,0)
  assert.equal(ballGemCount(s),1)
  assert.equal(s.ballBest,12)
  assert.doesNotThrow(()=>reload(s))
})
