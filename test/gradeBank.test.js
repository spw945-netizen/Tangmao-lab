import test from 'node:test'
import assert from 'node:assert/strict'
import {nextQuestion,valueOf,isText,operators} from '../src/gradeMath.js'
import {newGame,validate,question,quickQuestion,answer,answerFishing,answerBall,gradeLevels,difficultyList} from '../src/game.js'
import {readQuestion} from '../src/math.js'
import {makePanel,fishing} from '../src/views.js'

const clone=x=>JSON.parse(JSON.stringify(x))
const seeded=seed=>()=> (seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296

test('小学答题难度包含一至六年级上/下册共十二档题库',()=>{
  assert.equal(Object.keys(gradeLevels).length,12)
  assert.deepEqual(difficultyList('p').map(d=>d.level),Object.keys(gradeLevels))
  assert.deepEqual(difficultyList('p').map(d=>d.label),[
    '一年级上','一年级下','二年级上','二年级下','三年级上','三年级下',
    '四年级上','四年级下','五年级上','五年级下','六年级上','六年级下'
  ])
  for(const d of difficultyList('p')){
    assert.ok(d.detail.length>0)
    assert.equal(d.range,100)
  }
})

test('全部十二档题库都能生成三选一的文字题和算术题',()=>{
  for(const [index,level] of Object.keys(gradeLevels).entries()){
    const rng=seeded(index+7238)
    let prior=null, words=0, math=0
    for(let i=0;i<800;i++){
      const q=nextQuestion(level,prior,rng)
      assert.equal(q.options.length,3,level)
      assert.equal(new Set(q.options.map(String)).size,3,level)
      assert.ok(q.options.includes(q.answer),level)
      const speech=readQuestion(q)
      assert.ok(speech.trim().length>0&&!/undefined|NaN/.test(speech),level)
      if(isText(q)){
        words++
        assert.equal(typeof q.answer,'string')
        assert.ok(q.prompt.trim().length>0)
      }else{
        math++
        assert.ok(operators.includes(q.op))
        assert.ok(Number.isFinite(q.answer))
        assert.equal(q.answer,valueOf(q))
      }
      prior=q
    }
    assert.ok(words>0&&math>0,level)
  }
})

test('小学答题箱、钓鱼、摘苹果和击球都走当前年级题库并能正常存档',()=>{
  const s=newGame()
  s.group='p';s.level='100'
  for(const code of Object.keys(gradeLevels)){
    s.difficulties.p=code
    for(let i=0;i<3;i++){
      const chest=question(s)
      assert.ok(Array.isArray(chest.options)&&chest.options.length===3)
      assert.ok(answer(s,chest,chest.answer))

      const fish=question(s,'greater')
      assert.equal(fish.fishing,true)
      assert.equal(fish.options.length,3)
      assert.notEqual(answerFishing(s,fish,fish.answer),null)

      const apple=question(s,'apple')
      assert.equal(apple.apple,true)
      assert.ok(answer(s,apple,apple.answer))

      const ball=quickQuestion(s)
      assert.equal(ball.quiz,true)
      assert.equal(ball.options.length,3)
      assert.equal(answerBall(s,ball,ball.answer).correct,true)
    }
    assert.doesNotThrow(()=>validate(clone(s)),code)
  }
  assert.ok(s.total>=12*3*4)
})

test('文字题与长选项在答题箱和钓鱼界面正常显示并转义',()=>{
  const s=newGame()
  s.group='p';s.difficulties.p='g6b'
  const textQ={prompt:'一个数比 0 小 3，它是什么数？',answer:'-3',options:['-3','+3','0'],tried:[],hint:null,done:false}
  const panel=makePanel(s,'math','',textQ)
  assert.match(panel.html,/一个数比 0 小 3，它是什么数？/)
  assert.match(panel.html,/answer:-3/)
  assert.ok(!/undefined|NaN/.test(panel.html))
  const fish=fishing({...textQ,fishing:true},s)
  assert.match(fish.html,/一个数比 0 小 3，它是什么数？/)
  assert.match(fish.html,/answer:-3/)
  assert.ok(!/undefined|NaN/.test(fish.html))

  const exprQ={a:125,b:8,op:'×',answer:1000,options:[1000,125,800],tried:[],hint:null,done:true,reward:{rewarded:true,coins:5}}
  const exprPanel=makePanel(s,'math','',exprQ)
  assert.match(exprPanel.html,/125/)
  assert.match(exprPanel.html,/×/)
  assert.match(exprPanel.html,/1000/)
  assert.ok(!/undefined|NaN/.test(exprPanel.html))
})

test('旧小学年级档位自动迁移到对应年级上册',()=>{
  for(const [old,next] of [['g1','g1a'],['g2','g2a'],['g6','g6a']]){
    const s=newGame()
    s.group='p';s.difficulties.p=old;s.level='100'
    const migrated=validate(clone(s))
    assert.equal(migrated.difficulties.p,next)
    assert.equal(migrated.level,'100')
  }
})
