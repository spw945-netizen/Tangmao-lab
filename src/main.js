import {makeDemoSave} from './demo.js'
import {nameOf,islandName,normalizeProfile} from './profile.js'
import {setAvatar} from './avatar.js'
import {openAvatarEditor} from './avatarEditor.js'
import {createPlayLimit} from './playLimit.js'
import {familyPanel} from './parents.js'
import './levels.css'
import './friends.css'
import './travel.css'
import './store.css'
import './wishes.css'
import './library.css'
import './grove.css'
import './reef.css'
import './toybox.css'
import './sea.css'
import {petTouch} from './petTouch.js'
import {toyBox,touchLine,sadLine} from './toybox.js'
import {oceanSpots} from './oceanWorld.js'
import {oceanMenu,alignOcean,startReef} from './reefView.js'
import {confirmation,askFirst} from './confirm.js'
import {gladeLand} from './mushroomGlade.js'
import {grovePanel,playGrove,exchangeLink} from './mushroomPlay.js'
import {trailStops} from './starlight.js'
import {homeView,storeView,libraryView} from './home.js'
import {places,treeSites,mathChest} from './journey.js'
import {islandTime,closedForNight,sleepUntilMorning,makeNightSignal} from './daylight.js'
import {lighthouseSite} from './terrain.js'
import {scarecrowSite} from './farm.js'
import {makeHeartCue} from './heart.js'
import {titleScreen} from './title.js'
import {atlas,alignMap,alignLand,alignDoors,alignNeighbors,floatingControls} from './atlas.js'
import {seaside} from './seaside.js'
import {makeWorld} from './world.js'
import {play,say,unlockAudio,hush,setMusicScene,configureAudio,playingAudio} from './sound.js'
import {readQuestion} from './math.js'
import {isText,questionText} from './gradeMath.js'
import {pray,catchButterfly,treasureValues,sellTreasure,key,animals,names,gear,toys,cans,login,ingredients,gather,remainingHarvest,newGame,validate,buy,adopt,buyShip,startCooking,finishCooking,redeemInvitation,startGroveRound,feed,love,garden,cropLeft,cropQuestion,answerCrop,fishingLeft,answerFishing,answerBoatFishing,answerBall,timeoutBall,quickQuestion,question,answer,give,today,waterAll,hint,canGoOut,moodValue,playWithToy,playerRank,addXp,dailyStatus,rewardLimits,groups,difficultyList,difficultyOf,petCareStatus,patPetMood,setSail,endBoatTrip,startBallPlay,spendFullness,recordBallResult,settleMood,ballGemInfo,ballGemCount,ballHitRewards} from './game.js'
import {clockHandAngles,clockText} from './clock.js'
import {ballTimeLimit} from './seaPlay.js'
import {i,ib,button,big,hud,makePanel,growthTime,gardenTip,noCropQuiz,skillSpeech,fishing} from './views.js'

const $=sel=>document.querySelector(sel)
const game=$('#game'),dialog=$('#dialog'),bar=$('#hud'),action=$('#action'),land=$('#landmarks')
const toast=$('#toast'),askBox=$('#askFirst'),toybox=$('#toybox')
let grove=null,groveResult=null,reefAction=null,nextSong=0
let s=newGame(),world=null,page='',sub='',read='',q=null,which=0,restore=null,loaded=true
let going=false,toastTimer,waitingSave=false
let indoors=false,night=false,room='',toDoor='',aisle='food'
let heartCue,trailIndex=-1,pendingHarvest=''
let opening=true,mini=null,lastRank,prevXp=0,boatTripCaught=false,boatWithPet=false
let swimQuiz=null,swimHitCount=0,swimFailReason='wrong',swimStarted=false,swimActive=false,swimToastUntil=0,swimGemQueue=[],swimLeaving=false,swimLeaveTimer=0
let careBubble=null,careBubbleUntil=0
const careWarn={hungry:false,sad:false},careSigs={},petResting={}
const welcome=$('#welcome')
const companion=()=>s.friends[s.active]
const nightSignal=makeNightSignal()
const params=new URLSearchParams(location.search)
const demo=params.has('demo'),kinder=params.has('k')
try{
  const saved=demo?JSON.stringify(makeDemoSave()):localStorage.getItem(key)
  if(saved)s=validate(JSON.parse(saved))
  if(demo&&saved)localStorage.setItem(key,saved)
}catch{loaded=false}
// 体验档位必须独立于存档读取：即使本地存档损坏，?k / ?demo 也应生效。
if(kinder&&!demo){
  s.group='k'
  s.difficulties={...s.difficulties,k:'10'}
  s.level=String(difficultyOf('k','10').range)
  try{localStorage.setItem(key,JSON.stringify(s))}catch{}
}
let locked=false,editor=null
const playLimit=createPlayLimit({onChange:syncLimit})
// 学段、该学段内部难度与每日奖励均由家长后台管理：仅认证后写入存档。
// 难度由家长直接选择，不再随连对自动升档。
const learning={
  snapshot(){return {stage:s.group,difficulties:{...s.difficulties},reward:s.limit}},
  save({stage,difficulties:picked,reward}){
    let changed=false
    if(groups.some(g=>g.level===stage)&&s.group!==stage){s.group=stage;q=null;changed=true}
    if(picked&&typeof picked==='object'){
      for(const g of groups){
        const code=picked[g.level]
        if(difficultyList(g.level).some(d=>d.level===code)&&s.difficulties[g.level]!==code){
          s.difficulties[g.level]=code
          if(g.level===s.group)q=null
          changed=true
        }
      }
    }
    s.level=String(difficultyOf(s.group,s.difficulties[s.group]).range)
    if(rewardLimits.includes(Number(reward))&&s.limit!==Number(reward)){s.limit=Number(reward);changed=true}
    if(!changed)return
    commit()
    if(page==='settings')show('settings','',false)
    const label=groups.find(g=>g.level===s.group)?.label
    const diff=difficultyOf(s.group,s.difficulties[s.group])
    message('学习设置已更新 · '+label+' '+diff.label,'check',2200)
  }
}
const family=familyPanel(playLimit,learning)

function applyProfile(){
  setAvatar(s.profile)
  document.title=islandName(s.profile)
  world?.refreshPlayer()
}
applyProfile()
night=islandTime(Date.now(),s.morningAt).night
configureAudio(s)

function syncLimit(state){
  if(locked!==state.locked){
    locked=state.locked
    game.inert=locked
    world?.setPaused(locked)
    if(locked){
      gestures.cancel()
      editor?.close()
      editor=null
      if(askBox.open)askBox.close()
      if(!opening){
        if(loaded)save()
        if(grove||mini||page==='reef')show()
        heartCue?.pause(performance.now())
      }
      hush()
      configureAudio({sound:false,music:false})
    }else{
      configureAudio(opening?{sound:s.sound,music:true}:s)
      heartCue?.resume(performance.now())
    }
  }
  family.update(state)
}

function customize(first=false){
  if(editor||locked)return
  hush()
  editor=openAvatarEditor({profile:s.profile,first,
    onCancel(){editor=null},
    onSave(profile){
      editor=null
      syncLimit(playLimit.snapshot())
      if(locked)return
      s.profile=normalizeProfile(profile)
      applyProfile()
      if(first){enterIsland();return}
      save()
      redraw()
      show()
      world.celebrate()
      message('新造型换好啦！','player')
    }
  })
}

function enterIsland(){
  if(!opening||playLimit.start().locked)return
  heartCue=makeHeartCue(performance.now())
  opening=false
  welcome.remove()
  configureAudio(s)
  world.enter()
  show()
  play('open')
  if(loaded){claimLogin();save();updatePot(Date.now())}
  else message('存档不可用，请检查浏览器存储','bag',4200)
}

function message(text,ico='',duration=1900,voice=''){
  clearTimeout(toastTimer)
  delete toast.dataset.signal
  toast.classList.remove('upgrade')
  toast.innerHTML=(ico?i(ico):'')+'<b>'+text+'</b>'
  toast.classList.add('show')
  if(voice)say(voice)
  toastTimer=setTimeout(()=>toast.classList.remove('show'),duration)
}
function burst(icon='star',count=15,x=innerWidth*.5,y=innerHeight*.49){
  const host=$('#sparkles')
  for(let n=0;n<count;n++){
    const p=document.createElement('span')
    p.innerHTML=i(n%4===3?'star':icon)
    const a=(Math.PI*2/count)*n,d=(.5+.5*Math.random())*Math.min(286,innerWidth*.36,innerHeight*.42)
    p.style.cssText='left:'+x+'px;top:'+y+'px;--dx:'+Math.cos(a)*d+'px;--dy:'+Math.sin(a)*d+'px;--rot:'+(Math.random()*230-115)+'deg;animation-delay:'+Math.random()*.18+'s'
    host.append(p)
    setTimeout(()=>p.remove(),1490)
  }
}
function save(){
  try{
    localStorage.setItem(key,JSON.stringify(s))
  }catch{
    if(!waitingSave){setTimeout(()=>message('未能保存，请导出进度','bag',4500),250);waitingSave=true}
  }
}
function updateClock(){
  const clock=bar.querySelector('.sky-clock')
  if(!clock)return
  const {hour,minute}=clockHandAngles()
  const hand=clock.querySelector('[data-clock-hour]')
  const minuteHand=clock.querySelector('[data-clock-minute]')
  if(hand)hand.setAttribute('transform','rotate('+hour.toFixed(2)+' 50 50)')
  if(minuteHand)minuteHand.setAttribute('transform','rotate('+minute.toFixed(2)+' 50 50)')
}
// 左上角头像下方的时钟在顶部中间出现交互图像（钓鱼 / 挖蛤蜊 / 食材篮 / 祈福等区域按钮，
// 以及答题宝箱、鱼群）或出海 / 游泳提示条时暂时收起，消失后再显示。
function syncClockCover(){
  const clock=bar.querySelector('.sky-clock')
  if(!clock)return
  const regions=land.querySelector('.region-actions')
  const regionBusy=regions&&!regions.hidden&&regions.childElementCount>0
  const fishBusy=page==='fishing'&&!q?.done
  // 出海 / 游泳页顶部有居中提示条，同样属于「顶部中间的交互信息」。
  const seaBusy=page==='boat'||page==='swim'
  clock.classList.toggle('covered',!!(regionBusy||fishBusy||seaBusy))
}
function redraw(){
  lastMood=moodSignature()
  bar.innerHTML=hud(s)
  updateClock()
  land.innerHTML=floatingControls(s)
  land.querySelector('.floater.heart').hidden=true
  world.updateTrees(remainingHarvest(s,'apple'),remainingHarvest(s,'wood'))
  world.setPet(s.active,companion().outfit,canGoOut(companion()))
  world.updateGarden(s.plots)
  world.openBridge(playerRank(s).level>=30)
  if(indoors)world.setHome(s,night,room)
}
function rememberLevel(){
  lastRank=playerRank(s).level;prevXp=s.xp
}
function commit(prelude){
  const {level,xp}=playerRank(s),gained=xp-prevXp,up=level>lastRank
  save();redraw();rememberLevel()
  if(up){
    queueMicrotask(()=>{
      const line={10:nameOf(s)+'十级啦！可以去找美人鱼，探险海底世界了！',20:nameOf(s)+'二十级啦！带上邀请函，去树屋二楼找传送门吧！',30:nameOf(s)+'三十级啦！雾散啦，可以过桥去岛外玩了！'}[level]||nameOf(s)+'升级啦！'
      world.celebrate();burst('star',16)
      message(nameOf(s)+'升到 '+level+' 级啦！','player',2700,prelude?[prelude,line]:line)
      toast.classList.add('upgrade');play('correct')
    })
  }else if(gained>0){
    queueMicrotask(()=>{
      if(toast.classList.contains('show'))toast.querySelector('b').append('　经验 +'+gained)
      else if(!['pool','dig'].includes(page))message(nameOf(s)+'经验 +'+gained,'star',1350)
    })
  }
}
function rewardSpeech(line){
  return q.done&&q.reward?.rewarded&&!dailyStatus(s).left?[line,'算术金币领完啦，明天再来吧！']:line
}
function show(pageName='',section='',speak=true){
  nightSignal()
  gestures.cancel()
  closeToys()
  const current=page
  if(current!==pageName&&careBubble){careBubble.hidden=true;careBubbleUntil=0}
  const enteringBoat=pageName==='boat'&&current!=='boat'&&current!=='boatFishing'
  if(current==='far')world.stopFar()
  if(current==='sailing')world.setSailing(null)
  // 出海/海上钓鱼之间切换时保留船当前的海面位置；离开它们才回到码头。
  if((current==='boat'||current==='boatFishing')&&!['boat','boatFishing'].includes(pageName))world.setBoating(false)
  if(current==='swim'){world.setSwim(false);clearSwimQuiz();swimStarted=false;swimActive=false;swimHitCount=0;swimGemQueue=[];swimLeaving=false;clearTimeout(swimLeaveTimer)}
  if(current==='trail'){world.setTrail(-1);trailIndex=-1}
  if(current!==pageName)hush()
  page=pageName
  if(!page||['dig','pool','map','fishing'].includes(page))room=''
  toDoor=''
  indoors=!!room
  setMusicScene(page==='far'||!indoors?'island':room)
  game.classList.toggle('indoors',indoors)
  sub=section||({pets:'food',shop:'food'}[page]||'')
  if(page!=='restore')restore=null
  going=false
  world.cancelMove()
  world.setAtlas(page==='map')
  if(grove){grove.dispose();grove=null}
  if(mini){mini.dispose();mini=null;world.setSeaside(null)}
  toast.classList.remove('show')
  action.innerHTML=''
  game.dataset.mode=page==='map'?'hunt':page==='fishing'||page==='boatFishing'?'fishing':page?'dialog':'island'
  // 每次切换页面都同步宠物是否跟随：饱食低于 10 在家休息的宠物不会继续跟在身后。
  world.setPet(s.active,companion().outfit,canGoOut(companion()))
  // 出海/游泳的底部按钮必须盖过常驻导航，否则会被导航条截走点击。
  game.classList.toggle('sea-mode',page==='boat'||page==='swim')
  const boatFishPage=page==='boatFishing'
  const reel=(page==='fishing'||boatFishPage)&&q?.done&&current===page
  // 鱼的条数必须与当前题目选项数一致：比大小只有两个选项（两条鱼），
  // 加减法有三个选项（三条鱼）。首次进入时 q 还没生成，按当前学段预判。
  const fishCount=page!=='fishing'&&!boatFishPage?3:Math.min(3,Math.max(1,
    (q?.fishing?q.options.length:s.group==='k'?2:3)||3))
  const caught=reel?q.options.indexOf(q.reward?.miss?q.tried[0]:q.answer):-1
  world.setFishing(page==='fishing',page==='fishing'?caught:-1,!!q?.reward?.miss,fishCount)
  world.setBoatFishing(boatFishPage,boatFishPage?caught:-1,!!q?.reward?.miss,fishCount)
  reefAction=null
  const sea=page==='ocean'||page==='reef'
  world.setOcean(sea?Number(sub): -1)
  world.setHome(indoors?s:null,night,room)
  if(sea){
    dialog.innerHTML='';world.showPet(null)
    game.dataset.mode='ocean'
    if(page==='ocean'){
      action.innerHTML=oceanMenu(s.reefStars)
      alignOcean(action,oceanSpots(innerWidth,innerHeight))
      read='欢迎来到海底世界！点一下喜欢的地方，来解开谜题吧！'
      if(speak)say(current==='reef'?'返回海底地图，选一个喜欢的地方吧！':read)
    }else reefAction=startReef(Number(sub),action,s,()=>{addXp(s,10);commit()},burst)
    return
  }
  if(page==='far'){
    dialog.innerHTML='';world.showPet(null)
    game.dataset.mode='far'
    const kingdom=sub==='kingdom'
    read=kingdom?'欢迎来到精灵王国！带上伙伴，去找三颗小星星吧！':'来到岛外世界啦！走一走，找齐三颗小星星吧！'
    action.innerHTML='<div class="home-world"></div><div class="ocean-header"><h2>'+i(kingdom?'portal':'islands')+(kingdom?'精灵王国':'岛外世界')+'</h2><div class="tools">'+ib('say','speak','再听一遍')+button('exit',i('back')+'返回','big small')+'</div></div><div class="home-nav">'+button('seekStar',i('star')+'找星星 0 / 3','big small')+'</div>'
    world.startFar(sub,s,count=>{
      const all=count===3
      const seek=action.querySelector('[data-act="seekStar"]')
      seek.innerHTML=i(all?'check':'star')+(all?'找齐啦！':'找星星 '+count+' / 3')
      seek.disabled=all
      play(all?'correct':'collect')
      message(all?'星星找齐啦！':'星星 '+count+' / 3','star',1900,all?'三颗小星星都找到了！':'找到小星星啦！')
      if(all){addXp(s,10);commit();burst('star',17)}
    })
    say(read)
    return
  }
  if(page==='sailing'){
    dialog.innerHTML='';world.showPet(null)
    game.dataset.mode='sailing'
    action.innerHTML='<div class="home-exit">'+button('exit',i('ship')+'返航','big small','返航')+'</div>'
    world.setSailing(()=>{
      show()
      message('返航啦！','ship',2400,'欢迎回来，小船长！')
    })
    say('出发啦！')
    return
  }
  if(page==='boat'){
    dialog.innerHTML='';world.showPet(null)
    game.dataset.mode='sailing'
    action.innerHTML='<div class="sea-topline">'+i('ship')+'点一下海面，小船就开过去！</div>'+
      '<div class="sea-actions">'+button('say',i('speak'),'sea-say')+
      button('seaFishing',i('fish')+'<span>海上钓鱼</span>','big gold')+
      button('ashore',i('house')+'<span>靠岸</span>','big gold')+'</div>'
    world.setBoating(true)
    if(enteringBoat){
      const sail=setSail(s)
      boatTripCaught=false
      boatWithPet=!!sail.withPet
      save();redraw()
      if(sail.withPet){
        const cut=Math.abs(sail.fullness)
        message('出海啦！宠物饱食 -'+cut+(sail.first?'　心情 +5':''),'ship',2300,
          sail.first?'出海啦！宠物饱食减'+cut+'点，心情加五点！':'出海啦！宠物饱食减'+cut+'点！')
      }else message('出海啦！','ship',2300,'出海啦！')
    }else if(current==='boatFishing'){
      read='回到小船啦！可以继续点海上钓鱼，也可以靠岸回家。'
      say(read)
    }else{
      read='坐稳啦！点一下海面，小船就开过去。可以海上钓鱼，也可以靠岸回家。'
      say(read)
    }
    return
  }
  if(page==='swim'){
    dialog.innerHTML='';world.showPet(null)
    // 游泳需要全程流畅动画，不能按 dialog 的 8fps 节流。
    game.dataset.mode='sailing'
    if(current!=='swim'){swimHitCount=0;swimStarted=false;swimActive=false;swimGemQueue=[];swimLeaving=false}
    action.innerHTML='<div class="sea-topline" data-swim-tip'+(swimStarted?' hidden':'')+'>'+i('ring')+'点水面游过去，点小球开始击球！</div>'+
      '<div class="swim-best" data-swim-best>'+i('star')+'今日最高连击 '+s.ballBest+' 次</div>'+
      '<div class="swim-gems" data-swim-gems>'+i('diamond')+'今日已获宝石 '+ballGemCount(s)+' 颗</div>'+
      '<div class="swim-streak" data-swim-streak'+(swimActive?'':' hidden')+'>'+i('ball')+'连续击飞 '+swimHitCount+' 次</div>'+
      '<div class="swim-quiz" data-swim-quiz hidden></div>'+
      '<div class="swim-record" data-swim-record hidden></div>'+
      '<div class="sea-actions">'+button('say',i('speak'),'sea-say')+
      button('ashore',i('house')+'<span>上岸</span>','big gold')+'</div>'
    const handlers={
      beforeBall(){
        // 宠物已回家休息或正在自动退出泳池时，不再弹开始击球提示。
        if(swimLeaving||!canGoOut(companion()))return false
        showSwimGemPrompt()
        return false
      },
      hit(count){
        swimHitCount=count
        // 击球过程中持续显示当前连续击飞次数，结束再隐藏。
        updateSwimStreak(count,true)
        // 连击 10、20…里程碑的宝石奖励（创纪录额外宝石在本局结束时结算）。
        const rewards=ballHitRewards(s,count)
        if(rewards.length){
          commit()
          updateSwimGems()
          for(const reward of rewards)queueSwimGem(reward.gem)
        }
        // 本次连续击球超过历史最高时，右上角实时刷新。
        if(count>s.ballBest)updateSwimBest(count)
      },
      ask(count){beginSwimAsk(count)},
      fail(count){finishSwimFail(count)},
      mode(){
        swimHitCount=0;swimStarted=true;swimActive=true
        updateSwimStreak(0,true)
        const tip=action.querySelector('[data-swim-tip]')
        if(tip)tip.hidden=true
        say('击球开始！答对题目，人物就会自动游到落点把球打回去。')
      },
      sound(name){play(name)}
    }
    world.setSwim(true,handlers)
    if(current!=='swim'){
      // 跟随人物游泳不再消耗宠物饱食。
      save();redraw()
      read='和伙伴一起下水啦！点水面游过去，点小球开始快问快答击球。'
      say(read)
    }
    return
  }
  if(page==='library'){
    dialog.innerHTML='';world.showPet(null)
    game.dataset.mode='home'
    action.innerHTML=libraryView(s)+'<div class="home-nav">'+exchangeLink(s.mushroom)+'</div>'
    if(speak&&current!=='library'){
      say(nameOf(s)+'，欢迎来我的树屋图书馆！')
      world.greetElf()
    }
    return
  }
  if(page==='store'){
    dialog.innerHTML='';world.showPet(null)
    game.dataset.mode='home'
    action.innerHTML=storeView(s)
    if(speak&&current!=='shop')say('欢迎光临！点机器人，看看有什么好东西吧！')
    return
  }
  if(page==='home'){
    dialog.innerHTML='';world.showPet(null)
    game.dataset.mode='home'
    action.innerHTML=homeView(s,night)
    if(speak&&!['home','pets','friends','adopt','kitchen','dish','meal'].includes(current)){
      say(touchLine)
    }
    return
  }
  if(page==='mushroomRound'){
    world.showPet(null)
    read='快点冒出来的蘑菇吧！'
    grove=playGrove(dialog,s,result=>{
      groveResult=result
      show('mushroomResult')
      if(result.status==='won'){play('correct');burst('star',12)}
      else play('retry')
    },()=>{addXp(s,10);commit()},commit)
    say(read)
    return
  }
  if(page==='pool'||page==='dig'){
    game.dataset.mode=page
    dialog.innerHTML='';world.showPet(null)
    mini=seaside(page,{s,world,host:action,save,commit,burst})
    return
  }
  if(page==='boatFishing'){
    // 海上钓鱼：沿用岸上钓鱼出题逻辑，人物和宠物并排坐在当前海面的小船上钓鱼。
    if(!q||current!==page||!q.fishing)q=question(s,'greater')
    dialog.innerHTML='';world.showPet(null)
    const result=fishing(q,s,true)
    action.innerHTML=result.html
    const next=action.querySelector('[data-act="next"]')
    if(next){next.disabled=true;setTimeout(()=>{next.disabled=false},1250)}
    read=result.read
    if(speak)say(read)
    return
  }
  if(page==='fishing'){
    // 钓鱼题：幼儿园出比大小（两条鱼），幼儿园以上出加减法（三条鱼）。
    if(!q||current!==page||!q.fishing)q=question(s,'greater')
    dialog.innerHTML=''
    world.showPet(null)
    const result=fishing(q,s)
    action.innerHTML=result.html
    const next=action.querySelector('[data-act="next"]')
    if(next){next.disabled=true;setTimeout(()=>{next.disabled=false},1250)}
    read=rewardSpeech(result.read)
    if(speak)say(read)
    return
  }
  dialog.classList.toggle('again',current===page)
  if(!page||page==='map'){
    dialog.innerHTML=''
    world.showPet(null)
    if(page==='map'){
      action.innerHTML=atlas(s,night)
      if(speak)say('想去哪里玩？点一下就出发啦！')
    }
    return
  }
  // 摘苹果的数数题由 pickTree 预设，show 不得覆盖；离开答题页则清理待摘标记。
  if(page!=='math'&&pendingHarvest)pendingHarvest=''
  if(page==='math'&&!pendingHarvest&&(!q||current!=='math'))q=question(s)
  const view=['exchange','mushrooms','mushroomResult'].includes(page)
    ?grovePanel(s,page,page==='mushroomResult'?groveResult:null,night):makePanel(s,page,sub,q,which)
  read=page==='math'?rewardSpeech(view.read):view.read
  dialog.innerHTML=view.html
  // An accidental second tap must not confirm a purchase, redemption or start.
  const confirm=dialog.querySelector('[data-act^="buy:"],[data-act="playPool"],[data-act="startGrove"],[data-act="redeem"],[data-act="sail"],[data-act="orderShip"],[data-act="payShip"]')
  if(confirm){
    confirm.disabled=true
    setTimeout(()=>{confirm.disabled=false},400)
  }
  if(page==='adopt')world.showPet($('#model'),sub,'none')
  else if(page==='pets')world.showPet($('#model'),s.active,companion().outfit)
  else world.showPet(null)
  if(speak&&page!=='settings'&&page!=='recent')say(read)
}
function notifyChanged(text='',ico='check',effect='collect',voice='',rerender=true){
  commit()
  if(rerender&&page)show(page,sub,false)
  if(text)message(text,ico,1920,voice)
  play(effect)
}
function watered(){
  const left=cropLeft(s)
  const voice='浇好水啦，两小时后成熟！'
  notifyChanged('2 小时成熟'+(left?' · 点作物答题':''),'water','grow',left?[voice,gardenTip]:voice)
}
function checkCropTime(){
  if(page==='cropQuiz'&&!q.done&&q.cropEnd<=Date.now()){
    show('garden','',false)
    play('grow')
    message('成熟啦！',q.crop,1800,'已经成熟啦，去收菜吧！')
    return true
  }
  return false
}
function notEnough(){
  const day=dailyStatus(s)
  if(day.left)message('金币不够，去答题吧','math',2230,'点金币宝箱，先去赚点金币吧。')
  else if(day.games<50)message('去玩小游戏赚金币吧','duck',2400,'金币还不够，慢慢攒起来吧！')
  else message('金币还不够，明天再来领吧','gift',3100,'金币还不够，慢慢攒起来吧！')
  play('retry')
}
function onTap(act,e){
  if(locked)return
  const signal=nightSignal(act,night&&!page&&!opening)
  if(act==='lighthouse'||act==='scarecrow'){
    if(page||opening||!night||world.playing)return
    gestures.cancel()
    world.cancelMove()
    going=false;toDoor=''
    play(signal?'bubble':'tap')
    if(signal){
      message(signal,'saucer',5100,signal)
      toast.dataset.signal=act
      alignSignal(world.project)
      burst('star',7,e.clientX,e.clientY)
    }
    return
  }
  if(act==='trick'||act==='previewTouch'&&page==='pets'){touchPet(s.active,e);return}
  if(act==='preview'&&page==='adopt'){
    play(animals[sub].voice)
    return
  }
  if(page||world.playing||opening)return
  if(act==='girl'){world.celebrate();play('jump');say(dailyStatus(s).left?'你好呀！点宝箱，一起来赚金币吧。':'点地图，选择你想去的地方。');return}
  if(act==='walk'){going=false;toDoor='';play('tap');return}
  run(act)
}
let playingWith='',toyRead='',sleeping=false,lastMood=''
const gestures=petTouch(patPet,openToys)
function available(id){
  return (page==='home'||page==='pets')?s.residents.includes(id)
    :['','store','library','far'].includes(page)&&s.active===id&&canGoOut(companion())
}
function touchPet(id,e){
  if(!available(id)||opening||world.playing||playingWith||askBox.open||sleeping)return
  gestures.press({id,place:page,x:e?.clientX,y:e?.clientY})
}
const escapeHtml=value=>String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
function quizPrompt(q){
  if(q.kind==='greater')return '比 '+q.a+' 大的数是哪一个？'
  if(isText(q))return q.prompt
  return questionText(q)+' = ？'
}
function syncSwimTip(){
  const tip=action.querySelector('[data-swim-tip]')
  if(tip)tip.hidden=!!swimQuiz||swimStarted
}
function updateSwimStreak(count=swimHitCount,show=true){
  const el=action.querySelector('[data-swim-streak]')
  if(!el)return
  el.innerHTML=i('ball')+'连续击飞 '+count+' 次'
  el.hidden=!show
}
function renderSwimQuiz(){
  const box=action.querySelector('[data-swim-quiz]')
  if(!box)return
  if(!swimQuiz){
    box.hidden=true;box.innerHTML=''
    syncSwimTip()
    return
  }
  syncSwimTip()
  const {q,limit}=swimQuiz
  box.hidden=false
  box.innerHTML='<div class="quiz-prompt">'+escapeHtml(quizPrompt(q))+'</div>'+
    '<div class="quiz-options">'+q.options.map(n=>{
      const text=String(n)
      const cls='quiz-opt'+(typeof n==='string'&&!/^\d+(\.\d+)?$/.test(n)?' text':'')+(text.length>3?' wide':'')+(text.length>5?' long':'')
      return button('ballAnswer:'+encodeURIComponent(text),'<span>'+escapeHtml(text)+'</span>',cls,'选 '+escapeHtml(text))
    }).join('')+'</div>'+
    '<div class="quiz-timer"><b data-quiz-left>'+Math.ceil(limit)+'</b> 秒<span class="quiz-bar"><em data-quiz-bar></em></span></div>'
}
function updateSwimBest(best=s.ballBest){
  const el=action.querySelector('[data-swim-best]')
  if(el)el.innerHTML=i('star')+'今日最高连击 '+best+' 次'
}
function updateSwimGems(){
  const el=action.querySelector('[data-swim-gems]')
  if(el)el.innerHTML=i('diamond')+'今日已获宝石 '+ballGemCount(s)+' 颗'
}
// 开始击球时在泳池里的宠物头顶显示当前饱食与心情。
function showSwimPetCare(ms=2600){
  if(page!=='swim'||!action)return
  showPetCareBubble(undefined,undefined,s.active,ms)
}
function clearSwimQuiz(){
  if(swimQuiz?.timer)clearInterval(swimQuiz.timer)
  swimQuiz=null
  const box=action.querySelector('[data-swim-quiz]')
  if(box){box.hidden=true;box.innerHTML=''}
  syncSwimTip()
}
function beginSwimAsk(count){
  if(page!=='swim')return
  clearSwimQuiz()
  const q=quickQuestion(s)
  const limit=ballTimeLimit(count)
  swimHitCount=count
  swimQuiz={q,hits:count,limit,deadline:Date.now()+limit*1000,locked:false,pausedAt:0,gemPausedAt:0,timer:null}
  renderSwimQuiz()
  // 语音朗读用中文算式（减法读「减去」），避免 TTS 跳过减号。
  read=readQuestion(q)
  swimQuiz.timer=setInterval(updateSwimTimer,100)
  updateSwimTimer()
  // 每一题（包括高连击后的短时限题目）都保持语音朗读。
  if(s.sound)say(read)
  play('open')
}
function updateSwimTimer(){
  const z=swimQuiz
  if(!z||z.locked||z.pausedAt)return
  // 击球宝石弹窗打开时暂停倒计时，关闭后继续。
  const blocked=action.querySelector('[data-swim-gem],[data-swim-prompt]')
  if(blocked){
    if(!z.gemPausedAt)z.gemPausedAt=Date.now()
  }else if(z.gemPausedAt){
    z.deadline+=Date.now()-z.gemPausedAt;z.gemPausedAt=0
  }
  const remain=Math.max(0,(z.deadline-(z.gemPausedAt||Date.now()))/1000)
  const left=action.querySelector('[data-quiz-left]'),bar=action.querySelector('[data-quiz-bar]')
  if(left)left.textContent=String(Math.ceil(remain))
  if(bar)bar.style.width=Math.max(0,Math.min(100,remain/z.limit*100))+'%'
  const timer=action.querySelector('.quiz-timer')
  if(timer)timer.classList.toggle('low',remain<=2.5)
  if(remain<=0&&!z.gemPausedAt)expireSwimQuiz()
}
function answerSwimOption(n){
  const z=swimQuiz
  if(page!=='swim'||!z||z.locked)return
  const result=answerBall(s,z.q,n)
  if(result===null)return
  z.locked=true
  if(z.timer)clearInterval(z.timer)
  clearSwimQuiz()
  if(result.miss){
    swimFailReason='wrong'
    commit()
    play('retry')
    world.swimAnswer(false)
  }else{
    commit()
    play('correct')
    if(result.rewarded)burst('coin',9)
    world.swimAnswer(true)
    if(result.rewarded)message('答对啦！金币 +'+result.coins+(s.ballDay.paid>=10?'　今日击球金币领完啦':''),'coin',1500)
  }
}
function expireSwimQuiz(){
  const z=swimQuiz
  if(page!=='swim'||!z||z.locked)return
  z.locked=true
  if(z.timer)clearInterval(z.timer)
  timeoutBall(s,z.q)
  clearSwimQuiz()
  swimFailReason='timeout'
  commit()
  play('retry')
  world.swimAnswer(false)
}
function showBoatGem(gem){
  if(!action)return
  const overlay=document.createElement('div')
  overlay.className='sea-curtain gem-chest'
  overlay.dataset.boatGem=''
  overlay.innerHTML='<section class="sea-card" role="dialog" aria-modal="true" aria-label="钓到宝石">'+
    '<div class="sea-crown">'+i(gem)+'</div>'+
    '<h2>恭喜你钓到一个宝石</h2>'+
    '<div class="sea-bonus">'+i(gem)+names[gem]+' +1</div>'+
    '<div class="sea-actions">'+big('gemOk','check','太棒啦','gold')+'</div></section>'
  action.append(overlay)
}
function showSwimGemPrompt(){
  if(!action||page!=='swim')return
  if(action.querySelector('[data-swim-prompt]'))return
  const info=ballGemInfo(s)
  const overlay=document.createElement('div')
  overlay.className='sea-curtain gem-chest'
  overlay.dataset.swimPrompt=''
  overlay.innerHTML='<section class="sea-card" role="dialog" aria-modal="true" aria-label="击球宝石提示">'+
    '<div class="sea-crown">'+i('diamond')+'</div>'+
    '<h2>水上击球</h2>'+
    '<div class="sea-bonus gem-prompt-text">'+info.lines.map(line=>'<span class="gem-prompt-line">'+escapeHtml(line)+'</span>').join('')+'</div>'+
    '<div class="sea-actions">'+big('swimPromptOk','check',info.kind==='capped'?'继续练习':'开始击球','gold')+'</div></section>'
  action.append(overlay)
}
function queueSwimReward(reward){
  if(!reward?.gem)return
  if(action?.querySelector('[data-swim-gem]')){swimGemQueue.push(reward);return}
  showSwimGemReward(reward)
}
function queueSwimGem(gem){
  if(gem)queueSwimReward({type:'streak',gem})
}
function queueSwimRecord(count,res){
  if(res?.gem)queueSwimReward({type:'record',gem:res.gem,count,mood:res.mood||0})
}
function showSwimGemReward(reward){
  const item=typeof reward==='string'?{type:'streak',gem:reward}:reward
  const gem=item?.gem
  if(!action||!gem)return
  const record=item.type==='record'
  const overlay=document.createElement('div')
  overlay.className='sea-curtain gem-chest'
  overlay.dataset.swimGem=''
  overlay.innerHTML='<section class="sea-card" role="dialog" aria-modal="true" aria-label="'+(record?'击球当日首次创纪录':'击球获得宝石')+'">'+
    '<div class="sea-crown">'+i(gem)+'</div>'+
    '<h2>'+(record?'恭喜当日首次破纪录':'恭喜获得一颗宝石')+'</h2>'+
    (record?'<div class="sea-bonus">获得一颗宝石</div>':'')+
    '<div class="sea-bonus">'+i(gem)+names[gem]+' +1</div>'+
    (record?'<div class="record-mood">连续击飞 '+item.count+' 次'+(item.mood?'　心情 +'+item.mood:'')+'</div>':'')+
    '<div class="sea-actions">'+big('gemOk','check','太棒啦','gold')+'</div></section>'
  action.append(overlay)
  play('collect')
  if(s.sound)say(record?'恭喜当日首次破纪录，获得一颗宝石！':'恭喜获得一颗宝石！')
}
function showSwimRecord(count,res){
  const box=action.querySelector('[data-swim-record]')
  if(!box)return
  const care=petCareStatus(s)
  const careLine=care.hungry||care.sad?'<div class="record-care">'+(care.hungry?i('satiety')+'该给宠物做饭了　':'')+(care.sad?i('sad')+'和宠物玩玩具或者小游戏吧':'')+'</div>':''
  box.hidden=false
  box.innerHTML='<div class="record-card">'+
    '<div class="record-title">'+i('star')+'恭喜创造新纪录！</div>'+
    '<div class="record-score">连续击飞 <b>'+count+'</b> 次</div>'+
    (res.first&&res.mood?'<div class="record-mood">每日首次创纪录　心情 +'+res.mood+'</div>':'')+
    careLine+'<div class="row">'+big('recordOk','check','太棒啦','gold')+'</div></div>'
}
function finishSwimFail(count){
  if(page!=='swim')return
  clearSwimQuiz()
  swimActive=false
  updateSwimStreak(0,false)
  // 每次击球游戏的饱食消耗已在开始击球时扣除（-2），结束时不再扣。
  swimHitCount=0
  const res=recordBallResult(s,count)
  save();redraw()
  updateSwimBest(res.best)
  updateSwimGems()
  if(res.first){
    // 当日首次创最高连击：本局结束时才发宝石并单独弹窗，不再弹旧的创纪录卡片。
    queueSwimRecord(count,res)
    world.ballCelebrate()
    burst('star',18)
    play('correct')
  }else if(res.record){
    showSwimRecord(count,res)
    world.ballCelebrate()
    burst('star',18)
    play('correct')
    say('恭喜创造新纪录！连续击飞'+count+'次！')
  }else{
    const line=swimFailReason==='timeout'?'时间到啦，没关系，点击小球再来一次吧':'答错了，没关系，点击小球再来一次吧'
    play('retry')
    swimToastUntil=performance.now()+3000
    message(line,'ball',2800,line)
  }
}
const careLines={
  both:['该给宠物做饭了！','和宠物玩玩具或者小游戏吧！'],
  hungry:'宠物饱食低于四十啦，该给宠物做饭了！',
  sad:'宠物心情低于四十啦，和宠物玩玩具或者小游戏吧！'
}
function carePrompt(force=false){
  if(opening||sleeping||askBox.open)return false
  const st=petCareStatus(s)
  if(!st.hungry)careWarn.hungry=false
  if(!st.sad)careWarn.sad=false
  const hungry=st.hungry&&(force||!careWarn.hungry)
  const sad=st.sad&&(force||!careWarn.sad)
  if(!hungry&&!sad)return false
  if(hungry)careWarn.hungry=true
  if(sad)careWarn.sad=true
  if(hungry&&sad){message('该给宠物做饭了，和宠物玩玩具或者小游戏吧','satiety',3600,careLines.both);return true}
  if(hungry){message('该给宠物做饭了','satiety',3200,careLines.hungry);return true}
  message('和宠物玩玩具或者小游戏吧','sad',3200,careLines.sad)
  return true
}
function petHeadPoint(id){
  if(page==='pets'){
    const rect=$('#model')?.getBoundingClientRect()
    return rect?[rect.left+rect.width/2,rect.top+rect.height*.34]:null
  }
  if(page==='home'){
    const el=document.querySelector('.occupant[data-pet="'+id+'"]'),rect=el?.getBoundingClientRect()
    return rect?[rect.left+rect.width/2,rect.top+rect.height*.06]:null
  }
  return null
}
function careSignature(id){
  const p=s.friends[id]
  return p.fullness+'|'+moodValue(p)+'|'+(p.resting?1:0)
}
function showPetCareBubble(x,y,id=s.active,ms=2600){
  const c=petCareStatus(s,Date.now(),id)
  if(!careBubble){
    careBubble=document.createElement('div')
    careBubble.className='pet-care-bubble'
    $('#sparkles').append(careBubble)
  }
  // 两列：第一列饱食，第二列心情；始终使用被点击/变化宠物自己的数据。
  careBubble.innerHTML='<span>'+i('satiety')+'饱食 '+c.fullness+'</span><span>'+i(c.mood<40?'sad':'mood')+'心情 '+c.mood+'</span>'
  careBubble.hidden=false
  careBubble.dataset.pet=id
  if(Number.isFinite(x+y)){
    careBubble.dataset.follow=''
    careBubble.style.left=x+'px';careBubble.style.top=(y-24)+'px'
  }else{
    careBubble.dataset.follow='pet'
  }
  careSigs[id]=careSignature(id)
  const showMs=Math.max(600,Number(ms)||2600)
  careBubbleUntil=performance.now()+showMs
  clearTimeout(showPetCareBubble.timer)
  showPetCareBubble.timer=setTimeout(()=>{if(careBubble)careBubble.hidden=true},showMs+100)
}
// 每次宠物饱食/心情变化时，把当前数值显示在该宠物头顶。
function checkCareBubbles(){
  if(opening||sleeping)return
  for(const id of Object.keys(s.friends)){
    const sig=careSignature(id),old=careSigs[id]
    if(old===undefined){careSigs[id]=sig;continue}
    if(old===sig)continue
    // 只有宠物在当前画面可见（或回到小岛可见）时才消费这次变化并显示气泡。
    if(page===''){
      if(id===s.active&&canGoOut(s.friends[id]))showPetCareBubble(undefined,undefined,id)
    }else if(page==='pets'){
      if(id===s.active){const pt=petHeadPoint(id);if(pt)showPetCareBubble(pt[0],pt[1],id)}
    }else if(page==='home'&&s.residents.includes(id)){
      const pt=petHeadPoint(id);if(pt)showPetCareBubble(pt[0],pt[1],id)
    }
  }
}
// 宠物饱食低于 10 会自动回家休息；提示主人，并在休息结束时刷新显示。
function syncPetRestNotices(){
  let changed=false
  for(const [id,p] of Object.entries(s.friends)){
    if(!Object.hasOwn(petResting,id)){petResting[id]=p.resting;continue}
    const was=petResting[id]
    if(was===p.resting)continue
    petResting[id]=p.resting
    changed=true
    if(p.resting&&id===s.active){
      const line='宠物饱食低于10了，已经自己回家休息了'
      message(line,'satiety',3800,line)
    }
  }
  if(!changed)return
  save()
  if(page==='home'||page==='pets')show(page,sub,false)
  else redraw()
}
function patPet({id,place,x,y}){
  if(place!==page||!available(id)||world.playing||askBox.open)return
  if(page==='pets')world.celebrate()
  else if(!world.pat(id))return
  heartCue.dismiss()
  going=false;toDoor=''
  play(animals[id].voice)
  const yarn=love(s,1,id)
  const pat=patPetMood(s,id)
  commit()
  if(Number.isFinite(x+y)){
    const hand=document.createElement('div')
    hand.className='pat-hand'
    hand.innerHTML=i('pat')
    hand.style.left=x+'px';hand.style.top=(y-12)+'px'
    $('#sparkles').append(hand)
    setTimeout(()=>hand.remove(),920)
    burst('heart',5,x,y)
  }
  // 头顶显示被抚摸宠物自己的饱食和心情（两列小气泡，位于宠物上方）。
  if(page===''){
    showPetCareBubble(undefined,undefined,id)
  }else{
    const pt=petHeadPoint(id)
    if(pt)showPetCareBubble(pt[0],pt[1],id)
    else showPetCareBubble(x,y,id)
  }
  if(page==='pets')show('pets',sub,false)
  const c=petCareStatus(s,Date.now(),id)
  const moodLine=pat?.capped?'今天摸满 5 次啦':pat?.mood?'心情 +'+pat.mood:'心情满啦'
  message(s.friends[id].name+'　'+moodLine+'　饱食 '+c.fullness+'　心情 '+c.mood+(yarn?'　毛线 +1':''),'heart',1900)
  carePrompt()
}
function drawToys(){
  const view=toyBox(s,playingWith,page!=='far')
  toyRead=view.read
  toybox.innerHTML=view.html
}
function openToys({id,place}){
  if(place!==page||!available(id)||askBox.open||world.playing)return
  playingWith=id
  going=false;toDoor=''
  world.cancelMove()
  heartCue.dismiss()
  toast.classList.remove('show')
  drawToys()
  play('open');say(toyRead)
}
function closeToys(){
  if(!playingWith)return
  hush()
  playingWith=''
  toybox.innerHTML=''
}
function toyAction(act,k,confirmed){
  if(act==='toyVoice'){say(toyRead);return}
  if(act==='exit'||act==='closeToys'){closeToys();return}
  if(act==='buyToys'){
    closeToys()
    if(page==='store'){aisle='play';message('点机器人买玩具','robot');return}
    run('shop:play')
    return
  }
  if(act!=='play'||!toys.includes(k)||!s.bag[k])return
  const id=playingWith
  if(!available(id)){closeToys();return}
  if(!confirmed){
    askFirst(askBox,confirmation(s,act,k,page),()=>run('play:'+k,true))
    return
  }
  const before=game.dataset.mode
  game.dataset.mode='playing'
  toybox.innerHTML='<div class="toy-title">'+i(k)+s.friends[id].name+' · '+names[k]+'</div>'
  play('throw')
  world.startPlay({id,outfit:s.friends[id].outfit,toy:k,night,indoors:indoors&&page!=='far',done(){
    game.dataset.mode=before
    closeToys()
    const prize=playWithToy(s,id,k)
    if(!prize)return
    commit()
    if(page==='home'||page==='pets')show(page,sub,false)
    world.celebrate()
    play(k==='duck'?'duck':animals[id].voice)
    const mood=prize.mood?'心情 +'+prize.mood:'心情满啦'
    message(s.friends[id].name+'　'+mood+(prize.prize?'　毛线 +1':''),'mood',2450,'一起玩，真开心！')
    burst('heart',9)
    updateLight()
  }})
}
function moodSignature(){
  return Object.values(s.friends).map(p=>moodValue(p)).join(',')
}
function checkMoods(){
  if(opening||sleeping||world.playing||lastMood===moodSignature())return
  redraw()
  if(playingWith){
    if(available(playingWith)){drawToys();return}
    askBox.querySelector('[data-act="cancelAsk"]')?.click()
    closeToys()
  }
  if(!askBox.open&&['home','friends','pets','skills','math','garden','cropQuiz'].includes(page))show(page,sub,false)
  if(!moodValue(companion())){
    game.querySelectorAll('.time-skill,.penguin-bonus,.dog-bonus,.pet-help').forEach(el=>el.remove())
    mini?.refreshHint()
  }
  if(!page&&!moodValue(companion()))message(companion().name+'想陪玩，回家看看吧！','sad',3100,sadLine)
}
function bedtime(){
  if(page!=='home'||!sleepUntilMorning(s))return
  save()
  sleeping=true
  toast.classList.remove('show')
  const fade=document.createElement('div')
  fade.className='bedtime'
  fade.innerHTML=i('moon')+'晚安，'+nameOf(s)
  game.append(fade)
  play('love')
  setTimeout(()=>{
    night=false
    world.setNight(false,true)
    show('home','',false)
    fade.innerHTML=i('outside')+'早安，'+nameOf(s)
  },810)
  setTimeout(()=>{
    sleeping=false
    fade.remove()
    play('bubble')
    message('天亮啦！','outside',2000,'天亮啦，早上好！')
  },1750)
}
function position(node,p){
  if(node)node.style.transform='translate3d('+p[0]+'px,'+p[1]+'px,0) translate(-50%,-50%)'
}
function alignSignal(project){
  const tower=toast.dataset.signal==='lighthouse'
  const [x,z]=tower?lighthouseSite:scarecrowSite
  const [cx,top]=project(x,tower?4.35:2.75,z)
  const below=top<185
  const y=below?project(x,0,z+(tower?1.14:.1))[1]+22:top-24-toast.offsetHeight
  const half=toast.offsetWidth/2
  const center=Math.min(innerWidth-half-10,Math.max(half+10,cx))
  toast.classList.toggle('below',below)
  toast.style.setProperty('--signal-x',center+'px')
  toast.style.setProperty('--signal-y',y+'px')
  toast.style.setProperty('--tail',cx-center+'px')
}
function onMove(project,p,moving,t,fish,pos,trailPoint,elf){
  if(page==='trail'){
    const tap=action.querySelector('.trace-hit')
    tap.hidden=going||!trailPoint
    if(!tap.hidden)position(tap,trailPoint)
    return
  }
  if(mini){mini.align(project);return}
  if(page==='fishing'||page==='boatFishing'){
    fish?.forEach((point,index)=>position(action.querySelector('.fish-'+index),point))
  }else if(page==='map'){
    alignMap(action,position,project,pos)
  }else if(!page||page==='swim'){
    if(careBubble&&!careBubble.hidden&&careBubble.dataset.follow==='pet'){
      // 泳池页也复用宠物头顶气泡：按泳池场景里的宠物位置跟随。
      const lift=page==='swim'?1.2:animals[s.active].heartY+(companion().outfit==='bee'?.29:0)+.32
      const [bx,by]=project(p.x,p.y+lift,p.z)
      careBubble.style.left=bx+'px';careBubble.style.top=by+'px'
    }
    // 泳池场景只跟随宠物气泡，不处理小岛上的其他悬浮元素。
    if(page==='swim')return
    if(toast.dataset.signal&&toast.classList.contains('show')){
      if(moving)toast.classList.remove('show')
      else alignSignal(project)
    }
    const nearSong=!night&&Math.hypot(pos.x-places.cove.land[0],pos.z-places.cove.land[1])<5.1
    if(!playingWith&&nearSong&&t>=nextSong&&!moving&&!toast.classList.contains('show')&&!askBox.open){
      say('海之歌');nextSong=t+18
    }
    if(!nearSong)nextSong=0
    alignDoors(land.children,project,toDoor)
    alignLand(land.lastElementChild,pos,s,moving,night)
    alignNeighbors(land,project,pos,elf)
    const [cx,cz]=mathChest
    const book=project(cx,1.82+.083*Math.sin(2.75*t),cz)
    book[1]=Math.min(book[1],project(cx,1,cz)[1]-25)
    position(land.firstElementChild,book)
    const h=land.children[1]
    h.hidden=!canGoOut(companion())||!heartCue.visible(performance.now(),!moving&&game.dataset.mode==='island')
    if(h.hidden)return
    const ht=animals[s.active].heartY+(companion().outfit==='bee'?.29:0)
    const bubble=project(p.x+.398,p.y+ht,p.z)
    bubble[1]-=Math.min(41,Math.max(27,innerHeight*.041))+3*Math.cos(3*t)
    position(h,bubble)
  }
}
function guideDoor(destination,category){
  show()
  aisle=category||'food'
  going=true
  world.moveTo(...places.plaza.land,()=>{
    going=false;toDoor=destination
    const shop=destination==='store'
    message(shop?'点宠物商店的门':'点小屋的门',shop?'shop':'house',2700,
      shop?'点右边的门，进宠物商店吧！':'点左边的门，回家啦！')
  },true)
}
function claimLogin(){
  const coins=login(s)
  if(!coins)return
  commit()
  play('collect');message('今天来玩  +'+coins,'coin',2500,'欢迎回来！送你五十个金币！')
}
function trailStage(index){
  page='trail';trailIndex=index
  game.dataset.mode='trail'
  world.setTrail(index)
  const chest=index===trailStops.length-1
  const which=chest?'打开宝箱':'跟着星光蝶'
  action.innerHTML='<div class="trace-row">'+i('starwing')+'<b>'+which+'</b>'+
    trailStops.map((_,j)=>'<span class="'+(index>=j?'lit':'')+'">'+i('star')+'</span>').join('')+
    ib('exit','close','稍后再找')+'</div>'+button('follow','<span></span>','trace-hit'+(chest?' found':''),which)
  play('flutter')
  if(index>0)say(chest?'找到宝箱啦，打开看看吧！':'点一点星光蝶！')
}
function follow(){
  if(page!=='trail'||going||trailIndex<0)return
  going=true
  action.querySelector('.trace-hit').hidden=true
  const [x,z]=trailStops[trailIndex],last=trailIndex===trailStops.length-1
  world.moveTo(x+(last?1.59:0),z+(last?.55:0),()=>{
    going=false
    if(!last){trailStage(trailIndex+1);return}
    const gem=catchButterfly(s)
    if(!gem){show();return}
    commit();show('treasure',gem)
    burst(gem,20);play('correct');world.celebrate()
  })
}
function alreadyPrayed(){
  message('今天已祈福，明天再来吧','check',3000,'今天已经许过愿啦，明天再来吧！')
}
function prayAtFountain(){
  if(page)return
  if(s.blessing.date===today()&&!s.blessing.surprise){alreadyPrayed();return}
  show()
  going=true
  world.moveTo(...places.fountain.land,()=>{
    going=false
    if(s.blessing.date===today()&&s.blessing.surprise){
      trailStage(0);say('跟着星光蝶去找宝藏吧！');return
    }
    if(s.blessing.date===today()){alreadyPrayed();return}
    game.dataset.mode='praying'
    hush();play('wish')
    world.startPrayer(()=>{
      game.dataset.mode='island'
      const prize=pray(s)
      if(!prize){alreadyPrayed();return}
      commit()
      const {coins,food,surprise}=prize
      const voice=coins?['送你二十个金币！']:['送你一份食材！',names[food]+'。']
      if(surprise){
        trailStage(0)
        voice.push('哇，星光蝶！点一点它，跟着它去找宝藏吧！')
      }
      play('collect')
      message(coins?'祈福　+'+coins:names[food]+' +1',food||'coin',3000,voice)
      burst(food||'coin',11,innerWidth*.5,innerHeight*.68)
    })
  },true)
}
function travel(k,line){
  const point=places[k]
  if(!point)return
  show()
  going=true
  world.moveTo(...point.land,()=>{
    going=false
    if(k==='woods')toDoor='library'
    if(night&&['woods','shipyard','cove'].includes(k)){
      restNotice({woods:'library',shipyard:'captain',cove:'mermaid'}[k])
      return
    }
    if(k==='fountain'&&s.blessing.date===today()){
      if(!s.blessing.surprise){alreadyPrayed();return}
      message('星光蝶在等你','starwing',2100,'跟着星光蝶去找宝藏吧！')
    }else if(k==='mist'&&playerRank(s).level>=30)message('雾散啦！','islands',1700,'雾散啦！点一下桥，去岛外看看吧！')
    else message(k==='mist'?'30 级雾散':line||point.name,point.icon,line?2400:1750,line||point.line)
    play('open')
  },true)
}
let lastPick=0,helloIndex=0,picking=false
function pickTree(id){
  // 不依赖共享的 going 标记：它可能被别处的走位残留占住，导致点了完全没反应。
  if(page||!Object.hasOwn(treeSites,id)||picking)return
  const tree=treeSites[id],fruit=id==='apple'
  if(performance.now()<lastPick+770)return
  if(!remainingHarvest(s,id)){
    message('今天收完啦，明天再来',id,2600,fruit?'今天的苹果都摘完啦，明天再来吧！':'今天的木头都捡完啦，明天再来吧！')
    return
  }
  picking=true
  // 兜底解锁：走位回调万一没触发，也不能让树永久点不动。
  const unlock=setTimeout(()=>{picking=false},1800)
  world.cancelMove()
  world.moveTo(...tree.land,()=>{
    clearTimeout(unlock);picking=false
    if(page)return
    // 摘苹果前先做数数题（摇树掉落 N 个，问一共几个），答对才掉落。
    // 用 question(s,'count') 生成，确保注册到 currentQuestions 并带齐 tried/hint/done。
    if(fruit){
      pendingHarvest=id
      q=question(s,'apple');show('math')
      return
    }
    harvestTree(id)
  },true)
}
function harvestTree(id){
  const fruit=id==='apple'
  if(!gather(s,id))return
  lastPick=performance.now()
  commit();play(fruit?'grow':'collect')
  const n=remainingHarvest(s,id)
  message(names[id]+' +1　'+(n?'还剩 '+n:'明天再来'),id,2050,fruit?'摘到一个苹果！':'捡到一根木头！')
  const [x,y]=world.project(treeSites[id].tree[0],1.94,treeSites[id].tree[1])
  burst('star',6,x,y)
}
function meetElf(){
  if(page&&page!=='library')return
  going=false;toDoor=''
  world.greetElf()
  const lines=page==='library'?[nameOf(s)+'，欢迎来我家！',nameOf(s)+'，和你一起看书真开心！']:
    ['嗨，'+nameOf(s)+'！我是绿树叶！',nameOf(s)+'，见到你真开心！','你好呀，'+nameOf(s)+'！今天也一起玩吧！']
  const line=lines[helloIndex++%lines.length]
  message(line,'elf',page==='library'?3050:8500,line)
  if(!page)toast.insertAdjacentHTML('beforeend',exchangeLink(s.mushroom))
  play('love')
}
function backup(){
  const a=document.createElement('a')
  a.download='爪爪岛-'+today()+'.json'
  a.href=URL.createObjectURL(new Blob([JSON.stringify(s)],{type:'application/json'}))
  a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1500)
}
function loadSave(){
  const input=document.createElement('input')
  input.type='file';input.accept='.json,application/json'
  input.onchange=async()=>{
    const file=input.files?.[0]
    if(!file)return
    try{
      if(file.size>80000)throw Error('文件太大')
      const data=JSON.parse(await file.text())
      if(locked)return
      restore=validate(data)
      show('restore',restore.friends[restore.active].name+'　·　'+restore.coins+' 金币　·　'+restore.total+' 题')
    }catch{message('请选择爪爪岛的存档','bag')}
  }
  input.click()
}

function restNotice(id){
  const line=closedForNight(id,night)
  if(!line)return false
  message(line.split('，')[0], 'star',2600,line)
  return true
}
function updateLight(){
  if(sleeping||playingWith&&world.playing)return
  const next=islandTime(Date.now(),s.morningAt).night
  if(night===next)return
  nightSignal()
  night=next
  if(world.setNight(night,opening))going=false
  if(opening)return
  if(night){
    nextSong=0
    land.querySelector('.roaming-elf').hidden=true
    toast.querySelector('.exchange-link')?.remove()
  }
  if(night&&page!=='far'&&(['library','store'].includes(room)||['orderShip','captain','exchange'].includes(page))){
    const id=room||(page==='exchange'?'elf':'captain')
    if(askBox.open)askBox.querySelector('[data-act="cancelAsk"]')?.click()
    show()
    restNotice(id)
    return
  }
  if(indoors&&page!=='far')world.setHome(s,night,room)
  if(page==='home')action.innerHTML=homeView(s,night)
  if(['settings','map'].includes(page)||page==='mushroomResult'&&groveResult?.ticket)show(page,sub,false)
  if(!page||page==='home'){
    if(!askBox.open)message(night?'萤火虫来点灯啦！':'天亮啦！','star',2500,night?'天黑啦！看，萤火虫来点灯啦！':'天亮啦，早上好！')
  }
}
function run(value,confirmed=false){
  if(locked||askBox.open||editor)return
  if(value==='parents'){hush();family.open();return}
  if(value==='customize'&&page==='settings'){customize();return}
  if(value==='clock'){const line=clockText();message(line,'speak',2600,line);return}
  if(!world||world.playing||sleeping)return
  const [act,k]=value.split(':')
  const before=page
  updateLight()
  if(page!==before)return
  if(playingWith){toyAction(act,k,confirmed);return}
  if(opening){
    if(act==='skip'){world.skip();return}
    if(act==='introSound'){
      if(s.sound&&!playingAudio()){
        wakeAudio()
        return
      }
      s.sound=!s.sound;save();redraw()
      welcome.classList.toggle('quiet',!s.sound)
      configureAudio({sound:s.sound,music:true});wakeAudio();return
    }
    if(act!=='enter'||!welcome.classList.contains('ready'))return
    syncLimit(playLimit.snapshot())
    if(locked)return
    if(s.profile)enterIsland()
    else customize(true)
    return
  }
  if(act==='trick'||act==='care'){touchPet(k||s.active);return}
  gestures.cancel()
  if(act!=='count'&&act!=='scoop'&&act!=='pluck')play('tap')
  if(act==='door'&&restNotice(k)||['mermaid','captain'].includes(act)&&restNotice(act))return
  if(act==='shop'&&restNotice('store'))return
  if(night&&['seekElf','findLeaf','elf','exchange','redeem'].includes(act)){restNotice('elf');return}
  if(act==='play')return
  if(act==='mermaid'&&playerRank(s).level<10){
    message('10 级开启海底世界','mermaid',2800,nameOf(s)+'长到十级，就能跟我去海底啦！')
    return
  }
  if(act==='mist'&&playerRank(s).level<30){
    message('30 级开启岛外世界','lock',2800,nameOf(s)+'长到三十级，雾就会散去啦！')
    return
  }
  if(act==='upstairs'&&(!s.mushroom.invitation||playerRank(s).level<20)){
    message('需要 20 级和精灵王国邀请函','lock',3300,nameOf(s)+'长到二十级，再带上邀请函，就能去精灵王国啦！')
    play('bubble')
    action.querySelector('.stair-lock')?.animate([{background:'#ffe78800'},{background:'#ffe78859',boxShadow:'0 0 0 4px #ffe78a'},{background:'#ffe78800'}],{duration:810})
    return
  }
  if(act==='swimAsk'&&!page){
    const pet=companion()
    // 宠物饱食低于 10 或正在家休息时不跟随人物，不能带它进泳池玩。
    if(pet.fullness<10){
      const line='宠物饱食低于10了，已经自己回家休息了'
      message(line,'satiety',3800,line)
      return
    }
    if(pet.resting){
      const line='宠物正在家休息，等它恢复好再来一起玩吧'
      message(line,'satiety',3400,line)
      return
    }
    if(!canGoOut(pet)){
      const line='宠物心情不好，先陪它玩一会儿再来游泳吧'
      message(line,'sad',3200,line)
      return
    }
  }
  if(!confirmed){
    const prompt=confirmation(s,act,k,page)
    if(prompt){
      toast.classList.remove('show')
      askFirst(askBox,prompt,()=>run(value,true))
      return
    }
  }
  if(reefAction&&['symbol','reefCell','resetReef','reefHint','say'].includes(act)){
    if(act==='say'&&!s.sound){s.sound=true;configureAudio(s);commit()}
    reefAction(act,Number(k));return
  }
  if(mini&&page==='dig'&&act==='basket'){show('basket','dig');return}
  if(mini&&act!=='exit'){
    if(act==='say'&&!s.sound){s.sound=true;configureAudio(s);commit()}
    mini.press(act,Number(k))
    return
  }
  if(['pets','home','kitchen','friends'].includes(act)&&room!=='home'){guideDoor('home');return}
  if(act==='shop'&&(room!=='store'||!['shop','offer'].includes(page))){guideDoor('store',k);return}
  switch(act){
    case 'boat':if(!page){show('boat')}break
    case 'swimAsk':if(!page){show('swim')}break
    case 'seaFishing':
      if(page==='boat'){q=null;show('boatFishing')}
      break
    case 'ashore':{
      if(page==='boat'){
        const withPet=boatWithPet
        const end=withPet?endBoatTrip(s,boatTripCaught):null
        boatTripCaught=false;boatWithPet=false
        commit()
        show()
        if(end){
          message('靠岸啦！宠物心情 +'+end.gain,'heart',2400,'靠岸啦！宠物心情加'+end.gain+'！')
          burst('heart',8)
        }else message('靠岸啦！','house',2200,'靠岸啦！')
        carePrompt(true)
      }else if(page==='swim'){
        clearSwimQuiz()
        updateSwimStreak(0,false)
        // 击球中途上岸：只结算今日最高连击；饱食已在开始击球时扣过 2 点，不再重复扣。
        let endedRecord=null
        if(swimActive||swimHitCount>0){
          if(swimHitCount>0)endedRecord=recordBallResult(s,swimHitCount)
          swimHitCount=0;swimActive=false
          save()
        }
        show();redraw()
        if(endedRecord?.first)message('恭喜当日首次破纪录，获得一颗宝石！','check',2600,'恭喜当日首次破纪录，获得一颗宝石！')
        else message('上岸啦！','check',2000,'上岸啦！')
        carePrompt(true)
      }
      break
    }
    case 'ballAnswer':{
      const selected=swimQuiz?.q.options.find(n=>encodeURIComponent(String(n))===k)
      if(page==='swim'&&selected!==undefined)answerSwimOption(selected)
      break
    }
    case 'swimPromptOk':{
      action.querySelector('[data-swim-prompt]')?.remove()
      if(swimLeaving)break
      // 每次开始击球游戏扣 2 点饱食，并在宠物头顶显示当前饱食与心情。
      const start=startBallPlay(s)
      petResting[s.active]=!!companion().resting
      showSwimPetCare(start.allowed?2600:3000)
      save()
      if(!start.allowed){
        // 饱食低于 10：宠物自动回家休息，气泡展示 3 秒后自动退出击球游戏与泳池。
        const line='宠物饱食低于10了，已经自己回家休息了'
        swimLeaving=true
        message(line,'satiety',3600,line)
        clearTimeout(swimLeaveTimer)
        swimLeaveTimer=setTimeout(()=>{
          if(page!=='swim'||!swimLeaving)return
          swimLeaving=false
          show();redraw()
          carePrompt(true)
        },3000)
        break
      }
      commit()
      updateSwimGems()
      play('open')
      world.startSwimBall()
      break
    }
    case 'gemOk':{
      const swim=action.querySelector('[data-swim-gem]')
      if(swim){
        swim.remove()
        const next=swimGemQueue.shift()
        if(next)showSwimGemReward(next)
      }else action.querySelector('[data-boat-gem]')?.remove()
      break
    }
    case 'recordOk':{
      const box=action.querySelector('[data-swim-record]')
      if(box){box.hidden=true;box.innerHTML=''}
      carePrompt(true)
      break
    }
    case 'door':
      if(!page&&['home','store','library'].includes(k)){
        room=k;show(room);play('open')
      }
      break
    case 'mermaid':if(!page)show('ocean');break
    case 'reef':if(page==='ocean'&&['1','2','3'].includes(k))show('reef',k);break
    case 'field':if(!page)show('garden');break
    case 'garden':
      if(page==='seed'||page==='cropQuiz')show('garden')
      else travel('garden')
      break
    case 'captain':if(!page)show('captain');break
    case 'orderShip':
      if(page==='captain'&&!s.ownsShip)show('orderShip')
      break
    case 'payShip':
      if(page==='orderShip'&&buyShip(s)){
        commit();show('captain','',false);play('correct');burst('star',18)
        say('海盗船是你的啦！带上伙伴，出海兜兜风吧！')
      }
      break
    case 'sail':if(s.ownsShip&&page==='captain')show('sailing');break
    case 'elf':meetElf();break
    case 'mushrooms':
      if(!page){
        going=true
        toDoor=''
        world.moveTo(...gladeLand,()=>{going=false;show('mushrooms')},true)
      }
      break
    case 'startGrove':
      if(page==='mushrooms'||page==='mushroomResult'){
        const previous=page==='mushroomResult'?groveResult:null
        if(!startGroveRound(s,previous)){show('mushrooms');break}
        groveResult=null
        save()
        show('mushroomRound')
      }
      break
    case 'pluck':grove?.hit(k);break
    case 'groveTime':grove?.extraTime();break
    case 'seekStar':world.seekStar();break
    case 'exchange':
      if(page==='library'||!page)show('exchange')
      break
    case 'redeem':
      if(page==='exchange'&&redeemInvitation(s)){
        commit();show('exchange');play('correct');burst('star')
      }
      break
    case 'findLeaf':
      if(page!=='mushroomResult')break
      show('map','',false)
      run('seekElf')
      break
    case 'seekElf':
      if(page==='map'){
        show()
        going=true
        world.seekElf(()=>{
          going=false
          message('找到绿树叶啦！','elf',2100,'找到绿树叶啦！和他打个招呼吧！')
        })
      }
      break
    case 'upstairs':
      if(page==='library')show('far','kingdom')
      break
    case 'pool':if(!page)show('poolAsk');break
    case 'playPool':if(page==='poolAsk')show('pool');break
    case 'robot':
      if(page==='store'&&room==='store'){
        world.celebrate();play('open');show('shop',aisle)
      }
      break
    case 'offer':
      if(page==='shop'&&room==='store'){
        const items={food:cans,play:toys,dress:gear}[sub]
        if(items?.includes(k)&&(sub==='food'||!s.bag[k])){
          aisle=sub;show('offer',k)
        }
      }
      break
    case 'pray':prayAtFountain();break
    case 'follow':follow();break
    case 'cabinet':
      if(room==='home')show('cabinet')
      break
    case 'gem':
      if(page==='cabinet'&&Object.hasOwn(treasureValues,k)){
        if(s.bag[k])show('sell',k)
        else say(names[k]+'。')
      }
      break
    case 'sell':
      if(page==='sell'&&room==='home'&&k===sub){
        const coins=sellTreasure(s,k)
        if(coins){
          commit();show('cabinet','',false)
          play('buy');burst('coin',10)
          message('金币 +'+coins,'coin',1900,'换到金币啦！')
        }
      }
      break
    case 'go':travel(k);break
    case 'goPoolGame':
      if(page==='rewards')travel('pool','点一下小鸭子就能玩消消乐！')
      break
    case 'goBallGame':
      if(page==='rewards')travel('pool','点击泳圈可以和宠物一起玩球！')
      break
    case 'goFishing':
      if(page==='rewards')travel('harbor','点鱼竿或者小船准备钓鱼吧')
      break
    case 'mist':if(!page)show('far','outside');break
    case 'skill':say(skillSpeech[Number(k)]);break
    case 'waterAll':{
      const count=waterAll(s)
      if(count)watered()
      break
    }
    case 'hint':{
      if(!q||q.tried.length||!['math','fishing','cropQuiz'].includes(page))break
      const n=hint(s,q)
      if(n==null)break
      commit()
      const el=game.querySelector('[data-act="answer:'+encodeURIComponent(String(n))+'"]')
      if(el){el.classList.add('ruled-out');el.disabled=true}
      game.querySelector('[data-act="hint"]')?.remove()
      say('这个不对，再看看另外两个吧。')
      break
    }
    case 'home':show('home');break
    case 'outside':
      show();play('open')
      if(!moodValue(companion()))message(companion().name+'想陪玩，留在家里休息','sad',2900,sadLine)
      else if(!canGoOut(companion()))message(companion().name+'饿了，留在家里休息','satiety',2800,'伙伴饿啦，回家喂点好吃的吧！')
      break
    case 'exit':
      if(page==='boatFishing'){show('boat','',false);say('回到小船啦，可以继续点海上钓鱼，也可以靠岸回家。');break}
      if(page==='far')show(sub==='kingdom'&&!night?'library':'')
      else if(page==='reef')show('ocean')
      else if(page==='cropQuiz')show('garden','',false)
      else if(page==='offer')show('shop',aisle,false)
      else if(page==='basket'&&sub==='dig')show('dig')
      else if(page==='basket'&&sub==='kitchen')show('kitchen')
      else show(indoors&&page!==room?room:'')
      break
    case 'rest':
      if(page!=='home')break
      if(night&&confirmed){bedtime();break}
      message('休息一下吧！','bed',1650)
      play('love')
      break
    case 'snuggle':
      world.celebrate();play('love');burst('heart',9)
      break
    case 'ingredient':
      if(page==='basket'&&ingredients.includes(k)){play('bubble');say(names[k]+'。')}
      break
    case 'say':
      if(!s.sound){s.sound=true;configureAudio(s);commit()}
      say(read)
      break
    case 'audio':case 'music':
      if(act==='audio')s.sound=!s.sound
      else if(s.sound)s.music=!s.music
      else{s.sound=true;s.music=true}
      configureAudio(s);commit()
      if(page==='settings')show(page,'',false)
      if(s.sound)play('open')
      break
    case 'backup':backup();break
    case 'restore':loadSave();break
    case 'confirm':
      if(restore){restore.profile??=s.profile;s=restore;applyProfile();loaded=true;q=null;night=islandTime(Date.now(),s.morningAt).night;world.setNight(night,true);configureAudio(s);rememberLevel();commit();show();message('欢迎回来！','gift');claimLogin();updatePot(Date.now())}
      break
    case 'count':{
      const el=dialog.querySelector('[data-act="count:'+k+'"]')
      if(!el||el.classList.contains('crossed'))break
      el.classList.toggle('counted')
      const total=dialog.querySelectorAll('.counted').length
      if(el.classList.contains('counted'))say(String(total))
      if(!q.done)$('#quiz-feedback').textContent=total?'数到了 '+total+' 个':'选一选'
      play('collect')
      break
    }
    case 'answer':{
      if(!['math','fishing','cropQuiz','boatFishing'].includes(page)||!q)break
      if(checkCropTime())break
      const answerFn=page==='cropQuiz'?answerCrop:page==='fishing'?answerFishing:page==='boatFishing'?answerBoatFishing:answer
      const selected=q.options.find(n=>encodeURIComponent(String(n))===k)
      if(selected===undefined)break
      const result=answerFn(s,q,selected)
      if(result===null)break
      if(result){
        q.reward=result
        if(!result.miss){
          world.celebrate()
          if(page==='boatFishing')boatTripCaught=true
        }
        commit()
        // 摘苹果的数数题：答对或答错都结束本题并回到小岛。
        if(pendingHarvest){
          const id=pendingHarvest;pendingHarvest=''
          if(!result.miss)harvestTree(id)
          else{play('retry');message('没数对，下次再来摘吧','apple',2200,'没数对，下次再来摘吧！')}
          show();break
        }
        if(result.miss){show(page);play('retry')}
        else{
          burst(result.gem?result.gem:result.rewarded?'coin':'star',result.bonus?24:10);play('correct')
          if(page==='boatFishing'&&result.gem){
            // 钓到宝石：刷新页面后弹出提示并朗读，避免被页面刷新清掉。
            show(page,'',false)
            showBoatGem(result.gem)
            setTimeout(()=>say('恭喜你钓到一个宝石！'),0)
          }else{
            show(page)
            if(page==='boatFishing')message('钓到一条小鱼！'+(result.coins?'　金币 +'+result.coins:''),'fish',2300)
          }
        }
      }else{
        // 菜园答题仍可重试；宝箱/钓鱼/摘苹果都只有一次作答机会。
        game.querySelector('[data-act="hint"]')?.remove()
        play('retry')
        const btn=dialog.querySelector('[data-act="answer:'+k+'"]')
        if(btn){btn.disabled=true;btn.classList.add('oops')}
        const feed=$('#quiz-feedback')
        if(feed)feed.textContent='再试一次'
        say(q.c===undefined&&(q.op==='+'||q.op==='-')&&Number.isInteger(q.a)&&Number.isInteger(q.b)&&(q.op==='+'?q.a+q.b:q.a)<=20?'没关系，点点水果，数一数。':'再试一次，你可以的。')
      }
      break
    }
    case 'next':
      if(page==='math'||page==='fishing'||page==='boatFishing'){
        q=question(s,page==='fishing'||page==='boatFishing'?'greater':undefined);show(page)
      }
      break
    case 'buy':{
      const can=cans.includes(k)
      if(room!=='store'||page!=='offer'||sub!==k)break
      if(!buy(s,k)){notEnough();break}
      aisle=can?'food':gear.includes(k)?'dress':'play'
      commit();world.celebrate();show('shop',aisle,false)
      play('buy');message(names[k]+' +1',k,1900,'买到'+names[k]+'啦。')
      break
    }
    case 'greet':if(page==='adopt'){world.celebrate();play(animals[sub].voice)}break
    case 'choose':{
      const isNew=!s.friends[k]
      if(!adopt(s,k)){notEnough();break}
      commit();show('home','',false);world.celebrate()
      if(isNew)burst('heart',12)
      play(animals[k].voice);say('你好呀，'+companion().name)
      break
    }
    case 'saveName':{
      const name=$('#name')?.value.trim()
      if(!name||!/^([\p{L}\p{N}· ]){1,6}$/u.test(name)){message('用 1 到 6 个字或数字','paw');break}
      companion().name=name;commit();show('pets');break
    }
    case 'love':
      world.celebrate()
      notifyChanged(love(s)?'毛线 +1':'爱心 +1','heart',animals[s.active].voice)
      burst('heart',6,innerWidth*.36,innerHeight*.47)
      break
    case 'feed':{
      if(room!=='home'||!(page==='pets'&&sub==='food'||page==='meal'&&sub===k))break
      const startFull=companion().fullness,startMood=moodValue(companion())
      const res=feed(s,k)
      if(!res){
        if(companion().fullness>=100){
          play('retry')
          message('饱食已满，不能再喂食啦','satiety',2400,'宠物已经吃饱啦，不能再喂了！')
        }
        break
      }
      if(page==='meal')show('pets','food',false)
      world.celebrate()
      const full=companion().fullness-startFull,mood=moodValue(companion())-startMood
      const gain=(full?'饱食 +'+full:'饱食已满')+(mood?'　心情 +'+mood:'')
      notifyChanged(gain+(res.prize?'　毛线 +1':''),'satiety',animals[s.active].voice,res.amount>2?'最喜欢这个啦！':'真好吃！')
      burst('heart',7,innerWidth*.36,innerHeight*.49);break
    }
    case 'wear':
      if(k!=='none'&&(!gear.includes(k)||!s.bag[k]))break
      companion().outfit=k;commit();show('pets','dress',false)
      play('love');world.celebrate();break
    case 'make':
      if(room==='home'&&page==='dish'&&sub===k&&startCooking(s,k)){
        commit();show('cooking')
        play('bubble')
      }
      break
    case 'crop':{
      if(page!=='garden')break
      q=cropQuestion(s,Number(k))
      if(q)show('cropQuiz')
      else{
        show('garden','',false)
        if(!cropLeft(s))message('菜园题明天再来','book',2100,noCropQuiz)
      }
      break
    }
    case 'seed':which=Number(k);show('seed');break
    case 'plant':
      if(garden(s,which,k)){
        commit();show('garden','',false);play('grow')
        message('浇点水吧','water',1850,'给种子浇点水吧。')
      }
      break
    case 'harvest':case 'pick':case 'water':{
      const plot=s.plots[Number(k)]
      if(garden(s,Number(k),act)){
        if(act!=='water'){
          notifyChanged(names[plot.kind]+' +'+(act==='harvest'?3:2),plot.kind,'collect','收获啦，可以去喂伙伴了。')
          burst(plot.kind,8)
        }else watered()
      }
      break
    }
    case 'claim':
      if(s.today!==today()){
        s.today=today();give(s,'cookie',2);give(s,'yarn')
        show();notifyChanged('饼干 +2　毛线 +1','gift','correct')
        burst('gift',10)
      }
      break
    case 'gather':pickTree(k);break
    default:
      if(act==='math'&&page==='math'){say(read);break}
      if(act==='shop')aisle=k
      show(act,k)
  }
}

function updatePot(now){
  if(!s.cooking)return
  const id=finishCooking(s,now)
  if(id){
    save()
    if(page==='cooking'){
      show('meal',id)
      burst('star',10);play('correct')
      return
    }
    if(playingWith||sleeping)return
    if(['kitchen','dish'].includes(page)||page==='pets'&&sub==='food')show(page,sub,false)
    if(!askBox.open&&(!page||['home','kitchen','dish','pets','store','library'].includes(page))){
      play('collect')
      message(names[id]+' 做好了，已收好',id,2500,'饭做好啦！已经帮你收好啦！')
    }
    return
  }
  const bar=dialog.querySelector('[data-pot-time]')
  if(bar){
    const {start,end}=s.cooking
    bar.value=Math.max(0,(now-start)/(end-start))
    dialog.querySelector('[data-pot-left]').textContent=Math.ceil((end-now)/1000)+' 秒'
  }
}

function tick(){
  if(locked)return
  const now=Date.now()
  updateClock()
  updateLight()
  if(!opening&&loaded){
    const pet=companion(),before=pet.hungryAt
    const loss=settleMood(pet,now)
    if(loss||pet.hungryAt!==before)save()
  }
  checkMoods()
  if(!opening&&loaded&&!swimQuiz&&!(page==='swim'&&(performance.now()<swimToastUntil||action.querySelector('[data-swim-record]:not([hidden])'))))carePrompt()
  if(!opening&&loaded){
    syncPetRestNotices()
    checkCareBubbles()
  }
  if(!opening&&loaded&&(s.daily.date!==today()||!s.daily.login)){
    if(page==='trail'&&s.blessing.date!==today())show()
    claimLogin()
    if(page==='fishing'||page==='boatFishing')q=question(s,'greater')
    mini?.refreshHint()
    if(!playingWith&&['math','fishing','boatFishing','cropQuiz','settings','garden','shop','friends','store','rewards','mushrooms','mushroomResult'].includes(page))show(page,sub,false)
  }
  if(!opening&&loaded)updatePot(now)
  checkCropTime()
  let ready=false
  for(const el of dialog.querySelectorAll('[data-clock]')){
    const end=Number(el.dataset.clock)
    if(end<=now)ready=true
    else el.textContent=growthTime(end,now)
  }
  if(ready&&page==='garden'){show(page,'',false);play('grow')}
  world.updateGarden(s.plots)
}

function syncAudioHint(){
  if(opening)welcome.classList.toggle('needsTap',opening&&s.sound&&!playingAudio())
}
function wakeAudio(ev){
  if(locked)return
  if(opening&&ev?.target?.closest?.('[data-act="introSound"]'))return
  unlockAudio()
  if(opening){
    welcome.classList.remove('needsTap')
    setTimeout(syncAudioHint,260)
  }
}
function start(){
  game.dataset.mode='intro'
  welcome.innerHTML=titleScreen(s.profile)
  welcome.classList.toggle('quiet',!s.sound)
  const onReady=()=>welcome.classList.add('ready')
  world=makeWorld({canvas:$('#scene'),onTap,onMove:(...args)=>{onMove(...args);syncClockCover()},onReady})
  world.setNight(night,true)
  rememberLevel();redraw()
  configureAudio({sound:s.sound,music:true})
  playLimit.pause()
  if(location.hash==='#parent')family.open()
  // 移动浏览器要求在真实用户手势里创建 / 恢复 AudioContext：启动时不提前创建，
  // 等第一次 pointerdown / touchstart / touchend / click / keydown 再解锁。
  setTimeout(syncAudioHint,260)
  document.addEventListener('pointerdown',wakeAudio,{passive:true})
  document.addEventListener('touchstart',wakeAudio,{passive:true})
  document.addEventListener('touchend',wakeAudio,{passive:true})
  document.addEventListener('click',wakeAudio,{passive:true})
  document.addEventListener('keydown',wakeAudio,{passive:true})
  game.addEventListener('click',ev=>{
    if(ev.target.id!=='scene')nightSignal()
    if(playingWith||world.playing||sleeping||askBox.open)return
    if((ev.target.id==='scene'||ev.target.classList.contains('home-world'))&&gestures.nearby(ev.clientX,ev.clientY,page)){
      ev.stopPropagation()
      ev.preventDefault()
    }
  },true)
  game.addEventListener('click',ev=>{
    const btn=ev.target.closest('[data-act]')
    if(!page&&btn?.matches('.gather-tree,.green-door')){
      const actor=world.actorBehindTree(btn.dataset.act.split(':')[1],ev.clientX,ev.clientY)
      if(actor)return onTap(actor,ev)
    }
    if(ev.target===toybox)run('closeToys')
    else if(btn&&(btn.dataset.act==='trick'||btn.dataset.act.startsWith('care:')))touchPet(btn.dataset.act.split(':')[1]||s.active,ev)
    else if(btn&&!btn.disabled)run(btn.dataset.act)
    else if(playingWith||sleeping||world.playing)return
    else if(!btn&&ev.target.closest('.home-world')){
      const id=world.petAt(ev.clientX,ev.clientY)
      if(id)touchPet(id,ev)
      else if(page==='far')world.walkFar(ev.clientX,ev.clientY)
      else if(page===room&&room&&world.walkInside(ev.clientX,ev.clientY))play('tap')
    }
    else if(ev.target===dialog)run('exit')
  })
  document.addEventListener('visibilitychange',()=>{
    if(document.hidden){
      heartCue?.pause(performance.now());gestures.cancel();nightSignal()
      if(swimQuiz&&!swimQuiz.locked&&!swimQuiz.pausedAt)swimQuiz.pausedAt=Date.now()
    }else{
      if(swimQuiz?.pausedAt){swimQuiz.deadline+=Date.now()-swimQuiz.pausedAt;swimQuiz.pausedAt=0}
      heartCue?.resume(performance.now());tick()
    }
  })
  document.addEventListener('keydown',e=>{
    if(locked||document.querySelector('dialog[open]'))return
    if(e.key==='Escape')run('exit')
    else if(e.key==='Enter'&&page==='rename')run('saveName')
  })
  window.addEventListener('resize',()=>{if(page==='ocean')alignOcean(action,oceanSpots(innerWidth,innerHeight))})
  setInterval(tick,520)
  requestAnimationFrame(()=>requestAnimationFrame(()=>$('#splash').remove()))
}
try{start()}catch(err){
  console.error(err)
  $('#splash span').textContent='小岛未能加载，请使用支持 WebGL 2 的新版浏览器'
}
