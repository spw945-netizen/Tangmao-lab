// Test-only GM panel. It has no public entry button: the parent panel offers a
// "GM 测试工具" button which asks for this passcode first. Change the passcode
// before a public release.
import {xpThresholds, xpLimit, playerRank, today} from './game.js'
import {gmAdjustStars} from './starBank.js'
import './gm.css'

export const GM_PASSCODE = 'whosyourdaddy'
const MAX_LEVEL = xpThresholds.length
const MAX_COINS = 9999999

function integer(raw, min, max) {
  const value = Number(raw)
  return Number.isInteger(value) && value >= min && value <= max ? value : null
}

export function installGm({get, commit, family, clearPlaytime}) {
  if (typeof document === 'undefined') return null
  const state = get

  const dialog = document.createElement('dialog')
  dialog.className = 'gm-dialog'
  dialog.setAttribute('aria-labelledby', 'gm-title')
  dialog.innerHTML =
    '<header><h2 id="gm-title" tabindex="-1">GM 测试工具</h2>' +
      '<button type="button" class="gm-close" aria-label="关闭 GM 工具">✕</button></header>' +
    '<p class="gm-note">仅用于本地测试，修改会立即写入当前存档。</p>' +
    '<section class="gm-section"><h3>等级</h3>' +
      '<div class="gm-now">当前：<b data-gm="level"></b></div>' +
      '<label>设定等级（1–' + MAX_LEVEL + '）' +
        '<input data-gm="level-input" type="number" min="1" max="' + MAX_LEVEL + '" step="1" inputmode="numeric"></label>' +
      '<div class="gm-row">' +
        '<button type="button" data-gm="level-down">−1 级</button>' +
        '<button type="button" data-gm="level-up">+1 级</button>' +
        '<button type="button" data-gm="level-set" class="gm-primary">设为该等级</button>' +
      '</div></section>' +
    '<section class="gm-section"><h3>金币</h3>' +
      '<div class="gm-now">当前：<b data-gm="coins"></b></div>' +
      '<label>设定金币（0–9,999,999）' +
        '<input data-gm="coin-input" type="number" min="0" max="' + MAX_COINS + '" step="1" inputmode="numeric"></label>' +
      '<div class="gm-row">' +
        '<button type="button" data-gm="coin-clear">清零</button>' +
        '<button type="button" data-gm="coin-plus100">+100</button>' +
        '<button type="button" data-gm="coin-plus1000">+1000</button>' +
        '<button type="button" data-gm="coin-set" class="gm-primary">设为该数值</button>' +
      '</div></section>' +
    '<section class="gm-section"><h3>星光</h3>' +
      '<div class="gm-now">当前：<b data-gm="stars"></b></div>' +
      '<label>调整星光（正数增加，负数减少）' +
        '<input data-gm="star-input" type="number" min="-999999" max="999999" step="1" inputmode="numeric" value="5"></label>' +
      '<div class="gm-row">' +
        '<button type="button" data-gm="star-minus5">−5</button>' +
        '<button type="button" data-gm="star-plus5">+5</button>' +
        '<button type="button" data-gm="star-plus10">+10</button>' +
        '<button type="button" data-gm="star-set" class="gm-primary">按输入调整</button>' +
      '</div>' +
      '<p class="gm-note">每次调整都会写入星光流水，余额不会低于 0。</p></section>' +
    '<section class="gm-section"><h3>测试快捷</h3>' +
      '<div class="gm-row">' +
        '<button type="button" data-gm="invite">邀请函状态</button>' +
        '<button type="button" data-gm="ship">海盗船状态</button>' +
        '<button type="button" data-gm="reef">解锁海底 3 谜题</button>' +
      '</div></section>' +
    '<section class="gm-section"><h3>重置每日次数</h3>' +
      '<div class="gm-now">今日：<b data-gm="daily"></b></div>' +
      '<div class="gm-row">' +
        '<button type="button" data-gm="daily-math">答题奖励</button>' +
        '<button type="button" data-gm="daily-crop">菜园答题</button>' +
        '<button type="button" data-gm="daily-fishing">钓鱼次数</button>' +
        '<button type="button" data-gm="daily-mushroom">采蘑菇次数</button>' +
        '<button type="button" data-gm="daily-harvest">苹果/木头采集</button>' +
        '<button type="button" data-gm="daily-xp">每日经验</button>' +
        '<button type="button" data-gm="daily-games">登录/小游戏/免费提示</button>' +
        '<button type="button" data-gm="daily-all" class="gm-primary">全部每日重置</button>' +
      '</div></section>' +
    '<section class="gm-section"><h3>游玩时间</h3>' +
      '<div class="gm-now">今日：<b data-gm="playtime"></b></div>' +
      '<div class="gm-row">' +
        '<button type="button" data-gm="clear-playtime" class="gm-warn">清除今日已游玩时间</button>' +
      '</div>' +
      '<p class="gm-note">只清空今日已玩时长；保留家长上限、今日星光加时、已兑换记录、截止与暂停规则。</p></section>' +
    '<section class="gm-section"><h3>家长设置</h3>' +
      '<div class="gm-now">当前：<b data-gm="family"></b></div>' +
      '<div class="gm-row">' +
        '<button type="button" data-gm="family-reset" class="gm-warn">重置家长密码</button>' +
      '</div></section>' +
    '<p class="gm-status" role="status" aria-live="polite"></p>'
  document.body.append(dialog)

  const gate = document.createElement('dialog')
  gate.className = 'gm-dialog gm-gate'
  gate.setAttribute('aria-labelledby', 'gm-gate-title')
  gate.innerHTML =
    '<form class="gm-gate-form" novalidate>' +
      '<h2 id="gm-gate-title">GM 验证</h2>' +
      '<p class="gm-note">请输入 GM 口令后进入测试工具。</p>' +
      '<label>GM 口令' +
        '<input data-gm="passcode" type="password" autocomplete="off" maxlength="64" required></label>' +
      '<p class="gm-gate-error" role="alert"></p>' +
      '<div class="gm-row">' +
        '<button type="button" data-gm="gate-cancel">取消</button>' +
        '<button type="submit" class="gm-primary">进入 GM</button>' +
      '</div>' +
    '</form>'
  document.body.append(gate)

  let unlocked = false
  const gateForm = gate.querySelector('form')
  const passInput = gate.querySelector('[data-gm="passcode"]')
  const gateError = gate.querySelector('.gm-gate-error')

  const find = name => dialog.querySelector('[data-gm="' + name + '"]')
  const levelInput = find('level-input')
  const coinInput = find('coin-input')
  const starInput = find('star-input')
  const status = dialog.querySelector('.gm-status')
  const closeButton = dialog.querySelector('.gm-close')

  function report(text) {
    status.textContent = text
  }

  function refresh() {
    const s = state()
    if (!s) return
    const rank = playerRank(s)
    find('level').textContent = rank.level + ' 级 · 经验 ' + s.xp + ' / ' + xpThresholds.at(-1) +
      ' · 今日经验 ' + s.xpDay.count + ' / ' + xpLimit
    find('coins').textContent = s.coins.toLocaleString('zh-CN') + ' 金币'
    find('stars').textContent = (s.starBank?.balance ?? 0).toLocaleString('zh-CN') + ' 星光'
    if (document.activeElement !== levelInput) levelInput.value = String(rank.level)
    if (document.activeElement !== coinInput) coinInput.value = String(s.coins)
    find('invite').textContent = '邀请函：' + (s.mushroom.invitation ? '已拥有' : '未拥有')
    find('ship').textContent = '海盗船：' + (s.ownsShip ? '已拥有' : '未拥有')
    find('daily').textContent = '答题奖励 ' + s.daily.count + '/' + s.limit +
      ' · 菜园 ' + s.cropDay.count + ' · 钓鱼 ' + s.fishingDay.count +
      ' · 采蘑菇 ' + s.mushroomDay.count + ' · 经验 ' + s.xpDay.count +
      ' · 苹果/木头 ' + s.harvestToday.apple + '/' + s.harvestToday.wood
    const fam = family?.state?.()
    if (fam) {
      find('playtime').textContent = (fam.storageOk ? '' : '暂时无法读取 · ') +
        '已玩 ' + Math.floor(fam.usedMs / 60000) + ' 分钟 · 可用 ' +
        Math.ceil((fam.budgetRemainingMs ?? fam.remainingMs) / 60000) + ' 分钟'
      find('clear-playtime').disabled = !fam.storageOk || typeof clearPlaytime !== 'function'
      find('family').textContent = fam.storageOk
        ? (fam.hasPin ? '密码已设置' : '未设置密码') + ' · 每日上限 ' + fam.limit + ' 分钟' +
          (fam.cutoff === null || fam.cutoff === undefined
            ? ' · 不限制截止'
            : ' · 截止 ' + String(Math.floor(fam.cutoff / 60)).padStart(2, '0') + ':' + String(fam.cutoff % 60).padStart(2, '0'))
        : '家长数据暂时无法读取'
      find('family-reset').disabled = !fam.storageOk
    }
  }

  function setLevel(raw) {
    const s = state()
    const level = integer(raw, 1, MAX_LEVEL)
    if (!s || level === null) {
      report('请输入 1–' + MAX_LEVEL + ' 的整数等级')
      return false
    }
    s.xp = xpThresholds[level - 1]
    // validate() requires xpDay.count <= min(xpLimit, xp); keep that invariant
    // when the test tool lowers the level.
    s.xpDay.count = Math.min(s.xpDay.count, Math.min(xpLimit, s.xp))
    commit()
    refresh()
    report('等级已设为 ' + level + ' 级（经验 ' + s.xp + '）')
    return true
  }

  function setCoins(raw) {
    const s = state()
    const coins = integer(raw, 0, MAX_COINS)
    if (!s || coins === null) {
      report('请输入 0–9,999,999 的整数金币')
      return false
    }
    s.coins = coins
    commit()
    refresh()
    report('金币已设为 ' + coins)
    return true
  }

  function addCoins(amount) {
    const s = state()
    if (!s) return false
    const next = Math.max(0, Math.min(MAX_COINS, s.coins + amount))
    s.coins = next
    commit()
    refresh()
    report('金币已设为 ' + next)
    return true
  }

  function adjustStars(raw) {
    const s = state()
    const amount = integer(raw, -999999, 999999)
    if (!s || amount === null || amount === 0) {
      report('请输入 −999,999 到 999,999 之间的非零整数星光')
      return false
    }
    const result = gmAdjustStars(s.starBank, amount, {date: today(), now: Date.now(), note: 'GM 调整'})
    if (!result?.ok) {
      report(result?.error || '星光调整失败，请稍后再试')
      refresh()
      return false
    }
    commit()
    refresh()
    report('星光 ' + (amount > 0 ? '+' : '') + amount + '，当前余额 ' + result.balance + ' 星光')
    return true
  }

  function toggleInvite() {
    const s = state()
    if (!s) return
    s.mushroom.invitation = !s.mushroom.invitation
    commit()
    refresh()
    report('邀请函：' + (s.mushroom.invitation ? '已拥有' : '未拥有'))
  }

  function toggleShip() {
    const s = state()
    if (!s) return
    s.ownsShip = !s.ownsShip
    commit()
    refresh()
    report('海盗船：' + (s.ownsShip ? '已拥有' : '未拥有'))
  }

  function unlockReef() {
    const s = state()
    if (!s) return
    s.reefStars = 7
    commit()
    refresh()
    report('海底 3 个谜题已标记为通过')
  }

  const freshDaily = day => ({date: day, count: 0, login: 0, math: 0, games: 0, freeHint: true})
  const DAILY_ACTIONS = {
    math: '每日答题奖励次数已重置（可重新领取答题金币）',
    crop: '菜园答题次数已重置',
    fishing: '钓鱼次数已重置',
    mushroom: '采蘑菇次数已重置',
    harvest: '苹果/木头采集次数已重置',
    xp: '每日经验额度已重置',
    games: '每日登录/小游戏/免费提示已重置',
    all: '今日全部每日次数已重置（登录/答题/小游戏/经验/菜园/钓鱼/采蘑菇/采集/祈福/信箱）'
  }

  // Keep validate()'s invariants: only lower daily counters, refresh dates to
  // today, and use a whole fresh daily row when that day has already rolled over.
  function resetDaily(part) {
    const s = state()
    if (!s || !Object.hasOwn(DAILY_ACTIONS, part)) return false
    const day = today()
    if (part === 'all') {
      s.daily = freshDaily(day)
      s.cropDay = {date: day, count: 0}
      s.fishingDay = {date: day, count: 0}
      s.mushroomDay = {date: day, count: 0}
      s.harvestToday = {date: day, apple: 0, wood: 0}
      s.xpDay = {date: day, count: 0}
      s.blessing = {date: '', surprise: ''}
      s.taken = []
      s.today = ''
    } else {
      if (part === 'math' || part === 'games') {
        if (s.daily.date !== day) s.daily = freshDaily(day)
        if (part === 'math') { s.daily.count = 0; s.daily.math = 0 }
        else { s.daily.login = 0; s.daily.games = 0; s.daily.freeHint = true }
      } else if (part === 'crop') s.cropDay = {date: day, count: 0}
      else if (part === 'fishing') s.fishingDay = {date: day, count: 0}
      else if (part === 'mushroom') s.mushroomDay = {date: day, count: 0}
      else if (part === 'harvest') s.harvestToday = {date: day, apple: 0, wood: 0}
      else if (part === 'xp') s.xpDay = {date: day, count: 0}
    }
    commit()
    refresh()
    report(DAILY_ACTIONS[part])
    return true
  }

  function resetParentPin() {
    const result = family?.reset?.()
    if (!result) { report('当前环境不支持重置家长密码'); return }
    if (!result.ok) { report(result.error || '重置失败，请稍后再试'); refresh(); return }
    refresh()
    report('家长密码已重置；每日上限恢复为 120 分钟。下次进入家长后台会要求重新设置密码。')
  }

  function clearTodayPlaytime() {
    if (typeof clearPlaytime !== 'function') {
      report('当前环境不支持清除游玩时间')
      return false
    }
    const result = clearPlaytime()
    if (!result?.ok) {
      report(result?.error || '清除今日已游玩时间失败，请稍后再试')
      refresh()
      return false
    }
    const state = result.state || family?.state?.()
    const cleared = result.clearedMs ?? 0
    const seconds = Math.max(0, Math.floor(cleared / 1000))
    const rest = state?.storageOk
      ? '；剩余可用 ' +
        Math.ceil((state.budgetRemainingMs ?? state.remainingMs) / 60000) + ' 分钟'
      : ''
    refresh()
    report('已清除今日已游玩时间（原已玩 ' + Math.floor(seconds / 60) + ' 分 ' +
      (seconds % 60) + ' 秒）' + rest)
    return true
  }

  // Called by the parent panel (after the GM passcode gate) or by a parent
  // who forgot the family PIN. It never opens the GM panel directly.
  function requestAccess() {
    if (dialog.open || gate.open) return
    passInput.value = ''
    gateError.textContent = ''
    gate.showModal()
    passInput.focus()
  }

  function open() {
    if (!unlocked) return false
    refresh()
    report('')
    if (!dialog.open) dialog.showModal()
    levelInput.focus({preventScroll: true})
    return true
  }

  function close() {
    if (dialog.open) dialog.close()
  }

  gateForm.addEventListener('submit', ev => {
    ev.preventDefault()
    if (passInput.value !== GM_PASSCODE) {
      gateError.textContent = '口令不正确，请重试'
      passInput.select()
      return
    }
    passInput.value = ''
    unlocked = true
    gate.close()
    open()
  })
  gate.querySelector('[data-gm="gate-cancel"]').addEventListener('click', () => gate.close())
  gate.addEventListener('close', () => { passInput.value = ''; gateError.textContent = '' })

  closeButton.addEventListener('click', close)
  dialog.addEventListener('cancel', ev => { ev.preventDefault(); close() })
  dialog.addEventListener('close', () => { unlocked = false; report('') })

  find('level-set').addEventListener('click', () => setLevel(levelInput.value))
  find('level-up').addEventListener('click', () => setLevel(Math.min(MAX_LEVEL, playerRank(state()).level + 1)))
  find('level-down').addEventListener('click', () => setLevel(Math.max(1, playerRank(state()).level - 1)))
  find('coin-set').addEventListener('click', () => setCoins(coinInput.value))
  find('coin-clear').addEventListener('click', () => setCoins(0))
  find('coin-plus100').addEventListener('click', () => addCoins(100))
  find('coin-plus1000').addEventListener('click', () => addCoins(1000))
  find('star-minus5').addEventListener('click', () => adjustStars(-5))
  find('star-plus5').addEventListener('click', () => adjustStars(5))
  find('star-plus10').addEventListener('click', () => adjustStars(10))
  find('star-set').addEventListener('click', () => adjustStars(starInput.value))
  find('invite').addEventListener('click', toggleInvite)
  find('ship').addEventListener('click', toggleShip)
  find('reef').addEventListener('click', unlockReef)
  find('family-reset').addEventListener('click', resetParentPin)
  find('clear-playtime').addEventListener('click', clearTodayPlaytime)
  for (const part of Object.keys(DAILY_ACTIONS)) {
    find('daily-' + part).addEventListener('click', () => resetDaily(part))
  }

  levelInput.addEventListener('keydown', ev => {
    if (ev.key === 'Enter') { ev.preventDefault(); setLevel(levelInput.value) }
  })
  coinInput.addEventListener('keydown', ev => {
    if (ev.key === 'Enter') { ev.preventDefault(); setCoins(coinInput.value) }
  })
  starInput.addEventListener('keydown', ev => {
    if (ev.key === 'Enter') { ev.preventDefault(); adjustStars(starInput.value) }
  })

  // Only the gated entry point is handed back to main.js; the editing methods
  // stay private to this module (no window-level bypass).
  return {requestAccess}
}
