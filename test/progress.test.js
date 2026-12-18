import test from 'node:test'
import assert from 'node:assert/strict'
import {newGame,validate,question,quickQuestion,answer,answerFishing,answerBall,greaterLimit,cropQuestion,answerCrop,difficultyList,gradeLevels} from '../src/game.js'
import {greaterQuestion} from '../src/kindergarten.js'
import {readQuestion} from '../src/math.js'
import {valueOf} from '../src/gradeMath.js'
import {makeDemoSave} from '../src/demo.js'

const reload = s => validate(JSON.parse(JSON.stringify(s)))
const LIMITS = {'10':10,'20':20,'50':50,'100':100}

function seeded(seed) {
  return () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296
}
function withLevel(level) {
  const s = newGame()
  s.group = 'k'
  s.level = level
  s.difficulties = {k: level, p: 'g1a'}
  return s
}

test('答题箱只出加减法，不再混入比大小和数数', () => {
  for (const [level,limit] of Object.entries(LIMITS)) {
    const s = withLevel(level)
    for (let i=0;i<300;i++) {
      const q = question(s)
      assert.equal(q.kind, undefined)
      assert.ok(q.op === '+' || q.op === '-')
      assert.equal(q.answer, q.op === '+' ? q.a+q.b : q.a-q.b)
      assert.ok(q.a <= limit && q.b <= limit && q.answer <= limit)
      assert.equal(new Set(q.options).size,3)
      assert.ok(readQuestion(q).length>0)
    }
  }
})

test('难度完全由家长后台设置，连续答对 100 题也不自动升档', () => {
  const s = withLevel('10')
  for (let i=0;i<100;i++) {
    const q = question(s)
    assert.ok(q.a<=10 && q.b<=10 && q.answer<=10)
    assert.ok(answer(s,q,q.answer))
  }
  assert.equal(s.level,'10')
  assert.equal(s.mathStep,undefined)
  assert.equal(s.mathStreak,undefined)
  assert.equal(reload(s).level,'10')
  const parent = withLevel('100')
  assert.ok(difficultyList('k').some(d=>d.level==='100'))
  assert.equal(parent.level,'100')
})

test('答错或重试改对都不改变难度档位', () => {
  const s = withLevel('20')
  for (let i=0;i<4;i++) {
    const q = question(s)
    assert.ok(answer(s,q,q.answer))
  }
  const q = question(s)
  assert.equal(answer(s,q,q.options.find(n=>n!==q.answer)).miss,true)
  const retry = question(s)
  assert.ok(answer(s,retry,retry.answer))
  assert.equal(s.level,'20')
  const count = question(s,'count')
  assert.ok(answer(s,count,count.answer))
  const bigger = question(s,'greater')
  assert.ok(answer(s,bigger,bigger.answer))
  s.plots[0] = {kind:'carrot',end:Date.now()+3600000}
  const crop = cropQuestion(s,0)
  assert.ok(crop)
  assert.ok(answerCrop(s,crop,crop.answer))
  assert.equal(s.level,'20')
})

test('比大小的数字上限随难度提升，并始终控制在 100 以内', () => {
  for (const limit of [10,20,50,100]) {
    const rng = seeded(limit*37)
    let maxSeen = 0
    for (let i=0;i<1500;i++) {
      const q = greaterQuestion(rng,limit)
      assert.equal(q.kind,'greater')
      assert.equal(q.answer,q.a+q.b)
      assert.ok(q.answer>limit*0)
      assert.ok(q.answer<=limit)
      assert.ok(q.options.every(n=>n===q.answer||n<=q.a))
      maxSeen = Math.max(maxSeen,q.answer)
    }
    assert.ok(maxSeen>=limit-2)
  }
  assert.deepEqual(['10','20','50','100'].map(greaterLimit),[10,20,50,100])
})

test('家长选择年级后，答题箱、钓鱼和击球都按该档年级题库出题并能记分', () => {
  const s = newGame()
  s.group='p';s.level='100'
  for (const code of Object.keys(gradeLevels)) {
    s.difficulties.p=code
    assert.equal(s.difficulties.p,code)
    for (let i=0;i<12;i++) {
      const chest = question(s)
      assert.equal(chest.options.length,3)
      assert.ok(chest.options.includes(chest.answer))
      assert.ok(readQuestion(chest).length>0)
      assert.ok(answer(s,chest,chest.answer))

      const fish = question(s,'greater')
      assert.equal(fish.fishing,true)
      assert.equal(fish.options.length,3)
      assert.equal(new Set(fish.options).size,3)
      assert.notEqual(answerFishing(s,fish,fish.answer),null)

      const ball = quickQuestion(s)
      assert.equal(ball.quiz,true)
      assert.equal(ball.fishing,undefined)
      assert.equal(ball.options.length,3)
      assert.equal(answerBall(s,ball,ball.answer).correct,true)

      for (const q of [chest,fish,ball]) {
        if (q.prompt===undefined) assert.equal(q.answer,valueOf(q))
        else assert.equal(typeof q.answer,'string')
      }
    }
  }
  assert.doesNotThrow(()=>validate(structuredClone(s)))
})

test('幼儿园钓鱼保留比大小，两条鱼即可作答', () => {
  const k = withLevel('10')
  for (let i=0;i<300;i++) {
    const q = question(k,'greater')
    assert.equal(q.kind,'greater')
    assert.equal(q.options.length,2)
    assert.equal(new Set(q.options).size,2)
    assert.equal(q.fishing,true)
  }
})

test('旧存档的连对字段被清除，体验档展示小学一年级上册', () => {
  const s = newGame()
  const legacy = JSON.parse(JSON.stringify(s))
  legacy.mathStep = 3
  legacy.mathStreak = 2
  const migrated = reload(legacy)
  assert.equal(migrated.mathStep,undefined)
  assert.equal(migrated.mathStreak,undefined)
  const demo = makeDemoSave()
  assert.equal(demo.level,'100')
  assert.equal(demo.group,'p')
  assert.equal(demo.difficulties.p,'g1a')
})
