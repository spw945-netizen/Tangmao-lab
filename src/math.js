import {nextKinderQuestion,readKindergarten} from './kindergarten.js'
import {readQuestion as readGradeQuestion,isText} from './gradeMath.js'

// Pick the two parts first. Their sum is the largest number in either
// addition or subtraction, so every exercise stays within the selected range.
function parts(limit, pick) {
  const roll = pick(1, 100)
  if (roll <= 4) return [pick(1, limit), 0]
  if (limit >= 50) {
    // Mix whole tens, a two-digit number and a small number, two larger
    // numbers, and a few familiar exercises from the level below.
    if (roll <= 20) {
      const tens = pick(1, limit / 10 - 1)
      return [10 * tens, 10 * pick(1, limit / 10 - tens)]
    }
    if (roll <= 60) {
      const units = pick(1, 9)
      return [pick(11, limit - units), units]
    }
    if (roll <= 90) {
      const total = pick(22, limit)
      const first = pick(10, total - 10)
      return [first, total - first]
    }
    return parts(20, pick)
  }
  // Within 20, mix small facts, bridging ten, and a teen plus a small number.
  if (limit === 20 && roll > 60) {
    const total = pick(11, 18)
    const first = pick(total - 9, 9)
    return [first, total - first]
  }
  if (limit === 20 && roll > 27) {
    const first = pick(10, 19)
    return [first, pick(1, 20 - first)]
  }
  const total = pick(2, 10)
  const first = pick(1, total - 1)
  return [first, total - first]
}

// 正确答案在三个选项的数值大小中排最小 / 中间 / 最大各占 1/3：
// 先均匀决定名次，再按名次挑选更大或更小的干扰项，最后随机打乱按钮位置。
function choices(answer, limit, pick) {
  const big = limit >= 20 && pick(1, 3) === 1
  const steps = big ? [10, -10, 1, -1, 2, -2] : [1, -1, 2, -2, 3, -3]
  const above = [...new Set(steps.filter(d => d > 0).map(d => answer + d).filter(n => n <= limit))]
  const below = [...new Set(steps.filter(d => d < 0).map(d => answer + d).filter(n => n >= 0))]
  const ranks = []
  if (above.length >= 2) ranks.push(0)
  if (above.length && below.length) ranks.push(1)
  if (below.length >= 2) ranks.push(2)
  const rank = ranks[pick(0, ranks.length - 1)]
  let distractors = null
  if (rank === 1) {
    distractors = [below[pick(0, below.length - 1)], above[pick(0, above.length - 1)]]
  } else {
    const pool = [...(rank === 0 ? above : below)]
    distractors = []
    for (let n = 0; n < 2 && pool.length; n++) distractors.push(pool.splice(pick(0, pool.length - 1), 1)[0])
  }
  const options = [answer, distractors[0], distractors[1]]
  for (let i = options.length - 1; i > 0; i--) {
    const j = pick(0, i)
    const tmp = options[i]
    options[i] = options[j]
    options[j] = tmp
  }
  return options
}

export function nextQuestion(level = '50', previous = null, rng = Math.random) {
  if (level === 'k') return nextKinderQuestion(previous, rng)
  const limit = level === 'plus' || level === '10' ? 10 : level === '20' ? 20 : level === '100' ? 100 : 50
  const pick = (low, high) => Math.min(high, low + Math.floor(rng() * (high - low + 1)))
  const op = level === 'plus' || pick(0, 1) === 0 ? '+' : '-'
  let [first, b] = parts(limit, pick)
  if (pick(0, 1) && (op === '+' || first <= 20 || b === 0)) [first, b] = [b, first]

  const sameOrder = previous && previous.b === b && (op === '+' ? previous.a === first : previous.a === first + b)
  const reversed = previous && op === '+' && previous.a === b && previous.b === first
  if (previous?.op === op && (sameOrder || reversed)) {
    // Vary the total instead of retrying indefinitely with a fixed random source.
    if (first + b < limit) first++
    else if (first > 0) first--
    else b--
  }
  const a = op === '+' ? first : first + b
  const answer = op === '+' ? first + b : first
  return {a, b, op, answer, options: choices(answer, limit, pick)}
}

function spoken(n) {
  const digit = '零一二三四五六七八九'
  if (n < 10) return digit[n]
  if (n === 100) return '一百'
  const tens = Math.floor(n / 10)
  return (tens === 1 ? '' : digit[tens]) + '十' + (n % 10 ? digit[n % 10] : '')
}

export function readQuestion(q) {
  // 年级题库（含文字题、乘除、多步、大数和小数/分数）使用 gradeMath 自带朗读。
  const classic = Number.isInteger(q?.a) && q.a >= 0 && q.a <= 100 &&
    Number.isInteger(q?.b) && q.b >= 0 && q.b <= 100
  if (!classic || isText(q) || q.c !== undefined || q.op === '×' || q.op === '÷') return readGradeQuestion(q)
  const kinder = readKindergarten(q)
  if (kinder) return kinder
  const {a, b, op} = q
  return spoken(a) + (op === '+' ? '加上' : '减去') + spoken(b) + '，等于几？'
}
