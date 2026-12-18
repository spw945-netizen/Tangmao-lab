import {normalizeProfile} from './profile.js'
import {nextQuestion} from './math.js'
import {greaterQuestion,countQuestion} from './kindergarten.js'
import {nextQuestion as gradeQuestion,operators,valueOf} from './gradeMath.js'
import {mushroomLevels} from './mushroom.js'
import {validBoard,validLegacyBoard,linkLevels,isCleared,findPair} from './link.js'

// Keep the release slot stable across updates. Trial saves stay in their original slot.
export const key='paw-island.community.v1'
export const homeLimit=5
export const animals={
  dog:{species:'黑色小狗',name:'豆豆',price:0,fav:'corn',voice:'bark',heartY:1.76},
  cat:{species:'小橘猫',name:'橘子',price:45,fav:'fish',voice:'meow',heartY:2},
  bunny:{species:'小白兔',name:'糯米',price:75,fav:'carrot',voice:'jump',heartY:2.38},
  fox:{species:'小狐狸',name:'枫糖',price:110,fav:'berry',voice:'fox',heartY:2},
  parrot:{species:'小鹦鹉',name:'啾啾',price:60,fav:'apple',voice:'parrot',heartY:1.92},
  penguin:{species:'小企鹅',name:'团团',price:90,fav:'fish',voice:'penguin',heartY:1.82}
}
// One draw per completed pit. Integer weights keep even the rarest catch exact.
const shoreWeights={clam:600,crab:80,moonShell:80,razor:40,kingRazor:5,octopus:1}
export const ingredients=Object.keys(shoreWeights)
export const treasureValues={silver:30,gold:60,amethyst:80,emerald:100,ruby:120,catseye:160,diamond:200}
const treasureWeights={silver:25,gold:20,amethyst:18,emerald:15,ruby:12,catseye:7,diamond:3}
export const names={
  silver:'白银',gold:'黄金',amethyst:'紫水晶',emerald:'绿宝石',ruby:'红宝石',catseye:'猫眼石',diamond:'钻石',
  salad:'果蔬沙拉',soup:'蛤蜊玉米汤',rice:'螃蟹饭团',cake:'月亮小饼',noodles:'蛏子面',royal:'蛏王盛宴',bento:'章鱼便当',
  clam:'蛤蜊',crab:'小螃蟹',moonShell:'月亮贝',razor:'蛏子',kingRazor:'蛏王',octopus:'小章鱼',
  carrot:'胡萝卜',berry:'草莓',corn:'玉米',fish:'小鱼',apple:'苹果',cookie:'饼干',yarn:'毛线',leaf:'叶子',wood:'木头',shell:'贝壳',
  ball:'皮球',duck:'小黄鸭',frisbee:'飞盘',scarf:'红领巾',bow:'蝴蝶结',bee:'蜜蜂装',flower:'小花冠',cape:'星星斗篷',none:'不穿'}
export const crops=['carrot','berry','corn']
export const snacks=[...crops,'fish','apple','cookie']
export const cans=Object.keys(animals).map(id=>id+'Can')
for(const [index,label] of ['小狗','小猫','兔兔','狐狸','鹦鹉','企鹅'].entries())names[cans[index]]=label+'罐头'
export const recipes={
  salad:{berry:1,carrot:1},soup:{clam:1,corn:1},rice:{crab:1,carrot:1},
  cake:{moonShell:1,berry:1},noodles:{razor:1,corn:1},royal:{kingRazor:1,carrot:1,corn:1},bento:{octopus:1,berry:1,corn:1}
}
export const meals=Object.keys(recipes)
export const cookSeconds={salad:10,soup:20,rice:25,cake:30,noodles:30,royal:50,bento:45}
export const food=[...snacks,...meals,...cans]
export const foodFullness={
  carrot:15,berry:15,corn:15,fish:25,apple:20,cookie:20,
  salad:35,soup:40,rice:45,cake:45,noodles:55,royal:70,bento:75,
  ...Object.fromEntries(cans.map(id=>[id,60]))
}
export function hungry(p){return p.fullness<40}
export const toys=['ball','duck','frisbee']
export const toyXp={ball:5,duck:7,frisbee:10}
export const toyMood={ball:30,duck:35,frisbee:40}
export const foodMood=5
// Save a deadline per pet. A partial point survives closing the game and
// refills extend the exact remaining time, never the rounded display value.
const fullMoodTime=7*24*60*60*1000, moodStep=fullMoodTime/100
// 饱食低于 40 且伙伴仍跟随（饱食 >=10、未回家休息、心情 >0）时，心情每分钟 -2，
// 最低扣到 40；回家休息期间与未跟随时不按分钟掉心情。
const hungryMoodLoss=2, hungryTick=60*1000, moodFloor=40
function decayActive(p,now){return !p.resting&&p.fullness>=10&&p.fullness<40&&p.moodUntil>now}
function moodBase(p,now){
  return Math.ceil(Math.max(0,Math.min(100,(p.moodUntil-now)/moodStep)))
}
function pendingHungryMinutes(p,now){
  if(!decayActive(p,now)||!p.hungryAt)return 0
  return Math.max(0,Math.floor((now-p.hungryAt)/hungryTick))
}
// 扣心情但不低于 40（仅用于饥饿相关的惩罚）。
function cutMood(p,points,now){
  if(!p||points<=0)return 0
  const allowed=Math.min(points,Math.max(0,moodBase(p,now)-moodFloor))
  if(allowed>0)p.moodUntil=Math.max(now,p.moodUntil-allowed*moodStep)
  return allowed
}
export function moodValue(p,now=Date.now()){
  const base=moodBase(p,now)
  const minutes=pendingHungryMinutes(p,now)
  if(!minutes)return base
  return base-Math.min(minutes*hungryMoodLoss,Math.max(0,base-moodFloor))
}
// 把到 now 为止的「饿肚子掉心情」结算进 moodUntil；未跟随人物时不生效，最低扣到 40。
export function settleMood(p,now=Date.now()){
  if(!p)return 0
  if(!decayActive(p,now)){p.hungryAt=0;return 0}
  if(!p.hungryAt){p.hungryAt=now;return 0}
  const minutes=Math.floor((now-p.hungryAt)/hungryTick)
  if(minutes<1)return 0
  p.hungryAt+=minutes*hungryTick
  return cutMood(p,minutes*hungryMoodLoss,now)
}
// 回家休息不再自动恢复饱食：宠物需要主人喂食后才会重新跟随。
// 饱食变化后同步掉心情计时起点：刚进入饥饿区间从此刻计时，离开则清零。
function syncHungry(p,prev,now=Date.now()){
  if(p.resting||p.fullness<10||p.fullness>=40||p.moodUntil<=now){p.hungryAt=0;return}
  const wasHungry=prev>=10&&prev<40
  if(!wasHungry||!p.hungryAt)p.hungryAt=now
}
// 统一的饱食扣减：饱食低于 10 进入回家休息；饥饿每分钟掉心情由 settleMood 处理。
function loseFullness(p,cut,now=Date.now()){
  const prev=p.fullness
  const actual=Math.min(prev,Math.max(0,Math.floor(cut)))
  if(!actual)return 0
  p.fullness=prev-actual
  if(p.fullness<10&&!p.resting){p.resting=true;p.restAt=now}
  if(p.resting)p.hungryAt=0
  else syncHungry(p,prev,now)
  return actual
}
function restoreMood(p,n,now=Date.now()){
  settleMood(p,now)
  const before=moodValue(p,now)
  p.moodUntil=Math.min(now+fullMoodTime,Math.max(now,p.moodUntil)+n*moodStep)
  return moodValue(p,now)-before
}
export function canGoOut(p,now=Date.now()){return !p.resting&&p.fullness>=10&&moodValue(p,now)>0}
export const gear=['scarf','bow','bee','flower','cape']
export const resources=['leaf','wood','shell','yarn']
export const cost={
  dogCan:10,catCan:10,bunnyCan:10,foxCan:12,parrotCan:12,penguinCan:12,
  ball:260,duck:280,frisbee:300,scarf:950,flower:975,bow:1000,cape:1025,bee:1050
}
export const levels={k:'幼儿园数感',plus:'10 以内加法','10':'10 以内加减','20':'20 以内加减','50':'50 以内加减','100':'100 以内加减'}
// 学段固定为幼儿园 / 小学，决定玩哪一组内容。
export const groups=[
  {level:'k',label:'幼儿园',detail:'数字钓鱼 · 数数摘果 · 泳池消消乐'},
  {level:'p',label:'小学',detail:'一至六年级题库 · 钓鱼 · 摘果 · 泳池消消乐'}
]
export const groupOf=level=>groups.find(g=>g.level===level)??groups[0]
// 保留 stages/stageOf 作为旧接口：学段即内容分组，供历史存档与界面显示复用。
export const stages=groups
export const stageOf=groupOf
// 小学题库来自年级题库独立 Mod：一至六年级上册 / 下册共 12 档。
export const gradeLevels=Object.freeze(Object.fromEntries(
  ['一','二','三','四','五','六'].flatMap((name,i)=>[
    ['g'+(i+1)+'a',name+'年级上'],
    ['g'+(i+1)+'b',name+'年级下']
  ])
))
const gradeDetails={
  g1a:'数一数 · 10 以内加减 · 钟表',
  g1b:'20 以内退位减 · 100 以内数 · 人民币',
  g2a:'表内乘法 · 100 以内加减 · 角',
  g2b:'表内除法 · 混合运算 · 万以内数',
  g3a:'万以内加减 · 多位数乘一位数 · 分数',
  g3b:'两位数乘两位数 · 面积 · 小数',
  g4a:'大数 · 三位数乘两位数 · 角的度量',
  g4b:'四则运算 · 运算定律 · 小数与三角形',
  g5a:'小数乘除 · 简易方程 · 多边形面积',
  g5b:'因数倍数 · 长方体和正方体 · 分数',
  g6a:'分数乘除 · 比 · 圆和百分数',
  g6b:'负数 · 圆柱与圆锥 · 比例'
}
// 每个学段各自拥有难度选项：先选学段，再选该学段内部的难度。
// range 保留为 100，供旧存档的 s.level 校验与通用题库兼容。
export const difficulties={
  k:[
    {level:'10',label:'10 以内',detail:'10 以内加减与数感',range:10},
    {level:'20',label:'20 以内',detail:'20 以内加减与数感',range:20},
    {level:'50',label:'50 以内',detail:'50 以内加减与数感',range:50},
    {level:'100',label:'100 以内',detail:'100 以内加减与数感',range:100}
  ],
  p:Object.keys(gradeLevels).map(level=>({level,label:gradeLevels[level],detail:gradeDetails[level],range:100}))
}
export const difficultyList=group=>difficulties[group]??difficulties.k
export const difficultyOf=(group,level)=>{
  const list=difficultyList(group)
  return list.find(d=>d.level===level)??list[0]
}
export const greaterLimit=level=>level==='100'?100:level==='50'?50:level==='20'?20:10
export const rewardLimits=[5,10,15,20,30]
export const mathCoinPerQuestion=5, rewardCoinMax=50, appleCoinMax=15
export const poolHintPrice=50
// 击球游戏每日随机宝石上限、连击奖励门槛与额外破纪录宝石说明。
export const ballGemMax=3, ballGemStreak=10
export const invitationCost=10
export const mushroomLimit=2
export const shipPrice=100000
export function buyShip(s){
  if(s.ownsShip||s.coins<shipPrice)return false
  s.coins-=shipPrice
  s.ownsShip=true
  return true
}
const defaultLimit=10, dailyCoins=rewardCoinMax, gamePrize=10, prayerPrize=20, bonusEvery=5
const hour=60*60*1000, growthTime=2*hour, cropLimit=5
// 钓鱼次数不设上限（fishingDay.count 仍累加，仅用于与 total 的一致性校验）。
const harvestLimits={apple:3,wood:3}
export const xpLimit=100
// Cumulative experience for levels 1–30. The steps grow as the island opens.
export const xpThresholds=[
  0,10,25,45,70,100,140,185,240,300,
  365,435,510,590,675,765,860,965,1080,1200,
  1330,1470,1620,1780,1950,2130,2325,2535,2760,3000
]
const maxXp=xpThresholds.at(-1)
export function playerRank({xp}){
  const index=xpThresholds.findIndex(n=>n>xp)
  const level=index<0?xpThresholds.length:index
  const base=xpThresholds[level-1],next=xpThresholds[level]??null
  return {level,xp,base,next,progress:next===null?1:(xp-base)/(next-base),remaining:next===null?0:next-xp}
}
export function xpLeft(s){
  currentDay(s)
  return Math.min(xpLimit-s.xpDay.count,maxXp-s.xp)
}
export function addXp(s,n){
  if(!Number.isSafeInteger(n)||n<=0)return 0
  const gained=Math.min(n,xpLeft(s))
  s.xp+=gained
  s.xpDay.count+=gained
  return gained
}
export const skillCost=20
export const skills={
  dog:{icon:'shell',title:'寻宝',help:'挖完三个沙坑，再找 1 枚贝壳'},
  cat:{icon:'math',title:'小老师',help:'划掉 1 个错误答案'},
  bunny:{icon:'water',title:'浇水',help:'一次给所有干地浇水'},
  fox:{icon:'garden',title:'丰收',help:'这块地多收 1 个'},
  parrot:{icon:'parrot',title:'加时',help:'采蘑菇多 5 秒，每局 1 次'},
  penguin:{icon:'penguin',title:'找一对',help:'消消乐多 1 次提示，每关 1 次'}
}
export function canSkill(s,id,now=Date.now()){
  return s.active===id&&Object.hasOwn(skills,id)&&s.friends[id]?.fullness>=skillCost&&moodValue(s.friends[id],now)>0
}
export function useSkill(s,id,now=Date.now()){
  if(!canSkill(s,id,now))return false
  const p=s.friends[id]
  // 宠物未跟随人物时，饱食与心情的减少操作不生效。
  if(!canGoOut(p,now))return false
  settleMood(p,now)
  return loseFullness(p,skillCost,now)>0
}
function member(id){return {name:animals[id].name,affection:25,fullness:80,moodUntil:Date.now()+fullMoodTime,hungryAt:0,resting:false,restAt:0,outfit:'none',fed:0,played:0}}
export function newGame(){
  return {
    profile:null,version:1,rangeVersion:4,morningAt:0,ownsShip:false,reefStars:0,sound:true,music:true,
    group:'k',difficulties:{k:'10',p:'g1a'},level:'10',coins:0,
    xp:0,xpDay:{date:today(),count:0},
    limit:defaultLimit,daily:newDay(),cropDay:{date:today(),count:0},fishingDay:newFishingDay(),
    mushroomDay:{date:today(),count:0},harvestToday:newHarvest(),blessing:{date:'',surprise:''},
    appleDay:{date:today(),coins:0},ballDay:newBallDay(),ballBest:0,ballPlayed:false,
    careDay:newCareDay(),qDay:{date:today(),correct:[]},qHistory:[],
    pool:{cleared:0,board:null},sand:newSand(),mushroom:newMushroomProgress(),
    active:'dog',residents:['dog'],friends:{dog:member('dog')},
    plots:[{kind:'carrot',end:1},{kind:'berry',end:1},null],
    bag:{corn:1,apple:1,yarn:1},cooking:null,
    total:0,first:0,harvests:0,rounds:0,today:'',taken:[],recent:[],
    last:null
  }
}

const int=(v,max=9999999)=>Number.isInteger(v)&&v>=0&&v<=max
function newDay(date=today()){return {date,count:0,login:0,math:0,games:0,freeHint:true}}
function newHarvest(date=today()){return {date,apple:0,wood:0}}
function newFishingDay(date=today()){return {date,count:0,coins:0,gems:0}}
function newBallDay(date=today()){return {date,paid:0,gems:0,plays:0}}
function newCareDay(date=today()){return {date,pat:0,boat:false,dig:false,harvest:false,apple:false,record:false}}
function newMushroomProgress(){return {level:1,tickets:0,invitation:false}}
function validDate(date){
  if(typeof date!=='string'||!/^\d{4}-\d{1,2}-\d{1,2}$/.test(date))return false
  const [year,month,day]=date.split('-').map(Number)
  return dateString(new Date(year,month-1,day))===date
}
function validDaily(daily,total){
  if(!daily||typeof daily!=='object'||Array.isArray(daily)||
    !int(daily.count,Math.max(...rewardLimits))||daily.count>total||
    !validDate(daily.date))return false
  if(!['login','math','games','freeHint'].some(k=>Object.hasOwn(daily,k)))return true // legacy counter
  if(Object.hasOwn(daily,'freeHint')&&typeof daily.freeHint!=='boolean')return false
  // count 为当天已消耗的答题箱金币次数（答对与答错都算），math 只累计答对金币：
  // 因此 math 不能超过 count × 5（旧版 3/5 金币阶梯迁移来的 math 可能是非 5 的倍数，保留兼容）。
  return (daily.login===0||daily.login===dailyCoins)&&
    int(daily.games,dailyCoins)&&daily.games%gamePrize===0&&
    int(daily.math,Math.max(...rewardLimits)*mathCoinPerQuestion)&&
    daily.math<=daily.count*mathCoinPerQuestion
}
export function validate(state){
  const has=(dict,k)=>typeof k==='string'&&Object.hasOwn(dict,k)
  const number=n=>Number.isFinite(n)&&n>=0&&n<=100000000&&Math.abs(n*100-Math.round(n*100))<1e-5
  const word=v=>typeof v==='string'&&v.trim().length>0&&v.length<=300
  const expression=q=>q?.prompt!==undefined?word(q.prompt):
    !!q&&operators.includes(q.op)&&number(q.a)&&number(q.b)&&
      (q.c===undefined||operators.includes(q.op2)&&number(q.c))&&number(valueOf(q))
  const record=q=>expression(q)&&(q.prompt!==undefined?word(q.answer):q.answer===valueOf(q))
  if(!state||state.version!==1||!has(levels,state.level)||!has(animals,state.active)||
    typeof state.sound!=='boolean'||typeof state.music!=='boolean'||typeof state.today!=='string'||
    !['coins','total','first','harvests','rounds'].every(k=>int(state[k]))||
    (Object.hasOwn(state,'limit')&&!rewardLimits.includes(state.limit))||
    (Object.hasOwn(state,'daily')&&!validDaily(state.daily,state.total))||
    !Array.isArray(state.plots)||state.plots.length!==3||
    !state.plots.every(p=>p===null||(crops.includes(p.kind)&&int(p.end,Date.now()+growthTime)))||
    !state.bag||Array.isArray(state.bag)||typeof state.bag!=='object'||
    !Object.entries(state.bag).every(([k,v])=>has(names,k)&&int(v))||
    !state.friends?.dog||!state.friends[state.active]||
    !Object.entries(state.friends).every(([id,p])=>has(animals,id)&&typeof p?.name==='string'&&
      /^[\p{L}\p{N}· ]{1,6}$/u.test(p.name)&&int(p.affection)&&int(p.fed)&&int(p.played)&&
      (!Object.hasOwn(p,'xp')||int(p.xp))&&
      (!Object.hasOwn(p,'fullness')||int(p.fullness,100))&&
      (!Object.hasOwn(p,'moodUntil')||int(p.moodUntil,Number.MAX_SAFE_INTEGER))&&
      (!Object.hasOwn(p,'hungryAt')||int(p.hungryAt,Number.MAX_SAFE_INTEGER))&&
      (!Object.hasOwn(p,'resting')||typeof p.resting==='boolean')&&
      (!Object.hasOwn(p,'restAt')||int(p.restAt,Number.MAX_SAFE_INTEGER))&&
      (p.outfit==='none'||(gear.includes(p.outfit)&&state.bag[p.outfit])))||
    !Array.isArray(state.taken)||state.taken.length>2||new Set(state.taken).size!==state.taken.length||
    !state.taken.every(k=>['leaf','wood','shell'].includes(k))||
    state.first>state.total||(state.last!==null&&!expression(state.last))||
    !Array.isArray(state.recent)||state.recent.length>10||state.recent.length>state.total||
    !state.recent.every(q=>record(q)&&typeof q.ok==='boolean'&&
      (!Object.hasOwn(q,'miss')||typeof q.miss==='boolean'&&!(q.miss&&q.ok))))throw Error('存档不完整')
  const firstInHistory=state.recent.filter(q=>q.ok).length
  if(firstInHistory>state.first||state.recent.length-firstInHistory>state.total-state.first)throw Error('练习记录不完整')
  if(!Object.hasOwn(state,'morningAt'))state.morningAt=0
  if(!int(state.morningAt,8e15))throw Error('小岛时间不完整')
  if(!Object.hasOwn(state,'ownsShip'))state.ownsShip=false
  if(!Object.hasOwn(state,'reefStars'))state.reefStars=0
  if(typeof state.ownsShip!=='boolean'||!int(state.reefStars,7))throw Error('海洋探险记录不完整')
  const owned=Object.keys(state.friends)
  if(!Object.hasOwn(state,'residents')){
    state.residents=[state.active,...owned.filter(k=>k!==state.active)].slice(0,homeLimit)
  }
  const seats=state.residents
  if(!Array.isArray(seats)||seats.length!==Math.min(owned.length,homeLimit)||!seats.includes(state.active)||
    new Set(seats).size!==seats.length||!seats.every(k=>has(state.friends,k)))throw Error('伙伴名单不完整')
  // Early saves tracked play through affection alone, later ones recorded
  // each pet's XP. Move that progress once, outside today's earning limit.
  const pets=Object.values(state.friends)
  if(!Object.hasOwn(state,'xp')){
    state.xp=Math.min(maxXp,pets.reduce((sum,p)=>sum+(p.xp??Math.max(0,p.affection-25)),0))
  }
  if(!Object.hasOwn(state,'xpDay'))state.xpDay={date:today(),count:0}
  if(!int(state.xp,maxXp)||!state.xpDay||Array.isArray(state.xpDay)||!validDate(state.xpDay.date)||
    !int(state.xpDay.count,Math.min(xpLimit,state.xp)))throw Error('小岛主的经验记录不完整')
  for(const pet of pets){
    delete pet.xp
    if(!Object.hasOwn(pet,'fullness'))pet.fullness=80
    if(!Object.hasOwn(pet,'moodUntil'))pet.moodUntil=Date.now()+fullMoodTime
    if(!Object.hasOwn(pet,'hungryAt'))pet.hungryAt=0
    if(!Object.hasOwn(pet,'resting'))pet.resting=pet.fullness<10
    if(!Object.hasOwn(pet,'restAt'))pet.restAt=0
  }
  // 旧档只迁移一次：v3 存档不能再次执行 v2 的 20→50 改写。
  if((Number(state.rangeVersion)||0)<2){
    if(state.level==='20')state.level='50'
    state.rangeVersion=2
  }
  // v3：学段拆为内容分组与数字难度；v4：难度按学段分别保存（现已去掉初中）。
  const migratingRange=(Number(state.rangeVersion)||0)<4
  if(migratingRange){
    if(!Object.hasOwn(state,'group'))state.group=state.level==='k'?'k':'p'
    const mapping=state.group==='k'
      ? {'k':'10','plus':'10','10':'10','20':'20','50':'50','100':'100'}
      : {'k':'g1a','plus':'g1a','10':'g1a','20':'g2a','50':'g4a','100':'g6a'}
    state.difficulties={
      k:'10',p:'g1a',...(state.difficulties&&!Array.isArray(state.difficulties)?state.difficulties:{}),
      [state.group]:mapping[state.level]??difficultyList(state.group)[0].level
    }
    state.rangeVersion=4
  }
  if(!Object.hasOwn(state,'group'))state.group='k'
  // 初中已移除：旧档的初中进度改为小学一年级，避免存档失效。
  if(state.group==='j'){state.group='p';state.level='100'}
  if(!groups.some(g=>g.level===state.group))throw Error('学段分组不完整')
  if(!state.difficulties||Array.isArray(state.difficulties))state.difficulties={k:'10',p:'g1a'}
  delete state.difficulties.j
  // 旧版小学档位只有年级（g1～g6），迁移到对应年级上册。
  if(/^g[1-6]$/.test(state.difficulties.p))state.difficulties.p+='a'
  for(const g of groups){
    if(!difficultyList(g.level).some(d=>d.level===state.difficulties[g.level])){
      state.difficulties[g.level]=difficultyList(g.level)[0].level
    }
  }
  // s.level 仍是出题数字范围，供既有题库与存档校验复用。
  // 迁移时才按新档位改写；已是 v4 的存档保留现有范围（兼容直接调整 level 的旧调用）。
  if(migratingRange)state.level=String(difficultyOf(state.group,state.difficulties[state.group]).range)
  if(!has(levels,state.level))throw Error('答题难度不完整')
  // 旧的连对阶梯字段不再使用，保留读取兼容但不影响难度。
  delete state.mathStep
  delete state.mathStreak
  if(!Object.hasOwn(state,'daily'))state.daily=newDay()
  else if(!Object.hasOwn(state.daily,'math')){
    // Deduct what the old 3/5-coin schedule already paid today, without changing the wallet.
    const {date,count}=state.daily
    state.daily={...newDay(date),count,math:Math.min(dailyCoins,count*3+2*Math.floor(count/5))}
  }else if(!Object.hasOwn(state.daily,'freeHint'))state.daily.freeHint=true
  // Keep any pre-upgrade growth deadlines as saved. Only newly watered
  // plants use the two-hour timer.
  if(!Object.hasOwn(state,'cropDay'))state.cropDay={date:today(),count:0}
  const cropDay=state.cropDay
  if(!cropDay||Array.isArray(cropDay)||!validDate(cropDay.date)||
    !int(cropDay.count,cropLimit)||cropDay.count+state.daily.count>state.total)throw Error('菜园答题记录不完整')
  if(!Object.hasOwn(state,'fishingDay'))state.fishingDay=newFishingDay()
  const fishing=state.fishingDay
  // 钓鱼奖励与答题箱分开计算：fishingDay 单独记录次数、每日金币与宝石数。
  if(fishing&&!Array.isArray(fishing)&&typeof fishing==='object'&&validDate(fishing.date)){
    if(!Object.hasOwn(fishing,'coins'))fishing.coins=0
    if(!Object.hasOwn(fishing,'gems'))fishing.gems=0
  }
  const nonGarden=state.total-cropDay.count
  // 钓鱼次数不设上限：只校验为非负整数；每日金币最多 50，宝石最多 2。
  if(!fishing||Array.isArray(fishing)||!validDate(fishing.date)||!int(fishing.count)||
    !int(fishing.coins,dailyCoins)||!int(fishing.gems,2)||
    fishing.count+(fishing.date===state.daily.date?0:state.daily.count)>nonGarden||
    state.daily.count>nonGarden||
    state.daily.math/mathCoinPerQuestion+state.recent.filter(q=>q.miss).length>nonGarden)throw Error('钓鱼记录不完整')
  if(!Object.hasOwn(state,'appleDay'))state.appleDay={date:today(),coins:0}
  const appleDay=state.appleDay
  if(!appleDay||Array.isArray(appleDay)||!validDate(appleDay.date)||!int(appleDay.coins,appleCoinMax))
    throw Error('摘苹果奖励记录不完整')
  if(!Object.hasOwn(state,'ballDay'))state.ballDay=newBallDay()
  const ballDay=state.ballDay
  if(ballDay&&!Array.isArray(ballDay)&&typeof ballDay==='object'&&!Object.hasOwn(ballDay,'gems'))ballDay.gems=0
  // 旧存档没有当日击球次数：今日已有最高连击说明今天至少玩过一局，记为 1 局。
  if(ballDay&&!Array.isArray(ballDay)&&typeof ballDay==='object'&&!Object.hasOwn(ballDay,'plays'))
    ballDay.plays=state.ballPlayed||state.ballBest>0?1:0
  if(!ballDay||Array.isArray(ballDay)||!validDate(ballDay.date)||!int(ballDay.paid,10)||
    !int(ballDay.gems,ballGemMax)||!int(ballDay.plays,9999))throw Error('击球奖励记录不完整')
  if(!Object.hasOwn(state,'ballBest'))state.ballBest=0
  if(!int(state.ballBest))throw Error('击球纪录不完整')
  // 旧存档没记录「是否已经玩过击球」：已有纪录视为玩过，否则保留首次基线规则。
  if(!Object.hasOwn(state,'ballPlayed'))state.ballPlayed=state.ballBest>0
  if(typeof state.ballPlayed!=='boolean')throw Error('击球纪录不完整')
  if(!Object.hasOwn(state,'careDay'))state.careDay=newCareDay()
  const careDay=state.careDay
  if(!careDay||Array.isArray(careDay)||!validDate(careDay.date)||!int(careDay.pat,5)||
    !['boat','dig','harvest','apple','record'].every(k=>typeof careDay[k]==='boolean'))
    throw Error('宠物照顾记录不完整')
  if(!Object.hasOwn(state,'blessing'))state.blessing={date:'',surprise:''}
  const blessing=state.blessing
  if(!blessing||Array.isArray(blessing)||(blessing.date!==''&&!validDate(blessing.date))||
    (blessing.surprise!==''&&(!blessing.date||!has(treasureValues,blessing.surprise))))throw Error('祈福记录不完整')
  if(blessing.date!==today())blessing.surprise=''
  if(!Object.hasOwn(state,'harvestToday'))state.harvestToday=newHarvest()
  const harvest=state.harvestToday
  if(!harvest||Array.isArray(harvest)||!validDate(harvest.date)||
    !Object.entries(harvestLimits).every(([id,max])=>int(harvest[id],max)))throw Error('采集记录不完整')
  if(!Object.hasOwn(state,'limit'))state.limit=defaultLimit
  if(state.daily.math>Math.max(dailyCoins,state.limit*mathCoinPerQuestion))throw Error('答题奖励记录不完整')
  // 出题去重记录：qDay 保存当天一次答对的题目标识；qHistory 保存最近一次答对过的题目，用于跨天降低重复率。
  if(!Object.hasOwn(state,'qDay'))state.qDay={date:today(),correct:[]}
  const qDay=state.qDay
  if(!qDay||Array.isArray(qDay)||!validDate(qDay.date)||!Array.isArray(qDay.correct)||
    qDay.correct.length>2000||
    !qDay.correct.every(k=>typeof k==='string'&&k.length>0&&k.length<=320)||
    new Set(qDay.correct).size!==qDay.correct.length)throw Error('出题记录不完整')
  if(!Object.hasOwn(state,'qHistory'))state.qHistory=[]
  if(!Array.isArray(state.qHistory)||state.qHistory.length>200||
    !state.qHistory.every(k=>typeof k==='string'&&k.length>0&&k.length<=320)||
    new Set(state.qHistory).size!==state.qHistory.length)throw Error('出题记录不完整')
  if(!Object.hasOwn(state,'cooking'))state.cooking=null
  const pot=state.cooking
  if(pot!==null&&(!pot||Array.isArray(pot)||!has(recipes,pot.id)||!int(pot.start,Date.now())||
    pot.end!==pot.start+cookSeconds[pot.id]*1000))throw Error('烹饪进度不完整')
  if(!Object.hasOwn(state,'mushroom'))state.mushroom=newMushroomProgress()
  const mushroom=state.mushroom
  if(!mushroom||Array.isArray(mushroom)||!int(mushroom.level,mushroomLevels.length)||mushroom.level<1||
    !int(mushroom.tickets)||typeof mushroom.invitation!=='boolean')throw Error('采蘑菇进度不完整')
  if(!Object.hasOwn(state,'mushroomDay'))state.mushroomDay={date:today(),count:0}
  const grove=state.mushroomDay
  if(!grove||Array.isArray(grove)||!validDate(grove.date)||!int(grove.count,mushroomLimit))
    throw Error('采蘑菇次数不完整')
  if(!Object.hasOwn(state,'pool'))state.pool={cleared:0,board:null}
  if(!Object.hasOwn(state,'sand'))state.sand=newSand()
  const {pool,sand}=state
  if(!pool||!int(pool.cleared,linkLevels.length))throw Error('泳池进度不完整')
  // 消消乐统一为 30 关：合并旧的形状配对进度，删除不再使用的 kinder 字段。
  // 旧字段存在但越界时视为损坏存档，避免静默丢掉玩家进度。
  if(Object.hasOwn(pool,'kinder')){
    if(!int(pool.kinder,linkLevels.length))throw Error('泳池进度不完整')
    pool.cleared=Math.max(pool.cleared,pool.kinder)
  }
  delete pool.kinder
  if(pool.board!==null){
    const board=pool.board
    if(board?.level!==pool.cleared+1||board.settled||
      Object.hasOwn(board,'penguinUsed')&&typeof board.penguinUsed!=='boolean')throw Error('泳池进度不完整')
    // Prior stages are still complete. Only an obsolete layout needs a fresh deal.
    if(!validBoard(board)){
      if(!validLegacyBoard(board))throw Error('泳池进度不完整')
      pool.board=null
    }
  }
  if(!sand||!int(sand.rounds)||!Array.isArray(sand.open)||sand.open.length>=clamGoal||
    !sand.open.every(n=>int(n,holes-1))||new Set(sand.open).size!==sand.open.length||
    !int(sand.target,holes-1)||sand.open.includes(sand.target))throw Error('小游戏进度不完整')
  if(Object.hasOwn(sand,'loose')){
    // The old two-tap game had no ingredient bag. Credit only this unfinished
    // round's visible clams, once, and preserve a first scoop of loose sand.
    if((sand.loose!==-1&&sand.loose!==sand.target)||
      ['finds','taps','needed'].some(k=>Object.hasOwn(sand,k)))throw Error('沙滩进度不完整')
    sand.finds=sand.open.map(()=>'clam')
    sand.taps=Number(sand.loose===sand.target)
    sand.needed=pitDepth(Math.random)
    delete sand.loose
    if(sand.finds.length)give(state,'clam',sand.finds.length)
  }
  if(!Array.isArray(sand.finds)||sand.open.length!==sand.finds.length||
    !sand.finds.every(k=>k===null||ingredients.includes(k))||
    !int(sand.needed,8)||sand.needed<5||!int(sand.taps,sand.needed-1))throw Error('沙滩进度不完整')
  // Imported progress never controls family settings or the local clock.
  state.profile=normalizeProfile(state.profile)
  const fields=newGame()
  for(const k of Object.keys(state))if(!Object.hasOwn(fields,k))delete state[k]
  return state
}

export function mushroomLeft(s){
  currentDay(s)
  return mushroomLimit-s.mushroomDay.count
}
// A win can carry the player directly to the next level once. Leaving the
// result screen keeps the level but starts a new round on the next visit.
const continuedWins=new WeakSet()
export function canContinueGrove(s,previous){
  return previous?.status==='won'&&!previous.ticket&&previous.level>=1&&
    previous.level+1===s.mushroom.level&&!continuedWins.has(previous)
}
export function startGroveRound(s,previous=null){
  if(continuedWins.has(previous))return false
  const left=mushroomLeft(s)
  if(canContinueGrove(s,previous)){
    continuedWins.add(previous)
    return true
  }
  if(!left)return false
  s.mushroomDay.count++
  return true
}

export function redeemInvitation(s){
  const progress=s.mushroom
  if(progress.invitation||progress.tickets<invitationCost)return false
  progress.tickets-=invitationCost
  progress.invitation=true
  return true
}

export function poolHint(s,board,confirmed=false){
  if(!validBoard(board)||board.settled)return null
  const pair=findPair(board)
  if(!pair)return null
  const day=currentDay(s)
  const coins=day.freeHint?0:poolHintPrice
  if(s.coins<coins)return {kind:'poor'}
  if(coins&&confirmed!==true)return {kind:'confirm'}
  day.freeHint=false
  s.coins-=coins
  return {kind:'hint',pair,coins}
}
export function penguinHint(s,board){
  if(!canSkill(s,'penguin')||!validBoard(board)||board.settled||board.penguinUsed||
    board.level>s.pool.cleared+1||board.level>s.pool.cleared&&s.pool.board&&board!==s.pool.board)return null
  const pair=findPair(board)
  if(!pair||!useSkill(s,'penguin'))return null
  board.penguinUsed=true
  return {kind:'hint',pair,coins:0}
}

// Save only the frontier board. Replaying a previous stage never overwrites it.
export function clearPool(s,board){
  if(!Number.isInteger(board?.level)||board.settled)return null
  const spec=linkLevels[board.level-1]
  if(!spec||board.cols!==spec.cols||board.rows!==spec.rows||
    !Array.isArray(board.tiles)||board.tiles.length!==spec.cols*spec.rows||!isCleared(board))return null
  const replay=board.level<=s.pool.cleared
  if(!replay&&(board.level!==s.pool.cleared+1||s.pool.board!==board))return null
  board.settled=true
  const coins=pay(s,'games',gamePrize),xp=addXp(s,10)
  if(replay)return coins||xp?{coins,xp,yarn:false}:null
  s.pool.cleared=board.level
  s.pool.board=null
  s.friends[s.active].played++
  return {coins,xp,yarn:love(s,3)}
}
export const clamGoal=3,holes=6
function nextSpot(open,rng){
  const choices=Array.from({length:holes},(_,j)=>j).filter(n=>!open.includes(n))
  return choices[Math.min(choices.length-1,Math.floor(rng()*choices.length))]
}
function pitDepth(rng){return 5+Math.min(3,Math.floor(rng()*4))}
function newSand(rounds=0,rng=Math.random){
  return {rounds,open:[],finds:[],target:nextSpot([],rng),taps:0,needed:pitDepth(rng)}
}
function rollCatch(rng){
  let slot=Math.floor(rng()*1000)
  for(const id of ingredients){
    slot-=shoreWeights[id]
    if(slot<0)return id
  }
  return null // The remaining 194 slots are empty.
}
export function digClam(s,id,rng=Math.random){
  currentDay(s)
  const round=s.sand
  if(!int(id,holes-1)||round.open.includes(id))return null
  if(round.target!==id)return {kind:'wrong'}
  if(++round.taps<round.needed)return {kind:'digging'}
  // 每挖出一个沙坑（挖到一次蛤蜊）消耗 1 点饱食；每日首次挖蛤蜊心情 +5。
  // 宠物未跟随（饱食 <10 或心情为 0）时，不参与也不扣减。
  const pet=s.friends[s.active],now=Date.now()
  if(pet&&canGoOut(pet,now)){
    settleMood(pet,now)
    loseFullness(pet,1,now)
    if(!s.careDay.dig){s.careDay.dig=true;restoreMood(pet,5,now)}
  }
  const item=rollCatch(rng)
  round.open.push(id)
  round.finds.push(item)
  if(item)give(s,item)
  if(round.open.length<clamGoal){
    round.target=nextSpot(round.open,rng)
    round.taps=0
    round.needed=pitDepth(rng)
    return {kind:item?'found':'miss',item}
  }
  s.sand=newSand(round.rounds+1,rng)
  give(s,'shell')
  s.friends[s.active].played++
  return {kind:'complete',item,shells:1,coins:pay(s,'games',gamePrize),xp:addXp(s,10),yarn:love(s,2)}
}
export function give(s,item,n=1){s.bag[item]=(s.bag[item]||0)+n}
export function buy(s,item){
  if(!Object.hasOwn(cost,item)||s.coins<cost[item])return false
  if((toys.includes(item)||gear.includes(item))&&s.bag[item])return false
  s.coins-=cost[item];give(s,item)
  return true
}
export function adopt(s,id){
  if(!Object.hasOwn(animals,id))return false
  if(!s.friends[id]){
    if(s.coins<animals[id].price)return false
    s.coins-=animals[id].price;s.friends[id]=member(id)
  }
  // Calling a sixth friend swaps the current companion's place, never their progress.
  if(!s.residents.includes(id)){
    if(s.residents.length<homeLimit)s.residents.push(id)
    else s.residents[s.residents.indexOf(s.active)]=id
  }
  s.active=id;return true
}
export function startCooking(s,id,now=Date.now()){
  if(s.cooking!==null||typeof id!=='string'||!Object.hasOwn(recipes,id)||
    !int(now,Number.MAX_SAFE_INTEGER-60000))return false
  const list=Object.entries(recipes[id])
  if(!list.every(([k,n])=>s.bag[k]>=n))return false
  for(const [k,n] of list)give(s,k,-n)
  s.cooking={id,start:now,end:now+cookSeconds[id]*1000}
  return true
}
export function finishCooking(s,now=Date.now()){
  if(!s.cooking||!Number.isSafeInteger(now)||now<s.cooking.end)return ''
  const {id}=s.cooking
  s.cooking=null
  give(s,id)
  return id
}
export function love(s,n=1,id=s.active){
  const p=s.friends[id]
  const prize=(p.affection%10)+n>=10
  p.affection+=n
  if(prize)give(s,'yarn')
  return prize
}
export function playWithToy(s,id,item,now=Date.now()){
  if(!s.residents.includes(id)||!toys.includes(item)||!(s.bag[item]>0)||!int(now,Number.MAX_SAFE_INTEGER-fullMoodTime))return null
  const pet=s.friends[id]
  pet.played++
  const mood=restoreMood(pet,toyMood[item],now)
  return {xp:addXp(s,toyXp[item]),mood,prize:love(s,2,id)}
}
export function feed(s,item,now=Date.now()){
  if(!food.includes(item)||!(s.bag[item]>0)||(cans.includes(item)&&item!==s.active+'Can')||
    !int(now,Number.MAX_SAFE_INTEGER-fullMoodTime))return null
  const pet=s.friends[s.active]
  // 饱食已满时不再进食，保留食物并提示玩家。
  if(pet.fullness>=100)return null
  settleMood(pet,now)
  const prev=pet.fullness
  give(s,item,-1)
  pet.fed++
  pet.fullness=Math.min(100,prev+foodFullness[item])
  // 喂食让饱食回到 10 以上后，宠物结束回家休息重新跟随。
  if(pet.resting&&pet.fullness>=10){pet.resting=false;pet.restAt=0}
  syncHungry(pet,prev,now)
  restoreMood(pet,foodMood,now)
  addXp(s,10)
  const amount=animals[s.active].fav===item||meals.includes(item)||cans.includes(item)?4:2
  return {amount,prize:love(s,amount)}
}
export function garden(s,i,what,now=Date.now()){
  if(!int(i,2)||!int(now,Number.MAX_SAFE_INTEGER-growthTime))return false
  const p=s.plots[i]
  if(!p&&crops.includes(what))s.plots[i]={kind:what,end:0}
  else if(p&&!p.end&&what==='water')p.end=now+growthTime
  else if(p?.end&&p.end<=now&&(what==='pick'||what==='harvest')){
    if(what==='harvest'&&!useSkill(s,'fox'))return false
    give(s,p.kind,what==='harvest'?3:2)
    s.harvests++
    s.plots[i]=null
    // 每日首次收菜：宠物心情 +5。
    currentDay(s)
    if(!s.careDay.harvest){
      s.careDay.harvest=true
      restoreMood(s.friends[s.active],5,now)
    }
  }else return false
  return true
}
export function waterAll(s,now=Date.now()){
  if(!int(now,Number.MAX_SAFE_INTEGER-growthTime)||!s.plots.some(p=>p?.end===0)||!useSkill(s,'bunny'))return 0
  let count=0
  for(const [i,p] of s.plots.entries()){
    if(p?.end===0&&garden(s,i,'water',now))count++
  }
  return count
}
export function remainingHarvest(s,id){
  if(typeof id!=='string'||!Object.hasOwn(harvestLimits,id))return 0
  currentDay(s)
  return harvestLimits[id]-s.harvestToday[id]
}
export function gather(s,id){
  if(!remainingHarvest(s,id))return 0
  s.harvestToday[id]++
  give(s,id)
  // 每日首次摘苹果：宠物心情 +5。
  if(id==='apple'&&!s.careDay.apple){
    s.careDay.apple=true
    restoreMood(s.friends[s.active],5)
  }
  return 1
}
const currentQuestions=new WeakMap()
const gradeCode=code=>typeof code==='string'&&Object.hasOwn(gradeLevels,code)
// 题目唯一标识：文字题按题干，算式题按数字与运算符；不包含选项顺序，方便判重。
function questionKey(q){
  if(!q)return ''
  if(q.prompt!==undefined)return 't|'+String(q.prompt)
  return 'a|'+[q.kind||'',q.a,q.op,q.b,q.c??'',q.op2??''].join('|')
}
function markQuestionCorrect(s,q){
  const key=questionKey(q)
  if(!key)return
  currentDay(s)
  if(!s.qDay||s.qDay.date!==today())s.qDay={date:today(),correct:[]}
  if(!s.qDay.correct.includes(key)){
    s.qDay.correct.push(key)
    if(s.qDay.correct.length>2000)s.qDay.correct.splice(0,s.qDay.correct.length-2000)
  }
  if(!Array.isArray(s.qHistory))s.qHistory=[]
  s.qHistory=[key,...s.qHistory.filter(k=>k!==key)].slice(0,200)
}
// 同一天一次答对的题不再重复出；答错过的题仍可出现。
// 多次候选中优先选未在最近 200 道答对题目里的题，让跨天重复也尽量稀疏；
// 若题库选项不足以避开，则退回当天未答对或最久未答对的题，保证始终能出题。
function pickQuestion(s,make){
  currentDay(s)
  const todaySet=new Set(s.qDay?.date===today()?s.qDay.correct:[])
  const history=Array.isArray(s.qHistory)?s.qHistory:[]
  const rank=new Map(history.map((k,i)=>[k,i]))
  let fallback='',fallbackQ=null,oldest=-1,todayFallback=null
  for(let i=0;i<64;i++){
    const q=make()
    if(!q)continue
    const key=questionKey(q)
    if(todaySet.has(key)){if(!todayFallback)todayFallback=q;continue}
    const at=rank.has(key)?rank.get(key):-1
    if(at===-1)return q
    if(at>oldest){oldest=at;fallback=key;fallbackQ=q}
  }
  return fallbackQ||todayFallback||make()
}
// 出题难度取家长后台为当前学段单独设置的档位，不再随连对自动升档。
// 小学使用年级题库独立 Mod 的 12 档题库（一至六年级上/下册），
// 答题箱、钓鱼、摘苹果/菜园与击球都按后台选择的年级档位出题。
export function question(s,kind){
  const group=groups.some(g=>g.level===s.group)?s.group:'k'
  const code=s.difficulties?.[group]??difficultyList(group)[0].level
  const diff=difficultyOf(group,code)
  const range=diff.range??greaterLimit(s.level)
  const base=pickQuestion(s,()=>{
    if(group==='p'&&gradeCode(code))return gradeQuestion(code,s.last)
    if(kind==='greater'){
      // 钓鱼：幼儿园段保留比大小（仅两个选项 / 两条鱼）。
      return group==='k'?greaterQuestion(undefined,range):nextQuestion(s.level,s.last)
    }
    if(kind==='count'||kind==='apple')return countQuestion()
    return nextQuestion(s.level,s.last)
  })
  const q={...base,tried:[],hint:null,done:false}
  if(kind==='greater')q.fishing=true
  if(kind==='apple')q.apple=true
  currentQuestions.set(s,{q,date:today()})
  return q
}
// 快问快答击球：小学按后台设置的年级题库出题，幼儿园沿用对应范围加减法。
export function quickQuestion(s){
  const group=groups.some(g=>g.level===s.group)?s.group:'k'
  const code=s.difficulties?.[group]??difficultyList(group)[0].level
  const diff=difficultyOf(group,code)
  const base=pickQuestion(s,()=>{
    if(group==='p'&&gradeCode(code))return gradeQuestion(code,s.last)
    const range=diff.range??greaterLimit(s.level)
    return nextQuestion(String(greaterLimit(String(range))),s.last)
  })
  const q={...base,tried:[],hint:null,done:false,quiz:true}
  currentQuestions.set(s,{q,date:today()})
  return q
}
// 钓鱼次数不设上限：保留函数与调用点的兼容，始终返回 Infinity。
// fishingDay.count 逐次累加（答对答错都算），用于每日前 10 次金币奖励次数与一致性校验。
export function fishingLeft(s){
  currentDay(s)
  return Infinity
}
// 每日金币奖励次数固定为 10 次（10 × 5 = 50 金币）：答对与答错都消耗一次；
// fishingDay.count 已逐次累加（含答错），超过 10 次后不再发放金币。
const fishingRewardAttempts=dailyCoins/mathCoinPerQuestion
function fishingReward(s){
  if(s.fishingDay.count>fishingRewardAttempts)return {coins:0,bonus:false,rewarded:false}
  const coins=Math.min(mathCoinPerQuestion,dailyCoins-s.fishingDay.coins)
  if(!coins)return {coins:0,bonus:false,rewarded:false}
  s.fishingDay.coins+=coins
  s.coins+=coins
  return {coins,bonus:false,rewarded:coins>0}
}
export function answerFishing(s,q,n){
  currentDay(s)
  const pending=currentQuestions.get(s)
  if(!pending||pending.q!==q||pending.date!==today()||q.plot!==undefined||q.tried?.length)return null
  const caught=recordAnswer(s,q,n,true)
  if(caught===null)return null
  s.fishingDay.count++
  if(!caught)return {miss:true}
  give(s,'fish')
  return {miss:false,...fishingReward(s)}
}
// 海上钓鱼：沿用钓鱼出题逻辑；每天最多有机会额外钓到 2 颗随机宝石。
export const boatGemChance=.2
export function answerBoatFishing(s,q,n,rng=Math.random){
  currentDay(s)
  const pending=currentQuestions.get(s)
  if(!pending||pending.q!==q||pending.date!==today()||q.plot!==undefined||q.tried?.length)return null
  const caught=recordAnswer(s,q,n,true)
  if(caught===null)return null
  s.fishingDay.count++
  if(!caught)return {miss:true}
  give(s,'fish')
  let gem=''
  if(s.fishingDay.gems<2&&rng()<boatGemChance){
    const ids=Object.keys(treasureValues)
    gem=ids[Math.min(ids.length-1,Math.floor(rng()*ids.length))]
    give(s,gem)
    s.fishingDay.gems++
  }
  return {miss:false,gem,...fishingReward(s)}
}
// 快问快答击球：答对记入每日前 10 题、每题 5 金币（最高 50）；不再与答题箱共用额度。
export function answerBall(s,q,n){
  currentDay(s)
  const pending=currentQuestions.get(s)
  if(!pending||pending.q!==q||pending.date!==today()||q.plot!==undefined||q.tried?.length)return null
  // 每日击球金币达到上限后，继续答题不再给金币，也不再增加人物经验。
  const capped=s.ballDay.paid>=10
  const ok=recordAnswer(s,q,n,true,!capped)
  if(ok===null)return null
  if(!ok)return {miss:true,correct:false,coins:0,rewarded:false}
  let coins=0,rewarded=false
  if(!capped){s.ballDay.paid++;coins=5;rewarded=true;s.coins+=coins}
  return {miss:false,correct:true,coins,rewarded}
}
export function timeoutBall(s,q){
  currentDay(s)
  const pending=currentQuestions.get(s)
  if(!pending||pending.q!==q||pending.date!==today()||q.done)return null
  q.done=true
  s.total++
  s.last=questionRecord(q)
  s.recent=[{...s.last,answer:q.answer,ok:false,miss:true},...s.recent].slice(0,10)
  return {miss:true,timeout:true}
}
export function cropLeft(s){
  currentDay(s)
  return cropLimit-s.cropDay.count
}
export function cropQuestion(s,i){
  const p=int(i,2)?s.plots[i]:null
  if(!p||p.end<=Date.now()||!cropLeft(s))return null
  return Object.assign(question(s),{plot:i,crop:p.kind,cropEnd:p.end,plant:p})
}
function activeCrop(s,q,now){
  const p=int(q?.plot,2)?s.plots[q.plot]:null
  // A harvested/replanted plot and another answer on the same plot both
  // invalidate an outstanding question, even if the crop kind is unchanged.
  if(!p||p!==q.plant||p.kind!==q.crop||p.end!==q.cropEnd||p.end<=now||!cropLeft(s))return null
  return p
}
export function answerCrop(s,q,n){
  const now=Date.now(),p=activeCrop(s,q,now)
  if(!p)return null
  const result=recordAnswer(s,q,n)
  if(result!==true)return result
  s.cropDay.count++
  p.end=Math.max(now,p.end-hour)
  return {ripe:p.end===now,end:p.end}
}
export function hint(s,q){
  const pending=currentQuestions.get(s)
  if(!q||pending?.q!==q||pending.date!==today()||q.done||q.hint!=null||
    !Array.isArray(q.options)||!Array.isArray(q.tried)||!q.options.includes(q.answer)||
    q.plot!==undefined&&!activeCrop(s,q,Date.now()))return null
  const wrong=q.options.find(n=>n!==q.answer&&!q.tried.includes(n))
  if(wrong==null||!useSkill(s,'cat'))return null
  q.hint=wrong
  return wrong
}
function currentDay(s){
  const date=today()
  if(s.daily.date!==date)s.daily=newDay(date)
  if(s.xpDay.date!==date)s.xpDay={date,count:0}
  if(s.cropDay.date!==date)s.cropDay={date,count:0}
  if(s.fishingDay.date!==date)s.fishingDay=newFishingDay(date)
  if(s.appleDay.date!==date)s.appleDay={date,coins:0}
  if(s.ballDay.date!==date){s.ballDay=newBallDay(date);s.ballBest=0}
  if(s.careDay.date!==date)s.careDay=newCareDay(date)
  if(s.qDay?.date!==date)s.qDay={date,correct:[]}
  if(s.mushroomDay.date!==date)s.mushroomDay={date,count:0}
  if(s.harvestToday.date!==date)s.harvestToday=newHarvest(date)
  if(s.blessing.date!==date)s.blessing.surprise=''
  return s.daily
}
function pay(s,source,amount,day=currentDay(s)){
  const coins=Math.min(amount,dailyCoins-day[source])
  day[source]+=coins
  s.coins+=coins
  return coins
}
export function login(s){return pay(s,'login',dailyCoins)}
function rollTreasure(random){
  let slot=Math.min(99,Math.floor(random()*100))
  for(const [id,weight] of Object.entries(treasureWeights)){
    slot-=weight
    if(slot<0)return id
  }
}
// Prayer and treasure sales are separate from the three daily coin allowances.
export function pray(s,random=Math.random){
  const day=currentDay(s)
  if(s.blessing.date===day.date)return null
  const coins=random()<.5?prayerPrize:0
  const butterfly=random()<.1
  const food=coins?'':ingredients[Math.min(ingredients.length-1,Math.floor(random()*ingredients.length))]
  const surprise=butterfly?rollTreasure(random):''
  s.coins+=coins
  if(food)give(s,food)
  s.blessing={date:day.date,surprise}
  return {coins,food,surprise}
}
export function catchButterfly(s){
  currentDay(s)
  const id=s.blessing.surprise
  if(!id)return ''
  s.blessing.surprise=''
  give(s,id)
  return id
}
export function sellTreasure(s,id){
  if(typeof id!=='string'||!Object.hasOwn(treasureValues,id)||!(s.bag[id]>0))return 0
  give(s,id,-1)
  const coins=treasureValues[id]
  s.coins+=coins
  return coins
}
export function dailyStatus(s){
  const day=currentDay(s),{count:used,login,math,games,freeHint}=day,limit=s.limit
  // 答题箱每题固定 5 金币，每日上限 5 × 设置题数。
  const mathMax=limit*mathCoinPerQuestion
  const left=Math.max(0,Math.min(limit-used,Math.floor((mathMax-math)/mathCoinPerQuestion)))
  const fishing=s.fishingDay.coins,apple=s.appleDay.coins,ball=s.ballDay.paid*5
  const fishingAttemptsLeft=Math.max(0,fishingRewardAttempts-s.fishingDay.count)
  return {used,limit,left,maximum:dailyCoins,login,math,games,fishing,apple,ball,
    total:login+math+games+fishing+apple+ball,freeHint,
    fishingLeft:Math.max(0,Math.min(dailyCoins-fishing,fishingAttemptsLeft*mathCoinPerQuestion)),
    ballLeft:Math.max(0,dailyCoins-ball),
    gems:s.fishingDay.gems,gemsLeft:Math.max(0,2-s.fishingDay.gems)}
}
// 宠物照顾：饱食、心情与每日首次奖励。
export function petCareStatus(s,now=Date.now(),id=s.active){
  const p=s.friends[id],mood=moodValue(p,now),fullness=p.fullness
  return {fullness,mood,hungry:fullness<40,sad:mood<40,resting:!!p.resting}
}
export function spendFullness(s,n=1,id=s.active,now=Date.now()){
  const p=s.friends[id]
  if(!p)return 0
  // 宠物未跟随人物时，饱食与心情的减少操作不生效。
  if(!canGoOut(p,now))return 0
  settleMood(p,now)
  return loseFullness(p,n,now)
}
export function patPetMood(s,id=s.active,now=Date.now()){
  currentDay(s)
  const p=s.friends[id]
  if(!p)return null
  if(s.careDay.pat>=5)return {mood:0,capped:true,left:0}
  s.careDay.pat++
  return {mood:restoreMood(p,1,now),capped:false,left:5-s.careDay.pat}
}
export function setSail(s,now=Date.now()){
  currentDay(s)
  const p=s.friends[s.active]
  // 伙伴未跟随（饱食 <10 或心情为 0）时留在家，不扣饱食也不加心情。
  if(!canGoOut(p,now))return {fullness:0,mood:0,first:false,withPet:false}
  const cut=spendFullness(s,2,s.active,now)
  // 出海扣 2 点饱食后跌破 10：宠物直接回家休息，不带着它上船。
  if(!cut||p.resting||p.fullness<10)return {fullness:-cut,mood:0,first:false,withPet:false}
  let mood=0,first=false
  if(!s.careDay.boat){s.careDay.boat=true;first=true;mood=restoreMood(p,5,now)}
  return {fullness:-cut,mood,first,withPet:true}
}
export function endBoatTrip(s,caught=false,now=Date.now()){
  currentDay(s)
  const gain=caught?2:1
  return {mood:restoreMood(s.friends[s.active],gain,now),gain}
}
// 跟随游泳不再消耗饱食：保留函数供旧调用与兼容，始终返回 0。
export function addSwimCost(){return 0}
// 每次开始击球游戏时扣 2 点饱食；扣完后饱食低于 10（宠物自动回家休息）则不允许开始。
export function startBallPlay(s,now=Date.now()){
  currentDay(s)
  const p=s.friends?.[s.active]
  if(!p)return {cut:0,fullness:0,mood:0,resting:true,allowed:false}
  const can=canGoOut(p,now)
  const cut=can?spendFullness(s,2,s.active,now):0
  return {cut,fullness:p.fullness,mood:moodValue(p,now),resting:!!p.resting,allowed:can&&!p.resting&&p.fullness>=10}
}
function randomTreasure(rng=Math.random){
  const ids=Object.keys(treasureValues)
  return ids[Math.max(0,Math.min(ids.length-1,Math.floor(rng()*ids.length)))]
}
// 弹窗文案换行：中文超过 max 字（默认 10 字）就算太长，优先在靠近中间的逗号等停顿处拆成两行。
export function textLines(text,max=10){
  const chars=[...String(text??'')]
  if(chars.length<=max)return [chars.join('')]
  const breaks='，,；;：:、。！？!?'
  const mid=chars.length/2
  let cut=-1,best=Infinity
  for(let i=0;i<chars.length-1;i++){
    if(!breaks.includes(chars[i]))continue
    const at=i+1
    if(at<chars.length*.2||at>chars.length*.8)continue
    const dist=Math.abs(at-mid)
    if(dist<best){best=dist;cut=at}
  }
  if(cut<0)cut=Math.ceil(chars.length/2)
  return [chars.slice(0,cut).join(''),chars.slice(cut).join('')]
}
// 今日击球游戏实际已获得的宝石总数（连击里程碑宝石 + 每日首次创纪录额外一颗）。
export function ballGemCount(s){
  currentDay(s)
  return s.ballDay.gems+(s.careDay.record?1:0)
}
// 点击泳池小球时的宝石提示：当天随机宝石未达上限优先提示连击奖励；
// 达上限后若当天还没有创纪录，提示仍可拿创纪录额外宝石；两者都完成则提示明日再来。
export function ballGemInfo(s){
  currentDay(s)
  const gems=s.ballDay.gems,left=Math.max(0,ballGemMax-gems)
  const info=(kind,text,extra={})=>{
    const lines=textLines(text)
    return {kind,gems,left:kind==='streak'?left:0,max:ballGemMax,text,lines,recordAvailable:!s.careDay.record,...extra}
  }
  if(left>0)return info('streak','连击次数达到10次以上可获得一颗随机宝石，你今天还可以获得'+left+'颗')
  if(!s.careDay.record)return info('record','你今日已获得'+ballGemMax+'颗宝石，每次首次破最高连击记录还可额外获得一颗',{recordAvailable:true})
  return info('capped','击球游戏每日获取宝石已上限，继续为明天获取练习吧！',{recordAvailable:false})
}
// 击球过程中每次击飞后调用：只在连击达到 10、20…里程碑且当天随机宝石未满时立即给一颗随机宝石。
// 当日首次创最高连击的额外宝石延迟到本局结束时由 recordBallResult() 结算并弹窗。
export function ballHitRewards(s,count,rng=Math.random,now=Date.now()){
  currentDay(s)
  const value=Math.max(0,Math.floor(Number(count)||0))
  const rewards=[]
  if(!value)return rewards
  if(value%ballGemStreak===0&&s.ballDay.gems<ballGemMax){
    const gem=randomTreasure(rng)
    give(s,gem)
    s.ballDay.gems++
    rewards.push({type:'streak',gem})
  }
  return rewards
}
// 结算一次击球游戏：每天的第一局只刷新今日最高连击基线，不算创纪录、不给额外宝石；
// 当天第二局起，连击超过 10 次且超过今日最高连击才算创纪录，当日首次在本局结束时
// 额外给一颗随机宝石与 10 心情。
export function recordBallResult(s,count,now=Date.now(),rng=Math.random){
  currentDay(s)
  const value=Math.max(0,Math.floor(Number(count)||0))
  const day=s.ballDay
  const firstToday=day.plays<1
  day.plays++
  s.ballPlayed=true
  if(value>s.ballBest){
    s.ballBest=value
    if(!firstToday&&value>ballGemStreak){
      let mood=0,first=false,gem=''
      if(!s.careDay.record){
        s.careDay.record=true;first=true
        gem=randomTreasure(rng)
        give(s,gem)
        mood=restoreMood(s.friends[s.active],10,now)
      }
      return {record:true,best:value,mood,first,gem}
    }
  }
  return {record:false,best:s.ballBest,mood:0,first:false,gem:''}
}
function questionRecord(q){
  if(q.prompt!==undefined)return {prompt:q.prompt}
  return q.c===undefined?{a:q.a,b:q.b,op:q.op}:{a:q.a,b:q.b,op:q.op,c:q.c,op2:q.op2}
}
function recordAnswer(s,q,n,singleTry=false,withXp=true){
  if(!q||q.done||n===q.hint||!Array.isArray(q.options)||!q.options.includes(n)||
    !Array.isArray(q.tried)||q.tried.includes(n))return null
  const miss=n!==q.answer
  if(miss){
    q.tried.push(n)
    if(!singleTry)return false
  }
  q.done=true;s.total++
  const ok=!q.tried.length
  if(ok)s.first++
  s.last=questionRecord(q)
  const record={...s.last,answer:q.answer,ok}
  if(miss)record.miss=true
  else if(withXp)addXp(s,5)
  // 只有一次答对（没有先答错）的题才记入当天不重复与最近答对队列。
  if(ok)markQuestionCorrect(s,q)
  s.recent=[record,...s.recent].slice(0,10)
  return !miss
}
export function answer(s,q,n){
  if(q?.plot!==undefined)return null
  // 答题箱/摘苹果都只有一次作答机会：答错立即结束本题，只能进入下一题。
  const result=recordAnswer(s,q,n,true)
  if(result===null)return null
  if(result!==true){
    // 答题箱答错同样消耗一次每日金币奖励次数（摘苹果独立计算，不受影响）。
    if(!q.apple)spendMathAttempt(s)
    return {miss:true,correct:false,coins:0,bonus:false,rewarded:false}
  }
  return q.apple?appleReward(s):mathReward(s)
}
// 答题箱每日金币次数：当天已消耗次数达到题数上限后不再增加；答错只消耗次数不发金币。
function spendMathAttempt(s){
  const day=currentDay(s)
  if(day.count>=s.limit)return
  if(day.math>=s.limit*mathCoinPerQuestion)return
  day.count++
}
function appleReward(s){
  currentDay(s)
  // 摘苹果每天最多 15 金币。
  const coins=Math.max(0,Math.min(5,appleCoinMax-s.appleDay.coins))
  s.appleDay.coins+=coins
  s.coins+=coins
  return {coins,bonus:false,rewarded:coins>0}
}
function mathReward(s){
  const {limit,left,math}=dailyStatus(s)
  if(!left)return {coins:0,bonus:false,rewarded:false}
  // 每题固定 5 金币，每日上限 5 × 设置的题数。
  const cap=limit*mathCoinPerQuestion
  const coins=Math.max(0,Math.min(mathCoinPerQuestion,cap-math))
  if(!coins)return {coins:0,bonus:false,rewarded:false}
  s.daily.math+=coins
  s.daily.count++
  s.coins+=coins
  // 每答对 5 题奖励 1 团毛线；答错只消耗次数，不影响答对计数。
  const bonus=s.daily.math%(bonusEvery*mathCoinPerQuestion)===0
  if(bonus)give(s,'yarn')
  return {coins,bonus,rewarded:true}
}
function dateString(date){
  return [date.getFullYear(),date.getMonth()+1,date.getDate()].join('-')
}
export function today(){return dateString(new Date(Date.now()))}

