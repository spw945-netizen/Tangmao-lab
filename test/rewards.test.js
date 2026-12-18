import test from 'node:test'
import assert from 'node:assert/strict'
import {
  newGame, validate, question, quickQuestion, answerBall, timeoutBall, answerBoatFishing,
  boatGemChance, dailyStatus, digClam, garden, gather, feed, food,
  patPetMood, setSail, endBoatTrip, addSwimCost, spendFullness, recordBallResult, petCareStatus,
  moodValue, settleMood, canGoOut, adopt, animals, treasureValues, today
} from '../src/game.js'
import {nextQuestion} from '../src/math.js'
import {nextQuestion as gradeNextQuestion,valueOf} from '../src/gradeMath.js'
import {ballTimeLimit} from '../src/seaPlay.js'

const reload = s => validate(JSON.parse(JSON.stringify(s)))
const seeded = seed => () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296
const wrong = q => q.options.find(n => n !== q.answer)

test('三个选项的正确答案在左中右三个位置的分布基本均匀', () => {
  for (const make of [
    rng => nextQuestion('20', null, rng),
    rng => nextQuestion('plus', null, rng),
    rng => nextQuestion('100', null, rng),
    rng => gradeNextQuestion('g2a', null, rng)
  ]) {
    const rng = seeded(20261217)
    const counts = [0, 0, 0]
    const total = 3000
    for (let i = 0; i < total; i++) {
      const q = make(rng)
      assert.equal(q.options.length, 3)
      counts[q.options.indexOf(q.answer)]++
    }
    for (const n of counts) {
      assert.ok(n / total > .29 && n / total < .37, 'position distribution: ' + counts.join('/'))
    }
  }
})

test('快问快答按当前学段出题，答对前 10 题各 5 金币、答错或超时立即结束', t => {
  const s = newGame()
  for (let i = 0; i < 10; i++) {
    const q = quickQuestion(s)
    assert.equal(q.quiz, true)
    assert.equal(q.fishing, undefined)
    assert.equal(q.options.length, 3)
    assert.deepEqual(answerBall(s, q, q.answer), {miss:false,correct:true,coins:5,rewarded:true})
    assert.equal(answerBall(s, q, q.answer), null)
  }
  assert.equal(s.coins, 50)
  assert.equal(s.ballDay.paid, 10)
  assert.equal(dailyStatus(s).ball, 50)
  assert.equal(dailyStatus(s).ballLeft, 0)
  assert.equal(s.xp, 50)
  const extra = quickQuestion(s)
  assert.deepEqual(answerBall(s, extra, extra.answer), {miss:false,correct:true,coins:0,rewarded:false})
  assert.equal(s.coins, 50)
  // 每日击球金币达到上限后，人物经验也不再增加。
  assert.equal(s.xp, 50)

  const s2 = newGame()
  const missed = quickQuestion(s2)
  const n = wrong(missed)
  assert.deepEqual(answerBall(s2, missed, n), {miss:true,correct:false,coins:0,rewarded:false})
  assert.equal(missed.done, true)
  assert.equal(answerBall(s2, missed, missed.answer), null)
  assert.equal(s2.coins, 0)
  assert.equal(s2.recent[0].miss, true)

  const s3 = newGame()
  const timed = quickQuestion(s3)
  assert.deepEqual(timeoutBall(s3, timed), {miss:true,timeout:true})
  assert.equal(timed.done, true)
  assert.equal(answerBall(s3, timed, timed.answer), null)
  assert.equal(s3.recent[0].miss, true)

  // 快问快答三选一：幼儿园走加减法，小学按后台设置的年级题库出题。
  for (const group of ['k', 'p']) {
    const g = newGame()
    g.group = group
    g.difficulties[group] = group === 'k' ? '10' : 'g1a'
    g.level = group === 'k' ? '10' : '100'
    for (let i = 0; i < 40; i++) {
      const q = quickQuestion(g)
      assert.equal(q.quiz, true)
      assert.equal(q.fishing, undefined)
      assert.equal(q.options.length, 3)
      assert.equal(new Set(q.options).size, 3)
      assert.ok(q.options.includes(q.answer))
      if (group === 'k') {
        assert.ok(q.op === '+' || q.op === '-')
        assert.equal(q.answer, q.op === '+' ? q.a + q.b : q.a - q.b)
      } else if (q.prompt === undefined) {
        assert.equal(q.answer, valueOf(q))
      } else {
        assert.equal(typeof q.answer, 'string')
      }
    }
    assert.doesNotThrow(() => validate(structuredClone(g)))
  }
  assert.deepEqual(reload(s), s)
})

test('击球答题时间固定为 30 秒', () => {
  for (const hits of [0, 4, 5, 10, 15, 20, 60]) assert.equal(ballTimeLimit(hits), 30)
})

test('海上钓鱼沿用钓鱼玩法并每日最多钓到 2 颗随机宝石', () => {
  assert.equal(boatGemChance, .2)
  const s = newGame()
  for (let i = 0; i < 5; i++) {
    const q = question(s, 'greater')
    const low = i < 2 ? () => .1 : () => .9
    const res = answerBoatFishing(s, q, q.answer, low)
    assert.equal(res.miss, false)
    assert.equal(res.coins, 5)
    if (i < 2) assert.ok(Object.hasOwn(treasureValues, res.gem))
    else assert.equal(res.gem, '')
  }
  assert.equal(s.bag.silver, 2)
  assert.equal(s.fishingDay.gems, 2)
  assert.equal(s.fishingDay.count, 5)
  assert.equal(s.fishingDay.coins, 25)
  assert.equal(s.bag.fish, 5)
  assert.equal(dailyStatus(s).gems, 2)
  assert.equal(dailyStatus(s).gemsLeft, 0)
  const missQ = question(s, 'greater')
  assert.deepEqual(answerBoatFishing(s, missQ, wrong(missQ), () => .1), {miss:true})
  assert.equal(s.fishingDay.count, 6)
  assert.equal(s.bag.fish, 5)
  assert.deepEqual(reload(s), s)
  // 每日前 10 次钓鱼（答错也算一次）可获金币：第 6 次答错后，只剩 4 次奖励次数。
  for (let i = 0; i < 5; i++) {
    const q = question(s, 'greater')
    answerBoatFishing(s, q, q.answer, () => .9)
  }
  assert.equal(s.fishingDay.count, 11)
  assert.equal(s.fishingDay.coins, 45)
  assert.equal(dailyStatus(s).fishingLeft, 0)
  const capped = question(s, 'greater')
  assert.equal(answerBoatFishing(s, capped, capped.answer, () => .9).coins, 0)
})

test('点击伙伴每日最多触发 5 次心情 +1，未跟随不扣减，出海 -2 饱食，碰撞与击球记录首次有奖励', t => {
  let now = new Date(2028, 4, 6, 10, 0, 0).getTime()
  t.mock.method(Date, 'now', () => now)
  const s = newGame()
  const p = s.friends.dog
  const step = 7 * 24 * 60 * 60 * 1000 / 100
  p.moodUntil = now
  assert.equal(petCareStatus(s, now).mood, 0)
  // 未跟随人物时，所有饱食和心情减少操作都不生效。
  assert.equal(spendFullness(s, 5, 'dog', now), 0)
  assert.equal(p.fullness, 80)
  assert.equal(addSwimCost(s), 0)
  assert.equal(p.fullness, 80)
  const solo = setSail(s, now)
  assert.equal(solo.withPet, false)
  assert.equal(solo.fullness, 0)
  assert.equal(solo.first, false)
  assert.equal(p.fullness, 80)
  assert.equal(s.careDay.boat, false)

  for (let i = 0; i < 5; i++) {
    assert.deepEqual(patPetMood(s, 'dog', now), {mood:1, capped:false, left:4 - i})
  }
  assert.deepEqual(patPetMood(s, 'dog', now), {mood:0, capped:true, left:0})
  assert.equal(moodValue(p, now), 5)

  const sail = setSail(s, now)
  assert.equal(sail.withPet, true)
  assert.equal(sail.fullness, -2)
  assert.equal(sail.first, true)
  assert.equal(sail.mood, 5)
  assert.equal(p.fullness, 78)
  assert.equal(petCareStatus(s, now).mood, 10)
  const sail2 = setSail(s, now)
  assert.equal(sail2.fullness, -2)
  assert.equal(sail2.first, false)
  assert.equal(sail2.mood, 0)
  assert.equal(p.fullness, 76)
  assert.equal(endBoatTrip(s, true, now).gain, 2)
  assert.equal(moodValue(p, now), 12)
  assert.equal(endBoatTrip(s, false, now).gain, 1)
  assert.equal(moodValue(p, now), 13)

  // 跟随游泳不再消耗饱食：调用后饱食保持不变。
  assert.equal(addSwimCost(s), 0)
  assert.equal(p.fullness, 76)
  // 饱食低于 10 后不再跟随，消耗不生效。
  p.fullness = 1
  assert.equal(spendFullness(s, 5), 0)
  assert.equal(p.fullness, 1)
  p.fullness = 80

  p.moodUntil = now
  // 每天第一局击球只建立今日最高连击基线，不算创纪录、不给额外宝石。
  const baseline = recordBallResult(s, 3, now)
  assert.deepEqual(baseline, {record:false, best:3, mood:0, first:false, gem:''})
  assert.equal(s.ballPlayed, true)
  assert.equal(s.ballDay.plays, 1)
  assert.equal(s.careDay.record, false)
  assert.equal(moodValue(p, now), 0)
  assert.equal(s.ballBest, 3)
  assert.deepEqual(recordBallResult(s, 2, now), {record:false, best:3, mood:0, first:false, gem:''})
  // 第二局刷新今日最高到 5 次，但连击未超过 10 次，不给创纪录额外宝石。
  const lowRecord = recordBallResult(s, 5, now, () => 0)
  assert.deepEqual(lowRecord, {record:false, best:5, mood:0, first:false, gem:''})
  assert.equal(s.bag.silver ?? 0, 0)
  assert.equal(s.ballBest, 5)
  assert.equal(moodValue(p, now), 0)
  // 之后连击 11 次超过今日最高且超过 10 次：当日首次创纪录额外给一颗宝石与 10 心情。
  const broke = recordBallResult(s, 11, now, () => 0)
  assert.deepEqual(broke, {record:true, best:11, mood:10, first:true, gem:'silver'})
  assert.equal(s.bag.silver, 1)
  assert.equal(s.ballBest, 11)
  assert.equal(moodValue(p, now), 10)
  // 同一天再次刷新纪录只更新最高连击，不再额外给宝石或心情。
  assert.deepEqual(recordBallResult(s, 12, now, () => 0), {record:true, best:12, mood:0, first:false, gem:''})
  assert.equal(s.bag.silver, 1)
  assert.equal(moodValue(p, now), 10)

  // 次日重置：摸伙伴次数与首次奖励重新计算；第一局刷新今日纪录但不算创纪录，第二局连击超过 10 次才额外给宝石。
  now += 24 * 60 * 60 * 1000
  assert.deepEqual(patPetMood(s, 'dog', now), {mood:1, capped:false, left:4})
  assert.equal(setSail(s, now).first, true)
  const nextBaseline = recordBallResult(s, 7, now, () => 0)
  assert.deepEqual(nextBaseline, {record:false, best:7, mood:0, first:false, gem:''})
  assert.equal(s.ballDay.plays, 1)
  assert.equal(s.bag.silver, 1)
  const nextRecord = recordBallResult(s, 12, now, () => 0)
  assert.equal(nextRecord.record, true)
  assert.equal(nextRecord.first, true)
  assert.equal(nextRecord.mood, 10)
  assert.equal(nextRecord.gem, 'silver')
  assert.equal(s.bag.silver, 2)
  assert.equal(step > 0, true)
})

test('挖蛤蜊、收菜、摘苹果首次各加 5 心情，挖蛤蜊只在挖开沙坑时扣 1 饱食', t => {
  const now = new Date(2028, 4, 7, 9, 0, 0).getTime()
  t.mock.method(Date, 'now', () => now)
  const step = 7 * 24 * 60 * 60 * 1000 / 100
  const s = newGame()
  const p = s.friends.dog
  p.moodUntil = now + step
  const {target, needed} = s.sand
  let result
  for (let n = 0; n < needed - 1; n++) {
    result = digClam(s, target, () => 0)
    assert.equal(result.kind, 'digging')
  }
  assert.equal(p.fullness, 80)
  assert.equal(moodValue(p, now), 1)
  result = digClam(s, target, () => 0)
  assert.notEqual(result.kind, 'digging')
  assert.equal(p.fullness, 79)
  assert.equal(moodValue(p, now), 6)
  // 同一天继续挖坑：每次都扣 1 饱食，但心情不再增加。
  const nextTarget = s.sand.target
  for (let n = 0; n < s.sand.needed; n++) digClam(s, nextTarget, () => 0)
  assert.equal(p.fullness, 78)
  assert.equal(moodValue(p, now), 6)

  p.moodUntil = now + step
  assert.ok(garden(s, 0, 'pick', now))
  assert.equal(moodValue(p, now), 6)
  p.moodUntil = now + step
  s.plots[1] = {kind: 'berry', end: now}
  assert.ok(garden(s, 1, 'pick', now))
  assert.equal(moodValue(p, now), 1)

  s.friends.dog.moodUntil = now + step
  assert.equal(gather(s, 'apple'), 1)
  assert.equal(moodValue(p, now), 6)
  s.friends.dog.moodUntil = now + step
  assert.equal(gather(s, 'apple'), 1)
  assert.equal(moodValue(p, now), 1)

  // 宠物未跟随时挖蛤蜊不扣饱食也不加心情。
  p.fullness = 9
  p.moodUntil = now + step
  const round = s.sand
  const beforeDig = p.fullness
  for (let n = 0; n < round.needed; n++) digClam(s, round.target, () => 0)
  assert.equal(p.fullness, beforeDig)
  p.fullness = 80

  p.fullness = 100
  s.bag.apple = 1
  assert.equal(feed(s, 'apple', now), null)
  assert.equal(s.bag.apple, 1)
  assert.equal(p.fullness, 100)
  assert.ok(food.includes('apple'))
  assert.deepEqual(reload(s), s)
})

test('饱食低于 40 且跟随人物时心情每分钟 -2，未跟随或喂饱后停止', t => {
  let now = new Date(2028, 4, 8, 9, 0, 0).getTime()
  t.mock.method(Date, 'now', () => now)
  const step = 7 * 24 * 60 * 60 * 1000 / 100
  const s = newGame()
  const p = s.friends.dog
  p.fullness = 39
  p.moodUntil = now + 100 * step
  assert.equal(settleMood(p, now), 0)
  assert.equal(p.hungryAt, now)
  now += 60 * 1000
  assert.equal(settleMood(p, now), 2)
  assert.equal(moodValue(p, now), 98)
  assert.equal(p.moodUntil, now - 60 * 1000 + 98 * step)
  now += 60 * 1000
  assert.equal(settleMood(p, now), 2)
  assert.equal(moodValue(p, now), 96)

  // 饱食降到 10 以下不再跟随：掉心情暂停。
  p.fullness = 9
  now += 5 * 60 * 1000
  assert.equal(settleMood(p, now), 0)
  assert.equal(p.hungryAt, 0)
  const paused = moodValue(p, now)
  now += 5 * 60 * 1000
  assert.equal(settleMood(p, now), 0)
  assert.ok(paused - moodValue(p, now) <= 1)

  // 喂到饱食 >= 40 后不再掉心情。
  p.fullness = 20
  s.bag.apple = 1
  now += 60 * 1000
  assert.ok(feed(s, 'apple', now))
  assert.equal(p.fullness, 40)
  assert.equal(p.hungryAt, 0)
  const fullMood = moodValue(p, now)
  now += 10 * 60 * 1000
  assert.equal(settleMood(p, now), 0)
  assert.equal(p.hungryAt, 0)
  assert.ok(fullMood - moodValue(p, now) <= 1)
  assert.deepEqual(reload(s), s)
})

test('饱食低于 40 只按分钟掉心情且最低 40，回家休息不自动恢复饱食', t => {
  let now = new Date(2028, 4, 9, 9, 0, 0).getTime()
  t.mock.method(Date, 'now', () => now)
  const step = 7 * 24 * 60 * 60 * 1000 / 100
  const s = newGame()
  const p = s.friends.dog
  p.fullness = 45
  p.moodUntil = now + 100 * step

  // 饱食减少本身不再同步扣心情（即使降到 40 以下）。
  assert.equal(spendFullness(s, 10, 'dog', now), 10)
  assert.equal(p.fullness, 35)
  assert.equal(moodValue(p, now), 100)
  assert.equal(spendFullness(s, 2, 'dog', now), 2)
  assert.equal(p.fullness, 33)
  assert.equal(moodValue(p, now), 100)

  // 每分钟 -2，最低扣到 40。
  now += 60 * 1000
  assert.equal(settleMood(p, now), 2)
  assert.equal(moodValue(p, now), 98)

  // 饱食低于 10 自动回家休息，心情按分钟最低 40。
  p.fullness = 10
  p.hungryAt = 0
  p.moodUntil = now + 40 * step
  assert.equal(spendFullness(s, 2, 'dog', now), 2)
  assert.equal(p.fullness, 8)
  assert.equal(p.resting, true)
  assert.equal(moodValue(p, now), 40)

  // 回家休息后：饱食与心情的减少操作均不生效，且不会自动恢复饱食。
  assert.equal(spendFullness(s, 3, 'dog', now), 0)
  assert.equal(addSwimCost(s), 0)
  assert.equal(p.fullness, 8)
  now += 42 * 60 * 1000
  assert.equal(p.fullness, 8)
  assert.equal(p.resting, true)
  assert.equal(canGoOut(p, now), false)
  assert.equal(settleMood(p, now), 0)

  // 休息期间不再按分钟掉心情。
  p.fullness = 30
  p.hungryAt = 0
  p.moodUntil = now + 100 * step
  assert.equal(settleMood(p, now), 0)

  // 饱食低于 40 且跟随（未休息）时每分钟 -2，但最低到 40。
  p.resting = false
  p.fullness = 20
  p.hungryAt = 0
  p.moodUntil = now + 42 * step
  assert.equal(settleMood(p, now), 0)
  now += 60 * 1000
  assert.equal(settleMood(p, now), 2)
  assert.equal(moodValue(p, now), 40)
  now += 60 * 1000
  assert.equal(settleMood(p, now), 0)
  assert.equal(moodValue(p, now), 40)
})

test('unlocking a new pet keeps each pet own fullness and mood for pet care status', t => {
  const now = new Date(2028, 4, 10, 9, 0, 0).getTime()
  t.mock.method(Date, 'now', () => now)
  const step = 7 * 24 * 60 * 60 * 1000 / 100
  const s = newGame()
  s.coins = animals.cat.price
  assert.ok(adopt(s, 'cat'))
  const dog = s.friends.dog, cat = s.friends.cat
  dog.fullness = 11
  dog.moodUntil = now + 70 * step
  cat.fullness = 66
  cat.moodUntil = now + 33 * step
  assert.deepEqual(petCareStatus(s, now), {fullness: 66, mood: 33, hungry: false, sad: true, resting: false})
  assert.deepEqual(petCareStatus(s, now, 'dog'), {fullness: 11, mood: 70, hungry: true, sad: false, resting: false})
  assert.equal(petCareStatus(s, now, 'cat').fullness, 66)
})
