import test from 'node:test'
import assert from 'node:assert/strict'
import {
  newGame,validate,question,answer,answerFishing,answerBoatFishing,dailyStatus
} from '../src/game.js'
import {makePanel,fishing} from '../src/views.js'

const reload=s=>validate(JSON.parse(JSON.stringify(s)))
const wrong=q=>q.options.find(n=>n!==q.answer)

test('答题箱答错也消耗一次每日金币奖励次数，摘苹果答错不受影响',()=>{
  const s=newGame()
  s.limit=5
  let q=question(s)
  assert.deepEqual(answer(s,q,wrong(q)),{miss:true,correct:false,coins:0,bonus:false,rewarded:false})
  assert.equal(s.daily.count,1)
  assert.equal(s.daily.math,0)
  assert.equal(dailyStatus(s).used,1)
  assert.equal(dailyStatus(s).left,4)
  assert.equal(s.coins,0)
  assert.deepEqual(reload(s),s)
  // 剩余 4 次答对都能得到金币，第 5 次答题机会已被答错用掉。
  for(let i=0;i<4;i++){
    q=question(s)
    assert.deepEqual(answer(s,q,q.answer),{coins:5,bonus:false,rewarded:true})
  }
  assert.equal(s.coins,20)
  assert.equal(dailyStatus(s).used,5)
  assert.equal(dailyStatus(s).left,0)
  q=question(s)
  assert.equal(answer(s,q,q.answer).rewarded,false)
  // 达到上限后答错不会继续增加已用次数。
  q=question(s)
  answer(s,q,wrong(q))
  assert.equal(s.daily.count,5)
  assert.deepEqual(reload(s),s)
  // 摘苹果答错不消耗答题箱金币次数。
  const b=newGame()
  b.limit=5
  const apple=question(b,'apple')
  answer(b,apple,wrong(apple))
  assert.equal(b.daily.count,0)
  assert.equal(dailyStatus(b).left,5)
  assert.equal(b.appleDay.coins,0)
  assert.deepEqual(reload(b),b)
})

test('钓鱼（含海上钓鱼）每天前 10 次抛竿才有金币，答错同样消耗次数',()=>{
  const s=newGame()
  let q=question(s,'greater')
  assert.deepEqual(answerFishing(s,q,wrong(q)),{miss:true})
  assert.equal(s.fishingDay.count,1)
  assert.equal(s.fishingDay.coins,0)
  assert.equal(dailyStatus(s).fishingLeft,45)
  for(let i=0;i<9;i++){
    q=question(s,'greater')
    const res=answerFishing(s,q,q.answer)
    assert.equal(res.coins,5)
    assert.equal(res.rewarded,true)
  }
  assert.equal(s.fishingDay.count,10)
  assert.equal(s.fishingDay.coins,45)
  assert.equal(dailyStatus(s).fishingLeft,0)
  // 第 11 次起仍能钓鱼、得小鱼与经验，但不再获得金币。
  q=question(s,'greater')
  const extra=answerFishing(s,q,q.answer)
  assert.equal(extra.coins,0)
  assert.equal(extra.rewarded,false)
  assert.equal(extra.miss,false)
  assert.equal(s.fishingDay.count,11)
  assert.equal(s.fishingDay.coins,45)
  assert.equal(s.bag.fish,10)
  assert.equal(s.daily.count,0)
  assert.deepEqual(reload(s),s)

  // 海上钓鱼与普通钓鱼共用同一份每日金币次数。
  const boat=newGame()
  let bq=question(boat,'greater')
  assert.deepEqual(answerBoatFishing(boat,bq,wrong(bq),()=>.9),{miss:true})
  assert.equal(dailyStatus(boat).fishingLeft,45)
  for(let i=0;i<9;i++){
    bq=question(boat,'greater')
    assert.equal(answerBoatFishing(boat,bq,bq.answer,()=>.9).coins,5)
  }
  assert.equal(boat.fishingDay.count,10)
  assert.equal(boat.fishingDay.coins,45)
  assert.equal(dailyStatus(boat).fishingLeft,0)
  assert.deepEqual(reload(boat),boat)
})

test('奖励页不再显示冗长的玩法说明文字，进度条仍保留',()=>{
  const s=newGame()
  const info=makePanel(s,'rewards')
  assert.ok(!info.html.includes('cash-note'))
  assert.ok(!info.html.includes('祈福、卖宝藏的金币另算'))
  assert.ok(info.html.includes('cash-line'))
  assert.ok(info.html.includes('0 / 50'))
})

test('长题目钓鱼时按长度缩小字号，答完后答案与题目同段换行而不是另起一行',()=>{
  const s=newGame()
  const prompt='复式统计表：三(1)班故事书 10 本、连环画 11 本，三(2)班故事书 10 本。两个班故事书一共多少本？'
  const q={prompt,answer:'21本',options:['21本','20本'],tried:[],done:false}
  assert.ok(fishing(q,s).html.includes('catch-sum word xlong'))
  q.done=true;q.reward={miss:false,coins:5,rewarded:true}
  const html=fishing(q,s).html
  assert.ok(html.includes('catch-sum word xlong'))
  assert.ok(html.includes('<span class="ans">答案：21本</span>'))
  assert.ok(!html.includes('<br>答案'))
  const mid={prompt:'停车场有 12 辆车，开走 4 辆，又开来 5 辆，现在一共有多少辆车？',answer:'13辆',options:['13辆','12辆'],tried:[],done:false}
  assert.ok(fishing(mid,s).html.includes('catch-sum word midword'))
  const short={prompt:'树上有 5 只鸟，又飞来 3 只，一共有多少只？',answer:'8只',options:['8只','7只'],tried:[],done:false}
  assert.ok(fishing(short,s).html.includes('class="route catch-sum word"'))
})
