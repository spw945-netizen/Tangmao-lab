import test from 'node:test'
import assert from 'node:assert/strict'
import {nextQuestion,readQuestion,expressionText,valueOf,isText} from '../src/math.js'

function seeded(seed) {
  return () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296
}

const levels = ['g1a', 'g1b', 'g2a', 'g2b', 'g3a', 'g3b', 'g4a', 'g4b', 'g5a', 'g5b', 'g6a', 'g6b']

function check(q) {
  assert.ok(q && Array.isArray(q.options), 'question and options')
  assert.equal(q.options.length, 3)
  assert.equal(new Set(q.options.map(String)).size, 3)
  assert.ok(q.options.some(n => String(n) === String(q.answer)))
  assert.ok(!String(q.options.join('')).includes('undefined'))
  if (isText(q)) {
    assert.equal(typeof q.prompt, 'string')
    assert.ok(q.prompt.trim().length > 0)
    assert.equal(typeof q.answer, 'string')
    assert.ok(q.answer.trim().length > 0)
    for (const option of q.options) assert.equal(typeof option, 'string')
  } else {
    assert.ok(['+', '-', '×', '÷'].includes(q.op))
    assert.equal(q.answer, valueOf(q))
    for (const n of [q.a, q.b, ...(q.c === undefined ? [] : [q.c]), ...q.options]) {
      assert.ok(Number.isFinite(n) && n >= 0 && n <= 100000000)
    }
    if (q.op === '÷') assert.ok(Number.isInteger(q.answer))
  }
}

for (const level of levels) {
  test(level + ' produces complete questions with three distinct options', () => {
    const rng = seeded(1234)
    let text = 0, arithmetic = 0
    for (let i = 0; i < 2000; i++) {
      const q = nextQuestion(level, null, rng)
      check(q)
      if (isText(q)) text++
      else arithmetic++
    }
    assert.ok(text > 100, 'text questions')
    assert.ok(arithmetic > 100, 'arithmetic questions')
  })

  test(level + ' handles constant random sources at both edges', () => {
    for (const value of [0, .25, .5, .99, 1 - Number.EPSILON]) {
      for (let i = 0; i < 20; i++) check(nextQuestion(level, null, () => value))
    }
  })
}

test('the semester banks follow the requested grade order', () => {
  const rng = seeded(2026)
  const prompts = Object.fromEntries(levels.map(level => {
    const list = []
    for (let i = 0; i < 300; i++) list.push(nextQuestion(level, null, rng))
    return [level, list]
  }))
  assert.ok(prompts.g1a.some(q => q.prompt && /钟面|个十|比/.test(q.prompt)))
  assert.ok(prompts.g1b.some(q => q.prompt && /三角形|元|规律/.test(q.prompt)))
  assert.ok(prompts.g2a.some(q => q.prompt && /米|角|时/.test(q.prompt)))
  assert.ok(prompts.g2b.some(q => q.prompt && /千克|余数|平移/.test(q.prompt)))
  assert.ok(prompts.g3a.some(q => q.prompt && /秒|周长|吨/.test(q.prompt)))
  assert.ok(prompts.g3b.some(q => q.prompt && /面积|年|方向|角/.test(q.prompt)))
  assert.ok(prompts.g4a.some(q => q.prompt && /万|公顷|梯形|统计/.test(q.prompt)))
  assert.ok(prompts.g4b.some(q => q.prompt && /小数|三角形|鸡兔|平均|运算/.test(q.prompt)))
  assert.ok(prompts.g5a.some(q => q.prompt && /小数|方程|面积|植树|数对|可能/.test(q.prompt)))
  assert.ok(prompts.g5b.some(q => q.prompt && /分数|体积|表面积|次品|旋转/.test(q.prompt)))
  assert.ok(prompts.g6a.some(q => q.prompt && /分数|圆|百分数|比|方向/.test(q.prompt)))
  assert.ok(prompts.g6b.some(q => q.prompt && /负数|折|圆柱|圆锥|比例|抽屉|球/.test(q.prompt)))
})

test('speech uses natural Chinese numbers for arithmetic questions', () => {
  assert.equal(readQuestion({a:0, op:'+', b:7}), '零加上七，等于几？')
  assert.equal(readQuestion({a:10, op:'-', b:9}), '十减去九，等于几？')
  assert.equal(readQuestion({a:17, op:'+', b:3}), '十七加上三，等于几？')
  assert.equal(readQuestion({a:50, op:'-', b:26}), '五十减去二十六，等于几？')
  assert.equal(readQuestion({a:100, op:'-', b:28}), '一百减去二十八，等于几？')
  assert.equal(readQuestion({a:90, op:'-', b:20}), '九十减去二十，等于几？')
  assert.equal(readQuestion({a:1005, op:'+', b:0}), '一千零五加上零，等于几？')
  assert.equal(readQuestion({a:10000, op:'-', b:1}), '一万减去一，等于几？')
  assert.equal(readQuestion({a:98901, op:'-', b:1}), '九万八千九百零一减去一，等于几？')
  assert.equal(readQuestion({a:236, op:'×', b:47}), '二百三十六乘以四十七，等于几？')
  assert.equal(readQuestion({a:768, op:'÷', b:24}), '七百六十八除以二十四，等于几？')
  assert.equal(readQuestion({a:3.7, op:'+', b:2.45}), '三点七加上二点四五，等于几？')
  assert.equal(readQuestion({a:25, op:'+', b:15, op2:'×', c:4}), '二十五加上十五乘以四，等于几？')
})

test('word questions read their own prompt and keep a readable expression view', () => {
  const q = {prompt:'1 元等于多少角？', answer:'10', options:['10','5','100']}
  assert.equal(readQuestion(q), '1 元等于多少角？')
  assert.equal(expressionText({a:50, op:'-', b:26}), '50 − 26')
  assert.equal(expressionText({a:25, op:'+', b:15, op2:'×', c:4}), '25 + 15 × 4')
})
