// 海上航行与泳池游泳击球的纯逻辑核心，独立于 Three.js，便于单元测试。
// 世界坐标：泳池区域原点 (10, 0, -20.9)，本地半宽/半深与 pool.js 保持一致。

// 可航行海面：环绕整座小岛的外海矩形，岛体/沙滩/栈桥/船坞由 clampSea 排除。
export const SEA={minX:-44,maxX:32,minZ:-46,maxZ:32}
export const POOL={halfX:5.8,halfZ:4.25,corner:1.78,ox:10,oz:-20.9}
// 小岛椭圆与海岸线和 terrain.js 保持一致（terrain.js 渲染同一片沙滩/海面）。
const ISLE={z:-14.95,rx:26.4,rz:20.45,radius:23,beachDepth:8,beachLeft:4.2,beachRight:22.7,westSlope:4.31,eastSlope:8.6}
// 较低的球面重力 + 固定顶点高度：每次击飞都在空中停留约 2 秒、弧顶一样高，
// 既有足够高度看得见，也让人物有约 2 秒时间游到落点。
export const GRAVITY=5.2
export const BALL_APEX=2.8
// 游泳移动速度与左右半场中线留出的间隙。
export const SWIM_SPEED=3.1
// 击球时宠物放慢：按落点距离/剩余飞行时间调整速度，刚好在球落水时赶到落点。
export const PET_SPEED=2.7
export const PET_MIN_SPEED=.75
export const PET_FOLLOW_SPEED=3.4
export const MID_GAP=.45
// 进入击球游戏时人物默认在左半场、宠物默认在右半场。
export const RALLY_HOMES={girl:{x:-2.4,z:.5},pet:{x:2.4,z:.5}}

const clamp=(v,a,b)=>Math.max(a,Math.min(b,v))
const finite=v=>Number.isFinite(v)

function isleBeach(a){
  const x=ISLE.rx*Math.cos(a)
  if(Math.sin(a)<.36)return 0
  const k=Math.min(1,Math.max(0,(x-ISLE.beachLeft)/ISLE.westSlope),Math.max(0,(ISLE.beachRight-x)/ISLE.eastSlope))
  return ISLE.beachDepth*k*k*(3-2*k)
}
function isleRipple(a){
  return 1+Math.min(1,Math.max(0,.85-Math.sin(a)))*(.032*Math.cos(4*a+.8)+.035*Math.sin(7*a)+.024*Math.cos(9*a))
}
function isleAt(x,z){
  const a=Math.atan2((z-ISLE.z)/ISLE.rz,x/ISLE.rx)
  const r=Math.hypot(x/ISLE.rx,(z-ISLE.z)/ISLE.rz)
  // 露出水面的沙缘约在 (1.27 + beach)/23，再为船身留一点余量。
  const edge=isleRipple(a)+(1.27+isleBeach(a))/ISLE.radius+.025
  return {a,r,edge}
}
// 栈桥（西侧雾桥）、船坞浮台、停泊的海盗船与海边码头占用的海面：
// 船只能在外海航行，绕开这些区域仍能环岛一圈。
const SEA_BLOCKS=[
  {x0:-38.7,x1:-22.2,z0:ISLE.z-2.3,z1:ISLE.z+2.3},
  {x0:-21,x1:-14.2,z0:2.1,z1:7.6},
  // 海盗船（中心约 -23.45, 5.3）：禁区按船身尺寸外扩，整艘小船都不能驶入。
  {x0:-27.6,x1:-19.3,z0:2.5,z1:8.1},
  // 海边码头木栈桥（中心 x=-11，z 约 2.3~8.6）：同样外扩船身宽度，不能开到码头上。
  {x0:-13.85,x1:-8.15,z0:1.1,z1:9.85}
]
// 某点是否在海面范围内：外矩形内、离岛足够远、不在栈桥/船坞上。
export function seaAllowed(x,z){
  if(!finite(x)||!finite(z))return false
  if(x<SEA.minX||x>SEA.maxX||z<SEA.minZ||z>SEA.maxZ)return false
  const info=isleAt(x,z)
  if(info.r<info.edge)return false
  for(const b of SEA_BLOCKS){
    if(x>b.x0&&x<b.x1&&z>b.z0&&z<b.z1)return false
  }
  return true
}
// 沿最近海岸切线绕岛一小步（船头被岛/沙滩挡住时贴着海岸绕行，仍可环岛一圈）。
export function seaLapStep(x,z,tx,tz,step){
  const from=isleAt(x,z),to=isleAt(tx,tz)
  let diff=to.a-from.a
  diff=Math.atan2(Math.sin(diff),Math.cos(diff))
  const sign=diff>=0?1:-1
  const dx=-ISLE.rx*Math.sin(from.a)*sign,dz=ISLE.rz*Math.cos(from.a)*sign
  const d=Math.hypot(dx,dz)||1
  return clampSea(x+dx/d*step,z+dz/d*step)
}
// 把点钳制到环岛可航行海面：先出岛/沙滩，再从栈桥或船坞最近的一侧绕开。
export function clampSea(x,z){
  if(!finite(x)||!finite(z))return null
  let px=clamp(x,SEA.minX,SEA.maxX),pz=clamp(z,SEA.minZ,SEA.maxZ)
  for(let i=0;i<5;i++){
    const info=isleAt(px,pz)
    if(info.r<info.edge){
      if(info.r<1e-4){
        // 恰好在岛心：默认推到南侧（码头外海）。
        px=0;pz=ISLE.z+info.edge*ISLE.rz
      }else{
        const k=info.edge/info.r
        px=clamp(px*k,SEA.minX,SEA.maxX)
        pz=clamp(ISLE.z+(pz-ISLE.z)*k,SEA.minZ,SEA.maxZ)
      }
    }
    let block=null
    for(const b of SEA_BLOCKS){
      if(px>b.x0&&px<b.x1&&pz>b.z0&&pz<b.z1){block=b;break}
    }
    if(block){
      const exits=[
        {x:block.x0-.28,z:pz},{x:block.x1+.28,z:pz},
        {x:px,z:block.z0-.28},{x:px,z:block.z1+.28}
      ].map(p=>({x:clamp(p.x,SEA.minX,SEA.maxX),z:clamp(p.z,SEA.minZ,SEA.maxZ)}))
      let best=null,bestD=Infinity
      for(const p of exits){
        if(!seaAllowed(p.x,p.z))continue
        const d=Math.hypot(p.x-px,p.z-pz)
        if(d<bestD){bestD=d;best=p}
      }
      if(best){px=best.x;pz=best.z}
      else{
        // 没有直接出口时沿岛外法线再推远一点。
        const info2=isleAt(px,pz),k=Math.max(1.08,info2.edge/Math.max(1e-4,info2.r))
        px=clamp(px*k,SEA.minX,SEA.maxX)
        pz=clamp(ISLE.z+(pz-ISLE.z)*k,SEA.minZ,SEA.maxZ)
      }
    }else if(info.r>=info.edge)break
  }
  return {x:px,z:pz}
}

// 圆角矩形（泳池水面）内的钳制：把点压回内缩后的圆角矩形。
export function clampPool(x,z,pad=0){
  const hx=POOL.halfX-POOL.corner-pad,hz=POOL.halfZ-POOL.corner-pad,r=POOL.corner-pad
  if(!finite(x)||!finite(z))return {x:0,z:0}
  let cx=clamp(x,-hx,hx),cz=clamp(z,-hz,hz)
  const dx=x-cx,dz=z-cz,d=Math.hypot(dx,dz)
  if(d>r&&d>0){cx+=dx/d*r;cz+=dz/d*r}
  return {x:cx,z:cz}
}

export function inPool(x,z,pad=0){
  const hx=POOL.halfX-pad,hz=POOL.halfZ-pad,r=POOL.corner
  if(!finite(x)||!finite(z))return false
  if(Math.abs(x)>hx||Math.abs(z)>hz)return false
  const dx=Math.abs(x)-(hx-r),dz=Math.abs(z)-(hz-r)
  return dx<=0||dz<=0||dx*dx+dz*dz<=r*r
}

// 把点钳制到左半场（side=-1）或右半场（side=1）并留在泳池内；
// 中线处留出 MID_GAP 的间隔，避免人物与宠物越过中线。
export function clampSide(x,z,side,pad=.55){
  const dir=side<0?-1:1
  const at=clampPool(finite(x)?x:dir*2.4,finite(z)?z:0,pad)
  let cx=dir>0?Math.max(at.x,MID_GAP):Math.min(at.x,-MID_GAP)
  if(finite(x)&&dir*(x)<MID_GAP&&pad>=MID_GAP)cx=dir*MID_GAP
  let next=clampPool(cx,at.z,pad)
  // 角落钳制可能把 x 拉回中线，再强制一次并回压圆角。
  if(dir>0&&next.x<MID_GAP)next=clampPool(MID_GAP,next.z,pad)
  if(dir<0&&next.x>-MID_GAP)next=clampPool(-MID_GAP,next.z,pad)
  if(dir>0&&next.x<MID_GAP)next.x=MID_GAP
  if(dir<0&&next.x>-MID_GAP)next.x=-MID_GAP
  return next
}

// 球落到水面还剩多少时间（含当前高度与垂直速度）。
export function flightTime(ball){
  if(!ball)return 0
  const y=Math.max(0,(ball.y??.12)-.12),vy=ball.vy||0
  return (vy+Math.sqrt(Math.max(0,vy*vy+2*GRAVITY*y)))/GRAVITY
}

// 预测落点：宠物自动朝这里游，而不是贴着球当前位置打转。
export function landingPoint(ball){
  if(!ball?.active)return null
  const t=flightTime(ball)
  return clampPool(ball.x+(ball.vx||0)*t,ball.z+(ball.vz||0)*t,.55)
}

// 在目标半场选一个落点：必须越过中线、离击球起点有可见距离，
// 且接球者能在球落水前赶到。接收者是宠物时保证总能接到。
function pickLanding(from,receiver,side,reach,rng){
  for(let i=0;i<90;i++){
    const angle=rng()*Math.PI*2
    const far=1.25+rng()*Math.max(.25,reach-1.25)
    const x=receiver.x+Math.cos(angle)*far,z=receiver.z+Math.sin(angle)*far
    const at=clampSide(x,z,side,.55)
    const toReceiver=Math.hypot(at.x-receiver.x,at.z-receiver.z)
    const toStart=Math.hypot(at.x-from.x,at.z-from.z)
    if(side*at.x<.6)continue
    if(toReceiver>reach||toReceiver<.75)continue
    if(toStart<.95)continue
    // 起点必须位于中线另一侧（或至少没有深入目标半场）。
    if(side*from.x>.2)continue
    return at
  }
  // 兜底：落回接球者靠中线一侧，仍在目标半场内。
  return clampSide(receiver.x-side*.9,receiver.z*.55,side,.55)
}

function launchBall(from,receiver,receiverSpeed,side,rng){
  const y0=Math.max(.14,from.y||.14)
  // 按固定弧顶高度反推初速度：无论从多高击飞，顶点都停在 BALL_APEX。
  const vy=Math.sqrt(Math.max(.5,2*GRAVITY*Math.max(.35,BALL_APEX-y0)))
  const vflight=(vy+Math.sqrt(vy*vy+2*GRAVITY*(y0-.12)))/GRAVITY
  const reach=Math.min(3.2,receiverSpeed*Math.max(.35,vflight-.32))
  const land=pickLanding(from,receiver,side,reach,rng)
  return {
    x:from.x,z:from.z,y:y0,
    vx:(land.x-from.x)/vflight,vz:(land.z-from.z)/vflight,vy,
    active:true,rest:false,land
  }
}

// 击球并指定飞向哪一侧：side=+1 飞向右侧（宠物半场），side=-1 飞向左侧（人物半场）。
// 每次击飞都会越过中线，落点在目标半场内并让接球者来得及游到。
export function hitToSide(ball,hitter,receiver,side,rng=Math.random){
  const from={x:ball.x,z:ball.z,y:Math.max(.14,ball.y||.14)}
  const speed=side>0?PET_SPEED:SWIM_SPEED
  // 起点若已经深入目标半场，往回收一点，确保球确实跨过中线。
  if(side*from.x>.2){
    from.x=clampSide(from.x,from.z,-side,.45).x
    from.z=clampSide(from.x,ball.z,-side,.45).z
  }
  return launchBall(from,receiver,speed,side,rng)
}

// 快问快答击球：每道题答题时间统一固定为 30 秒，不再随连击次数缩短。
export const ballQuizSeconds=30
export function ballTimeLimit(){
  return ballQuizSeconds
}

// 开始一轮击球：人物在左、宠物在右，保持泳池左右分割。
// 宠物把球发向人物左半场；球飞到最高点时停下并触发答题（ask 事件），
// 答对后人物自动游到落点把球击回宠物半场（只计人物击球次数）。
export function startRally(st,rng=Math.random){
  st.playing=true
  st.phase='toGirl'
  st.hits=0
  st.hold=false
  st.land=null
  st.ask=null
  st.finished=false
  st.hitCooldown=0
  st.lastHit='pet'
  st.strikeSide=-1
  st.girl={...RALLY_HOMES.girl,vx:0,vz:0}
  st.pet={...RALLY_HOMES.pet,vx:0,vz:0}
  st.girlTarget=null
  st.ball=hitToSide({x:st.pet.x,z:st.pet.z,y:.5,vx:0,vz:0},st.pet,st.girl,-1,rng)
  return []
}

// 答题结果交给击球逻辑：正确 → 人物自动游向落点并击球；
// 错误/超时 → 退出击球模式（解除中线分割，恢复点击移动与宠物跟随），球落回水面。
export function resolveAsk(st,ok,rng=Math.random){
  if(!st?.playing||st.phase!=='quiz')return []
  st.ask=null
  if(ok){
    st.phase='swim'
    const land=st.land||landingPoint(st.ball)||clampSide(st.girl.x,st.girl.z,-1,.55)
    st.land=land
    st.girlTarget={x:land.x,z:land.z}
    return []
  }
  st.playing=false
  st.phase='drop'
  st.hold=false
  st.girlTarget=null
  st.strikeSide=0
  st.hitCooldown=0
  if(st.girl)st.girl.vx=st.girl.vz=0
  if(st.pet)st.pet.vx=st.pet.vz=0
  return [{type:'fail',count:st.hits}]
}

// 游泳模式点击：kind='ball' 表示点在球上，'water' 表示点在泳池水面。
// 击球游戏期间（含答题）人物不能靠点击水面移动，只有失败退出后才恢复全池点击移动。
export function swimClick(st,x,z,kind,rng=Math.random){
  if(kind==='ball'){
    if(!st.playing&&st.ball&&(!st.ball.active||st.ball.rest))return {started:true,events:startRally(st,rng)}
    return {started:false,events:[]}
  }
  if(kind==='water'&&finite(x)&&finite(z)){
    if(st.playing)return {started:false,events:[]}
    st.girlTarget=clampPool(x,z,.6)
    return {started:false,events:[]}
  }
  return {started:false,events:[]}
}

// 推进游泳模式一帧：
// 1) 自由游泳：点击水面移动，宠物跟到人物身后；此时无中线分割。
// 2) 击球游戏：人物只在左半场、宠物只在右半场；球飞向人物半场，最高点停下出题。
// 3) 答对：人物自动游到落点，等球落下时把球击回宠物半场（连击 +1）。
// 4) 宠物在右半场落点把球打回人物半场，球到最高点再次出题；答错/超时失败退出。
export function swimStep(st,dt,rng=Math.random){
  const events=[]
  const step=clamp(dt,0,.05)
  if(st.hitCooldown>0)st.hitCooldown=Math.max(0,st.hitCooldown-step)
  const g=st.girl,p=st.pet,phase=st.phase||'idle'

  // 人物移动：自由游泳跟随点击；击球中由答题结果驱动自动移动。
  if(st.girlTarget){
    const target=st.playing?clampSide(st.girlTarget.x,st.girlTarget.z,-1,.6):clampPool(st.girlTarget.x,st.girlTarget.z,.6)
    const moved=swimToward(g,target,SWIM_SPEED,step)
    const at=st.playing?clampSide(moved.x,moved.z,-1,.55):clampPool(moved.x,moved.z,.55)
    g.x=at.x;g.z=at.z
    if(moved.arrived||Math.hypot(target.x-g.x,target.z-g.z)<.12){g.vx=g.vz=0;st.girlTarget=null}
    else{g.vx=moved.vx;g.vz=moved.vz}
  }else{g.vx=g.vz=0}

  // 宠物：击球时在右半场追落点把球打回；自由游泳时只在人物移动时跟到身后。
  if(st.playing){
    let target=null
    if(st.ball?.active&&phase==='toPet'&&!st.hold){
      const land=landingPoint(st.ball)
      if(land)target=clampSide(land.x,land.z,1,.55)
    }
    if(target){
      const dist=Math.hypot(target.x-p.x,target.z-p.z)
      const remain=Math.max(.12,flightTime(st.ball)-.06)
      const cruise=Math.min(PET_SPEED,Math.max(PET_MIN_SPEED,dist/remain))
      const moved=swimToward(p,target,cruise,step)
      const at=clampSide(moved.x,moved.z,1,.55)
      p.x=at.x;p.z=at.z
      if(moved.arrived||Math.hypot(target.x-p.x,target.z-p.z)<.12){p.vx=p.vz=0}
      else{p.vx=moved.vx;p.vz=moved.vz}
    }else{p.vx=p.vz=0}
  }else{
    const gMoving=!!st.girlTarget||Math.hypot(g.vx,g.vz)>.05
    if(gMoving){
      const bx=g.x-Math.sin(st.girlFace)*1.15
      const bz=g.z-Math.cos(st.girlFace)*1.15
      const target=clampPool(bx,bz,.65)
      const moved=swimToward(p,target,PET_FOLLOW_SPEED,step)
      const at=clampPool(moved.x,moved.z,.55)
      p.x=at.x;p.z=at.z
      if(moved.arrived||Math.hypot(target.x-p.x,target.z-p.z)<.14){p.vx=p.vz=0}
      else{p.vx=moved.vx;p.vz=moved.vz}
    }else{p.vx=p.vz=0}
  }

  const gMoving=Math.hypot(g.vx,g.vz)>.05,pMoving=Math.hypot(p.vx,p.vz)>.05
  if(gMoving)st.girlFace=Math.atan2(g.vx,g.vz)
  if(st.playing&&st.ball){
    // 击球游戏：游动时脸朝游动方向；停下等待时脸正对着球。
    const b=st.ball
    if(pMoving)st.petFace=Math.atan2(p.vx,p.vz)
    else if(Math.hypot(b.x-p.x,b.z-p.z)>.08)st.petFace=Math.atan2(b.x-p.x,b.z-p.z)
    if(!gMoving&&Math.hypot(b.x-g.x,b.z-g.z)>.08)st.girlFace=Math.atan2(b.x-g.x,b.z-g.z)
  }else if(Math.hypot(g.x-p.x,g.z-p.z)>.08){
    // 自由跟随游泳：宠物脸永远对着人物后背（朝向人物）。
    st.petFace=Math.atan2(g.x-p.x,g.z-p.z)
  }

  const ball=st.ball
  if(ball?.active){
    // 答对后人物游到落点附近，球才从最高点落下；答题期间球停在最高点。
    if(st.playing&&phase==='swim'&&st.hold&&st.land&&Math.hypot(st.land.x-g.x,st.land.z-g.z)<.72)st.hold=false
    const paused=st.playing&&st.hold
    if(!paused){
      ball.vy-=GRAVITY*step
      ball.x+=ball.vx*step;ball.z+=ball.vz*step;ball.y+=ball.vy*step
      const inside=clampPool(ball.x,ball.z,.45)
      if(inside.x!==ball.x){ball.x=inside.x;ball.vx=-ball.vx*.5}
      if(inside.z!==ball.z){ball.z=inside.z;ball.vz=-ball.vz*.5}
      if(st.playing&&st.phase==='toGirl'&&ball.vy<=0){
        // 到达最高点：球停在空中等待答题。
        ball.vy=0
        st.hold=true
        st.phase='quiz'
        st.land=landingPoint(ball)||clampSide(g.x,g.z,-1,.55)
        events.push({type:'ask',count:st.hits})
      }else if(st.playing&&st.phase==='toPet'&&ball.vy<0&&st.hitCooldown<=0){
        // 宠物在右半场落点附近把球打回人物半场（不计入人物连击）。
        const land=landingPoint(ball)
        const nearLand=land&&Math.hypot(land.x-p.x,land.z-p.z)<.95
        const close=Math.hypot(ball.x-p.x,ball.z-p.z)<1.05
        if((nearLand&&ball.y<=.55)||(close&&ball.y<=.7)||(nearLand&&flightTime(ball)<=.12)){
          st.ball=hitToSide(ball,p,g,-1,rng)
          st.phase='toGirl';st.strikeSide=-1;st.lastHit='pet';st.hitCooldown=.45
          p.vx=p.vz=0
          st.girlTarget=null
        }
      }else if(st.playing&&st.phase==='swim'&&!st.hold&&ball.vy<0&&st.hitCooldown<=0){
        // 人物在落点击球：只有答对后自动游到落点才会击球，连击 +1。
        const close=Math.hypot(ball.x-g.x,ball.z-g.z)<1.25
        if(close&&ball.y<=.92){
          st.ball=hitToSide(ball,g,p,1,rng)
          st.hits++
          st.phase='toPet';st.strikeSide=1;st.lastHit='girl';st.hitCooldown=.45
          st.girlTarget=null;g.vx=g.vz=0
          events.push({type:'hit',count:st.hits})
        }
      }
      if(ball===st.ball&&ball.y<=.12){
        ball.y=.12;ball.vx=ball.vz=ball.vy=0;ball.active=false;ball.rest=true
        if(st.playing){
          // 球意外落水：按失败退出击球模式。
          st.playing=false;st.phase='idle';st.hold=false;st.girlTarget=null;st.strikeSide=0
          events.push({type:'fail',count:st.hits})
        }else{
          st.phase='idle';st.hold=false
        }
      }
    }
  }
  return events
}

// 低难度移动：角色/宠物在泳池内朝目标缓慢游动，返回新位置与本帧速度。
export function swimToward(from,target,speed,dt){
  let dx=target.x-from.x,dz=target.z-from.z
  const d=Math.hypot(dx,dz)
  if(d<.08)return {x:from.x,z:from.z,vx:0,vz:0,arrived:true}
  const step=Math.min(d,clamp(speed,0,12)*clamp(dt,0,.05))
  dx/=d;dz/=d
  const at=clampPool(from.x+dx*step,from.z+dz*step,.55)
  return {x:at.x,z:at.z,vx:dx*speed,vz:dz*speed,arrived:false}
}

export function makeSwim(){
  return {
    // 自由游泳初始：人物面朝镜头(+z)，宠物默认在其身后。
    girl:{x:-.9,z:.7,vx:0,vz:0},
    pet:{x:-.9,z:-.45,vx:0,vz:0},
    girlFace:0,petFace:0,
    girlTarget:null,
    duck:{x:-1.8,z:1.36},
    ring:{x:3.58,z:1.33},
    ball:{x:-1.8,z:-1.4,y:.16,vx:0,vz:0,vy:0,active:false,rest:true},
    hits:0,playing:false,phase:'idle',hold:false,land:null,ask:null,
    finished:false,hitCooldown:0,strikeSide:0,lastHit:'',
    ridingDuck:false
  }
}

/* ---- 保留早期击球辅助函数（历史行为，供兼容与参考，不再驱动游泳对抗） ---- */

// 发球：起跳点与人物、宠物都拉开距离，落点仍控制在约 2 个身位外。
export function serveBall(girl,pet,rng=Math.random){
  let from={x:0,z:0}
  const apart=(p)=>Math.min(Math.hypot(p.x-girl.x,p.z-girl.z),Math.hypot(p.x-pet.x,p.z-pet.z))
  for(let i=0;i<30;i++){
    const at=clampPool((rng()*2-1)*3.8,(rng()*2-1)*2.7,.5)
    if(apart(at)>1.5){from=at;break}
  }
  const ball={x:from.x,z:from.z,y:.14,vx:0,vz:0,vy:4.8+rng()*.6,active:true,rest:false}
  const t=flightTime(ball)
  let best=null
  for(let i=0;i<16;i++){
    const a=rng()*Math.PI*2,reach=2.5+rng()*.9
    const land=clampPool(from.x+Math.cos(a)*reach,from.z+Math.sin(a)*reach,.55)
    const near=Math.min(Math.hypot(land.x-girl.x,land.z-girl.z),Math.hypot(land.x-pet.x,land.z-pet.z))
    const score=-Math.abs(near-1.9)+.24*Math.hypot(land.x-from.x,land.z-from.z)
    if(!best||score>best.score)best={land,score}
  }
  ball.vx=(best.land.x-from.x)/t
  ball.vz=(best.land.z-from.z)/t
  return ball
}

// 早期方向性击球（不再使用）。
export function hitBall(ball,hitter,vel={x:0,z:0},rng=Math.random){
  let dx=ball.x-hitter.x,dz=ball.z-hitter.z
  let d=Math.hypot(dx,dz)
  if(d<1e-4){const a=rng()*Math.PI*2;dx=Math.cos(a);dz=Math.sin(a);d=1}
  dx/=d;dz/=d
  const base=2.1+rng()*.6
  const vx=clamp(dx*base+(vel.x||0)*.25,-3.2,3.2)
  const vz=clamp(dz*base+(vel.z||0)*.25,-3.2,3.2)
  const vy=4.8+rng()*.6
  const at=clampPool(ball.x+dx*.55,ball.z+dz*.55,.45)
  return {x:at.x,z:at.z,y:Math.max(.14,ball.y||.14),vx,vz,vy,active:true,rest:false}
}

// 早期带弹跳的球步进（不再驱动游泳对抗）。
export function stepBall(ball,dt){
  if(!ball?.active)return ball
  const step=clamp(dt,0,.05)
  ball.vy-=GRAVITY*step
  ball.x+=ball.vx*step;ball.z+=ball.vz*step;ball.y=(ball.y||.12)+ball.vy*step
  if(ball.y<=.12){
    ball.y=.12
    if(ball.vy<0){
      ball.vy=-ball.vy*.42
      if(ball.vy<.35)ball.vy=0
    }
    ball.vx*=.78;ball.vz*=.78
  }
  const inside=clampPool(ball.x,ball.z,.45)
  if(inside.x!==ball.x){ball.x=inside.x;ball.vx=-ball.vx*.7}
  if(inside.z!==ball.z){ball.z=inside.z;ball.vz=-ball.vz*.7}
  if(Math.abs(ball.vx)<.12)ball.vx=0
  if(Math.abs(ball.vz)<.12)ball.vz=0
  ball.rest=ball.y<=.14&&ball.vx===0&&ball.vz===0&&ball.vy===0
  return ball
}
