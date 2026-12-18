import test from 'node:test'
import assert from 'node:assert/strict'
import {
  newGame,validate,today,question,answer,hint,answerFishing,
  garden,cropQuestion,answerCrop,cropLeft,dailyStatus,adopt
} from '../src/game.js'

const reload=s=>validate(JSON.parse(JSON.stringify(s)))
const wrong=q=>q.options.find(n=>n!==q.answer)
const lastOf=q=>q.prompt!==undefined?{prompt:q.prompt}:q.c===undefined?{a:q.a,op:q.op,b:q.b}:{a:q.a,op:q.op,b:q.b,c:q.c,op2:q.op2}
function solve(s,submit=answer){
  const q=question(s)
  return submit(s,q,q.answer)
}

test('a miss closes that question and records a mistake without paying',()=>{
  const s=newGame(),q=question(s),before=structuredClone(s)
  const n=wrong(q)
  assert.deepEqual(answerFishing(s,q,n),{miss:true})
  assert.equal(q.done,true)
  assert.deepEqual(q.tried,[n])
  assert.equal(s.total,1)
  assert.equal(s.first,0)
  assert.equal(s.xp,0)
  assert.deepEqual(s.last,lastOf(q))
  assert.deepEqual(s.recent,[{...s.last,answer:q.answer,ok:false,miss:true}])
  for(const key of ['coins','daily','cropDay','bag','friends'])assert.deepEqual(s[key],before[key])
  const settled=reload(s)
  for(const k of q.options)assert.equal(answerFishing(s,q,k),null)
  assert.equal(answer(s,q,q.answer),null)
  assert.deepEqual(s,settled)
})

test('fishing has no daily limit, is shared by all pets and survives reloads',()=>{
  let s=newGame()
  s.coins=45
  assert.ok(adopt(s,'cat'))
  for(let i=0;i<9;i++){
    assert.ok(adopt(s,i%2?'cat':'dog'))
    const q=question(s)
    const result=answerFishing(s,q,i%2?wrong(q):q.answer)
    assert.deepEqual(result,i%2?{miss:true}:{miss:false,coins:5,bonus:i===8,rewarded:true})
    assert.equal(answerFishing(s,q,q.answer),null)
    s=reload(s)
  }
  assert.equal(s.total,9)
  assert.equal(s.first,5)
  assert.equal(s.xp,25)
  assert.equal(s.coins,25)
  assert.equal(s.bag.fish,5)
  assert.equal(dailyStatus(s).used,5)
  const tenth=question(s)
  assert.equal(answerFishing(s,tenth,tenth.answer).coins,5)
  assert.equal(s.bag.fish,6)
})

test('ordinary questions and crop quizzes never spend casts, paid catches share quiz bonuses and free catches still grant fish',()=>{
  const s=newGame()
  for(let i=0;i<4;i++)solve(s)
  assert.ok(garden(s,2,'corn'))
  assert.ok(garden(s,2,'water'))
  const crop=cropQuestion(s,2)
  assert.equal(answerFishing(s,crop,crop.answer),null)
  assert.ok(answerCrop(s,crop,crop.answer))
  assert.deepEqual(solve(s,answerFishing),{miss:false,rewarded:true,coins:5,bonus:true})
  assert.equal(s.bag.yarn,2)
  assert.equal(dailyStatus(s).used,5)
  for(let i=0;i<4;i++){
    assert.deepEqual(solve(s,answerFishing),{miss:false,rewarded:true,coins:5,bonus:false})
  }
  assert.equal(s.coins,45)
  assert.equal(s.bag.fish,5)
  assert.equal(s.bag.yarn,2)
  assert.equal(s.total,10)
  assert.equal(s.first,10)
  assert.equal(s.xp,50)
  assert.equal(cropLeft(s),4)
  assert.deepEqual(reload(s),s)
})

test('unselected, superseded, invalid and ruled-out options cannot be answered as fishing',()=>{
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
  assert.ok(answerFishing(s,q,q.answer))
  const practice=question(s)
  assert.equal(answer(s,practice,wrong(practice)),false)
  assert.equal(answerFishing(s,practice,practice.answer),null)
  assert.ok(answer(s,practice,practice.answer))
  assert.equal(s.recent[0].ok,false)
  assert.equal(s.recent[0].miss,undefined)
})

test('a new local date rejects yesterday’s unselected question',t=>{
  let clock=new Date(2028,1,28,23,59,59).getTime()
  t.mock.method(Date,'now',()=>clock)
  const s=newGame()
  for(let i=0;i<5;i++)solve(s,answerFishing)
  assert.equal(s.daily.count,5)
  assert.deepEqual(reload(s),s)
  const late=question(s)
  clock+=1000
  assert.equal(answerFishing(s,late,late.answer),null)
  assert.equal(solve(s,answerFishing).coins,5)
  assert.equal(s.bag.fish,6)
  assert.equal(s.daily.count,1)
  assert.deepEqual(reload(s),s)
})

test('legacy histories remain intact and inconsistent miss records are rejected',()=>{
  const old=newGame()
  const ordinary=question(old)
  answer(old,ordinary,wrong(ordinary))
  answer(old,ordinary,ordinary.answer)
  old.fishingDay={date:today(),count:3}
  const s=reload(old)
  assert.equal('fishingDay' in s,false)
  const q=question(s)
  answerFishing(s,q,wrong(q))
  for(const miss of [null,1,'true',{}])assert.throws(()=>reload({...s,recent:[{...s.recent[0],miss}]}))
  assert.throws(()=>reload({...s,first:1,recent:[{...s.recent[0],ok:true}]}))
  for(let i=0;i<12;i++)solve(s)
  assert.equal(s.recent.length,10)
  assert.equal(s.first,12)
  assert.equal(s.total,14)
  assert.deepEqual(reload(s),s)
})
