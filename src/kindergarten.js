// 幼儿园数感题型：比大小、数数、形状认知。
// 题目对象沿用 math.js 的结构（a/b/op/answer/options），仅新增 kind 字段，
// 因此可被现有 recordAnswer / answerFishing / validate 直接复用。

// 使用 icons.js 中已有且视觉差异明显的图标代表"形状"，避免新增 SVG 资产。
// 8 种图标支撑更大的棋盘：每种恰好出现 2 次。
export const shapeNames = {
  star: '星形', heart: '爱心', leaf: '叶子', shell: '贝壳',
  fish: '小鱼', apple: '苹果', ball: '皮球', flower: '小花'
}
export const shapeIds = Object.keys(shapeNames)

const pick = (rng, low, high) => low + Math.floor(rng() * (high - low + 1))
function shuffle(list, rng) {
  const out = [...list]
  for (let i = out.length - 1; i > 0; i--) {
    const j = pick(rng, 0, i)
    ;[out[i], out[j]] = [out[j], out[i]]
  }
  return out
}

// 比大小：题干「哪条鱼比 N 大？」。答案与选项为真实数字，
// a/b 以加法关系编码（a + b = answer），使 recent 的 expression 校验依旧成立。
// limit 为本题的数字上限（默认 10，随难度最高到 100）。
export function greaterQuestion(rng = Math.random, limit = 10) {
  const max = Math.max(3, Math.min(100, Math.floor(Number(limit)) || 10))
  const low = pick(rng, 1, max - 2)
  const answer = pick(rng, low + 1, max)
  // 比大小只给两条鱼：一个比 base 大的正确答案，一个不大于 base 的干扰项。
  // 干扰项必须 <= base，否则「哪条鱼比 N 大」会出现多个正确答案。
  const distractor = pick(rng, 1, low)
  return {kind: 'greater', a: low, b: answer - low, op: '+', answer, options: shuffle([answer, distractor], rng)}
}

// 数数：数一数有几个苹果。b = 数量，a = 0，相加即答案；
// 现有 views 的 countline 会把 b 个苹果逐一点出来，孩子可以直接数。
export function countQuestion(rng = Math.random) {
  const high = 9
  const count = pick(rng, 3, high)
  const pool = new Set([count])
  const distractorMax = Math.min(high + 2, 100)
  while (pool.size < 3) {
    const n = pick(rng, 2, distractorMax)
    if (n !== count) pool.add(n)
  }
  return {kind: 'count', a: 0, b: count, op: '+', answer: count, options: shuffle([...pool], rng)}
}

// 形状认知题：找出与示例相同的形状，答案与选项是形状 id。
// 该题不经 answer() 记分，仅用于消消乐配对提示，故不需 a/b 编码。
export function shapeQuestion(rng = Math.random) {
  const answer = shapeIds[pick(rng, 0, shapeIds.length - 1)]
  const others = shuffle(shapeIds.filter(id => id !== answer), rng).slice(0, 2)
  return {kind: 'shape', answer, options: shuffle([answer, ...others], rng)}
}

const spoken = n => {
  const digit = '零一二三四五六七八九'
  return n < 10 ? digit[n] : n === 10 ? '十' : String(n)
}

// 中文朗读：比现有 readQuestion 更贴近幼儿表达。
export function readKindergarten(q) {
  if (!q?.kind) return null
  if (q.kind === 'greater') return '哪条小鱼比' + spoken(q.a) + '大？'
  if (q.kind === 'count') return '数一数，有几个苹果？'
  if (q.kind === 'shape' && shapeNames[q.answer]) return '找出' + shapeNames[q.answer] + '。'
  return null
}

// 供 math.js 在 kinder 模式下生成下一题：比大小与数数交替出现。
export function nextKinderQuestion(previous = null, rng = Math.random) {
  // previous 可能来自存档的 s.last（仅 a/b/op），也可能来自完整题目（含 kind）。
  const priorKind = previous?.kind || (previous?.a === 0 ? 'count' : 'greater')
  const kind = priorKind === 'greater' ? 'count' : 'greater'
  const q = kind === 'greater' ? greaterQuestion(rng) : countQuestion(rng)
  if (previous && q.answer === previous.answer && Array.isArray(previous.options) &&
      q.options.join() === previous.options.join()) {
    return kind === 'greater' ? countQuestion(rng) : greaterQuestion(rng)
  }
  return q
}
