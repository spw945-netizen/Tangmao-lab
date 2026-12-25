import {hasMusicScene,scoreStep} from './musicScore.js'
let sound = true, music = false, unlocked = false
let context, effectsBus, musicBus, musicTimer
let musicScene='intro',trackBus=null
let narration, stopWaiting
// macOS Chromium's speech service can wedge for the whole browser process if
// cancel() is followed by speak() in the same tick. Keep a short gap between
// interrupting an utterance and starting the next one; a token makes only the
// newest prompt survive when several arrives during that gap.
export const SPEECH_CANCEL_COOLDOWN_MS = 120
export const SPEECH_VOICE_WAIT_MS = 3000
let lastCancelAt = 0
let speechToken = 0, listening = false
let nextStep = 0, step = 0, lastTap = -1

const hidden = () => !!globalThis.document?.hidden
const hz = key => 440 * 2 ** ((key - 69) / 12)

function fade(bus, level, seconds=.023) {
  const t = context.currentTime
  bus.gain.cancelScheduledValues(t)
  bus.gain.setTargetAtTime(level, t, seconds)
}

// Only the outgoing track fades. Voices, sound effects and the incoming
// track all keep their independent gain envelopes during a doorway transition.
function leaveTrack(){
  if(!trackBus)return
  const old=trackBus
  trackBus=null
  fade(old,0,.081)
  setTimeout(()=>old.disconnect(),642)
}

export function setMusicScene(id){
  if(id===musicScene||!hasMusicScene(id))return
  leaveTrack()
  musicScene=id
  step=0
  mix()
}

function mix() {
  if (!context) return
  const enabled = sound && !hidden()
  fade(effectsBus, enabled ? (narration ? .46 : .73) : 0)
  fade(musicBus, enabled && music && !listening ? (narration ? .18 : .52) : 0)
  if (enabled && music) {
    if(!trackBus){
      const initial=musicScene==='intro'&&!musicTimer&&step===0
      trackBus=context.createGain()
      trackBus.connect(musicBus)
      if(!initial){
        trackBus.gain.value=0
        fade(trackBus,1,.107)
      }
      nextStep=context.currentTime+.04
      schedule()
    }
    if(!musicTimer)musicTimer=setInterval(schedule,160)
  } else {
    if(musicTimer)clearInterval(musicTimer)
    musicTimer=null
    leaveTrack()
  }
}

export function unlockAudio() {
  unlocked = true
  if (!sound || hidden()) return
  try {
    if (!context) {
      const Audio = globalThis.AudioContext || globalThis.webkitAudioContext
      if (!Audio) return
      const ctx = new Audio()
      effectsBus = ctx.createGain()
      musicBus = ctx.createGain()
      effectsBus.gain.value = musicBus.gain.value = 0
      effectsBus.connect(ctx.destination)
      musicBus.connect(ctx.destination)
      context = ctx
      mix()
    }
    if (context.state === 'suspended' || context.state === 'interrupted') {
      context.resume()?.catch(() => {})
    }
  } catch { /* Some browsers disable Web Audio until a later tap. */ }
}

export function configureAudio(options = {}) {
  if (typeof options.sound === 'boolean') sound = options.sound
  if (typeof options.music === 'boolean') music = options.music
  if (!sound) hush()
  else if (unlocked) unlockAudio()
  mix()
}

globalThis.document?.addEventListener('visibilitychange', () => {
  if (hidden()) hush()
  else if (unlocked) unlockAudio()
  mix()
})

// Soft attack, quick strike, long decay. Pitch curves drive slides and pet calls.
function note(bus, at, frequency, seconds, volume, wave = 'sine', attack = .009) {
  const osc = context.createOscillator()
  const env = context.createGain()
  osc.type = wave
  if (Array.isArray(frequency)) {
    osc.frequency.setValueAtTime(frequency[0], at)
    for (let i = 1; i < frequency.length; i++) {
      osc.frequency.exponentialRampToValueAtTime(frequency[i], at + i * seconds / (frequency.length - 1))
    }
  } else osc.frequency.setValueAtTime(frequency, at)
  env.gain.setValueAtTime(0, at)
  env.gain.linearRampToValueAtTime(volume, at + attack)
  env.gain.exponentialRampToValueAtTime(volume * .62, at + seconds * .31)
  env.gain.exponentialRampToValueAtTime(.0001, at + seconds)
  osc.connect(env)
  env.connect(bus)
  osc.start(at)
  osc.stop(at + seconds + .01)
}

function pluck(bus, at, key, duration, volume) {
  const pitch = hz(key)
  note(bus, at, pitch, duration, volume)
  note(bus, at, pitch * 2.008, duration * .52, volume * .23)
  note(bus, at, pitch * 3.018, duration * .31, volume * .067)
}

// Inharmonic overtones give each room its own timbre. Partial triples are
// frequency ratio, relative decay length and gain, with a soft sine foundation.
const timbres={
  marimba:[.004,[3.986,.378,.138],[7.921,.163,.029]],
  ukulele:[.006,[2.004,.691,.337],[3.013,.42,.178],[4.008,.261,.056]],
  felt:[.022,[2.001,.751,.161],[3.007,.383,.047]],
  box:[.009,[2.781,.529,.117],[5.37,.251,.022]],
  harp:[.011,[2.002,.806,.204],[3.016,.342,.068]],
  piano:[.013,[2.001,.76,.279],[3.004,.541,.117],[4.009,.263,.052]],
  pizz:[.005,[1.997,.651,.246],[3.012,.317,.121]],
  velvet:[.253,[1.004,.921,.527],[1.998,.956,.112]]
}
function instrument(at,kind,key,seconds,volume,delay){
  const f=hz(key),t=at+delay
  const tone=(freq,len,amp,wave='sine',attack=.008)=>note(trackBus,t,freq,len,amp,wave,attack)
  switch(kind){
    case 'bass':
      tone(f,seconds,volume,'triangle',.031)
      tone(2*f,seconds*.674,volume*.224,'sine',.019)
      return
    case 'wood':
      tone([f*1.217,f*.869],seconds,volume,'triangle',.003)
      return
    case 'bird':
      tone([f*1.481,f*2.176,f*1.988,f*1.854],seconds,volume,'sine',.027)
      return
    case 'robot':
      tone([f*.924,f,f*1.008,f],seconds,volume*.833)
      tone(f*2,seconds*.578,volume*.137,'triangle')
      return
    default:{
      const [attack,...partials]=timbres[kind]
      tone(f,seconds,volume,'sine',attack)
      for(const [ratio,decay,gain] of partials)tone(f*ratio,seconds*decay,volume*gain,'sine',attack)
    }
  }
}

// An original sixteen-bar instrumental. Melody rests leave room for spoken hints.
const chords = [
  [48,55,64,71], [43,55,62,69], [45,52,60,67], [41,53,60,69],
  [38,53,60,65], [43,55,62,67], [48,55,64,69], [43,53,62,67],
  [41,53,60,69], [40,52,60,67], [38,53,60,65], [43,55,62,69],
  [45,52,60,67], [41,53,60,69], [43,55,62,67], [48,55,64,67]
]
const tune = [
  [76,0,79,0,81,79], [74,0,0,0,71,0,74], [72,0,76,0,79,0,76], [69,0,0,0,0,0,72,74],
  [77,0,76,0,74], [71,0,0,74,0,79], [76,0,74,0,72], [],
  [69,0,72,0,76,0,77], [76,0,0,0,72], [69,0,74,0,77,76], [74,0,0,0,71,0,74],
  [76,0,79,0,81,79], [77,0,0,76,0,72], [74,0,71,0,67,0,71], [72]
]
function schedule() {
  if (!trackBus || context.state !== 'running') return
  const now = context.currentTime
  if (nextStep < now) nextStep = now + .025
  while (nextStep < now + .38) {
    if(musicScene!=='intro'){
      const at=nextStep
      nextStep+=scoreStep(musicScene,step++,(...event)=>instrument(at,...event))
      continue
    }
    const bar = Math.floor(step / 8) % chords.length, beat = step % 8
    const chord = chords[bar]
    const at = nextStep + (beat % 2 ? .031 : 0)
    const key = tune[bar][beat]
    if (key) pluck(trackBus, at, key, 1.18, .091)
    if (beat === 0 || beat === 4) {
      note(trackBus, at, hz(beat === 0 ? chord[0] : chord[1] - 12), 1.23, .095, 'triangle', .025)
    }
    if (beat === 2 || beat === 6 || beat === 7) {
      const i = beat === 2 ? 1 : beat === 6 ? 2 : 3
      pluck(trackBus, at, chord[i], .91, .056)
    }
    nextStep += 30 / 82
    step++
  }
}

export function listenForChimes(enabled){
  listening=enabled
  mix()
}
export function windChime(frequency,duration=1){
  if(!sound||!unlocked||hidden()||!Number.isFinite(frequency)||frequency<80||frequency>2400)return
  if(!context||context.state!=='running')unlockAudio()
  if(!context||context.state==='closed')return
  const t=context.currentTime+.004
  const length=Number.isFinite(duration)?Math.min(2,Math.max(.28,duration)):1
  note(effectsBus,t,frequency,length,.176,'sine',.013)
  note(effectsBus,t,frequency*2.008,length*.57,.049,'sine',.008)
  note(effectsBus,t,frequency*3.974,length*.33,.015,'sine',.004)
}

// A short grace period covers the speech engine's cancel cooldown.
export function afterSpeech(fn){
  let timer
  const check=()=>{
    if(narration||stopWaiting)timer=setTimeout(check,80)
    else fn()
  }
  timer=setTimeout(check,SPEECH_CANCEL_COOLDOWN_MS+10)
  return ()=>clearTimeout(timer)
}

export function play(name) {
  if (!sound || hidden() || !unlocked) return
  if (!context || context.state !== 'running') unlockAudio()
  if (!context || context.state === 'closed') return
  const t = context.currentTime + .003
  const chime = (keys, spacing = .085, strength = .155) => keys.forEach((key,i) =>
    pluck(effectsBus,t + spacing * i,key,.58,strength))
  const chirp = (pitch, seconds, volume, delay = 0, wave = 'sine') =>
    note(effectsBus, t + delay, pitch, seconds, volume, wave)
  switch (name) {
    case 'tap':
      if (t-lastTap < .052) return
      lastTap = t
      chirp([590,424],.089,.097)
      break
    case 'seaSong':
      // The mermaid hums a wordless tune, including on devices without a reader.
      for(const [i,k] of [76,79,83,81,79,76].entries()){
        const at=t+i*.31,pitch=hz(k),duration=i===5?1.08:.47
        note(effectsBus,at,[pitch*.987,pitch,pitch*1.003,pitch],duration,.095,'sine',.07)
        note(effectsBus,at,pitch*2,duration,.018,'sine',.08)
      }
      break
    case 'wish':
      chime([69,76,81,83,88],.16,.073)
      for(const [n,k] of [74,78,81,86,90].entries())pluck(effectsBus,t+1.65+n*.19,k,1.7,.089)
      break
    case 'flutter': chime([83,88,90,95],.075,.072);break
    case 'open': chime([64,69,72],.053,.093); break
    case 'buy': chime([76,83,88],.071,.119); break
    case 'correct': chime([72,76,79,84],.101); break
    case 'remind': chime([79,76],.19,.07); break
    case 'retry': chime([67,64,67],.123,.106); break
    case 'collect': chime([79,86],.072,.137); break
    case 'starEarn': chime([79,84,88],.12,.09); break
    case 'owl':
      chirp([330,294,262],.32,.09,0,'sine')
      chirp([294,262,247],.4,.07,.34,'sine')
      break
    case 'love': chime([76,79,81,88],.092,.115); break
    case 'grow':
      for (let i=0; i<3; i++) chirp([315+90*i,533+115*i,611+145*i],.162,.15,.095*i)
      break
    case 'jump': chirp([352,665,810],.221,.15); break
    case 'throw': chirp([773,499,259],.19,.108); break
    case 'bark':
      for (const d of [0,.217]) {
        const f = d ? 323 : 372
        chirp([f,f*1.29,f*.81,f*.64],.172,.174,d,'triangle')
        chirp([f*2.01,f*2.58,f*1.62,f*1.28],.123,.067,d)
      }
      break
    case 'barkRocky':
      for (const d of [0,.19]) {
        const f = d ? 410 : 452
        chirp([f,f*1.32,f*.86,f*.68],.14,.13,d,'triangle')
        chirp([f*2.1,f*2.7],.1,.045,d)
      }
      break
    case 'barkMarshall':
      for (const d of [0,.23,.45]) {
        const f = d<.3 ? 500 : 556
        chirp([f,f*1.35,f*.9,f*.72],.13,.15,d,'triangle')
        chirp([f*2.1,f*2.6],.09,.05,d)
      }
      break
    case 'barkRubble':
      chirp([205,158,120],.21,.19,0,'triangle')
      chirp([410,316,240],.16,.07,0)
      chirp([220,130],.17,.12,.24,'triangle')
      break
    case 'barkSkye':
      for (const d of [0,.16]) {
        const f = d ? 640 : 720
        chirp([f,f*1.34,f*1.02,f*.82],.1,.085,d,'triangle')
        chirp([f*1.9,f*2.3],.075,.035,d)
      }
      break
    case 'barkZuma':
      for (const d of [0,.22]) {
        const f = d ? 275 : 312
        chirp([f*.84,f,f*1.22,f*.79],.2,.16,d,'triangle')
        chirp([f*1.82,f*2.2,f*1.68],.16,.065,d+.015)
      }
      break
    case 'meow':
      chirp([515,698,668,501,401],.487,.151,0,'triangle')
      chirp([1030,1396,1336,1002,802],.487,.041)
      break
    case 'fox':
      for(const d of [0,.127,.272]){
        const f=d<.2?590:495
        chirp([f*.83,f*1.36,f*.91,f*.7],.118,.078,d,'triangle')
        chirp([f*1.78,f*2.65,f*1.38],.096,.026,d)
      }
      break
    case 'parrot':
      chirp([931,1396,1280],.135,.078)
      chirp([1108,1661,1318,1440],.182,.081,.151)
      chirp([987,1220,812],.194,.069,.369)
      break
    case 'penguin':
      for(const d of [0,.208]){
        const f=d?317:381
        chirp([f*.85,f,f*1.17,f*.77],.189,.105,d,'triangle')
        chirp([f*1.75,f*2.12,f*2.25,f*1.56],.153,.049,d+.014)
      }
      break
    case 'pair':
      chirp([491,946],.123,.088)
      chirp([793,1260],.189,.077,.092)
      break
    case 'dig':
      chirp([210,95],.119,.104,0,'triangle')
      chirp([389,240],.077,.055,.054)
      break
    case 'bubble':
      chirp([382,917],.122,.108)
      chirp([623,1059],.164,.084,.09)
      break
    case 'duck':
      for (const d of [0,.156]) {
        chirp([380,515,350],.139,.128,d,'triangle')
        chirp([989,1218,927],.107,.049,d,'triangle')
      }
      break
    case 'fold':
      chirp([760,1380],.088,.082,0,'triangle')
      chirp([320,1100],.112,.066,.055,'triangle')
      chirp([1560,1940],.061,.033,.09)
      break
    case 'paperLift':
      chirp([420,920],.105,.06,0,'triangle')
      chirp([1040,1420],.072,.032,.045)
      break
    case 'paperPop':
      chirp([720,1180],.09,.07)
      chirp([1320,1760],.068,.038,.05)
      break
    case 'balloonUp':
      chime([72,76,79,84,88],.075,.105)
      chirp([620,930,1240],.16,.07,.03,'triangle')
      break
    case 'brawlOpen':
      chime([67,71,74],.07,.115)
      chirp([440,660],.11,.07,.04,'triangle')
      break
    case 'brawlMeet':
      chirp([660,990,880],.12,.095,0,'triangle')
      chirp([990,1320],.09,.05,.09)
      break
    case 'brawlHit':
      chirp([300,120],.12,.14,0,'triangle')
      chirp([600,260],.07,.06,.01)
      break
    case 'brawlMiss':
      chirp([520,360,300],.16,.085)
      break
    case 'brawlGuard':
      chime([64,67],.06,.1)
      chirp([392,523],.13,.06,.03,'triangle')
      break
    case 'brawlWin':
      chime([72,76,79,84,88],.085,.13)
      chirp([660,880,1100],.18,.06,.1,'triangle')
      break
    case 'brawlLose':
      chime([67,64,60],.11,.095)
      chirp([420,330],.16,.05,.05)
      break
    case 'brawlCounter':
      chirp([880,1320,1760],.09,.07,0,'triangle')
      chirp([1760,1180],.07,.04,.07)
      break
    case 'brawlTick':
      chirp([620,520],.05,.045,0,'square')
      break
  }
}

export function playingAudio(){return context?.state==='running'}

// Questions already contain Mandarin number words, including the full equation.
export function lines(text){
  if(Array.isArray(text))return text.flatMap(lines)
  return typeof text==='string'&&text.trim()?[text.trim()]:[]
}

function localVoice(synth,phrase){
  if(/^[a-z]+(?:[ -][a-z]+)*$/i.test(phrase)){
    const english=synth.getVoices().find(v=>v.localService===true&&/^en([-_]|$)/i.test(v.lang))
    return english
  }
  const voices=synth.getVoices().filter(v=>
    v.localService===true&&/^(zh|cmn)([-_]|$)/i.test(v.lang))
  return voices.find(v=>/^(zh|cmn)[-_](cn|hans)([-_]|$)/i.test(v.lang))||voices[0]
}

export function hush(){
  stopWaiting?.()
  speechToken++
  if(!narration)return
  const old=narration
  narration=null
  clearTimeout(old.timer)
  lastCancelAt=Date.now()
  try{old.synth.cancel()}catch{}
  mix()
}

export async function say(text){
  if(!sound||hidden())return
  const phrase=lines(text).join(' ')
  if(!phrase)return
  if(!context||context.state!=='running')unlockAudio()
  if(phrase==='海之歌'){play('seaSong');return}
  hush()
  const token=speechToken
  // If hush() cancelled in this tick — here or in show() — give the macOS
  // speech service a breath before speak(). Any newer say()/hush() bumps the
  // token and makes this deferred call a no-op.
  const sinceCancel=lastCancelAt?Date.now()-lastCancelAt:Infinity
  if(sinceCancel<SPEECH_CANCEL_COOLDOWN_MS){
    await new Promise(resolve=>setTimeout(resolve,SPEECH_CANCEL_COOLDOWN_MS-sinceCancel))
    if(token!==speechToken||!sound||hidden())return
  }

  // Never let the platform choose its default voice: it may be a network service.
  // Some browsers publish the voice list asynchronously after the first tap.
  try{
    const synth=globalThis.speechSynthesis,Utterance=globalThis.SpeechSynthesisUtterance
    if(!synth?.getVoices||!Utterance)return
    function attempt(){
      if(token!==speechToken||!sound||hidden())return false
      const voice=localVoice(synth,phrase)
      if(!voice)return false
      stopWaiting?.()
      const utterance=new Utterance(phrase)
      utterance.voice=voice
      if(utterance.voice!==voice)return false
      utterance.lang=voice.lang
      utterance.rate=.91
      utterance.volume=.94
      const current={synth,utterance}
      utterance.onend=utterance.onerror=()=>{
        if(narration!==current)return
        clearTimeout(current.timer)
        narration=null
        mix()
      }
      narration=current
      mix()
      // Recover the music even if a suspended speech engine never sends onend.
      current.timer=setTimeout(()=>{
        if(narration===current)hush()
      },Math.max(9000,phrase.length*700))
      // Clear an externally paused global queue (we never call pause()
      // ourselves — on macOS Chromium that is the other process-wide wedge).
      try{ if(synth.paused&&typeof synth.resume==='function')synth.resume() }catch{}
      synth.speak(utterance)
      return true
    }
    if(attempt()||!synth.addEventListener)return
    const ready=()=>{
      if(stopWaiting!==cancel||token!==speechToken||!sound||hidden())return
      try{attempt()}catch{hush()}
    }
    const cancel=()=>{
      if(stopWaiting!==cancel)return
      stopWaiting=null
      clearTimeout(timeout)
      synth.removeEventListener('voiceschanged',ready)
    }
    const timeout=setTimeout(cancel,SPEECH_VOICE_WAIT_MS)
    stopWaiting=cancel
    synth.addEventListener('voiceschanged',ready)
  }catch{hush()}
}
