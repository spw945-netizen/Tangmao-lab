import test from 'node:test'
import assert from 'node:assert/strict'
import {groups,groupOf,stages,stageOf,difficulties,difficultyList,difficultyOf,rewardLimits,newGame,validate,levels,gradeLevels} from '../src/game.js'
import {makeDemoSave} from '../src/demo.js'

test('学段固定为幼儿园、小学，旧接口 stages/stageOf 等价',()=>{
  assert.deepEqual(groups.map(g=>g.level),['k','p'])
  assert.deepEqual(groups.map(g=>g.label),['幼儿园','小学'])
  assert.equal(stages,groups)
  assert.equal(stageOf,groupOf)
  for(const g of groups){
    assert.ok(g.label.length>0)
    assert.equal(groupOf(g.level),g)
  }
  assert.equal(groupOf('missing').level,'k')
  assert.equal(groupOf(undefined).level,'k')
})

test('每个学段拥有自己的难度选项，先选学段再选难度',()=>{
  assert.deepEqual(Object.keys(difficulties),['k','p'])
  assert.deepEqual(difficultyList('k').map(d=>d.label),['10 以内','20 以内','50 以内','100 以内'])
  assert.deepEqual(difficultyList('p').map(d=>d.label),[
    '一年级上','一年级下','二年级上','二年级下','三年级上','三年级下',
    '四年级上','四年级下','五年级上','五年级下','六年级上','六年级下'
  ])
  assert.equal(difficultyList('p').length,12)
  assert.deepEqual(difficultyList('p').map(d=>d.level),Object.keys(gradeLevels))
  for(const g of groups){
    const list=difficultyList(g.level)
    assert.ok(list.length>=4)
    for(const d of list){
      assert.ok(Object.hasOwn(levels,String(d.range)))
      assert.equal(difficultyOf(g.level,d.level),d)
    }
    assert.equal(difficultyOf(g.level,'missing'),list[0])
  }
  assert.equal(difficultyList('missing'),difficultyList('k'))
})

test('切换学段与难度后存档仍然合法，且数字范围随之更新',()=>{
  for(const g of groups)for(const d of difficultyList(g.level)){
    const s=makeDemoSave()
    s.group=g.level
    s.difficulties={...s.difficulties,[g.level]:d.level}
    s.level=String(d.range)
    assert.doesNotThrow(()=>validate(s),g.label+' / '+d.label)
    assert.equal(groupOf(s.group).label,g.label)
    assert.equal(difficultyOf(s.group,s.difficulties[g.level]).label,d.label)
  }
})

test('v3 旧档迁移到分组难度：幼儿园沿用范围，小学按原档位映射年级',()=>{
  const s=newGame()
  const legacy=JSON.parse(JSON.stringify(s))
  delete legacy.group
  delete legacy.difficulties
  legacy.level='20'
  legacy.rangeVersion=3
  legacy.mathStep=3
  legacy.mathStreak=2
  const migrated=validate(legacy)
  assert.equal(migrated.group,'p')
  assert.equal(migrated.difficulties.p,'g2a')
  assert.equal(migrated.level,'100')
  assert.equal(migrated.mathStep,undefined)
  assert.equal(migrated.mathStreak,undefined)
  assert.equal(validate(structuredClone(migrated)).difficulties.p,'g2a')
  const oldK=JSON.parse(JSON.stringify(s))
  oldK.group='k'
  delete oldK.difficulties
  oldK.level='20'
  oldK.rangeVersion=3
  const k=validate(oldK)
  assert.equal(k.group,'k')
  assert.equal(k.difficulties.k,'20')
  assert.equal(k.level,'20')
})

test('每日奖励档位与家长后台选项保持一致',()=>{
  assert.deepEqual(rewardLimits,[5,10,15,20,30])
  const s=newGame()
  for(const n of rewardLimits){
    s.limit=n
    assert.doesNotThrow(()=>validate(s))
  }
})

test('新游戏默认幼儿园 10 以内，旧初中存档迁移到小学',()=>{
  const s=newGame()
  assert.equal(s.group,'k')
  assert.equal(s.level,'10')
  assert.equal(s.difficulties.k,'10')
  assert.equal(s.difficulties.p,'g1a')
  assert.deepEqual(difficulties.k.map(d=>d.label),['10 以内','20 以内','50 以内','100 以内'])
  const legacy=structuredClone(s)
  legacy.group='j'
  legacy.difficulties={k:'10',p:'g1',j:'j1a'}
  legacy.level='100'
  legacy.rangeVersion=4
  const migrated=validate(legacy)
  assert.equal(migrated.group,'p')
  assert.equal(migrated.level,'100')
  assert.equal(migrated.difficulties.p,'g1a')
  assert.equal(migrated.difficulties.j,undefined)
})
