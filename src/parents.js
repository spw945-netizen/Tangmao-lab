import {icon} from './icons.js'
import {groups,difficultyList,rewardLimits} from './game.js'
import {clearCache} from './cache.js'
import './parents.css'

function familyDialog(type,html){
  const dialog=document.createElement('dialog')
  dialog.className='family-dialog family-'+type
  dialog.setAttribute('aria-labelledby','family-'+type+'-title')
  dialog.innerHTML=html
  dialog.addEventListener('keydown',ev=>ev.stopPropagation())
  document.body.append(dialog)
  return dialog
}

function restPage(){
  const dialog=familyDialog('rest',
    '<div class="family-sky" aria-hidden="true">'+icon('moon')+icon('star')+icon('star')+
      '<svg class="family-puppy" viewBox="0 0 220 128" fill="none" stroke-linecap="round" stroke-linejoin="round">'+
        '<ellipse cx="110" cy="109" rx="99" ry="14" fill="#284573" opacity=".32"/>'+
        '<path d="M14 99 Q-1 74 33 74H181Q217 71 207 101Q206 117 182 118H42Q16 118 14 99" fill="#55bbaa" stroke="#286274" stroke-width="4"/>'+
        '<rect x="10" y="70" width="200" height="36" rx="18" fill="#a0f3d7" stroke="#edfff7" stroke-width="3"/>'+
        '<path d="M89 63Q114 23 159 33Q191 37 190 77C188 93 134 102 106 90" fill="#35324a" stroke="#211e33" stroke-width="4"/>'+
        '<path d="M113 42Q140 16 177 34Q211 48 194 83Q182 97 145 92Q149 55 113 42" fill="#ffc454" stroke="#a55833" stroke-width="4"/>'+
        '<path d="M139 32Q165 50 157 91M164 31Q194 53 178 88" stroke="#ffefae" stroke-width="7"/>'+
        '<g fill="#302d43" stroke="#211e33" stroke-width="4">'+
          '<path d="M71 38Q16 14 21 79Q21 97 44 91M108 37Q135 18 150 53Q168 90 138 88L120 81"/>'+
          '<path d="M39 77C39 12 133 9 138 73Q138 99 89 98Q40 98 39 77Z"/>'+
          '<ellipse cx="57" cy="95" rx="17" ry="12"/><ellipse cx="121" cy="95" rx="17" ry="12"/>'+
        '</g><path d="M53 40Q66 26 84 28" stroke="#666077" stroke-width="4"/>'+
        '<path d="M65 53l6-2m33 0 6 2" stroke="#ffc041" stroke-width="9"/>'+
        '<path d="M58 66q7 9 15 0m29 0q7 9 15 0" stroke="#130f22" stroke-width="4"/>'+
        '<path d="M53 76h6m57 0h6" stroke="#ec9778" stroke-width="6"/>'+
        '<ellipse cx="88" cy="83" rx="21" ry="15" fill="#ffe5bc"/>'+
        '<path d="M78 84q6 7 10-2q5 9 10 2" stroke="#4c2840" stroke-width="3"/>'+
        '<ellipse cx="88" cy="77" rx="7" ry="5" fill="#221c29"/>'+
        '<path d="M124 9h11l-10 12h11m17-17h7l-6 8h7" stroke="#fffde3" stroke-width="3.6"/>'+
      '</svg></div>'+
    '<h2 id="family-rest-title" tabindex="-1" autofocus></h2><p></p>'+
    '<button type="button">'+icon('lock')+'家长后台</button>')
  dialog.addEventListener('cancel',ev=>ev.preventDefault())
  return dialog
}

function pinField(id,label){
  return '<label class="family-row" for="family-'+id+'">'+label+
    '<input id="family-'+id+'" type="password" inputmode="numeric" autocomplete="off" minlength="4" maxlength="6" placeholder="4～6 位数字" required></label>'
}

function confirmClear(onYes){
  const dialog=familyDialog('confirm',
    '<h2 id="family-confirm-title" tabindex="-1" autofocus>'+icon('swap')+'清除缓存</h2>'+
    '<p>是否清除缓存？</p>'+
    '<small>清除后本地游戏进度会丢失，且无法恢复；游戏将重新开始。</small>'+
    '<div class="family-confirm-actions">'+
      '<button type="button" data-clear="no">否</button>'+
      '<button type="button" data-clear="yes">是</button>'+
    '</div>')
  let done=false
  function close(){
    if(done)return
    done=true
    dialog.close()
    dialog.remove()
  }
  dialog.querySelector('[data-clear="no"]').onclick=close
  dialog.querySelector('[data-clear="yes"]').onclick=()=>{
    if(done)return
    done=true
    dialog.close()
    dialog.remove()
    onYes()
  }
  dialog.onclick=ev=>{if(ev.target===dialog)close()}
  dialog.addEventListener('cancel',ev=>{ev.preventDefault();close()})
  dialog.showModal()
}

function limitFields(){
  return '<div class="family-limit">'+
    '<label for="family-limit">每日上限 <input type="number" id="family-limit" required inputmode="numeric" min="0" max="120" step="1"> 分钟</label>'+
    '<div class="family-presets" role="group" aria-label="快速选择分钟数">'+
      [0,30,60,90,120].map(n=>'<button type="button" data-minutes="'+n+'">'+(n||'暂停')+'</button>').join('')+
    '</div><small>设为 0 分钟会暂停游戏，每天最多 120 分钟。</small></div>'
}

function time(seconds){
  return Math.floor(seconds/60)+'分'+String(seconds%60).padStart(2,'0')+'秒'
}

function difficultyField(stage,chosen){
  const list=difficultyList(stage)
  const active=chosen??list[0].level
  return '<div class="family-field" data-difficulty-field>'+
    '<label>答题难度</label>'+
    '<div class="family-presets family-difficulty" role="group" aria-label="答题难度">'+
      list.map(d=>'<button type="button" data-difficulty="'+d.level+'" aria-pressed="'+(d.level===active)+'"><b>'+d.label+'</b><small>'+d.detail+'</small></button>').join('')+
    '</div></div>'
}

function learningFields(current){
  return '<div class="family-learn">'+
    '<div class="family-learn-title">'+icon('math')+'<b>数学学习设置</b></div>'+
    '<div class="family-field"><label>学段</label>'+
      '<div class="family-presets family-stages" role="group" aria-label="选择学段">'+
        groups.map(g=>'<button type="button" data-stage="'+g.level+'" aria-pressed="'+(g.level===current.stage)+'"><b>'+g.label+'</b><small>'+g.detail+'</small></button>').join('')+
      '</div></div>'+
    difficultyField(current.stage,current.difficulties?.[current.stage])+
    '<div class="family-field"><label>每日奖励题数<small>当天答对有金币奖励的题目上限（每题 5 金币）</small></label>'+
      '<div class="family-presets" role="group" aria-label="每日奖励题数">'+
        rewardLimits.map(n=>'<button type="button" data-reward="'+n+'" aria-pressed="'+(n===current.reward)+'">'+n+' 题</button>').join('')+
      '</div></div>'+
    '</div>'
}

export function familyPanel(control,learning){
  const rest=restPage()
  const admin=familyDialog('admin',
    '<header><h2 id="family-admin-title" tabindex="-1" autofocus>'+icon('lock')+'家长后台</h2>'+
      '<button type="button" class="family-close" aria-label="关闭">'+icon('close')+'</button></header>'+
    '<div class="family-stats"><span>今天已玩<b></b></span><span>今天还剩<b></b></span>'+
      '<div class="family-track" aria-hidden="true"><i></i></div></div>'+
    '<form novalidate autocomplete="off"></form>'+
    '<small>设置仅保存在本机的当前浏览器中。每天零点重新计时。</small>')
  const stats=admin.querySelector('.family-stats')
  const [used,left]=stats.querySelectorAll('b')
  const meter=stats.querySelector('i')
  const form=admin.querySelector('form')
  const closeButton=admin.querySelector('.family-close')
  let mode,base,verifiedPin='',busy=false,chosenStage='',chosenDifficulties={},chosenReward=0

  function update(state){
    if(state.locked){
      const [title,tip]=!state.storageOk
        ? ['请家长来帮忙','暂时保存不了游玩时间，请家长检查浏览器设置。']
        : !state.limit
          ? ['小岛休息中','家长暂停了游戏。和小狗一起伸个懒腰吧！']
          : ['今天先玩到这里吧','让眼睛休息一下，明天再来小岛玩！']
      const heading=rest.querySelector('h2')
      if(heading.textContent!==title){
        heading.textContent=title
        rest.querySelector('p').textContent=tip
      }
      if(!rest.open){
        // Preserve the parent's form and keep it above a newly opened rest page.
        const focus=admin.open?document.activeElement:null
        if(focus)admin.close()
        rest.showModal()
        if(focus){admin.showModal();focus.focus({preventScroll:true})}
      }
    }else if(rest.open)rest.close()
    if(!admin.open)return
    stats.hidden=!state.storageOk
    if(state.storageOk){
      used.textContent=time(Math.floor(state.usedMs/1000))
      left.textContent=time(Math.ceil(state.remainingMs/1000))
      const fraction=state.limit?state.usedMs/(state.limit*60000):0
      meter.style.width=Math.min(100,fraction*100)+'%'
    }
    if(!busy&&changed(state))reset(state)
  }

  function changed(state){
    return state.storageOk!==base.storageOk||state.hasPin!==base.hasPin||state.limit!==base.limit
  }

  function reset(state){
    verifiedPin=''
    base=state
    render(!state.storageOk?'storage':state.hasPin?'verify':'setup')
  }

  function render(next){
    mode=next
    const setup=mode==='setup',verify=mode==='verify',storage=mode==='storage'
    const hint=storage?'请允许此网站保存本地数据，检查可用空间后重试。':
      verify?'请输入家长密码，查看和调整每日上限。':
      setup?'首次使用，请家长设置密码并记好。':'保存后立即生效，今天已玩的时间会保留。'
    const action=storage?'重试':verify?'进入设置':setup?'设置密码并保存':'保存设置'
    const editable=!!learning&&(setup||mode==='edit')
    if(editable){
      const current=learning.snapshot()
      chosenStage=current.stage
      chosenDifficulties={...current.difficulties}
      chosenReward=current.reward
    }
    form.innerHTML='<p>'+hint+'</p>'+
      (setup||verify?pinField('pin',setup?'设置密码':'家长密码'):'')+
      (setup?pinField('confirm','确认密码'):'')+
      (setup||mode==='edit'?limitFields():'')+
      (editable?learningFields({stage:chosenStage,difficulties:chosenDifficulties,reward:chosenReward}):'')+
      (mode==='edit'?'<div class="family-tools"><button type="button" class="family-change" aria-expanded="false">更改家长密码</button><button type="button" class="family-clear">清除缓存</button></div><div class="family-new"></div>':'')+
      '<div class="family-error" role="alert"></div>'+
      '<button type="submit">'+icon(verify?'lock':'check')+action+'</button>'
    if(editable){
      const bindDifficulty=()=>{
        for(const button of form.querySelectorAll('[data-difficulty]'))button.onclick=()=>{
          chosenDifficulties[chosenStage]=button.dataset.difficulty
          for(const other of form.querySelectorAll('[data-difficulty]'))other.setAttribute('aria-pressed',String(other.dataset.difficulty===chosenDifficulties[chosenStage]))
        }
      }
      for(const button of form.querySelectorAll('[data-stage]'))button.onclick=()=>{
        chosenStage=button.dataset.stage
        for(const other of form.querySelectorAll('[data-stage]'))other.setAttribute('aria-pressed',String(other.dataset.stage===chosenStage))
        const field=form.querySelector('[data-difficulty-field]')
        if(field){
          field.outerHTML=difficultyField(chosenStage,chosenDifficulties[chosenStage])
          bindDifficulty()
        }
      }
      bindDifficulty()
      for(const button of form.querySelectorAll('[data-reward]'))button.onclick=()=>{
        chosenReward=Number(button.dataset.reward)
        for(const other of form.querySelectorAll('[data-reward]'))other.setAttribute('aria-pressed',String(Number(other.dataset.reward)===chosenReward))
      }
    }
    const limit=form.querySelector('#family-limit')
    if(!limit)return
    const presets=form.querySelectorAll('[data-minutes]')
    const highlight=()=>{
      for(const button of presets)button.setAttribute('aria-pressed',String(button.dataset.minutes===limit.value))
    }
    limit.value=base.limit
    limit.oninput=highlight
    limit.onfocus=()=>limit.select()
    for(const button of presets)button.onclick=()=>{limit.value=button.dataset.minutes;highlight()}
    highlight()
    const change=form.querySelector('.family-change')
    if(change)change.onclick=()=>{
      const expand=change.getAttribute('aria-expanded')!=='true'
      change.setAttribute('aria-expanded',String(expand))
      change.textContent=expand?'取消更改密码':'更改家长密码'
      form.querySelector('.family-new').innerHTML=expand?pinField('new-pin','新密码')+pinField('confirm','确认密码'):''
      form.querySelector('.family-error').textContent=''
      if(expand)form.querySelector('#family-new-pin').focus()
    }
    const clear=form.querySelector('.family-clear')
    if(clear)clear.onclick=()=>confirmClear(()=>{
      // 先停掉计时器与监听，避免离开页面前又把旧记录写回本地存储。
      try{control.dispose?.()}catch{}
      clearCache()
      location.replace(location.href.split(/[?#]/)[0])
    })
  }

  function open(){
    if(admin.open)return
    const state=control.snapshot()
    reset(state)
    admin.showModal()
    update(state)
  }

  function close(){
    if(busy||!admin.open)return
    verifiedPin=''
    form.replaceChildren()
    admin.close()
  }

  function error(message,input){
    form.querySelector('.family-error').textContent=message
    if(input){input.focus();input.select()}
  }

  form.onsubmit=async ev=>{
    ev.preventDefault()
    if(busy)return
    const state=control.snapshot()
    if(changed(state)||mode==='storage'){
      update(state)
      if(mode==='storage')error('仍然无法保存，请检查浏览器设置后再试。')
      else error('设置已更新，请重新输入。')
      return
    }
    const verifying=mode==='verify'
    const primary=form.querySelector('#family-pin')
    const confirm=form.querySelector('#family-confirm')
    const next=form.querySelector('#family-new-pin')
    const limit=form.querySelector('#family-limit')
    const pin=primary?.value??verifiedPin
    if(!/^[0-9]{4,6}$/.test(pin))return error('请填写 4～6 位数字密码。',primary)
    if(next&&!/^[0-9]{4,6}$/.test(next.value))return error('新密码需要 4～6 位数字。',next)
    if(confirm&&confirm.value!==(next?.value??pin))return error('两次输入的密码不同，请再试一次。',confirm)
    if(limit&&(!limit.validity.valid||!Number.isInteger(limit.valueAsNumber)))
      return error('请选择 0～120 之间的整数分钟。',limit)
    error('')
    busy=true
    closeButton.disabled=true
    for(const el of form.elements)el.disabled=true
    let result
    try{
      result=verifying?await control.verify(pin):
        await control.configure({pin,limit:limit.valueAsNumber,newPin:next?.value})
    }catch{
      result={ok:false,error:'暂时无法保存，请稍后重试。'}
    }finally{
      busy=false
      closeButton.disabled=false
      for(const el of form.elements)el.disabled=false
    }
    const latest=control.snapshot()
    if(!result.ok){
      if(!primary||changed(latest))reset(latest)
      update(latest)
      return error(result.error,form.querySelector('#family-pin'))
    }
    if(verifying){
      if(changed(latest))return update(latest)
      verifiedPin=pin
      render('edit')
      admin.querySelector('h2').focus()
    }else{
      if(learning)learning.save({stage:chosenStage,difficulties:chosenDifficulties,reward:chosenReward})
      close()
    }
    update(latest)
  }
  admin.addEventListener('cancel',ev=>{ev.preventDefault();close()})
  closeButton.onclick=close
  rest.querySelector('button').onclick=open
  return {open,update}
}
