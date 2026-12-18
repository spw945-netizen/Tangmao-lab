import test from 'node:test'
import assert from 'node:assert/strict'
import {
  SEA,POOL,GRAVITY,BALL_APEX,MID_GAP,PET_SPEED,PET_MIN_SPEED,
  clampSea,seaLapStep,seaAllowed,clampPool,clampSide,inPool,flightTime,landingPoint,
  hitToSide,startRally,swimClick,swimStep,resolveAsk,ballTimeLimit,
  serveBall,hitBall,stepBall,swimToward,makeSwim
} from '../src/seaPlay.js'

test('clampSea keeps the boat on the sea and rejects invalid input',()=>{
  assert.deepEqual(clampSea(-8,10),{x:-8,z:10})
  assert.deepEqual(clampSea(-100,10),{x:SEA.minX,z:10})
  assert.deepEqual(clampSea(-8,999),{x:-8,z:SEA.maxZ})
  assert.equal(clampSea(NaN,5),null)
  assert.equal(clampSea(5,undefined),null)
})

test('clampPool and inPool agree on the rounded-rectangle water',()=>{
  assert.deepEqual(clampPool(0,0),{x:0,z:0})
  assert.ok(inPool(0,0))
  assert.ok(inPool(POOL.halfX-.1,0))
  assert.equal(inPool(POOL.halfX+.5,0),false)
  assert.equal(inPool(0,POOL.halfZ+.5),false)
  const at=clampPool(9,9,.45)
  assert.ok(inPool(at.x,at.z))
  assert.ok(Math.hypot(at.x-(POOL.halfX-POOL.corner),at.z-(POOL.halfZ-POOL.corner))<=POOL.corner+.01)
})

test('hitBall launches the ball visibly upward at low strength inside the pool',()=>{
  const rng=()=>.5
  const ball=hitBall({x:5.4,z:4.1,y:.16},{x:3,z:2},{x:0,z:0},rng)
  assert.equal(ball.active,true)
  assert.ok(Math.abs(ball.vx)<=3.5&&Math.abs(ball.vz)<=3.5)
  assert.ok(ball.vy>4.5&&ball.vy<5.6)
  assert.ok(flightTime(ball)>1.75&&flightTime(ball)<2.25)
  assert.ok(inPool(ball.x,ball.z))
  const fast=hitBall({x:0,z:0,y:.16},{x:-1,z:0},{x:50,z:50},rng)
  assert.ok(Math.abs(fast.vx)<=3.5&&Math.abs(fast.vz)<=3.5)
})

test('flightTime and landingPoint predict where the ball comes down',()=>{
  assert.equal(GRAVITY,5.2)
  const ball={x:0,z:0,y:.14,vx:2,vz:-1,vy:3.6,active:true,rest:false}
  const t=flightTime(ball)
  assert.ok(t>1.3&&t<1.5)
  const land=landingPoint(ball)
  assert.ok(inPool(land.x,land.z))
  assert.ok(Math.abs(land.x-2*t)<.01&&Math.abs(land.z+t)<.01)
  assert.equal(landingPoint({active:false}),null)
})

test('serveBall lifts off away from both actors but stays reachable',()=>{
  let seed=0.137
  const rng=()=>{seed=(seed*9301+49297)%233280;return seed/233280}
  const girl={x:-2.4,z:1.1},pet={x:2.2,z:-.6}
  for(let i=0;i<60;i++){
    const ball=serveBall(girl,pet,rng)
    assert.equal(ball.active,true)
    assert.ok(inPool(ball.x,ball.z))
    assert.ok(ball.vy>4.5&&ball.vy<5.6)
    const apart=Math.min(Math.hypot(ball.x-girl.x,ball.z-girl.z),Math.hypot(ball.x-pet.x,ball.z-pet.z))
    assert.ok(apart>1.4,'起跳点要与人和宠物都有距离')
    const t=flightTime(ball)
    assert.ok(t>1.75&&t<2.25)
    const land=landingPoint(ball)
    const reach=Math.min(Math.hypot(land.x-girl.x,land.z-girl.z),Math.hypot(land.x-pet.x,land.z-pet.z))
    assert.ok(reach<2.6*t,'落点要来得及游过去')
    assert.ok(Math.hypot(land.x-ball.x,land.z-ball.z)>1.2,'球要有可见飞行距离')
  }
})

test('stepBall applies gravity, bounces and never leaves the pool',()=>{
  let ball={x:0,z:0,y:2,vx:3,vz:2,vy:0,active:true,rest:false}
  for(let i=0;i<400;i++){
    stepBall(ball,.016)
    assert.ok(inPool(ball.x,ball.z))
    assert.ok(ball.y>=.12-.001)
  }
  assert.ok(ball.rest||Math.abs(ball.vx)<.2)
})

test('swimToward moves at low speed inside the pool and reports arrival',()=>{
  const step=swimToward({x:0,z:0},{x:5,z:0},3,.016)
  assert.ok(step.x>0&&step.x<.1)
  assert.ok(inPool(step.x,step.z))
  const arrived=swimToward({x:1,z:1},{x:1,z:1},3,.016)
  assert.equal(arrived.arrived,true)
})

test('makeSwim starts with a resting ball, no hits and an idle game',()=>{
  const st=makeSwim()
  assert.equal(st.hits,0)
  assert.equal(st.playing,false)
  assert.equal(st.phase,'idle')
  assert.equal(st.ball.rest,true)
  assert.equal(st.ball.active,false)
  assert.ok(inPool(st.girl.x,st.girl.z))
  assert.ok(inPool(st.pet.x,st.pet.z))
})

function seeded(seed=0.137){
  let s=seed
  return ()=>{s=(s*9301+49297)%233280;return s/233280}
}
const STEP=1/60
function until(st,type,rng,limit=4000){
  for(let i=0;i<limit;i++){
    const events=swimStep(st,STEP,rng)
    const found=events.find(e=>e.type===type)
    if(found)return found
  }
  return null
}

test('clampSide keeps both halves inside the pool with a gap at the middle line',()=>{
  for(const side of [-1,1]){
    for(const [x,z] of [[0,0],[side*10,9],[-side*3,-2],[0,5],[-side*5,4],[side*4,3.8],[-side*4,-3.8]]){
      const at=clampSide(x,z,side)
      assert.ok(inPool(at.x,at.z),'point '+x+','+z+' stays in pool')
      if(side>0)assert.ok(at.x>=MID_GAP-.01)
      else assert.ok(at.x<=-MID_GAP+.01)
    }
  }
})

test('fast quiz time is fixed at 30s for every hit count',()=>{
  for(const hits of [0,1,4,5,9,10,14,15,19,20,40,999])assert.equal(ballTimeLimit(hits),30)
})

test('clicking the resting ball starts the quick-quiz rally with split sides and no early hit',()=>{
  const rng=seeded(.2)
  const st=makeSwim()
  const res=swimClick(st,st.ball.x,st.ball.z,'ball',rng)
  assert.equal(res.started,true)
  assert.equal(st.playing,true)
  assert.equal(st.hits,0,'连击只统计人物答题正确后的击球')
  assert.equal(st.phase,'toGirl')
  assert.ok(st.girl.x<=-MID_GAP&&inPool(st.girl.x,st.girl.z),'girl defaults left')
  assert.ok(st.pet.x>=MID_GAP&&inPool(st.pet.x,st.pet.z),'pet defaults right')
  assert.ok(st.ball.active&&!st.ball.rest)
  assert.ok(st.ball.vx<0,'ball is served toward the girl side')
  const land=landingPoint(st.ball)
  assert.ok(land.x<-.55,'lands on the girl side')
  // 飞行中或答题时点击球不会重开。
  const again=swimClick(st,st.ball.x,st.ball.z,'ball',rng)
  assert.equal(again.started,false)
})

test('the ball stops at its highest point and asks a question; water clicks cannot move the girl',()=>{
  const rng=seeded(.37)
  const st=makeSwim()
  swimClick(st,st.ball.x,st.ball.z,'ball',rng)
  let maxY=0
  let ask=null
  for(let i=0;i<400&&!ask;i++){
    maxY=Math.max(maxY,st.ball.y)
    const events=swimStep(st,STEP,rng)
    ask=events.find(e=>e.type==='ask')
    // 击球游戏中点击水面不改变人物位置。
    if(i%20===0)swimClick(st,4,2,'water',rng)
  }
  assert.ok(ask,'ball reaching its apex raises the question')
  assert.equal(st.phase,'quiz')
  assert.equal(st.hold,true)
  assert.equal(st.ball.vy,0)
  assert.ok(Math.abs(st.ball.y-BALL_APEX)<.08,'ball stops at the fixed apex')
  assert.ok(Math.abs(maxY-BALL_APEX)<.08)
  assert.equal(st.hits,0)
  assert.ok(st.ball.x<2,'the question waits while the ball hovers above the court')
  // 停在最高点期间球不会自己落下。
  const y=st.ball.y
  for(let i=0;i<120;i++)swimStep(st,STEP,rng)
  assert.equal(st.ball.y,y)
  assert.equal(st.phase,'quiz')
  assert.ok(st.girl.x<=-MID_GAP+.001&&st.pet.x>=MID_GAP-.001)
})

test('a correct answer makes the girl swim to the landing point and hit; only her hits count',()=>{
  for(let k=1;k<=6;k++){
    const rng=seeded(k*.071+.11)
    const st=makeSwim()
    swimClick(st,st.ball.x,st.ball.z,'ball',rng)
    let hits=0,asks=0
    for(let round=0;round<8;round++){
      const ask=until(st,'ask',rng)
      assert.ok(ask,'round '+round+' asks a question')
      assert.equal(ask.count,hits,'streak equals correct answers')
      const land=st.land
      assert.ok(land&&land.x<-.55,'landing stays on the girl side')
      const out=resolveAsk(st,true,rng)
      assert.deepEqual(out,[])
      assert.equal(st.phase,'swim')
      assert.ok(st.girlTarget,'girl automatically swims to the landing point')
      assert.ok(Math.abs(st.girlTarget.x-land.x)<.001&&Math.abs(st.girlTarget.z-land.z)<.001)
      // 答题正确后人物自动移动，期间不能靠点击水面改道。
      swimClick(st,3.5,1,'water',rng)
      const hit=until(st,'hit',rng)
      assert.ok(hit,'girl hits the ball after reaching the landing')
      hits++
      assert.equal(hit.count,hits,'only the girl hit increments the streak')
      assert.ok(Math.hypot(st.girl.x-land.x,st.girl.z-land.z)<1.3,'girl hits near the landing point')
      assert.ok(st.pet.x>=MID_GAP-.001&&st.girl.x<=-MID_GAP+.001)
      assert.ok(st.girl.x<=-MID_GAP+.001,'clicks during play never move her to the right side')
    }
    assert.equal(hits,8)
  }
})

test('a wrong answer or timeout fails the game, removes the split and restores free clicks',()=>{
  const rng=seeded(.51)
  const st=makeSwim()
  swimClick(st,st.ball.x,st.ball.z,'ball',rng)
  // 先答对两题把连击攒到 2。
  for(let n=0;n<2;n++){
    assert.ok(until(st,'ask',rng))
    resolveAsk(st,true,rng)
    assert.ok(until(st,'hit',rng))
  }
  assert.equal(st.hits,2)
  assert.ok(until(st,'ask',rng))
  const out=resolveAsk(st,false,rng)
  const fail=out.find(e=>e.type==='fail')
  assert.ok(fail)
  assert.equal(fail.count,2,'final streak is the number of correct answers')
  assert.equal(st.playing,false,'ball mode exits on failure')
  assert.equal(st.phase,'drop')
  // 球落回水面静止，之后不会自动再出题。
  let rest=false
  for(let i=0;i<600&&!rest;i++){
    const ev=swimStep(st,STEP,rng)
    assert.ok(!ev.some(e=>e.type==='ask'))
    rest=!st.ball.active&&st.ball.rest
  }
  assert.equal(rest,true)
  assert.equal(st.phase,'idle')
  assert.ok(inPool(st.ball.x,st.ball.z))
  // 退出击球模式后：人物可以在整个泳池点击移动（可以越过中线），宠物自动跟随。
  const pet0={x:st.pet.x,z:st.pet.z}
  swimClick(st,3.4,-1.4,'water',rng)
  let sawGirlMove=false,sawPetMove=false
  for(let i=0;i<300;i++){
    swimStep(st,STEP,rng)
    if(Math.hypot(st.girl.vx,st.girl.vz)>.05)sawGirlMove=true
    if(Math.hypot(st.pet.vx,st.pet.vz)>.05)sawPetMove=true
  }
  assert.equal(sawGirlMove,true)
  assert.equal(sawPetMove,true)
  assert.ok(st.girl.x>.5,'girl crosses to the right side after the game ends')
  assert.ok(Math.hypot(st.girl.x-3.4,st.girl.z+1.4)<.25)
  assert.ok(inPool(st.girl.x,st.girl.z))
  assert.ok(st.pet.x!==pet0.x||st.pet.z!==pet0.z,'pet follows the girl across the pool')
  // 再点击静止的球可以重新开始，连击与答题时间重置。
  const res=swimClick(st,st.ball.x,st.ball.z,'ball',rng)
  assert.equal(res.started,true)
  assert.equal(st.hits,0)
  assert.equal(ballTimeLimit(st.hits),30)
  assert.ok(st.girl.x<=-MID_GAP&&st.pet.x>=MID_GAP)
})

test('outside the ball game the pet stays put until the girl moves and then trails behind her',()=>{
  const rng=seeded(.77)
  const st=makeSwim()
  const pet0={x:st.pet.x,z:st.pet.z}
  for(let i=0;i<60;i++)swimStep(st,STEP,rng)
  assert.equal(st.pet.x,pet0.x)
  assert.equal(st.pet.z,pet0.z)
  swimClick(st,3,1,'water',rng)
  let sawGirlMove=false,sawPetMove=false
  for(let i=0;i<260;i++){
    swimStep(st,STEP,rng)
    if(Math.hypot(st.girl.vx,st.girl.vz)>.05){
      sawGirlMove=true
      assert.ok(Math.abs(st.girlFace-Math.atan2(st.girl.vx,st.girl.vz))<.001,'girl faces movement')
    }
    if(Math.hypot(st.pet.vx,st.pet.vz)>.05)sawPetMove=true
    const want=Math.atan2(st.girl.x-st.pet.x,st.girl.z-st.pet.z)
    const off=Math.abs(Math.atan2(Math.sin(want-st.petFace),Math.cos(want-st.petFace)))
    assert.ok(off<.02,'pet faces the girl while following')
  }
  assert.equal(sawGirlMove,true)
  assert.equal(sawPetMove,true)
  for(let i=0;i<120;i++)swimStep(st,STEP,rng)
  assert.equal(st.girlTarget,null)
  assert.ok(Math.hypot(st.girl.vx,st.girl.vz)<.01)
  assert.ok(Math.hypot(st.pet.vx,st.pet.vz)<.01,'pet stops when girl stops')
  const fwd={x:Math.sin(st.girlFace),z:Math.cos(st.girlFace)}
  const behind=(st.girl.x-st.pet.x)*fwd.x+(st.girl.z-st.pet.z)*fwd.z
  assert.ok(behind>.5,'pet trails behind the girl')
  const idleWant=Math.atan2(st.girl.x-st.pet.x,st.girl.z-st.pet.z)
  const idleOff=Math.abs(Math.atan2(Math.sin(idleWant-st.petFace),Math.cos(idleWant-st.petFace)))
  assert.ok(idleOff<.02,'pet keeps facing the girl even when stopped')
})

test('during the ball game the pet tracks the landing point on its side with a gentle pace',()=>{
  let checked=0
  for(let k=1;k<=8;k++){
    const rng=seeded(k*.113+.03)
    const st=makeSwim()
    swimClick(st,st.ball.x,st.ball.z,'ball',rng)
    assert.ok(until(st,'ask',rng))
    resolveAsk(st,true,rng)
    assert.ok(until(st,'hit',rng))
    // 现在球飞向宠物半场：宠物自动去落点回球，速度受控。
    assert.equal(st.phase,'toPet')
    const land=landingPoint(st.ball)
    assert.ok(land.x>.55)
    let returned=false
    for(let i=0;i<500&&!returned;i++){
      const events=swimStep(st,STEP,rng)
      const speed=Math.hypot(st.pet.vx,st.pet.vz)
      assert.ok(speed<=PET_SPEED+.001,'pet speed stays slow')
      if(speed>.05)assert.ok(speed>=PET_MIN_SPEED-.001,'pet keeps a gentle pace')
      assert.ok(st.pet.x>=MID_GAP-.001,'pet never crosses the midline')
      if(st.phase==='toGirl'&&events.length===0){returned=true;checked++}
    }
    assert.ok(returned,'pet returns the ball toward the girl side')
    assert.ok(st.ball.vx<0&&st.ball.vy>0)
  }
  assert.ok(checked>=6)
})

test('hitToSide always sends the ball across the middle line',()=>{
  const rng=seeded(.91)
  const st=makeSwim()
  for(let i=0;i<40;i++){
    const side=i%2===0?1:-1
    const receiver=side>0?st.pet:st.girl
    const hitter=side>0?st.girl:st.pet
    const ball=hitToSide({x:hitter.x+side*.1,z:hitter.z,y:.4,vx:0,vz:0},hitter,receiver,side,rng)
    assert.ok(side*ball.vx>0)
    const land=landingPoint(ball)
    assert.ok(side*land.x>.55,'lands on target side')
    assert.ok(inPool(land.x,land.z))
  }
})

test('every launched ball peaks at the same height and stays about two seconds in the air',()=>{
  const rng=seeded(.63)
  const st=makeSwim()
  const distances=[]
  for(let k=0;k<24;k++){
    const side=k%2===0?1:-1
    const hitter=side>0?st.girl:st.pet
    const receiver=side>0?st.pet:st.girl
    const y0=[.14,.4,.72][k%3]
    const ball=hitToSide({x:hitter.x+side*.1,z:hitter.z,y:y0,vx:0,vz:0},hitter,receiver,side,rng)
    const t=flightTime(ball)
    const apex=ball.y+ball.vy*ball.vy/(2*GRAVITY)
    assert.ok(Math.abs(t-2)<.13,'flight about two seconds, got '+t)
    assert.ok(Math.abs(apex-BALL_APEX)<.02,'same apex height every hit, got '+apex)
    assert.ok(apex>2.2,'arc is much higher than the old 1.9 peak')
    const land=landingPoint(ball)
    assert.ok(side*land.x>.55,'always crosses the middle line')
    assert.ok(inPool(land.x,land.z))
    distances.push(Math.hypot(land.x-ball.x,land.z-ball.z))
  }
  assert.ok(Math.min(...distances)>1,'visible horizontal distance')
  assert.ok(Math.max(...distances)-Math.min(...distances)>.6,'horizontal distance varies')
})

test('during the ball game faces follow movement while swimming and face the ball when waiting',()=>{
  const rng=seeded(.29)
  const st=makeSwim()
  swimClick(st,st.ball.x,st.ball.z,'ball',rng)
  let checkedGirl=0,checkedPet=0,movedGirl=0,movedPet=0,idlePet=0
  const off=(face,want)=>Math.abs(Math.atan2(Math.sin(want-face),Math.cos(want-face)))
  for(let i=0;i<1600&&st.hits<6;i++){
    const events=swimStep(st,STEP,rng)
    if(events.some(e=>e.type==='ask'))resolveAsk(st,true,rng)
    const b=st.ball
    if(!st.playing||!b)continue
    const gs=Math.hypot(st.girl.vx,st.girl.vz),ps=Math.hypot(st.pet.vx,st.pet.vz)
    if(gs>.05&&!b.rest){
      assert.ok(off(st.girlFace,Math.atan2(st.girl.vx,st.girl.vz))<.02,'girl faces her swim direction')
      movedGirl++
    }else if(!gs&&Math.hypot(b.x-st.girl.x,b.z-st.girl.z)>.6){
      assert.ok(off(st.girlFace,Math.atan2(b.x-st.girl.x,b.z-st.girl.z))<.08,'idle girl faces the ball')
      checkedGirl++
    }
    if(ps>.05){
      assert.ok(off(st.petFace,Math.atan2(st.pet.vx,st.pet.vz))<.02,'pet faces its swim direction')
      movedPet++
    }else if(Math.hypot(b.x-st.pet.x,b.z-st.pet.z)>.6){
      assert.ok(off(st.petFace,Math.atan2(b.x-st.pet.x,b.z-st.pet.z))<.08,'waiting pet faces the ball')
      idlePet++;checkedPet++
    }
  }
  assert.ok(movedGirl>10&&movedPet>10,'both swam during the rally')
  assert.ok(checkedPet>10&&idlePet>0,'waiting pet watches the ball')
  assert.ok(checkedGirl>0,'waiting girl watches the ball')
})

test('the boat can sail a full lap around the island, avoiding beach, bridge and shipyard',()=>{
  const lap=[[-7.85,6.93],[6,14],[20,10],[29,1],[31,-13],[26,-27],[14,-39],[0,-42],[-16,-40],[-30,-29],[-36,-22],[-41,-14.95],[-36,-9],[-30,-4],[-29,9],[-26,12],[-15,11]]
  for(const [x,z] of lap){
    assert.ok(seaAllowed(x,z),'waypoint '+x+','+z+' is open sea')
    assert.deepEqual(clampSea(x,z),{x,z},'waypoint '+x+','+z+' stays put')
  }
  for(const [x,z] of [[0,-14.95],[10,-5],[18,2],[-30,-14.95],[-17,5],[-23,-15],[-23.45,5.3],[-20.6,5.3],[-11,5.5],[-8.6,5.5]]){
    assert.equal(seaAllowed(x,z),false,'blocked '+x+','+z)
    const at=clampSea(x,z)
    assert.ok(seaAllowed(at.x,at.z),'clamped '+x+','+z+' lands on open sea')
  }
  const step=seaLapStep(0,8,30,-14,0.5)
  assert.ok(seaAllowed(step.x,step.z))
  assert.ok(step.x>0||Math.abs(step.x)>.05,'slides around the coast')
})
