import test from 'node:test'
import assert from 'node:assert/strict'
import {
  newGame,validate,today,question,answer,hint,answerFishing,fishingLeft,
  garden,cropQuestion,answerCrop,cropLeft,dailyStatus,adopt
} from '../src/game.js'

const reload=s=>validate(JSON.parse(JSON.stringify(s)))
const wrong=q=>q.options.find(n=>n!==q.answer)
function solve(s,submit=answer){
  const q=question(s)
  return submit(s,q,q.answer)
}

test('a miss still closes the question, records a mistake and pays nothing',()=>{
  const s=newGame(),q=question(s),before=structuredClone(s)
  const n=wrong(q)
  assert.deepEqual(answerFishing(s,q,n),{miss:true})
  assert.equal(q.done,true)
  assert.deepEqual(q.tried,[n])
  assert.equal(s.total,1)
  assert.equal(s.first,0)
  assert.equal(s.xp,0)
  assert.equal(fishingLeft(s),Infinity)
  assert.equal(s.fishingDay.count,1)
  assert.deepEqual(s.last,{a:q.a,op:q.op,b:q.b})
  assert.deepEqual(s.recent,[{...s.last,answer:q.answer,ok:false,miss:true}])
  for(const key of ['coins','daily','cropDay','bag','friends'])assert.deepEqual(s[key],before[key])
  const settled=reload(s)
  for(const k of q.options)assert.equal(answerFishing(s,q,k),null)
  assert.equal(answer(s,q,q.answer),null)
  assert.deepEqual(s,settled)
})

test('fishing has no daily cap: casts past five are shared by all pets and survive reloads',()=>{
  let s=newGame()
  s.coins=45
  assert.ok(adopt(s,'cat'))
  for(let i=0;i<12;i++){
    assert.equal(fishingLeft(s),Infinity)
    assert.ok(adopt(s,i%2?'cat':'dog'))
    const q=question(s)
    const result=answerFishing(s,q,i%2?wrong(q):q.answer)
    const paid=i<10
    assert.deepEqual(result,i%2?{miss:true}:{miss:false,coins:paid?5:0,bonus:false,rewarded:paid})
    assert.equal(answerFishing(s,q,q.answer),null)
    s=reload(s)
  }
  assert.equal(s.total,12)
  assert.equal(s.first,6)
  assert.equal(s.xp,30)
  // 每日前 10 次抛竿（答错也算一次）可获金币：前 10 次中 5 次答对，第 11、12 次不再给金币。
  assert.equal(s.coins,25)
  assert.equal(s.bag.fish,6)
  assert.equal(dailyStatus(s).used,0)
  assert.equal(dailyStatus(s).fishing,25)
  assert.equal(dailyStatus(s).fishingLeft,0)
  assert.equal(s.fishingDay.count,12)
  assert.equal(fishingLeft(s),Infinity)
  assert.deepEqual(reload(s),s)
})

test('ordinary questions, crop quizzes and fishing keep separate daily rewards',()=>{
  const s=newGame()
  s.limit=5
  for(let i=0;i<4;i++)solve(s)
  assert.ok(garden(s,2,'corn'))
  assert.ok(garden(s,2,'water'))
  const crop=cropQuestion(s,2)
  assert.equal(answerFishing(s,crop,crop.answer),null)
  assert.ok(answerCrop(s,crop,crop.answer))
  assert.equal(s.fishingDay.count,0)
  assert.equal(fishingLeft(s),Infinity)
  assert.deepEqual(solve(s,answerFishing),{miss:false,rewarded:true,coins:5,bonus:false})
  assert.equal(s.bag.yarn,1)
  assert.equal(dailyStatus(s).left,1)
  assert.equal(dailyStatus(s).fishing,5)
  for(let i=0;i<4;i++){
    assert.deepEqual(solve(s,answerFishing),{miss:false,rewarded:true,coins:5,bonus:false})
  }
  assert.equal(s.coins,45)
  assert.equal(s.bag.fish,5)
  assert.equal(s.bag.yarn,1)
  assert.equal(s.total,10)
  assert.equal(s.first,10)
  assert.equal(s.xp,50)
  assert.equal(cropLeft(s),4)
  assert.equal(s.fishingDay.count,5)
  assert.equal(s.fishingDay.coins,25)
  assert.equal(dailyStatus(s).math,20)
  assert.equal(fishingLeft(s),Infinity)
  assert.deepEqual(reload(s),s)
})

test('unselected, superseded, invalid and ruled-out options do not spend a cast',()=>{
  const s=newGame()
  s.coins=45
  assert.ok(adopt(s,'cat'))
  const before=structuredClone(s)
  const old=question(s),q=question(s)
  assert.equal(answerFishing(s,old,old.answer),null)
  assert.equal(answerFishing(s,null,1),null)
  assert.equal(answerFishing(s,{...q},q.answer),null)
  assert.equal(answerFishing(reload(s),q,q.answer),null)
  for(const n of [-1,'0',undefined,NaN,101])assert.equal(answerFishing(s,q,n),null)
  assert.deepEqual(s,before)
  const ruledOut=hint(s,q)
  assert.ok(q.options.includes(ruledOut)&&ruledOut!==q.answer)
  assert.equal(s.friends.cat.fullness,60)
  assert.equal(answerFishing(s,q,ruledOut),null)
  assert.equal(s.fishingDay.count,0)
  assert.ok(answerFishing(s,q,q.answer))
  assert.equal(s.fishingDay.count,1)
  const practice=question(s)
  assert.equal(answer(s,practice,wrong(practice)).miss,true)
  assert.equal(answerFishing(s,practice,practice.answer),null)
  assert.equal(s.fishingDay.count,1)
  assert.equal(s.recent[0].ok,false)
  assert.equal(s.recent[0].miss,true)
  const next=question(s)
  assert.ok(answer(s,next,next.answer))
  assert.equal(s.recent[0].miss,undefined)
  assert.equal(s.fishingDay.count,1)
})

test('a new local date resets the cast counter and rejects yesterday’s unselected question',t=>{
  let clock=new Date(2028,1,28,23,59,59).getTime()
  t.mock.method(Date,'now',()=>clock)
  const s=newGame()
  for(let i=0;i<5;i++)solve(s,answerFishing)
  assert.equal(s.fishingDay.count,5)
  assert.equal(s.fishingDay.coins,25)
  assert.equal(s.daily.count,0)
  assert.deepEqual(reload(s),s)
  const late=question(s)
  clock+=1000
  assert.equal(answerFishing(s,late,late.answer),null)
  assert.equal(s.fishingDay.count,0)
  assert.deepEqual(s.fishingDay,{date:'2028-2-29',count:0,coins:0,gems:0})
  assert.equal(solve(s,answerFishing).coins,5)
  assert.equal(s.bag.fish,6)
  assert.equal(s.daily.count,0)
  assert.deepEqual(reload(s),s)
})

test('legacy histories remain intact and inconsistent fishing counts or miss records are rejected',()=>{
  const old=newGame()
  const ordinary=question(old)
  answer(old,ordinary,wrong(ordinary))
  answer(old,ordinary,ordinary.answer)
  delete old.fishingDay
  const s=reload(old)
  assert.deepEqual(s,{...old,fishingDay:{date:today(),count:0,coins:0,gems:0}})
  const q=question(s)
  answerFishing(s,q,wrong(q))
  // Counts may exceed the old five-cast cap, but must stay consistent with
  // the total number of exercises and be a non-negative integer.
  for(const fishingDay of [null,[],{},false,{date:today()},{date:'2027-2-29',count:0},
    ...[null,-1,1.5,'1'].map(count=>({date:today(),count}))]){
    assert.throws(()=>reload({...s,total:10,fishingDay}))
  }
  assert.throws(()=>reload({...s,fishingDay:{date:today(),count:3}}))
  assert.throws(()=>reload({...s,fishingDay:{date:today(),count:2},cropDay:{date:today(),count:1}}))
  assert.throws(()=>reload({...s,daily:{...s.daily,count:2,math:10}}))
  assert.throws(()=>reload({...s,first:1}))
  for(const miss of [null,1,'true',{}])assert.throws(()=>reload({...s,recent:[{...s.recent[0],miss}]}))
  assert.throws(()=>reload({...s,first:1,recent:[{...s.recent[0],ok:true}]}))
  for(let i=0;i<12;i++)solve(s)
  assert.equal(s.recent.length,10)
  assert.equal(s.first,12)
  assert.equal(s.total,14)
  assert.deepEqual(reload(s),s)
})
