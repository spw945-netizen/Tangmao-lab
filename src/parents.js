import {icon} from './icons.js'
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
    '<div class="family-rest-actions">'+
      '<button type="button" data-family="exchange" hidden>'+icon('star')+'用星光兑换时间</button>'+
      '<button type="button" data-family="admin">'+icon('lock')+'家长后台</button>'+
    '</div>')
  dialog.addEventListener('cancel',ev=>ev.preventDefault())
  return dialog
}

function pinField(id,label){
  return '<label class="family-row" for="family-'+id+'">'+label+
    '<input id="family-'+id+'" type="password" inputmode="numeric" autocomplete="off" minlength="4" maxlength="6" placeholder="4～6 位数字" required></label>'
}

function hhmm(minutes){
  return String(Math.floor(minutes/60)).padStart(2,'0')+':'+String(minutes%60).padStart(2,'0')
}

function limitFields(state={}){
  const unlimited=state.cutoff==null
  return '<div class="family-limit">'+
    '<label for="family-limit">每日上限 <input type="number" id="family-limit" required inputmode="numeric" min="0" max="120" step="1"> 分钟</label>'+
    '<div class="family-presets" role="group" aria-label="快速选择分钟数">'+
      [0,30,60,90,120].map(n=>'<button type="button" data-minutes="'+n+'">'+(n||'暂停')+'</button>').join('')+
    '</div><small>设为 0 分钟会暂停游戏。每日基础时长最多 120 分钟。</small>'+
    '<div class="family-cutoff">'+
      '<div class="family-cutoff-title"><label for="family-cutoff">每日游玩截止时间</label>'+
        '<label class="family-cutoff-unlimited"><input type="checkbox" id="family-cutoff-unlimited"'+(unlimited?' checked':'')+'> 不限制</label></div>'+
      '<label class="family-cutoff-time"><input type="time" id="family-cutoff" step="60" value="'+hhmm(state.cutoff??1200)+'" aria-label="每日游玩截止时间"> 到点休息</label>'+
      '<small>到点后不能游玩或加时。选择“不限制”时，每天零点重新计时。</small>'+
    '</div>'+
    '<div class="family-bonus">'+
      '<label for="family-star-bonus"><input type="checkbox" id="family-star-bonus" aria-describedby="family-bonus-help"'+(state.allowStarBonus===true?' checked':'')+'> 允许用星光加时</label>'+
      '<small id="family-bonus-help">开启后每天可兑换一次，额外增加 5、10 或 15 分钟，不超过截止时间。关闭后仍可积攒星光，今天已兑换的时间保留。</small>'+
    '</div></div>'
}

function time(seconds){
  return Math.floor(seconds/60)+'分'+String(seconds%60).padStart(2,'0')+'秒'
}

// 家长后台编辑态的倒计时暂停：
// - 正确输入家长 PIN 进入编辑态后 hold('family')；关闭家长后台、退出编辑态（reset 回 PIN / 首次设置页）时 release('family')。
// - hold 不改变 started / 其它 hold（task 等），也不改变 changed() 看的设置字段，所以不会触发 update/reset 递归或重置表单。
// - 对没有 hold/release 的 control stub 保持兼容（旧测试或降级环境）。
export function createFamilyTimerHold(control){
  let holding=false
  const canHold=typeof control?.hold==='function'
  const canRelease=typeof control?.release==='function'
  return {
    get holding(){return holding},
    pause(){
      if(holding||!canHold)return false
      try{
        control.hold('family')
        holding=true
        return true
      }catch{
        holding=false
        return false
      }
    },
    resume(){
      if(!holding)return false
      holding=false
      if(canRelease){
        try{control.release('family')}catch{}
      }
      return true
    }
  }
}

export function familyPanel(control,{onStarSettings,onStarExchange,onDebug,isDebug}={}){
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
  let mode,base,verifiedPin='',busy=false
  const timerHold=createFamilyTimerHold(control)

  function update(state){
    if(state.locked){
      const reason=!state.storageOk?'storage':state.lockedReason||(!state.limit?'parent_paused':'exhausted')
      const [title,tip]=reason==='storage'
        ? ['请家长来帮忙','暂时保存不了游玩时间，请家长检查浏览器设置。']
        : reason==='parent_paused'
          ? ['小岛休息中','家长暂停了游戏。和小狗一起伸个懒腰吧！']
          : reason==='cutoff'
            ? ['今天到休息时间啦','到每日截止时间啦，明天再来小岛玩吧！']
            : ['今天的游玩时间用完啦',state.canRedeem?'让眼睛休息一下，或者用星光兑换今天的游玩时间。':'让眼睛休息一下，明天再来小岛玩！']
      const heading=rest.querySelector('h2')
      heading.textContent=title
      rest.querySelector('p').textContent=tip
      rest.querySelector('[data-family="exchange"]').hidden=!(reason==='exhausted'&&state.canRedeem)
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
      // 调试模式下 remainingMs 是 Infinity，time() 会算出 NaN。
      left.textContent=state.unlimited?'不限':time(Math.ceil(state.remainingMs/1000))
      const total=state.effectiveLimitMs??state.limit*60000
      const fraction=total?state.usedMs/total:0
      meter.style.width=Math.min(100,fraction*100)+'%'
    }
    if(!busy&&changed(state))reset(state)
  }

  function changed(state){
    return state.storageOk!==base.storageOk||state.hasPin!==base.hasPin||state.limit!==base.limit||
      state.cutoff!==base.cutoff||state.allowStarBonus!==base.allowStarBonus
  }

  function reset(state){
    verifiedPin=''
    // 先把 base 指向新状态：resume() 触发的 onChange → update 会对比 base，不会再次 reset 形成递归。
    base=state
    timerHold.resume()
    render(!state.storageOk?'storage':state.hasPin?'verify':'setup')
  }

  function render(next){
    mode=next
    const setup=mode==='setup',verify=mode==='verify',storage=mode==='storage'
    const hint=storage?'请允许此网站保存本地数据，检查可用空间后重试。':
      verify?'请输入家长密码，查看和调整每日上限。':
      setup?'首次使用，请家长设置密码、每日时长和截止时间，并记好密码。':'保存后立即生效，今天已玩的时间会保留。'
    const action=storage?'重试':verify?'进入设置':setup?'设置密码并保存':'保存设置'
    form.innerHTML='<p>'+hint+'</p>'+
      (setup||verify?pinField('pin',setup?'设置密码':'家长密码'):'')+
      (setup?pinField('confirm','确认密码'):'')+
      (setup||mode==='edit'?limitFields(base):'')+
      (mode==='edit'?'<button type="button" class="family-change" aria-expanded="false">更改家长密码</button><div class="family-new"></div>':'')+
      (mode==='edit'&&typeof onStarSettings==='function'?'<button type="button" class="family-star-settings" aria-haspopup="dialog">'+icon('bank')+'星光时间银行设置</button>':'')+
      (mode==='edit'&&typeof onDebug==='function'?'<div class="family-debug"><label for="family-debug"><input type="checkbox" id="family-debug"'+(isDebug?.()?' checked':'')+'> 调试模式</label>'+
        '<small>开启后用一份独立的沙箱存档试玩：直接满级、10000 金币、不限游玩时长。真实存档原封不动地存在另一个键里，关掉后进度和今天的剩余时间都会回来。</small></div>':'')+
      '<div class="family-error" role="alert"></div>'+
      '<button type="submit">'+icon(verify?'lock':'check')+action+'</button>'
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
    const cutoff=form.querySelector('#family-cutoff')
    const unlimited=form.querySelector('#family-cutoff-unlimited')
    if(cutoff&&unlimited){
      cutoff.value=hhmm(base.cutoff??1200)
      unlimited.checked=base.cutoff==null
      const syncCutoff=()=>{cutoff.disabled=unlimited.checked}
      unlimited.onchange=syncCutoff
      syncCutoff()
    }
    const change=form.querySelector('.family-change')
    if(change)change.onclick=()=>{
      const expand=change.getAttribute('aria-expanded')!=='true'
      change.setAttribute('aria-expanded',String(expand))
      change.textContent=expand?'取消更改密码':'更改家长密码'
      form.querySelector('.family-new').innerHTML=expand?pinField('new-pin','新密码')+pinField('confirm','确认密码'):''
      form.querySelector('.family-error').textContent=''
      if(expand)form.querySelector('#family-new-pin').focus()
    }
    const starSettings=form.querySelector('.family-star-settings')
    if(starSettings)starSettings.onclick=()=>{if(!busy)onStarSettings()}
    const debug=form.querySelector('#family-debug')
    if(debug)debug.onchange=()=>{
      if(busy){debug.checked=!debug.checked;return}
      const result=onDebug(debug.checked)
      if(result&&result.ok===false){
        debug.checked=!debug.checked
        return error(result.error||'暂时无法切换调试模式。',debug)
      }
      error(debug.checked?'调试模式已开启：满级、10000 金币、不限时长。':'调试模式已关闭，真实存档和今天的剩余时间都回来了。')
    }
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
    // 先关家长后台再恢复计时：若剩余为 0，release 触发的 update 会按既有规则打开休息页。
    timerHold.resume()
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
    const cutoffInput=form.querySelector('#family-cutoff')
    const cutoffUnlimited=form.querySelector('#family-cutoff-unlimited')
    const allowStarBonus=form.querySelector('#family-star-bonus')?.checked
    const pin=primary?.value??verifiedPin
    if(!/^[0-9]{4,6}$/.test(pin))return error('请填写 4～6 位数字密码。',primary)
    if(next&&!/^[0-9]{4,6}$/.test(next.value))return error('新密码需要 4～6 位数字。',next)
    if(confirm&&confirm.value!==(next?.value??pin))return error('两次输入的密码不同，请再试一次。',confirm)
    if(limit&&(!limit.validity.valid||!Number.isInteger(limit.valueAsNumber)))
      return error('请选择 0～120 之间的整数分钟。',limit)
    let cutoff
    if(limit){
      if(cutoffUnlimited.checked)cutoff=null
      else{
        const m=/^([01]\d|2[0-3]):([0-5]\d)$/.exec(cutoffInput.value)
        if(!m)return error('请选择有效的截止时间，或勾选“不限制”。',cutoffInput)
        cutoff=Number(m[1])*60+Number(m[2])
      }
    }
    error('')
    busy=true
    closeButton.disabled=true
    for(const el of form.elements)el.disabled=true
    let result
    try{
      result=verifying?await control.verify(pin):
        await control.configure({pin,limit:limit.valueAsNumber,newPin:next?.value,cutoff,allowStarBonus})
    }catch{
      result={ok:false,error:'暂时无法保存，请稍后重试。'}
    }finally{
      busy=false
      closeButton.disabled=false
      for(const el of form.elements)el.disabled=false
      if(cutoffInput)cutoffInput.disabled=!!cutoffUnlimited?.checked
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
      // 只有通过家长 PIN 进入编辑态才暂停倒计时；PIN 验证页 / 首次设置页不暂停。
      timerHold.pause()
      admin.querySelector('h2').focus()
    }else close()
    update(latest)
  }
  admin.addEventListener('cancel',ev=>{ev.preventDefault();close()})
  closeButton.onclick=close
  rest.querySelector('[data-family="admin"]').onclick=open
  rest.querySelector('[data-family="exchange"]').onclick=()=>onStarExchange?.()
  return {open,update}
}
