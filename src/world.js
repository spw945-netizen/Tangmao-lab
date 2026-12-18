import * as T from 'three'
import {createPlaytime} from './playtime.js'
import {island} from './island.js'
import {buildTreeFade} from './treeFade.js'
import {playerRig,createPet} from './characters.js'
import {group,contact,mesh,ball,TAU} from './shapes.js'
import {floorAt,spring} from './terrain.js'
import {buildFountain} from './fountain.js'
import {makeTrail} from './starlight.js'
import {bedroom} from './room.js'
import {buildRod} from './fishingRod.js'
import {createFish} from './fish.js'

import {makeFarWorld} from './farWorld.js'
import {buildFireflies} from './fireflies.js'
import {makeOceanWorld} from './oceanWorld.js'
import {buildMermaid,mermaidSite} from './mermaid.js'
import {buildFootprints,sandAt} from './footprints.js'
import {buildGulls} from './gulls.js'
import {cruise} from './sail.js'
import {buildPirateShip,captainSite,shipSite} from './pirateShip.js'
import {buildHarbor} from './harbor.js'
import {buildFarm} from './farm.js'
import {buildAppleTree} from './appletree.js'
import {createElf} from './leafelf.js'
import {createRoamer} from './roaming.js'
import {buildGlade} from './mushroomGlade.js'
import {buildForest} from './forest.js'
import {buildBeach} from './beach.js'
import {buildPool} from './pool.js'
import {places,mathChest,pathTo,walkable,region,treeSites} from './journey.js'
import {makeHome} from './home.js'
import {makeIntro} from './intro.js'
import {clampSea,seaLapStep,clampPool,inPool,landingPoint,makeSwim,swimClick,swimStep,resolveAsk} from './seaPlay.js'
const clamp=T.MathUtils.clamp
const deg=.634
const targets=[
  ['pray',spring[0],2.56,spring[1],1.27,1.41],
  ['math',mathChest[0],.66,mathChest[1],.91,.79],
  ['map',-.81,.93,-2.64,.67,.66], ['gift',-5.97,.8,-.37,.49,.73],
  ['mermaid',mermaidSite[0],1.23,mermaidSite[1],1.92,1.77],
  ['fishing',-4.48,1.46,7.65,1.08,1.66],
  ['dig',12,.75,5.6,1.42,1.12],
  ['fishing',-11,.16,6.54,1.49,1.57],['fishing',-7.851,.44,6.94,1.27,1.12],
  ['captain',captainSite[0],1.2,captainSite[1],1.01,1.29],
  ['captain',shipSite[0],1.70,shipSite[1],3.05,2.45],
  ['mist',-28,1.57,-16.32,.61,.68],['mist',-31.4,.55,-14.95,2.24,2.62],
  // 树身本身也可点：不必等走到跟前、浮出“3 / 3”小按钮才能摘。
  ['gather:apple',treeSites.apple.tree[0],treeSites.apple.y,treeSites.apple.tree[1],treeSites.apple.w,treeSites.apple.h],
  ['gather:wood',treeSites.wood.tree[0],treeSites.wood.y,treeSites.wood.tree[1],treeSites.wood.w,treeSites.wood.h]
]
function lights(scene,shadow){
  const sky=new T.HemisphereLight(0xfffbf5,0xffdfc3,1.516)
  const sun=new T.DirectionalLight(0xfff0d1,2.176)
  sun.position.set(-6.8,12.5,5)
  sun.castShadow=shadow
  if(shadow){
    Object.assign(sun.shadow.camera,{top:12,bottom:-12,left:-12,right:12,near:.2,far:35})
    sun.shadow.mapSize.set(2048,2048)
    sun.shadow.bias=-.00036
    sun.shadow.normalBias=.023
    sun.shadow.radius=3
  }
  const rim=new T.DirectionalLight(0xc9ecff,.88)
  rim.position.set(3,5,-7)
  scene.add(sky,sun,rim,sun.target);return sun
}
function disposeModel(model){
  model?.traverse(o=>{if(o.isMesh){o.geometry.dispose();o.material.dispose()}})
}
function butterfly(scene,color){
  const root=group(scene)
  ball(root,0x733c2b,0,0,0,.024,.034,.132,7)
  const wings=[-1,1].map(k=>{
    const w=group(root)
    ball(w,color,k*.12,0,-.053,.129,.025,.116,8)
    ball(w,color,k*.081,0,.075,.084,.024,.081,8)
    ball(w,0xfff7d6,k*.178,.022,-.087,.033,.008,.035,7)
    return w
  })
  return (t,x,y,z)=>{
    root.position.set(x+Math.cos(t*1.25)*.68,y+.188*Math.sin(3*t),z+.451*Math.sin(t*1.68))
    root.rotation.y=-1.25*t;root.rotation.x=-.41
    wings[0].rotation.z=-.6-.755*Math.sin(15*t);wings[1].rotation.z=-wings[0].rotation.z
  }
}
export function makeWorld({canvas,onTap,onMove,onReady}) {
  let sin=Math.sin(deg),cos=Math.cos(deg)
  const renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:false,powerPreference:'low-power'})
  renderer.shadowMap.enabled=true
  renderer.shadowMap.type=T.PCFSoftShadowMap
  const camera=new T.OrthographicCamera(-9,9,5,-5,.1,420)
  const scene=new T.Scene()
  scene.background=new T.Color(0x57ccd9)
  const sun=lights(scene,true)
  const sky=scene.children.find(v=>v.isHemisphereLight)
  const rim=scene.children.find(v=>v.isDirectionalLight&&v!==sun)
  const fireflies=buildFireflies(scene)
  const skyDay=sky.color.clone(),groundDay=sky.groundColor.clone()
  const blue=new T.Color(0x969dff),violet=new T.Color(0x7779b5)
  let night=false,dark=0
  function setNight(value,immediate=false){
    night=value
    gulls.setNight(night)
    const cancelSearch=night&&move?.seekingElf
    if(night){
      elf.visible=elfShadow.visible=false
      helloAt=waitUntil=-Infinity
      if(cancelSearch)move=null
    }
    if(immediate)dark=Number(night)
    return cancelSearch
  }
  function lighting(dt){
    dark+=clamp(Number(night)-dark,-dt*.38,dt*.38)
    sun.intensity=2.176*(1-dark)
    rim.intensity=.88*(1-dark)
    sky.intensity=1.516-.576*dark
    sky.color.copy(skyDay).lerp(blue,dark)
    sky.groundColor.copy(groundDay).lerp(violet,dark)
  }
  let inside=null
  const rooms=new Map()
  function setHome(state,night,room){
    if(!state){
      if(inside&&inside===rooms.get('library')){
        walker=createRoamer()
        const [x,z]=places.woods.land
        girl.position.set(x,0,z);pet.position.set(x+1.59,0,z+.192)
        girl.rotation.y=.08;pet.rotation.y=-.14
        focusX=x+.656;focusZ=z-2.56
        helloAt=waitUntil=-Infinity
      }
      inside=null
      return
    }
    if(!rooms.has(room))rooms.set(room,makeHome(lights,disposeModel,room))
    inside=rooms.get(room)
    inside.sync(state,night)
  }
  const clock=island(scene)
  const tracks=buildFootprints(scene)
  const fountain=buildFountain(scene,...spring),trail=makeTrail(scene)
  let wishing=null
  function startPrayer(done){
    stopTrick()
    move=null
    wishing={at:elapsed,zoom:0,done}
  }
  function animatePrayer(){
    const p=clamp((elapsed-wishing.at)/4.25,0,1)
    const zoom=T.MathUtils.smoothstep(Math.min(p,1-p),0,.21)
    wishing.zoom=zoom
    const tilt=deg-.127*zoom
    sin=Math.sin(tilt);cos=Math.cos(tilt)
    girl.rotation.y*=1-zoom
    girl.userData.pray(p,elapsed)
    if(p>=1){
      const {done}=wishing
      wishing=null;done()
    }
  }
  const harbor=buildHarbor(scene),farm=buildFarm(scene),forest=buildForest(scene),glade=buildGlade(scene),pool=buildPool(scene),beach=buildBeach(scene)
  const apple=buildAppleTree(scene)
  const treeFade=buildTreeFade(scene)
  const pirate=buildPirateShip(scene),gulls=buildGulls(scene),mermaid=buildMermaid(scene)
  let ocean=null,depth=-1,far=null,bridgeOpen=false
  function startFar(id,s,onStar){
    far=makeFarWorld(id,onStar,accompanies?s.active:null,s.friends[s.active].outfit)
  }
  function stopFar(){far?.dispose();far=null}
  function setOcean(index){
    depth=index
    if(index>=0&&!ocean)ocean=makeOceanWorld()
    if(index<0&&ocean){ocean.dispose();ocean=null}
  }
  let sailing=null
  function setSailing(done){
    if(sailing){
      sailing.leave()
      sailing=null
      pirate(elapsed)
      shadowDog.visible=shadowGirl.visible=true
    }
    if(done){
      sailing=cruise(scene,pirate.ship,girl,pet,elapsed,done)
      shadowGirl.visible=shadowDog.visible=ring.visible=false
    }
  }
  // ---- 小帆船出海：码头旁的小船，点击海面航行 ----
  let boating=null
  // 海上钓鱼：船停在当前海面，人物与宠物并排坐在船上钓鱼。
  let boatFishingMode=false,boatCatchIndex=-1,boatEscaped=false,boatSchoolCount=3,boatSplashAt=0
  const boatSchool=[]
  // heading 为世界角度：船头朝 (cos heading, sin heading)，船体模型绕 Y 旋转 -heading。
  const boatHome={x:-7.851,z:6.93,heading:.307}
  // 航行水波纹：只在船尾生成、扩散、淡出，静止或靠岸时不显示。
  const boatWake=[]
  for(let i=0;i<7;i++){
    const ripple=mesh(scene,new T.RingGeometry(.86,1,32),
      new T.MeshBasicMaterial({color:0xe9ffff,transparent:true,opacity:.5,depthWrite:false}))
    ripple.rotation.x=-Math.PI/2
    ripple.visible=false
    boatWake.push(ripple)
  }
  function wakeFrame(ship,heading,speed){
    const active=!!boating&&speed>0
    const fx=Math.cos(heading),fz=Math.sin(heading)
    for(let i=0;i<boatWake.length;i++){
      const ripple=boatWake[i]
      if(!active){ripple.visible=false;continue}
      const age=(elapsed*.78+i/boatWake.length)%1
      // 船尾：从船体中心沿船头反方向后退，再沿右向量左右交错散开。
      const back=1.02+age*1.72,side=(i%2?1:-1)*(.14+age*.46)
      ripple.position.set(ship.position.x-fx*back-fz*side,-.286,ship.position.z-fz*back+fx*side)
      const r=.3+age*1.18
      ripple.scale.set(r,r*.62,1)
      ripple.material.opacity=.46-.42*age
      ripple.visible=true
    }
  }
  function setBoating(active){
    if(active&&!boating){
      stopTrick();move=null;wishing=null
      boating={...boatHome,target:null,moving:false}
      shadowGirl.visible=shadowDog.visible=ring.visible=false
      // 船略放大作为主体，两位乘客缩小坐进船舱，比例接近参考画面。
      harbor.boat.scale.setScalar(1.18)
      gulls?.setNight?.(night)
    }else if(!active&&boating){
      boating=null
      boatFishingMode=false;boatCatchIndex=-1;boatEscaped=false
      boatSchool.forEach(({fish,ripple,shadow})=>{fish.visible=ripple.visible=shadow.visible=false})
      updateRod(elapsed,false)
      harbor.boat.scale.setScalar(1)
      for(const ripple of boatWake)ripple.visible=false
      const [x,z]=places.harbor.land
      for(const [model,off,k] of [[girl,0,1.147],[pet,1.58,1.38]]){
        model.position.set(x+off,floorAt(x+off,z),z)
        model.rotation.set(0,.08,0);model.scale.setScalar(k)
      }
      shadowGirl.visible=shadowDog.visible=true
    }
  }
  function boatTo(x,z){
    if(!boating||boatFishingMode)return
    const at=clampSea(x,z)
    if(at)boating.target=at
  }
  // 海上钓鱼开关：enabled 时在当前船位显示鱼群与两根鱼竿，退出后船留在原处。
  function setBoatFishing(enabled,index=-1,miss=false,count=3){
    boatCatchIndex=index;boatEscaped=!!miss;boatSplashAt=elapsed
    boatSchoolCount=Math.max(1,Math.min(3,Number.isInteger(count)?count:3))
    if(enabled&&!boating)setBoating(true)
    if(!enabled&&boatFishingMode)updateRod(elapsed,false)
    boatFishingMode=!!enabled
    if(enabled&&boating){boating.target=null;boating.moving=false}
    if(boatFishingMode&&!boatSchool.length){
      for(let k=0;k<3;k++){
        const fish=createFish(k)
        const ripple=mesh(scene,new T.RingGeometry(.89,1,48),new T.MeshBasicMaterial({transparent:true,opacity:.72,color:0xc9ffff}))
        ripple.rotation.x=-Math.PI/2
        const shadow=contact(scene,1.62,.87,.32)
        scene.add(fish)
        boatSchool.push({fish,ripple,shadow})
      }
    }
    boatSchool.forEach(({fish,ripple,shadow},j)=>{
      fish.visible=ripple.visible=shadow.visible=boatFishingMode&&j<boatSchoolCount
    })
  }
  function boatFishSwim(){
    const ship=harbor.boat,scale=Math.min(1.35,ww/8.2)
    const phase=clamp((elapsed-boatSplashAt)/1.3,0,1)
    const bx=ship.position.x,bz=ship.position.z
    const points=boatSchool.map(({fish,ripple,shadow},j)=>{
      const t=elapsed*1.63+j*1.8
      const spread=(j-(boatSchoolCount-1)/2)*Math.min(1.55,ww*.14)
      let x=bx+spread+Math.sin(t*.68)*scale*.22
      let z=bz+2.35+(j===1?.22:.1)*hh/sin+.2*Math.cos(t)
      const chosen=boatCatchIndex===j,escape=chosen&&boatEscaped
      const pull=chosen&&!escape?T.MathUtils.smootherstep(phase,.12,.94):0
      const jump=chosen?Math.sin(phase*Math.PI):0
      let y=-.072+.066*Math.sin(t*2)
      if(escape){
        x+=(j===0?-1:1)*ww*.55*phase*phase
        z+=1.4*phase
        y+=.38*jump
      }else if(chosen){
        x+=(girl.position.x-1.7-x)*pull
        z+=(girl.position.z+1.2-z)*pull
        y+=(.85-y)*pull+.6*jump
      }
      fish.visible=ripple.visible=shadow.visible=(!escape||phase<1)&&j<boatSchoolCount
      fish.position.set(x,y,z)
      fish.scale.setScalar(scale*(1-.34*pull))
      fish.userData.update(elapsed)
      fish.rotation.y=escape?(j===0?Math.PI:0):(j===2?Math.PI:0)+Math.sin(t)*.17
      fish.rotation.z=.08*Math.sin(t*2)+jump*.28+(j===2?-.72:.72)*pull
      shadow.position.set(x,-.288,z)
      ripple.position.set(x,-.284,z)
      const radius=scale*(.67+.15*(1+Math.sin(t*2)))
      ripple.scale.set(radius,radius*.65,1)
      ripple.material.opacity=(.51-.33*Math.sin(t*2))*(1-pull)
      return project(x,-.065,z)
    })
    const chosen=boatSchool[boatCatchIndex]?.fish
    // 海上钓鱼只保留人物的鱼竿。
    updateRod(elapsed,true,chosen?chosen.position:null,phase,boatEscaped)
    return points
  }

  // ---- 泳池游泳模式 ----
  let swimPlay=null,swanFloat=null,palFloat=null,swimHandlers=null,ballShadow=null,ballParty=null
  const swimWake=[]
  function buildFloats(){
    if(swanFloat)return
    // 球飞起时水面上的落影：影子与球的间距直观体现高度。
    ballShadow=contact(pool.area,1.35,1.05,.26)
    ballShadow.position.y=.126
    ballShadow.visible=false
    // 人物用的火烈鸟泳圈：与泳池默认漂浮的火烈鸟同款（粉色圆环 + 长颈头 + 侧翼）。
    swanFloat=group(scene)
    const rose=0xff5281,pink=0xff7d83,ivory=0xfff5da,ink=0x2f2330,shell=0xff96a6
    const ringMesh=mesh(swanFloat,new T.TorusGeometry(.654,.235,10,30),rose)
    ringMesh.rotation.x=Math.PI/2
    const neckCurve=new T.CatmullRomCurve3(
      [[0,.055,.653],[0,.379,.765],[0,.718,.544],[0,1.086,.556],[0,1.206,.779]]
        .map(v=>new T.Vector3(...v)))
    mesh(swanFloat,new T.TubeGeometry(neckCurve,19,.166,5),pink)
    const blob=(c,x,y,z,sx,sy,sz,rx=0)=>{
      const m=mesh(swanFloat,new T.SphereGeometry(1,12,10),c,x,y,z)
      m.scale.set(sx,sy,sz);m.rotation.x=rx;return m
    }
    blob(pink,0,1.208,.777,.296,.294,.329)
    blob(ivory,0,1.153,1.021,.205,.159,.253)
    blob(ink,0,1.031,1.208,.151,.113,.193,.639)
    for(const side of [-1,1]){
      blob(ink,side*.193,1.274,.983,.061,.073,.047)
      blob(ivory,side*.184,1.305,1.017,.019,.024,.02)
      blob(0xff395d,side*.234,1.18,.942,.044,.035,.067)
      blob(shell,side*.714,.143,-.079,.206,.184,.432,.292)
      blob(0xffbba6,side*.743,.226,-.054,.157,.108,.295,.208)
      blob(pink,side*.086,.193,-.678,.137,.117,.322,.787)
    }
    palFloat=group(scene)
    for(let i=0;i<8;i++){
      const seg=mesh(palFloat,new T.TorusGeometry(.5,.17,8,5,Math.PI/4),i%2?0xfff4ea:0xe8453c)
      seg.rotation.z=i*Math.PI/4
    }
    palFloat.rotation.x=Math.PI/2
    // 游泳水波纹：每个人物/宠物各三圈，圈较细、扩散自然，只在移动时显示。
    for(let i=0;i<6;i++){
      const ripple=mesh(scene,new T.RingGeometry(.82,1,28),
        new T.MeshBasicMaterial({color:0xf2ffff,transparent:true,opacity:.5,depthWrite:false}))
      ripple.rotation.x=-Math.PI/2
      ripple.visible=false
      ripple.userData.owner=i<3?'girl':'pet'
      ripple.userData.phase=(i%3)/3
      swimWake.push(ripple)
    }
    swanFloat.visible=palFloat.visible=false
  }
  const swimWorld=(p,y=0)=>({x:pool.bounds.ox+p.x,y,z:pool.bounds.oz+p.z})
  function emitSwim(type,data){swimHandlers?.[type]?.(data)}
  function handleSwimEvents(events){
    for(const ev of events||[]){
      if(ev.type==='hit')emitSwim('hit',ev.count)
      else if(ev.type==='ask')emitSwim('ask',ev.count)
      else if(ev.type==='fail')emitSwim('fail',ev.count)
    }
  }
  function setSwim(active,handlers=null){
    buildFloats()
    if(active){
      swimPlay=makeSwim();swimHandlers=handlers;ballParty=null
      move=null;stopTrick();wishing=null
      shadowGirl.visible=shadowDog.visible=ring.visible=false
      const g=swimWorld(swimPlay.girl),pt=swimWorld(swimPlay.pet)
      // 缩小人物与宠物，腿部沉入水面之下；上岸时恢复原始比例。
      girl.scale.setScalar(.78);pet.scale.setScalar(.92)
      girl.position.set(g.x,-.42,g.z);pet.position.set(pt.x,-.4,pt.z)
      girl.rotation.set(0,swimPlay.girlFace,0);pet.rotation.set(0,swimPlay.petFace,0)
      swanFloat.scale.setScalar(.72);palFloat.scale.setScalar(.82)
      swanFloat.rotation.set(0,0,0)
      // 宠物泳圈平铺在水面上：整体绕 X 轴放平后再随宠物移动，不能重置为竖直。
      // 宠物泳圈与宠物一起显示：在家休息（未跟随）时不显示泳圈。
      palFloat.rotation.set(Math.PI/2,0,0)
      swanFloat.visible=palFloat.visible=accompanies
      tube.visible=false
      // 独立游泳场景：接近俯视，泳池完整放大居中作为画面主元素。
      sin=Math.sin(1.1);cos=Math.cos(1.1)
      // 关闭普通模式的玩具、阴影与光圈，只保留击球游戏用的球。
      pool(elapsed,true,dark)
      pool.toys.ball.visible=true
      for(const ripple of swimWake)ripple.visible=false
      if(ballShadow)ballShadow.visible=false
    }else{
      swimPlay=null;swimHandlers=null;ballParty=null
      swanFloat.visible=palFloat.visible=false
      for(const ripple of swimWake)ripple.visible=false
      if(ballShadow)ballShadow.visible=false
      sin=Math.sin(deg);cos=Math.cos(deg)
      pool(elapsed,false,dark)
      const [x,z]=places.pool.land
      for(const [model,off,k] of [[girl,0,1.147],[pet,1.58,1.38]]){
        model.position.set(x+off,floorAt(x+off,z),z)
        model.rotation.set(0,.08,0);model.scale.setScalar(k)
      }
      shadowGirl.visible=shadowDog.visible=true
      riding=null
    }
  }
  let riding=null
  // 点击静止球先经 beforeBall 钩子弹宝石提示；确认后再真正开始击球。
  function beginSwimBall(){
    if(!swimPlay)return false
    const ball=swimPlay.ball
    const res=swimClick(swimPlay,ball.x,ball.z,'ball')
    if(!res.started)return false
    handleSwimEvents(res.events)
    emitSwim('mode','ball')
    return true
  }
  // 鼠标在海面点击 → 船航行到该点；泳池内点击 → 移动人物 / 点击静止球开球。
  function seaClick(x,y){
    if(boating){
      const [a,b]=toFloor(x,y)
      boatTo(a,b)
      return true
    }
    if(swimPlay){
      pickRay.setFromCamera({x:2*x/W-1,y:1-2*y/H},camera)
      const toy=pool.hitToy(pickRay)
      const [a,b]=toFloor(x,y)
      const p={x:a-pool.bounds.ox,z:b-pool.bounds.oz}
      const ball=swimPlay.ball
      const resting=!ball.active||ball.rest
      const [bu,bv]=project(pool.bounds.ox+ball.x,Math.max(.2,ball.y+.16),pool.bounds.oz+ball.z)
      const ballScreenHit=resting&&Math.abs(bu-x)<46&&Math.abs(bv-y)<46
      if(toy==='ball'||ballScreenHit){
        if(swimHandlers?.beforeBall?.()===false)return true
        beginSwimBall()
        return true
      }
      // 只有点击泳池内水面才能移动人物；池外及隐藏玩具不响应。
      if(inPool(p.x,p.z,.35))swimClick(swimPlay,p.x,p.z,'water')
      return true
    }
    return false
  }
  // 快问快答答题结果：ok=true 人物自动游向落点击球；false 失败退出击球模式。
  function swimAnswer(ok){
    if(!swimPlay)return []
    const events=resolveAsk(swimPlay,!!ok)
    if(events.length)handleSwimEvents(events)
    return events
  }
  // 破纪录庆祝：宠物在原地把球顶三下。
  function ballCelebrate(){
    if(!swimPlay)return
    ballParty={time:elapsed,x:swimPlay.pet.x,z:swimPlay.pet.z}
  }
  // 每帧推进小帆船：船头转向点击方向，人物与宠物固定在船正中，航行时船尾出现水波纹。
  function boatingFrame(dt){
    let moved=0
    if(boatFishingMode)boating.target=null
    if(boating.target){
      const dx=boating.target.x-boating.x,dz=boating.target.z-boating.z,d=Math.hypot(dx,dz)
      if(d>1e-4){
        let want=Math.atan2(dz,dx)
        if(d>.22){
          const step=Math.min(d,3.3*dt)
          const px=boating.x,pz=boating.z
          let at=clampSea(px+dx/d*step,pz+dz/d*step)
          let mx=at?at.x-px:0,mz=at?at.z-pz:0,m=Math.hypot(mx,mz)
          if(m<step*.3){
            // 直线被海岸挡住：贴着海岸切线绕行，仍然可以环岛一圈。
            at=seaLapStep(px,pz,boating.target.x,boating.target.z,step)
            mx=at?at.x-px:0;mz=at?at.z-pz:0;m=Math.hypot(mx,mz)
          }
          if(at&&m>1e-4){
            boating.x=at.x;boating.z=at.z;moved=m
            want=Math.atan2(mz,mx)
            boating.stall=0
          }else{
            boating.stall=(boating.stall||0)+dt
          }
          if((boating.stall||0)>.28){boating.target=null;boating.stall=0}
        }
        const diff=Math.atan2(Math.sin(want-boating.heading),Math.cos(want-boating.heading))
        boating.heading+=diff*Math.min(1,dt*6)
        if(d<=.22&&Math.abs(diff)<.05)boating.target=null
      }else boating.target=null
    }
    boating.moving=moved>1e-4
    harbor(elapsed,fishing,bridgeOpen,dark,{x:boating.x,z:boating.z,heading:boating.heading})
    const ship=harbor.boat
    const sinH=Math.sin(boating.heading),cosH=Math.cos(boating.heading)
    const rider=(model,ox,oz,k,y)=>{
      // 与船体使用同一局部→世界变换，固定在船正中；脸始终朝镜头正面。
      model.position.set(
        ship.position.x+ox*cosH-oz*sinH,
        ship.position.y+y,
        ship.position.z+ox*sinH+oz*cosH
      )
      model.scale.setScalar(k)
      model.rotation.set(0,0,0)
      model.userData.update(elapsed,false,elapsed<happyUntil)
    }
    rider(girl,-.24,0,.78,.28);rider(pet,.24,0,.76,.26)
    wakeFrame(ship,boating.heading,boatFishingMode?0:boating.moving?1:0)
    treeFade(dt,sin,cos,null,null)
    // 海上钓鱼时整体上移人物、宠物和小船，给下方的小鱼答案留出空间。
    focusX=ship.position.x;focusZ=ship.position.z-2.2+(boatFishingMode?2.05:0)
    const width=Math.max(12.4,aspect*10.2)
    if(width!==ww){ww=width;hh=ww/aspect;Object.assign(camera,{left:-ww/2,right:ww/2,top:hh/2,bottom:-hh/2});camera.updateProjectionMatrix()}
    cameraPose()
    const fish=boatFishingMode?boatFishSwim():null
    gulls(elapsed,dt,ship.position,null)
    fireflies(elapsed,dark,focusX,focusZ)
    sun.position.set(focusX-6.8,12.5,focusZ+5);sun.target.position.set(focusX,0,focusZ)
    onMove(project,pet.position,false,elapsed,fish,girl.position,null,null)
    renderer.render(scene,camera)
  }
  function turnAngle(cur,want,dt){
    const diff=Math.atan2(Math.sin(want-cur),Math.cos(want-cur))
    return cur+diff*Math.min(1,dt*10)
  }

  // 每帧推进游泳模式：自由跟随、左右半场击球、奖励与语音。
  function swimFrame(dt){
    // 每帧维持「游泳场景」水面：均匀、无普通模式的泳圈/球阴影与光圈。
    pool(elapsed,true,dark)
    pool.toys.ball.visible=true
    const events=swimStep(swimPlay,dt)
    if(events.length)handleSwimEvents(events)
    const st=swimPlay,g=st.girl,p=st.pet
    if(ballParty&&elapsed-ballParty.time>1.55)ballParty=null
    const party=ballParty
    const gw=swimWorld(g),pw=swimWorld(party?{x:party.x,z:party.z}:p)
    const bobY=Math.sin(elapsed*2.4)*.035
    // 腿部沉在水面（y≈.119）之下，由不透明水面遮住，且不做走路摆动；脸朝移动方向。
    girl.position.set(gw.x,-.42+bobY,gw.z)
    girl.rotation.set(0,turnAngle(girl.rotation.y,st.girlFace,dt),0)
    pet.position.set(pw.x,-.4+Math.sin(elapsed*(party?8:3.1))*(party?.065:.035),pw.z)
    pet.rotation.set(0,turnAngle(pet.rotation.y,party?0:st.petFace,dt),0)
    // 玩具挂在 pool.area 下，父节点已经平移到泳池中心，这里必须用局部坐标。
    const ball=st.ball
    if(party){
      // 破纪录庆祝：宠物原地把球顶三下。
      const age=elapsed-party.time
      const bounce=Math.abs(Math.sin(age/1.55*Math.PI*3))*.62
      pool.toys.ball.position.set(party.x,.98+bounce,party.z)
      pool.toys.ball.rotation.set(age*4,age*6,age*2)
    }else{
      pool.toys.ball.position.set(ball.x,Math.max(.16,ball.y+.16),ball.z)
      pool.toys.ball.rotation.set(ball.x*3,elapsed*1.6,ball.z*3)
    }
    // 球起飞后立刻在预测落点显示阴影，提示人物提前游过去准备接球。
    const land=party?null:ball.active?landingPoint(ball):null
    ballShadow.visible=!!land
    if(land){
      const pulse=1+Math.sin(elapsed*6)*.05
      ballShadow.position.set(land.x,.126,land.z)
      ballShadow.scale.set(1.55*pulse,1.2*pulse,1)
      ballShadow.material.opacity=.32
    }
    swanFloat.position.set(gw.x,.17+bobY,gw.z)
    swanFloat.rotation.y=girl.rotation.y
    palFloat.position.set(pw.x,.17+Math.sin(elapsed*3.1)*.03,pw.z)
    palFloat.visible=accompanies
    pet.visible=accompanies
    // 游泳水波纹：移动时出现，停止时立即隐藏。
    const ringAt=(owner,actor,world)=>{
      const speed=Math.hypot(actor.vx,actor.vz)
      const show=speed>.12
      const dirx=speed>.12?actor.vx/speed:0,dirz=speed>.12?actor.vz/speed:0
      for(const ripple of swimWake){
        if(ripple.userData.owner!==owner)continue
        if(!show){ripple.visible=false;continue}
        const age=(elapsed*1.15+ripple.userData.phase)%1
        ripple.visible=true
        // 水纹留在身后随扩散稍微后移，看起来像游动拖出的尾迹。
        ripple.position.set(world.x-dirx*age*.42,.135,world.z-dirz*age*.42)
        const r=.34+age*.78
        ripple.scale.set(r,r*.74,1)
        ripple.material.opacity=Math.pow(1-age,1.25)*.58*Math.min(1,speed/2.4)
      }
    }
    ringAt('girl',g,gw)
    if(accompanies)ringAt('pet',p,pw)
    girl.userData.update(elapsed,false,elapsed<happyUntil)
    pet.userData.update(elapsed,false,party?true:elapsed<happyUntil)
    treeFade(dt,sin,cos,null,null)
    focusX=pool.bounds.ox;focusZ=pool.bounds.oz
    const width=Math.max(12.6,aspect*10.6)
    if(width!==ww){ww=width;hh=ww/aspect;Object.assign(camera,{left:-ww/2,right:ww/2,top:hh/2,bottom:-hh/2});camera.updateProjectionMatrix()}
    cameraPose()
    gulls(elapsed,dt,girl.position,pet.position)
    fireflies(elapsed,dark,focusX,focusZ)
    sun.position.set(focusX-6.8,12.5,focusZ+5);sun.target.position.set(focusX,0,focusZ)
    onMove(project,pet.position,false,elapsed,null,girl.position,null,null)
    renderer.render(scene,camera)
  }

  let appleLeft=3,woodLeft=3
  function updateTrees(a,w){appleLeft=a;woodLeft=w}
  let plotsNow=[null,null,null]
  let intro=makeIntro(),openingTime=null,waiting=false,atlas=false,swimming=false,digging=null
  const tube=mesh(scene,new T.TorusGeometry(.548,.118,8,28),0xff9e21)
  tube.rotation.x=Math.PI/2;tube.visible=false
  function setSeaside(mode,holes=null){
    if(swimming){
      girl.position.set(places.pool.land[0],0,places.pool.land[1])
      pet.position.set(7.98,0,-15.34)
    }else if(digging){
      const [x,z]=places.beach.land
      girl.position.set(x,floorAt(x,z),z)
      pet.position.set(x-1.47,floorAt(x-1.47,z+.19),z+.19)
    }
    swimming=mode==='pool'
    tube.visible=swimming&&accompanies
    digging=mode==='dig'?holes:null
    const tilt=swimming ? .95 : digging ? .795 : deg
    sin=Math.sin(tilt);cos=Math.cos(tilt)
    if(swimming){
      girl.position.set(6.51,0,-15.73)
      pet.position.set(5.84,.25,-19.54)
      pet.rotation.y=.21
    }else if(digging){
      girl.position.set(9.12,-.18,8.18)
      pet.position.set(9.43,-.18,10.29)
      girl.rotation.y=.31;pet.rotation.y=.36
    }
  }
  const {rig:girl,refresh}=playerRig(disposeModel)
  function refreshPlayer(){
    refresh()
    for(const interior of rooms.values())interior.refreshPlayer()
  }
  scene.add(girl)
  girl.scale.setScalar(1.147)
  girl.position.set(-.664,0,1.946)
  const elf=createElf(),elfShadow=contact(scene,1.57,.98,.37)
  scene.add(elf)
  let walker=createRoamer(),waitUntil=-Infinity,helloAt=-Infinity
  function greetElf(){
    if(night)return
    if(inside){inside.greet();return}
    stopTrick();move=null
    helloAt=elapsed
    waitUntil=elapsed+4
  }
  function seekElf(ready){
    if(night)return
    // Wait for the player at the current spot. Stand on the open side of the
    // path, leaving space for her companion on the opposite side.
    waitUntil=elapsed+14
    const {x,z}=walker
    let dest=[x,z],best=-1
    for(const dx of [1.84,-1.84,1.33,-1.33,0])for(const dz of [.28,1.22,-.85,2.46]){
      const a=x+dx,b=z+dz
      if(!walkable(a,b)||Math.hypot(dx,dz)<1.56)continue
      const c=a+(a>1.32?-1.47:1.59)
      const score=Math.min(2.4,Math.abs(c-x))+Math.abs(dx)-Math.abs(dz)+(walkable(c,b+.192)?1:0)
      if(score>best){best=score;dest=[a,b]}
    }
    moveTo(...dest,ready,true)
    if(move)move.seekingElf=true
  }
  function walkElf(dt){
    const visible=!night&&!fishing&&!swimming&&!digging&&!wishing&&!trail.target
    elf.visible=elfShadow.visible=visible
    if(!visible)return
    const greeting=(elapsed-helloAt)/3
    const wait=elapsed<waitUntil
    if(!wait&&!atlas)walker.update(dt)
    const {x,z}=walker
    elf.position.set(x,floorAt(x,z),z)
    elfShadow.position.copy(elf.position);elfShadow.position.y+=.025
    const a=(wait?0:walker.yaw)-elf.rotation.y
    elf.rotation.y+=Math.atan2(Math.sin(a),Math.cos(a))*Math.min(1,dt*10)
    elf.userData.update(elapsed,walker.walking&&!wait,greeting<1?greeting:0)
    if(greeting<1&&!move&&!atlas)girl.userData.wave(greeting,Math.sign(x-girl.position.x))
  }
  const shadowGirl=contact(scene,1.76,1.048,.41),shadowDog=contact(scene,1.583,.953,.463)
  const ring=mesh(scene,new T.RingGeometry(.21,.262,24),new T.MeshBasicMaterial({color:0xfffbbb,transparent:true,opacity:.8}))
  ring.rotation.x=-Math.PI/2
  const friends=[butterfly(scene,0xffc300),butterfly(scene,0xff6996),butterfly(scene,0x78d5ff)]
  // A visiting clownfish makes the fishing spot discoverable without a sign.
  const visitor=createFish(0)
  visitor.scale.setScalar(.83)
  const foam=mesh(scene,new T.RingGeometry(.927,1,40),new T.MeshBasicMaterial({color:0xe5ffff,opacity:.75,transparent:true}))
  foam.rotation.x=-Math.PI*.5
  scene.add(visitor)
  function coast(t){
    visitor.visible=foam.visible=!fishing
    if(fishing)return
    const x=5.91+.651*Math.cos(t*.914),z=9.59+.42*Math.sin(t*.91)
    const jump=Math.max(0,Math.sin(1.48*t))**5
    visitor.position.set(x,-.218+.45*jump,z)
    visitor.rotation.set(0,Math.PI+.314*Math.cos(t),-.1+.214*Math.cos(t*1.48))
    visitor.userData.update(t)
    foam.position.set(x,-.289,z)
    foam.scale.set(.712+.195*jump,.462+.113*jump,1)
  }
  let pet,petId,petKey,accompanies=true,move=null,play=null,trick=null,elapsed=0,happyUntil=0,goAt=0
  let W,H,ww,hh,focusX=0,focusZ=-.615,aspect=1,homeWidth
  const updateRod=buildRod(scene,girl)
  let fishing=false,school=[],catchIndex=-1,splashAt=0,escaped=false,schoolCount=3
  function setFishing(enabled,index=-1,miss=false,count=3){
    escaped=miss
    catchIndex=index
    splashAt=elapsed
    // 题目选项可能只有两个（幼儿园比大小），海面上的鱼必须与选项数一致，
    // 否则会多出一条没有数字的鱼。
    schoolCount=Math.max(1,Math.min(3,Number.isInteger(count)?count:3))
    if(fishing===enabled)return
    fishing=enabled
    if(enabled){
      if(!school.length){
        school=[0,1,2].map(k=>{
          const fish=createFish(k)
          const ripple=mesh(scene,new T.RingGeometry(.89,1,48),new T.MeshBasicMaterial({transparent:true,opacity:.72,color:0xc9ffff}))
          ripple.rotation.x=-Math.PI/2
          const shadow=contact(scene,1.62,.87,.32)
          scene.add(fish)
          return {fish,ripple,shadow}
        })
      }
      girl.position.set(-11.576,.107,7.702)
      pet.position.set(-10.425,.107,7.751)
      girl.rotation.y=.11;pet.rotation.y=-.08
    }else{
      updateRod(elapsed,false)
      girl.position.set(-11.45,.107,5.46)
      pet.position.set(-10.32,.107,5.41)
    }
    school.forEach(({fish,ripple,shadow},j)=>{
      fish.visible=ripple.visible=shadow.visible=enabled&&j<schoolCount
    })
  }
  function swim(){
    const scale=Math.min(1.35,ww/8.2)
    const phase=clamp((elapsed-splashAt)/1.3,0,1)
    const points=school.map(({fish,ripple,shadow},j)=>{
      const t=elapsed*1.63+j*1.8
      // 按实际鱼的数量居中排开：两条鱼时分布在主角左右两侧。
      const spread=(j-(schoolCount-1)/2)*Math.min(3.23,ww*.294)
      let x=-11+spread+Math.sin(t*.68)*scale*.246
      let z=focusZ+(j===1?.231:.167)*hh/sin+.235*Math.cos(t)
      const chosen=catchIndex===j,escape=chosen&&escaped
      const pull=chosen&&!escaped?T.MathUtils.smootherstep(phase,.12,.94):0
      const jump=chosen?Math.sin(phase*Math.PI):0
      let y=-.072+.066*Math.sin(t*2)
      if(escape){
        x+=(j===0?-1:1)*ww*.97*phase*phase
        z+=3.73*phase
        y+=.38*jump
      }else if(chosen){
        x+=(girl.position.x-1.42-x)*pull
        z+=(girl.position.z+.95-z)*pull
        y+=(1.03-y)*pull+.66*jump
      }
      fish.visible=ripple.visible=shadow.visible=(!escape||phase<1)&&j<schoolCount
      fish.position.set(x,y,z)
      fish.scale.setScalar(scale*(1-.36*pull))
      fish.userData.update(elapsed)
      fish.rotation.y=escape?(j===0?Math.PI:0):(j===2?Math.PI:0)+Math.sin(t)*.17
      fish.rotation.z=.08*Math.sin(t*2)+jump*.28+(j===2?-.72:.72)*pull
      shadow.position.set(x,-.288,z)
      ripple.position.set(x,-.284,z)
      const radius=scale*(.67+.15*(1+Math.sin(t*2)))
      ripple.scale.set(radius,radius*.65,1)
      ripple.material.opacity=(.51-.33*Math.sin(t*2))*(1-pull)
      return project(x,-.065,z)
    })
    updateRod(elapsed,true,school[catchIndex]?.fish.position,phase,escaped)
    return points
  }
  let previewRenderer,previewScene,previewCam,previewModel,previewId,spin=.25,spinAt=0

  function setPet(id,outfit,outside=true) {
    accompanies=outside
    far?.showCompanion(outside)
    if(!outside&&trick)stopTrick()
    if(pet)pet.visible=accompanies
    tube.visible=swimming&&accompanies
    // 泳池里宠物泳圈跟随宠物是否参与，宠物回家休息后不再显示在人物身边。
    if(palFloat&&swimPlay)palFloat.visible=accompanies
    if(petKey===id+outfit)return
    stopTrick()
    petId=id
    petKey=id+outfit
    const old=pet?.position.clone()
    if(pet){scene.remove(pet);disposeModel(pet)}
    pet=createPet(id,outfit);pet.visible=accompanies;pet.scale.setScalar(1.38);scene.add(pet)
    pet.position.copy(old||new T.Vector3(.935,0,2.138))
    pet.rotation.y=-.13
  }
  function updateGarden(plots){plotsNow=plots}

  const trickTime={dog:3,cat:2,bunny:2,fox:2.5,parrot:3.3,penguin:2.6}
  function perform(id){
    if(!accompanies||trick||play||intro||atlas||swimming||digging||fishing)return false
    move=null
    const start=pet.position.clone(),dx=start.x-girl.position.x,dz=start.z-girl.position.z
    trick={id,start,time:elapsed,yaw:pet.rotation.y,angle:Math.atan2(dx,dz),radius:Math.hypot(dx,dz),zoom:0}
    return true
  }
  function stopTrick(){
    if(!trick)return
    pet.position.copy(trick.start)
    pet.rotation.set(0,trick.start.x>girl.position.x?-.147:.183,0)
    pet.userData.update(elapsed,false,false)
    trick=null
  }
  function animateTrick(){
    const {id,start,time,yaw,angle,radius}=trick
    const age=elapsed-time,duration=trickTime[id],p=clamp(age/duration,0,1)
    const ease=x=>T.MathUtils.smoothstep(x,0,1)
    const fade=ease(Math.min(age,duration-age)/.48)
    trick.zoom=fade
    const rest=start.x>girl.position.x?-.147:.183
    const direction=yaw+Math.atan2(Math.sin(rest-yaw),Math.cos(rest-yaw))*ease(age/.29)
    pet.rotation.y=direction
    if(id==='parrot'){
      const u=clamp((p-.06)/.88,0,1)
      const a=angle+TAU*(u-.6*Math.sin(TAU*u)/TAU)
      const lift=ease(Math.min(p,1-p)/.24)
      const r=radius+(1.91-radius)*lift
      const heading=a+Math.PI/2
      const side=Math.atan2(Math.sin(heading-direction),Math.cos(heading-direction))
      const h=lift*(1.68+.51*Math.cos(a+Math.PI)+.103*Math.sin(p*TAU*3))
      pet.position.set(girl.position.x+Math.sin(a)*r,start.y+h,girl.position.z+Math.cos(a)*r)
      pet.rotation.set(-.085*lift,direction+side*lift,-.28*lift,'YXZ')
    }
    pet.userData.update(elapsed,false,false,p)
    if(p>=1)stopTrick()
  }
  function cameraPose(){
    const distance=Math.max(27,hh*.5*cos/sin+10)
    camera.position.set(focusX,sin*distance,cos*distance+focusZ)
    camera.lookAt(focusX,0,focusZ);camera.updateMatrixWorld()
  }
  let pixelRatio
  function resize(){
    const w=canvas.clientWidth,h=canvas.clientHeight,dpr=window.devicePixelRatio||1
    if(!w||!h||(w===W&&h===H&&dpr===pixelRatio))return
    W=w;H=h;pixelRatio=dpr
    aspect=W/H
    ww=clamp(11.91*aspect,aspect<1?14:17.75,21.5)
    if(aspect<1)ww=13.55+aspect*3.3
    if(aspect>1.8)ww=11.91*aspect
    homeWidth=ww;hh=ww/aspect
    Object.assign(camera,{left:-ww/2,right:ww/2,top:hh/2,bottom:-hh/2})
    camera.updateProjectionMatrix()
    renderer.setPixelRatio(Math.min(2,dpr,Math.sqrt(2650000/W/H)))
    renderer.setSize(W,H,false)
    cameraPose()
  }
  function project(x,y,z){
    return [( (x-focusX)/ww+.5)*W,(.5+((z-focusZ)*sin-y*cos)/hh)*H]
  }
  function screenHitPoint(p,x,y,w,h){
    const [u,v]=project(p.x,p.y,p.z)
    return Math.abs(u-x)<Math.max(24,w*W/ww)&&Math.abs(v-y)<Math.max(26,h*H/hh)
  }
  function toFloor(x,y){
    return [(x/W-.5)*ww+focusX,focusZ+(y/H-.5)*hh/sin]
  }
  function projection(){
    const visitWidth=T.MathUtils.lerp(homeWidth,Math.max(6.1,aspect*5.94),wishing?.zoom||0)
    const width=sailing?Math.max(10,aspect*9):boating?Math.max(12.4,aspect*10.2):swimPlay?Math.max(12.6,aspect*10.6):trail.target?Math.max(9.66,aspect*8.3):atlas?Math.max(61,aspect*40):fishing?Math.max(7.92,aspect*7.35):swimming?Math.max(11.86,aspect*9.96):digging?Math.max(11.56,aspect*7.79):visitWidth*(1-.31*(trick?.zoom||0))
    if(width!==ww){
      ww=width;hh=ww/aspect
      Object.assign(camera,{left:-ww/2,right:ww/2,top:hh/2,bottom:-hh/2})
      camera.updateProjectionMatrix()
    }
  }
  function moveTo(x,z,arrived=null,fast=false){
    if(play||intro||fishing||swimming||digging||atlas)return
    stopTrick()
    helloAt=-Infinity
    const steps=pathTo(girl.position.x,girl.position.z,x,z)
    if(!steps.length){arrived?.();return}
    goAt=elapsed
    const [u,v]=steps.at(-1)
    const speed=fast?clamp(Math.hypot(girl.position.x-u,girl.position.z-v)/2.15,6,16.5):5.28
    move={steps,arrived,speed}
    ring.position.set(u,floorAt(u,v)+.04,v)
  }
  const pickRay=new T.Raycaster()
  const ringPoint=new T.Vector3()
  // Harvest and library controls sit above the canvas. Let a visible
  // character receive a tap through a faded tree, without moving its button.
  function actorBehindTree(id,x,y){
    if(!treeFade.faded(id))return
    pickRay.setFromCamera({x:2*x/W-1,y:1-2*y/H},camera)
    if(accompanies&&pickRay.intersectObject(pet,true).length)return 'trick'
    if(pickRay.intersectObject(girl,true).length)return 'girl'
  }
  function input(ev){
    const x=ev.clientX,y=ev.clientY
    if(boating||swimPlay){seaClick(x,y);return}
    if(inside||ocean||far||sailing||play||wishing||trail.target||intro||atlas||swimming||digging||fishing)return
    function hit(a,b,c,w,h){
      const [u,v]=project(a,b,c)
      return Math.abs(u-x)<Math.max(24,w*W/ww)&&Math.abs(v-y)<Math.max(26,h*H/hh)
    }
    if(accompanies&&hit(pet.position.x,pet.position.y+.87,pet.position.z,.83,.971))return onTap('trick',ev)
    if(hit(girl.position.x,1.33,girl.position.z,.762,1.086))return onTap('girl')
    // Only the visible soil, plants, water and mushroom characters are active.
    pickRay.setFromCamera({x:2*x/W-1,y:1-2*y/H},camera)
    // 天鹅泳圈（火烈鸟）与红白泳圈都能进入游泳模式；两者很小且浮动，
    // 用屏幕命盒兜底，单靠射线容易漏点进泳池入口。
    for(const obj of [pool.toys?.ring,pool.toys?.bird]){
      if(!obj)continue
      obj.getWorldPosition(ringPoint)
      if(hit(ringPoint.x,ringPoint.y,ringPoint.z,1.05,1.05))return onTap('swimAsk')
    }
    const toy=pool.hitToy?.(pickRay)
    if(toy==='ring'||toy==='bird')return onTap('swimAsk')
    // 非游泳模式下球没有交互；不要落入泳池入口逻辑。
    if(toy==='ball')return
    if(pool.hit(pickRay))return onTap('pool')
    if(farm.hit(pickRay))return onTap('field')
    if(night&&harbor.hitLighthouse(pickRay))return onTap('lighthouse',ev)
    if(night&&farm.hitScarecrow(pickRay))return onTap('scarecrow',ev)
    if(glade.hit(pickRay))return onTap('mushrooms')
    // 码头小船：必须放在通用 targets 之前。
    // 旧钓鱼命中盒与小船停泊位置完全重叠，若先跑 targets 会永远误判成钓鱼。
    const bp=harbor.boat.position
    if(hit(bp.x,bp.y+.55,bp.z,1.5,2.7)||harbor.hitBoat(pickRay))return onTap('boat')
    for(const [id,...args] of targets)if(hit(...args))return onTap(id)
    const [a,b]=toFloor(x,y)
    if(hit(visitor.position.x,visitor.position.y,visitor.position.z,1,.68)||(a> -4.6&&a< -2.5&&b>5.11))return onTap('fishing')
    if(a< -30&&Math.abs(b+14.95)<3.5)return onTap('mist')
    if(!walkable(a,b)&&Math.abs(a-girl.position.x)>7.4)return onTap('map')
    moveTo(a,b);onTap('walk')
  }
  // Touch browsers synthesize a click after pointerup. Open on that click so
  // it cannot land again on a freshly opened panel or its backdrop.
  canvas.addEventListener('click',input)
  // On iPad, the final canvas height can settle after the window resize event.
  const sizeObserver=new ResizeObserver(resize)
  sizeObserver.observe(canvas)
  window.addEventListener('resize',resize)
  window.addEventListener('pageshow',resize)
  resize()
  function celebrate(){happyUntil=elapsed+1.55;inside?.cheer()}
  function startPlay(options){
    if(play)return
    play=createPlaytime({...options,done(){
      play.dispose()
      play=null
      options.done()
    }})
  }
  function pat(id){
    if(far)return far.pat()
    if(inside)return inside.pat(id)
    return perform(id)
  }
  function walk(o,dt,x,z,speed,rest){
    if(digging){o.position.y=floorAt(o.position.x,o.position.z);o.userData.update(elapsed,false,elapsed<happyUntil);return false}
    if(fishing){o.position.y=.107;o.userData.update(elapsed,false,elapsed<happyUntil);return false}
    const dx=x-o.position.x,dz=z-o.position.z,len=Math.hypot(dx,dz)
    const going=len>.045
    if(going){
      const k=Math.min(1,dt*speed/len),u=o.position.x+dx*k,v=o.position.z+dz*k
      if(!atlas&&(o.position.y<0||floorAt(u,v)<0)){
        if(o===girl)tracks.girl('player',o.position.x,o.position.z,u,v)
        else if(accompanies)tracks.pal(petId,o.position.x,o.position.z,u,v)
      }
      o.position.x=u;o.position.z=v
    }
    o.position.y=floorAt(o.position.x,o.position.z)
    const angle=(going?Math.atan2(dx,dz):rest)-o.rotation.y
    o.rotation.y+=Math.atan2(Math.sin(angle),Math.cos(angle))*Math.min(1,dt*10)
    o.userData.update(elapsed,going,elapsed<happyUntil)
    return going
  }
  function showPet(container,id,outfit){
    if(!container){previewRenderer?.domElement.remove();return}
    if(!previewRenderer){
      previewRenderer=new T.WebGLRenderer({alpha:true,antialias:true})
      previewCam=new T.OrthographicCamera(-1,1,1,-1,.1,20)
      previewCam.position.set(0,2.25,5);previewCam.lookAt(0,.72,0)
      previewScene=new T.Scene()
      lights(previewScene,false)
      previewScene.add(bedroom())
      contact(previewScene,1.74,.924,.392)
      const el=previewRenderer.domElement
      let drag=null,touch=null
      el.onpointerdown=e=>{touch=[e.clientX,e.clientY];drag=e.clientX;el.setPointerCapture(e.pointerId);celebrate();onTap('preview')}
      el.onpointermove=e=>{if(drag!==null){spin+=(e.clientX-drag)*.023;drag=e.clientX;spinAt=elapsed}}
      el.onpointerup=e=>{
        if(touch&&Math.hypot(touch[0]-e.clientX,touch[1]-e.clientY)<10)onTap('previewTouch',e)
        touch=null
      }
      el.onlostpointercapture=()=>{drag=null;touch=null}
    }
    if(previewId!==id+outfit){
      if(previewModel){previewScene.remove(previewModel);disposeModel(previewModel)}
      previewId=id+outfit
      previewModel=createPet(id,outfit)
      previewScene.add(previewModel)
      spin=0
    }
    container.append(previewRenderer.domElement)
  }
  function renderPet(){
    const el=previewRenderer.domElement
    const u=el.clientWidth,v=el.clientHeight
    if(!u||!v)return
    if(el.width!==u*2||el.height!==v*2){
      const k=1.30
      Object.assign(previewCam,{left:-k*u/v,right:k*u/v,top:k,bottom:-k})
      previewCam.updateProjectionMatrix();previewRenderer.setSize(u*2,v*2,false)
    }
    if(elapsed-spinAt>2)spin*=.945
    previewModel.rotation.y=spin+.192*Math.sin(elapsed*1.71)
    previewModel.userData.update(elapsed,false,elapsed<happyUntil)
    previewRenderer.render(previewScene,previewCam)
  }
  let last=0
  let paused=false
  function setPaused(value){paused=value;last=0}
  function frame(t){
    requestAnimationFrame(frame)
    if(paused)return
    if(intro){
      if(openingTime===null)openingTime=t
      let age=(t-openingTime)*.001
      if(t-last<22)return
      last=t
      intro.render(renderer,age,W,H)
      if(age>=intro.duration&&!waiting){waiting=true;onReady()}
      return
    }
    const large=previewRenderer?.domElement.isConnected
    const covered=canvas.parentElement.dataset.mode==='dialog'
    if(t-last<1000/(covered?large?30:8:50)-1)return
    const dt=Math.min(.072,(t-last)*.001)
    last=t;elapsed+=dt;clock.value=elapsed
    if(play){play.draw(renderer,dt,W,H);return}
    if(large)renderPet()
    if(!pet)return
    if(large&&t-(frame.background||0)<145)return
    frame.background=t
    if(far){far.draw(renderer,elapsed,W,H);return}
    if(ocean){ocean.draw(renderer,elapsed,W,H,depth);return}
    if(inside){inside.draw(renderer,elapsed,W,H);return}
    lighting(dt)
    tracks.update(t*.001,!digging&&!swimming&&!fishing&&!atlas&&!sailing&&!boating&&!swimPlay)
    coast(elapsed)
    if(digging)digging.since+=dt
    if(!boating)harbor(elapsed,fishing,bridgeOpen,dark)
    forest(elapsed,woodLeft);glade(elapsed);apple(elapsed,appleLeft)
    if(!swimPlay)pool(elapsed,swimming,dark)
    beach(elapsed,digging);farm(plotsNow,elapsed)
    pirate(elapsed,fishing,night)
    mermaid(elapsed,night)
    if(boating){boatingFrame(dt);return}
    if(swimPlay){swimFrame(dt);return}
    if(sailing){
      sailing.update(elapsed)
      if(sailing){
        treeFade(dt,sin,cos,null,null)
        const boat=pirate.ship.position
        gulls(elapsed,dt,boat,null)
        focusX=boat.x;focusZ=boat.z-2.35
        projection();cameraPose()
        fireflies(elapsed,dark,focusX,focusZ)
        sun.position.set(focusX-6.8,12.5,focusZ+5);sun.target.position.set(focusX,0,focusZ)
        renderer.render(scene,camera)
        return
      }
    }
    const pos=girl.position
    if(move){
      const [x,z]=move.steps[0]
      if(!walk(girl,dt,x,z,move.speed,.075)){
        move.steps.shift()
        if(!move.steps.length){
          const cb=move.arrived
          move=null
          cb?.()
        }
      }
    }else walk(girl,dt,pos.x,pos.z,0,.088)
    if(wishing)animatePrayer()
    walkElf(dt)
    gulls(elapsed,dt,pos,elf.visible?elf.position:null)
    fountain.update(elapsed,wishing?.zoom||0,dark)
    ring.visible=!!move
    ring.scale.setScalar(1+.23*Math.cos(7*(elapsed-goAt)))
    let px=pos.x+(pos.x>1.32?-1.47:1.59),pz=pos.z+.192
    if(!walkable(px,pz))for(const [dx,dz] of [[-1.334,.16],[1.226,.17],[.26,1.332],[-.362,-1.18],[.9,.54],[-.87,.58],[0,.85]]){
      if(walkable(pos.x+dx,pos.z+dz)){px=pos.x+dx;pz=pos.z+dz;break}
    }
    if(swimming){
      pet.position.x=5.74+.16*Math.sin(elapsed*1.19)
      pet.rotation.y=.21+.17*Math.sin(elapsed*.85)
      pet.userData.update(elapsed,false,elapsed<happyUntil)
      pet.position.y=.052+.076*Math.sin(elapsed*3.124)
      tube.position.copy(pet.position);tube.position.y+=.27
      tube.rotation.z=.11*Math.cos(elapsed*2.7)
    }else if(trick)animateTrick()
    else if(!move||Math.hypot(pet.position.x-pos.x,pet.position.z-pos.z)>1.46){
      let tx=move?pos.x:px,tz=move?pos.z:pz
      // On open sand, follow beside the player so both trails remain visible.
      if(move&&pos.y<0&&accompanies){
        const [x,z]=move.steps[0],dx=x-pos.x,dz=z-pos.z,len=Math.hypot(dx,dz)
        const side=(pet.position.x-pos.x)*dz-(pet.position.z-pos.z)*dx<0?-1:1
        if(len>.04){
          const u=tx+side*1.09*dz/len,v=tz-side*1.09*dx/len
          if(sandAt(u,v)&&walkable(u,v)){tx=u;tz=v}
        }
      }
      walk(pet,dt,tx,tz,move?move.speed*1.11:5.61,px>pos.x?-.147:.183)
    }else pet.userData.update(elapsed,false,elapsed<happyUntil)
    shadowDog.visible=accompanies&&!swimming
    shadowGirl.position.copy(pos);shadowGirl.position.y+=.023
    shadowDog.position.copy(pet.position)
    if(trick?.id==='parrot')shadowDog.position.y=floorAt(pet.position.x,pet.position.z)
    shadowDog.position.y+=.022
    for(let i=0;i<3;i++){
      friends[i](elapsed*.87+i*4,...[[-2.08,.661,.29],[2.658,.812,1.01],[-4.69,.617,3.31]][i])
    }
    const oldWidth=ww
    projection()
    if(atlas){focusX=0;focusZ=-11.87}
    else if(fishing){focusX=-11;focusZ=8.05}
    else if(swimming){focusX=10.62;focusZ=-21.32}
    else if(digging){focusX=13.25;focusZ=8.29}
    else{
      const area=region(pos.x,pos.z)
      let cx=pos.x+.656,cz=pos.z-2.56
      if(area==='mist'){cx=pos.x-.5;cz=pos.z-2.3}
      if(area==='shipyard'){cx=pos.x-1.04;cz=pos.z-2.35}
      if(area==='beach'){cx=pos.x+1.17;cz=pos.z+.67}
      if(area==='pool')cz=pos.z-3.92
      if(area==='cove'){cx=pos.x-.53;cz=pos.z-2.08}
      if(area==='harbor')cz=pos.z-1.34
      if(area==='fountain'){cx=pos.x*.57+.35;cz=pos.z-3.58}
      if(wishing){
        cx=T.MathUtils.lerp(cx,spring[0]-.34,wishing.zoom)
        cz=T.MathUtils.lerp(cz,spring[1]-2.47,wishing.zoom)
      }
      if(trail.target){
        cx=(pos.x+trail.target.x)*.5+.43
        cz=(pos.z+trail.target.z)*.5-2.08
      }
      if(trick){
        const orbit=trick.id==='parrot'
        const x=orbit?pos.x:pos.x*.31+pet.position.x*.69
        const z=orbit?pos.z-2.56:pet.position.z-1.46
        cx+=(x-cx)*trick.zoom;cz+=(z-cz)*trick.zoom
      }
      if(oldWidth!==ww){focusX=cx;focusZ=cz}
      const k=1-Math.exp(-dt*(move?.speed>7?7.9:4.7))
      focusX+=(cx-focusX)*k;focusZ+=(cz-focusZ)*k
    }
    const sx=Math.round(focusX*4)/4,sz=Math.round(focusZ*4)/4
    sun.position.set(sx-6.8,12.5,sz+5)
    sun.target.position.set(sx,0,sz)
    sun.castShadow=!atlas&&dark<1
    fireflies(elapsed,dark,focusX,focusZ)
    cameraPose()
    treeFade(dt,sin,cos,pos,accompanies?pet.position:null)
    onMove(project,pet.position,move!==null||play!==null||trick!==null,elapsed,fishing?swim():null,pos,trail.target?trail.update(elapsed,project):null,elf.visible?elf.position:null)
    renderer.render(scene,camera)
  }
  requestAnimationFrame(frame)
  return {refreshPlayer,setPaused,setNight,setPet,setHome,walkInside:(x,y)=>inside?.walk(x,y),showPet,celebrate,pat,startPlay,petAt:(x,y)=>far?far.petAt(x,y):inside?.petAt(x,y),moveTo,updateGarden,project,setFishing,
    startPrayer,seekElf,greetElf,updateTrees,actorBehindTree,setSailing,setOcean,
    startFar,stopFar,walkFar:(x,y)=>far?.walk(x,y),seekStar:()=>far?.findStar(),openBridge:open=>{bridgeOpen=open},
    setTrail(k){trail.stage(k,elapsed)},
    setAtlas(value){atlas=value},
    setSeaside,
    setBoating,boatTo,setBoatFishing,setSwim,swimAnswer,startSwimBall:beginSwimBall,ballCelebrate,
    skip(){if(intro){openingTime=performance.now()-intro.duration*1000}},
    enter(){if(intro){intro.dispose();intro=null;last=0}},
    cancelMove(){stopTrick();if(!play)move=null},
    get playing(){return !!play||!!wishing}}
}

