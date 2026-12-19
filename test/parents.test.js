import test from 'node:test'
import assert from 'node:assert/strict'
import Module from 'node:module'
import {readFileSync} from 'node:fs'

// parents.js imports parents.css for Vite; strip stylesheets so the pure timer-hold
// helper can be exercised in Node without a bundler (same trick as starBankPolish.test.js).
function cssless(url, context, next) {
  return url.endsWith('.css') ? {format: 'module', source: '', shortCircuit: true} : next(url, context)
}
const hook = Module.registerHooks?.({load: cssless})
if (!hook) await Module.register('data:text/javascript,' + encodeURIComponent('export ' + cssless))
const {createFamilyTimerHold} = await import('../src/parents.js')
hook?.deregister?.()

const source = readFileSync(new URL('../src/parents.js', import.meta.url), 'utf8').replace(/\r\n/g, '\n')
const css = readFileSync(new URL('../src/parents.css', import.meta.url), 'utf8').replace(/\r\n/g, '\n')

// ---------------------------------------------------------------------------
// 家长后台编辑态：hold('family') / release('family')
// ---------------------------------------------------------------------------

test('createFamilyTimerHold：进入编辑态 hold("family")，关闭/reset 时 release("family")，幂等且不碰其它 hold', () => {
  const calls = []
  const control = {
    hold(reason) { calls.push(['hold', reason]); return {paused: true} },
    release(reason) { calls.push(['release', reason]); return {paused: false} }
  }
  const timer = createFamilyTimerHold(control)
  assert.equal(timer.holding, false)
  assert.equal(timer.pause(), true)
  assert.equal(timer.holding, true)
  // 重复 pause 不会重复 hold
  assert.equal(timer.pause(), false)
  assert.deepEqual(calls, [['hold', 'family']])

  assert.equal(timer.resume(), true)
  assert.equal(timer.holding, false)
  assert.equal(timer.resume(), false)
  assert.deepEqual(calls, [['hold', 'family'], ['release', 'family']])

  // 再次进入编辑态可再次 hold；只使用 'family' 这个独立 pause 原因，不碰 task 等其它 hold
  assert.equal(timer.pause(), true)
  assert.equal(timer.resume(), true)
  assert.deepEqual(calls, [['hold', 'family'], ['release', 'family'], ['hold', 'family'], ['release', 'family']])
  assert.ok(calls.every(([kind, reason]) => (kind === 'hold' || kind === 'release') && reason === 'family'))
})

test('createFamilyTimerHold 兼容没有 hold/release 的 control stub，不抛错也不误触 release', () => {
  assert.equal(createFamilyTimerHold(undefined).pause(), false)
  assert.equal(createFamilyTimerHold(null).resume(), false)
  assert.equal(createFamilyTimerHold({}).pause(), false)

  let released = 0
  const onlyRelease = createFamilyTimerHold({release() { released++ }})
  assert.equal(onlyRelease.pause(), false)
  assert.equal(onlyRelease.resume(), false)
  assert.equal(released, 0)

  let holdCalls = 0
  let releaseCalls = 0
  const throwing = createFamilyTimerHold({
    hold() { holdCalls++; throw new Error('hold failed') },
    release() { releaseCalls++ }
  })
  assert.equal(throwing.pause(), false)
  assert.equal(throwing.holding, false)
  assert.equal(throwing.resume(), false)
  assert.equal(holdCalls, 1)
  assert.equal(releaseCalls, 0, 'hold 失败后不应 release 一个未建立的 hold')

  // hold 成功但没有 release 的 stub：resume 仍能清内部状态且不抛错
  const noRelease = createFamilyTimerHold({hold() {}})
  assert.equal(noRelease.pause(), true)
  assert.equal(noRelease.holding, true)
  assert.equal(noRelease.resume(), true)
  assert.equal(noRelease.holding, false)
})

// ---------------------------------------------------------------------------
// 源码接线断言：暂停只发生在 PIN 验证成功进入编辑态之后；reset/close 释放
// ---------------------------------------------------------------------------

test('家长后台接线：pause 只在 PIN 验证成功 render("edit") 后；reset 与 close 都 release', () => {
  assert.ok(source.includes('export function createFamilyTimerHold(control)'))
  assert.ok(source.includes("control.hold('family')"))
  assert.ok(source.includes("control.release('family')"))
  assert.ok(source.includes('const timerHold=createFamilyTimerHold(control)'))

  // 出现一次 pause：在 verifiedPin=pin → render('edit') 之后（不是 PIN 验证页 / 首次设置页）
  const pauseMatches = source.match(/timerHold\.pause\(\)/g) || []
  assert.equal(pauseMatches.length, 1, '只在进入编辑态时 pause 一次')
  const verifyIndex = source.indexOf('verifiedPin=pin')
  const editIndex = source.indexOf("render('edit')", verifyIndex)
  const pauseIndex = source.indexOf('timerHold.pause()')
  assert.ok(verifyIndex > 0 && editIndex > verifyIndex)
  assert.ok(pauseIndex > editIndex, 'pause 必须在 PIN 验证成功且 render("edit") 之后')
  const verifyingIndex = source.indexOf('if(verifying){')
  assert.ok(verifyingIndex > 0 && verifyingIndex < verifyIndex, 'pause 位于 PIN 验证成功的分支内')

  // 释放：reset（设置变更/回 PIN 或首次设置页）与 close（关闭/取消/保存后关闭都走它）
  const resumeMatches = source.match(/timerHold\.resume\(\)/g) || []
  assert.equal(resumeMatches.length, 2, 'reset 与 close 各 release 一次')
  const resetStart = source.indexOf('function reset(state){')
  const resetEnd = source.indexOf('\n  }', resetStart)
  const resetBody = source.slice(resetStart, resetEnd)
  assert.ok(resetBody.includes('base=state'))
  assert.ok(resetBody.indexOf('base=state') < resetBody.indexOf('timerHold.resume()'), '先设 base 再 release，避免 onChange→update 递归 reset')
  assert.ok(resetBody.includes('timerHold.resume()'))

  const closeStart = source.indexOf('function close(){')
  const closeEnd = source.indexOf('\n  }', closeStart)
  const closeBody = source.slice(closeStart, closeEnd)
  assert.ok(closeBody.includes('admin.close()'))
  assert.ok(closeBody.includes('timerHold.resume()'), '关闭家长后台时 release("family")')
  assert.ok(source.includes('closeButton.onclick=close'))
  assert.ok(source.includes("admin.addEventListener('cancel',ev=>{ev.preventDefault();close()})"))

  // hold 不会改变 changed() 对比的字段，因此不会触发 update → reset → 表单被重置
  const changedStart = source.indexOf('function changed(state){')
  const changedEnd = source.indexOf('\n  }', changedStart)
  const changedBody = source.slice(changedStart, changedEnd)
  assert.ok(changedBody.includes('state.limit'))
  assert.ok(changedBody.includes('state.cutoff'))
  assert.equal(changedBody.includes('paused'), false)
  assert.equal(changedBody.includes('holds'), false)
  assert.equal(changedBody.includes('timerHold'), false)

  // 打开星光设置 / GM 不释放（它们叠在家长后台之上，家长后台仍打开，hold 保持到关闭家长后台）
  assert.ok(source.includes("gmButton.onclick=()=>onGm()"))
  assert.ok(source.includes("starSettings.onclick=()=>{if(!busy)onStarSettings()}"))
  assert.ok(!/onGm\(\)[^\n]*timerHold/.test(source))
  assert.ok(!/onStarSettings\(\)[^\n]*timerHold/.test(source))
})

test('家长后台文案：星光时间银行设置入口；未残留旧名「星光银行」', () => {
  assert.ok(source.includes('星光时间银行设置'))
  assert.ok(source.includes('aria-haspopup="dialog"'))
  assert.equal(source.includes('星光银行'), false)
  assert.equal(source.includes('星光时间时间银行'), false)
  assert.equal(css.includes('星光银行'), false)
})
