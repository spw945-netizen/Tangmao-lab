import test from 'node:test'
import assert from 'node:assert/strict'
import {makeDemoSave} from '../src/demo.js'
import {validate,playerRank,animals,rewardLimits} from '../src/game.js'
import {linkLevels as poolLevels} from '../src/link.js'
import {mushroomLevels} from '../src/mushroom.js'

test('demo save passes the game validator', () => {
  const s = makeDemoSave()
  assert.doesNotThrow(() => validate(structuredClone(s)))
})

test('demo save unlocks full level, wealth and collection', () => {
  const s = makeDemoSave()
  assert.equal(playerRank(s).level, 30)
  assert.ok(s.coins > 1000000)
  assert.equal(s.level, '100')
  assert.equal(s.ownsShip, true)
  assert.equal(s.reefStars, 7)
  assert.equal(s.pool.cleared, poolLevels.length)
  assert.equal(s.mushroom.level, mushroomLevels.length)
  assert.equal(s.mushroom.invitation, true)
  assert.deepEqual(Object.keys(s.friends).sort(), Object.keys(animals).sort())
  assert.equal(s.residents.length, 5)
  assert.ok(Object.keys(s.bag).length > 20)
})

test('demo save keeps daily counters clean for cross-field validation', () => {
  const s = makeDemoSave()
  assert.equal(s.xpDay.count, 0)
  assert.equal(s.daily.count, 0)
  assert.equal(s.total, 0)
  assert.equal(s.recent.length, 0)
  assert.ok(rewardLimits.includes(s.limit))
})
