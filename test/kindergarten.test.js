import test from 'node:test'
import assert from 'node:assert/strict'
import {greaterQuestion,countQuestion,shapeQuestion,readKindergarten,nextKinderQuestion,shapeNames} from '../src/kindergarten.js'
import {nextQuestion,readQuestion} from '../src/math.js'
import {validate,newGame,levels,answer,question} from '../src/game.js'
import {createBoard,validBoard,isStuck,shuffleBoard,linkLevels,findPair,removePair,isCleared} from '../src/link.js'

test('greater questions ask for a number bigger than the base', () => {
  for (let i=0;i<200;i++) {
    const q=greaterQuestion()
    assert.equal(q.kind,'greater')
    assert.equal(q.answer,q.a+q.b)
    assert.ok(q.answer>q.a)
    assert.ok(q.options.includes(q.answer))
    assert.equal(q.options.length,2)
    assert.equal(new Set(q.options).size,2)
    assert.ok(q.options.every(n=>n===q.answer||n<=q.a))
  }
})

test('count questions encode the apple count as b with answer a+b', () => {
  for (let i=0;i<200;i++) {
    const q=countQuestion()
    assert.equal(q.kind,'count')
    assert.equal(q.a,0)
    assert.equal(q.answer,q.b)
    assert.ok(q.b>=3&&q.b<=9)
    assert.equal(new Set(q.options).size,3)
  }
})

test('shape questions pick a known icon with two distractors', () => {
  for (let i=0;i<100;i++) {
    const q=shapeQuestion()
    assert.ok(Object.hasOwn(shapeNames,q.answer))
    assert.equal(q.options.length,3)
    assert.equal(new Set(q.options).size,3)
    assert.ok(q.options.includes(q.answer))
  }
})

test('kinder level generates alternating count and greater questions through the normal engine', () => {
  assert.ok(Object.hasOwn(levels,'k'))
  let q=nextQuestion('k')
  const first=q.kind
  const next=nextQuestion('k',q)
  assert.ok(['greater','count'].includes(first))
  assert.notEqual(next.kind,first)
  assert.ok(readQuestion(q).length>0)
  assert.ok(readKindergarten(q))
})

test('kinder questions pass recordAnswer and validate like ordinary exercises', () => {
  const s=newGame();s.group='k';s.level='10'
  for (let i=0;i<10;i++) {
    const q=question(s)
    assert.ok(answer(s,q,q.answer))
  }
  assert.doesNotThrow(()=>validate(structuredClone(s)))
  assert.ok(s.total>=10)
})

test('question() with an explicit kind fixes fishing to greater and harvest to count', () => {
  const s=newGame();s.group='k';s.level='10'
  for (let i=0;i<50;i++) {
    const fish=question(s,'greater'),apple=question(s,'count')
    assert.equal(fish.kind,'greater')
    assert.equal(fish.options.length,2)
    assert.equal(apple.kind,'count')
    assert.equal(apple.a,0)
    assert.ok(Array.isArray(apple.tried)&&apple.hint===null&&apple.done===false)
    assert.ok(answer(s,apple,apple.answer))
  }
  assert.doesNotThrow(()=>validate(structuredClone(s)))
})

test('pool boards are the original 30-level ladder with picture tiles and no shape mode', () => {
  assert.equal(linkLevels.length,30)
  for (let lv=1;lv<=linkLevels.length;lv++) {
    const b=createBoard(lv)
    assert.equal(b.mode,undefined)
    assert.equal(b.tiles.length,linkLevels[lv-1].cols*linkLevels[lv-1].rows)
    assert.ok(validBoard(b))
    assert.ok(!isStuck(b))
    assert.ok(validBoard(shuffleBoard(b)))
    const play=createBoard(lv)
    let guard=0
    while(!isCleared(play)&&guard++<400) {
      const pair=findPair(play)
      assert.ok(pair)
      removePair(play,pair[0],pair[1])
    }
    assert.ok(isCleared(play))
  }
})

test('pool progress is unified and legacy kinder saves migrate into it', () => {
  const s=newGame()
  assert.deepEqual(s.pool,{cleared:0,board:null})
  const saved=structuredClone(s)
  saved.pool={cleared:0,kinder:3,board:null}
  assert.equal(validate(saved).pool.cleared,3)
  assert.equal(validate(saved).pool.kinder,undefined)
  assert.deepEqual(validate(structuredClone(s)).pool,{cleared:0,board:null})
  assert.throws(()=>validate({...structuredClone(s),pool:{...s.pool,kinder:linkLevels.length+1}}))
})
