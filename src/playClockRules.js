// Pure rules for the remaining-play-time HUD. Kept free of DOM so the
// schedule can be covered by node --test.
export const CLOCK_NOTICE_MS = 3000
export const CLOCK_FINAL_MS = 10 * 1000

export const CLOCK_MESSAGES = {
  1: '今天还剩不到 5 分钟',
  2: '今天还剩不到 3 分钟',
  3: '今天只剩最后 1 分钟'
}

// The last-ten-second bubble counts down with the clock: 10s, 9s, ... 1s.
export function finalNotice(remainingMs) {
  const seconds = Math.min(10, Math.max(1, Math.ceil(remainingMs / 1000)))
  return seconds + 's后进入休息'
}

// Stages get more urgent as the remaining time shrinks:
// 0: more than 5 minutes, 1: <= 5 min, 2: <= 3 min, 3: <= 1 min, 4: <= 10 s.
export function playClockStage(remainingMs) {
  if (remainingMs <= CLOCK_FINAL_MS) return 4
  if (remainingMs <= 60 * 1000) return 3
  if (remainingMs <= 3 * 60 * 1000) return 2
  if (remainingMs <= 5 * 60 * 1000) return 1
  return 0
}

// mm:ss, rounded up so "10 s" really covers the last ten seconds. Minutes can
// exceed 59 (the daily limit goes up to 120), e.g. "120:00".
// Debug mode hands us Infinity: there is nothing to count down, so the chip
// reads a plain word instead of the impossible "Infinity:NaN".
export const UNLIMITED_LABEL = '不限'
export function clockLabel(remainingMs) {
  if(!Number.isFinite(remainingMs))return UNLIMITED_LABEL
  const total = Math.max(0, Math.ceil(remainingMs / 1000))
  const minutes = Math.floor(total / 60)
  const seconds = total % 60
  return String(minutes).padStart(2, '0') + ':' + String(seconds).padStart(2, '0')
}
