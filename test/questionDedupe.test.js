import test from 'node:test'
import assert from 'node:assert/strict'
import {newGame,validate,question,quickQuestion,answer,answerBall,answerCrop,answerFishing,cropQuestion,gradeLevels} from '../src/game.js'

const reload=s=>validate(JSON.parse(JSON.stringify(s)))
const key=q=>q.prompt!==undefined?'t|'+q.prompt:'a|'+[q.kind||'',q.a,q.op,q.b,q.c??'',q.op2??''].join('|')
const advance=ms=>new Promise(resolve=>setTimeout(resolve,ms))

test('答对的题同一天不会再次出现：小学十二档与幼儿园加减法均不重复',()=>{
  const s=newGame()
  s.group='p';s.level='100'
  for(const code of Object.keys(gradeLevels)){
    s.difficulties.p=code
    const seen=new Set()
    for(let i=0;i<30;i++){
      const q=question(s)
      const k=key(q)
      assert.ok(!seen.has(k),code+' 当天重复出现 '+k)
      seen.add(k)
      assert.ok(answer(s,q,q.answer))
    }
  }
  const k=newGame()
  const seen=new Set()
  for(let i=0;i<50;i++){
    const q=question(k)
    const id=key(q)
    assert.ok(!seen.has(id),'幼儿园答题箱当天重复出现 '+id)
    seen.add(id)
    assert.ok(answer(k,q,q.answer))
  }
  const quick=newGame()
  const seenQuick=new Set()
  for(let i=0;i<30;i++){
    const q=quickQuestion(quick)
    const id=key(q)
    assert.ok(!seenQuick.has(id),'击球快问快答当天重复出现 '+id)
    seenQuick.add(id)
    assert.equal(answerBall(quick,q,q.answer).correct,true)
  }
  assert.doesNotThrow(()=>reload(k))
  assert.doesNotThrow(()=>reload(quick))
})

test('答错或先错后对的题不记入当天去重，可以再次出现',()=>{
  const s=newGame()
  s.group='p';s.level='100';s.difficulties.p='g1a'
  const wrongQ=question(s)
  const wk=key(wrongQ)
  assert.equal(answer(s,wrongQ,wrongQ.options.find(n=>n!==wrongQ.answer)).miss,true)
  assert.ok(!s.qDay.correct.includes(wk))
  assert.ok(!s.qHistory.includes(wk))

  // 答错立即重试对的钓鱼题：仍算错题，不进入当天不重复集合。
  const fish=question(s,'greater')
  assert.equal(answerFishing(s,fish,fish.options.find(n=>n!==fish.answer)).miss,true)
  assert.ok(!s.qDay.correct.includes(key(fish)))

  // 菜园先答错再改对：本题已有错答记录，不进入当天不重复集合。
  s.plots[2]={kind:'corn',end:Date.now()+2*3600000}
  const crop=cropQuestion(s,2)
  assert.equal(answerCrop(s,crop,crop.options.find(n=>n!==crop.answer)),false)
  assert.equal(answerCrop(s,crop,crop.answer).ripe,false)
  assert.ok(!s.qDay.correct.includes(key(crop)))
})

test('跨天后答对过的题会保留在最近答对队列中，优先出没重复过的题',async t=>{
  let now=new Date(2028,4,10,10,0,0).getTime()
  t.mock.method(Date,'now',()=>now)
  const s=newGame()
  s.group='p';s.level='100';s.difficulties.p='g4a'
  const firstDay=new Set()
  for(let i=0;i<12;i++){
    const q=question(s)
    firstDay.add(key(q))
    assert.ok(answer(s,q,q.answer))
  }
  assert.equal(s.qDay.date,'2028-5-10')
  now+=24*60*60*1000
  // 新的一天：当天集合清空，但最近答对队列仍保留昨题。
  for(let i=0;i<12;i++){
    const q=question(s)
    assert.ok(!firstDay.has(key(q)),'次日仍优先避开前一天已答对的题')
    assert.ok(answer(s,q,q.answer))
  }
  assert.equal(s.qDay.date,'2028-5-11')
  assert.equal(s.qHistory.length,24)
  assert.doesNotThrow(()=>reload(s))
  // 队列只保留最近 200 道，校验长度上限。
  const full=reload(s)
  full.qHistory=Array.from({length:201},(_,i)=>'a||'+i+'|+|1||')
  assert.throws(()=>reload(full))
})

test('出题记录字段损坏时存档校验会拒绝',()=>{
  const s=newGame()
  assert.throws(()=>reload({...s,qDay:{date:s.qDay.date,correct:'x'}}))
  assert.throws(()=>reload({...s,qDay:{date:s.qDay.date,correct:['a','a']}}))
  assert.throws(()=>reload({...s,qDay:{date:'bad',correct:[]}}))
  assert.throws(()=>reload({...s,qHistory:['a','a']}))
  assert.throws(()=>reload({...s,qHistory:'x'}))
})
