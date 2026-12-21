// Grade 1–6 question bank adapted from PR #2 by snowdream1985.
export const operators = ['+', '-', '×', '÷']

const maxValue = 100000000
const round = n => Math.round(n * 100) / 100

function calc(a, op, b) {
  if (op === '+') return round(a + b)
  if (op === '-') return round(a - b)
  if (op === '×') return round(a * b)
  if (op === '÷') return b ? round(a / b) : NaN
  return NaN
}

export function valueOf(q) {
  if (!q) return NaN
  if (q.prompt !== undefined) return q.answer
  if (q.c === undefined) return calc(q.a, q.op, q.b)
  if (q.op2 === '×' || q.op2 === '÷') return calc(q.a, q.op, calc(q.b, q.op2, q.c))
  return calc(calc(q.a, q.op, q.b), q.op2, q.c)
}

const digits = '零一二三四五六七八九'
const units = ['', '十', '百', '千']

function fourDigits(n) {
  const text = String(n)
  let out = '', zero = false
  for (let i = 0; i < text.length; i++) {
    const d = Number(text[i])
    if (!d) {
      zero = true
      continue
    }
    if (zero && out) out += '零'
    zero = false
    out += digits[d] + units[text.length - 1 - i]
  }
  return out
}

function spokenInteger(n) {
  if (n === 0) return '零'
  if (n < 10000) {
    const text = fourDigits(n)
    return text.startsWith('一十') ? text.slice(1) : text
  }
  const high = Math.floor(n / 10000), rest = n % 10000
  return spokenInteger(high) + '万' + (rest ? (rest < 1000 ? '零' : '') + fourDigits(rest) : '')
}

function spoken(n) {
  if (n !== Math.floor(n)) {
    const [whole, part] = String(round(n)).split('.')
    return spokenInteger(Number(whole)) + '点' + [...part].map(d => digits[Number(d)]).join('')
  }
  return spokenInteger(n)
}

const opWords = {'+': '加上', '-': '减去', '×': '乘以', '÷': '除以'}

export function isText(q) {
  return q?.prompt !== undefined
}

function arithmeticSpeech({a, b, c, op, op2}) {
  let text = spoken(a) + opWords[op] + spoken(b)
  if (c !== undefined) text += opWords[op2] + spoken(c)
  return text + '，等于几？'
}

export function readQuestion(q) {
  return isText(q) ? q.prompt : arithmeticSpeech(q)
}

export function expressionTokens({a, b, c, op, op2}) {
  const tokens = [String(a), op, String(b)]
  if (c !== undefined) tokens.push(op2, String(c))
  return tokens
}

export function expressionText(q) {
  return expressionTokens(q).map(t => t === '-' ? '−' : t).join(' ')
}

export function questionText(q) {
  return isText(q) ? q.prompt : expressionText(q)
}

function shuffle(list, pick) {
  for (let i = list.length - 1; i > 0; i--) {
    const j = pick(0, i), held = list[i]
    list[i] = list[j]
    list[j] = held
  }
  return list
}

function numberChoices(answer, steps, pick) {
  const options = [answer]
  for (const step of steps) {
    if (options.length >= 3) break
    const n = round(answer + step)
    if (n >= 0 && n <= maxValue && !options.includes(n)) options.push(n)
  }
  for (let n = 1; options.length < 3; n++) {
    const extra = round(answer + n)
    if (!options.includes(extra)) options.push(extra)
  }
  return shuffle(options, pick)
}

function arith(parts, pick) {
  const q = {...parts}
  q.answer = valueOf(q)
  const steps = !Number.isInteger(q.answer) ? [0.1, -0.1, 1, -1, 0.01, -0.01]
    : q.op === '×' || q.op === '÷' ? [1, -1, 10, -10, 100, -100, q.b]
      : [1, -1, 10, -10, 100, -100]
  q.options = numberChoices(q.answer, steps, pick)
  return q
}

const fallbackChoices = ['无法确定', '都不正确']

// Different spellings of the same fraction, ratio or decimal are not distractors.
function choiceKey(value) {
  const ratio = /^(\d+)([:/])(\d+)$/.exec(value)
  if (ratio) return ratio[2] === ':'
    ? 'ratio:' + fraction(+ratio[1], +ratio[3])
    : fraction(+ratio[1], +ratio[3])
  return /^\d+(?:\.\d+)?$/.test(value) ? String(Number(value)) : value
}

function text(prompt, answer, wrong, pick) {
  const correct = String(answer)
  const seen = new Set([choiceKey(correct)])
  const pool = []
  for (const candidate of wrong.map(String)) {
    const key = choiceKey(candidate)
    if (candidate && !seen.has(key)) {
      seen.add(key)
      pool.push(candidate)
    }
  }
  while (pool.length < 2) {
    const extra = fallbackChoices.find(v => v !== correct && !pool.includes(v))
    if (!extra) break
    pool.push(extra)
  }
  const options = [correct]
  while (options.length < 3 && pool.length) {
    const i = pick(0, pool.length - 1)
    options.push(pool.splice(i, 1)[0])
  }
  return {prompt, answer: correct, options: shuffle(options, pick)}
}

function gcd(a, b) {
  while (b) {
    const r = a % b
    a = b
    b = r
  }
  return a || 1
}

function fraction(n, d) {
  const g = gcd(Math.abs(n), Math.abs(d))
  const top = n / g, bottom = d / g
  return bottom === 1 ? String(top) : `${top}/${bottom}`
}

// 一年级上册：数一数、位置、1~5、图形、6~10、11~20、钟表、20以内进位加
const g1a = [
  pick => { const a = pick(1, 5), b = pick(1, 5); return arith({a, b, op: '+'}, pick) },
  pick => { const a = pick(2, 10), b = pick(1, a); return arith({a, b, op: '-'}, pick) },
  pick => {
    const a = pick(5, 10), b = pick(1, a - 1)
    return text(`${a} 比 ${b} 多多少？`, a - b, [a, a + b, a - b + 1], pick)
  },
  pick => text('小明在小红的左边，小红在小明的哪一边？', '右边', ['左边', '上边', '下边'], pick),
  pick => {
    const pairs = [['魔方', '正方体'], ['数学课本', '长方体'], ['易拉罐', '圆柱'], ['足球', '球']]
    const [thing, shape] = pairs[pick(0, 3)]
    return text(`${thing}的形状最像什么？`, shape, ['正方体', '长方体', '圆柱', '球'].filter(x => x !== shape && !(shape === '正方体' && x === '长方体')), pick)
  },
  pick => { const a = pick(6, 10), b = pick(1, 4); return a - b >= 0 ? arith({a, b, op: '-'}, pick) : null },
  pick => { const a = pick(5, 9), b = pick(2, 9); return a + b <= 10 ? null : arith({a, b, op: '+'}, pick) },
  pick => {
    const ones = pick(1, 9)
    return text(`1 个十和 ${ones} 个一组成的数是多少？`, 10 + ones, [ones, 20 + ones, 10 + ones - 1], pick)
  },
  pick => {
    const h = pick(1, 12)
    return text(`钟面上分针指向 12、时针指向 ${h}，现在是几时？`, `${h} 时`, [`${h % 12 + 1} 时`, `${(h + 10) % 12 + 1} 时`], pick)
  },
  pick => {
    const h = pick(1, 9), k = pick(1, 2)
    return text(`现在 ${h} 时，再过 ${k} 时是几时？`, `${h + k} 时`, [`${h + k + 1} 时`, `${Math.max(1, h + k - 1)} 时`, `${h} 时`], pick)
  }
]

// 一年级下册：平面图形、20以内退位减、分类、100以内数、人民币、100以内加减、找规律
const g1b = [
  pick => text('下面哪个图形是三角形？', '三角形', ['正方形', '圆', '长方形'], pick),
  pick => { const a = pick(11, 18), b = pick(2, 9); return a - b <= 9 ? arith({a, b, op: '-'}, pick) : null },
  pick => text('把苹果、香蕉、橘子放在一起，是按什么分类？', '水果', ['蔬菜', '颜色', '形状'], pick),
  pick => {
    const tens = pick(2, 9), ones = pick(1, 9)
    return text(`由 ${tens} 个十和 ${ones} 个一组成的数是多少？`, tens * 10 + ones,
      [tens * 10, tens + ones, tens * 10 + ones + 10], pick)
  },
  pick => text('1 元等于多少角？', 10, [100, 5, 1], pick),
  pick => {
    const p = pick(2, 9)
    if (p === 5) return null
    return text(`用 1 元买一支 ${p} 角的铅笔，应找回多少角？`, 10 - p, [p, 11 - p, 9 - p], pick)
  },
  pick => { const a = pick(23, 79), b = pick(11, 100 - a); return arith({a, b, op: '+'}, pick) },
  pick => { const a = pick(50, 99), b = pick(11, a - 10); return arith({a, b, op: '-'}, pick) },
  pick => {
    const step = [2, 5, 10][pick(0, 2)], start = pick(1, 9), next = start + 4 * step
    return text(`找规律：${start}、${start + step}、${start + 2 * step}、${start + 3 * step}，接下来是多少？`,
      next, [next + step, next - step, next + 1], pick)
  }
]

// 二年级上册：长度、100以内竖式、角、表内乘法、观察物体、时间、搭配
const g2a = [
  pick => { const m = pick(2, 5); return text(`${m} 米等于多少厘米？`, m * 100, [m * 10, m * 1000, m], pick) },
  pick => { const a = pick(17, 68), b = pick(17, 99 - a); return arith({a, b, op: '+'}, pick) },
  pick => { const a = pick(40, 90), b = pick(11, a - 5); return arith({a, b, op: '-'}, pick) },
  pick => {
    const deg = [30, 45, 60, 90, 120, 135, 150][pick(0, 6)]
    const kind = deg < 90 ? '锐角' : deg === 90 ? '直角' : '钝角'
    return text(`一个角的大小是 ${deg}°，它是什么角？`, kind, ['锐角', '直角', '钝角', '平角'].filter(x => x !== kind), pick)
  },
  pick => { const a = pick(2, 9), b = pick(2, 9); return arith({a, b, op: '×'}, pick) },
  pick => text('正对着正方体的一个面看，看到的是什么图形？', '正方形', ['五边形', '三角形', '圆'], pick),
  pick => { const a = pick(7, 9), b = pick(2, 9); return arith({a, b, op: '×'}, pick) },
  pick => { const h = pick(1, 3); return text(`${h} 时等于多少分？`, h * 60, [h * 100, h * 30, h], pick) },
  pick => {
    const a = pick(2, 4), b = pick(2, 5)
    return text(`${a} 件上衣和 ${b} 条裤子搭配穿，一共有多少种穿法？`, a * b, [a + b, a * b + 1, a * b + 2], pick)
  }
]

// 二年级下册：统计、表内除法、图形运动、混合运算、有余数除法、万以内数、克千克、推理
const g2b = [
  pick => {
    const groups = [['水果', '苹果', '香蕉', '橘子'], ['动物', '小狗', '小猫', '小兔'], ['节目', '唱歌', '跳舞', '画画']]
    const g = groups[pick(0, 2)], a = pick(6, 15), b = pick(6, 15), c = pick(6, 15)
    if (a === b || a === c || b === c) return null
    const most = a > b && a > c ? g[1] : b > c ? g[2] : g[3]
    return text(`调查最喜欢的${g[0]}：${g[1]} ${a} 票、${g[2]} ${b} 票、${g[3]} ${c} 票，得票最多的是什么？`, most, [g[1], g[2], g[3]].filter(x => x !== most), pick)
  },
  pick => { const a = pick(2, 9), b = pick(2, 9); return arith({a: a * b, b: a, op: '÷'}, pick) },
  pick => text('推拉窗的运动是什么现象？', '平移', ['旋转', '对称', '翻转'], pick),
  pick => { const b = pick(2, 9), q = pick(2, 9); return arith({a: b * q, b, op: '÷'}, pick) },
  pick => {
    const a = pick(5, 20), b = pick(2, 5), c = pick(2, 5)
    return arith({a, b, op: '+', c, op2: '×'}, pick)
  },
  pick => {
    const a = pick(3, 9), b = pick(3, 9), r = pick(1, a - 1)
    return text(`${a * b + r} 除以 ${a}，商和余数是多少？`, `商 ${b} 余 ${r}`,
      [`商 ${b + 1} 余 ${r}`, `商 ${b} 余 ${r + 1}`, `商 ${b - 1} 余 ${r + a}`], pick)
  },
  pick => {
    const thousands = pick(2, 9), tens = pick(1, 9)
    return text(`由 ${thousands} 个千和 ${tens} 个十组成的数是多少？`, thousands * 1000 + tens * 10,
      [thousands * 1000 + tens * 100, thousands * 1000 + tens, thousands * 100 + tens * 10], pick)
  },
  pick => { const m = pick(1, 5); return text(`${m} 千克等于多少克？`, m * 1000, [m * 100, m * 10, m], pick) },
  pick => text('甲比乙高，乙比丙高，三个人中谁最高？', '甲', ['乙', '丙', '一样高'], pick)
]

// 三年级上册：时分秒、万以内加减、测量、倍、多位数乘一位数、周长、分数、集合
const g3a = [
  pick => text('1 分等于多少秒？', 60, [100, 30, 10], pick),
  pick => { const a = pick(12, 99) * 10, b = pick(10, 90) * 10; return arith({a, b, op: '+'}, pick) },
  pick => { const a = pick(1, 9); return text(`${a} 吨等于多少千克？`, a * 1000, [a * 100, a * 10, a], pick) },
  pick => { const a = pick(1035, 4899), b = pick(1035, 4899); return arith({a, b, op: '+'}, pick) },
  pick => { const a = pick(50, 99), b = pick(20, a - 10); return arith({a, b, op: '-'}, pick) },
  pick => {
    const b = pick(2, 6), c = pick(3, 9)
    return text(`哥哥有 ${b * c} 颗糖，正好是弟弟的 ${b} 倍，弟弟有多少颗？`, c, [b, c + 1, c - 1], pick)
  },
  pick => { const a = pick(103, 899), b = pick(3, 9); return arith({a, b, op: '×'}, pick) },
  pick => {
    const a = pick(4, 15), b = pick(3, 12)
    return text(`长方形长 ${a} 厘米、宽 ${b} 厘米，周长是多少厘米？`, 2 * (a + b), [a + b, a * b, 2 * (a + b) + 2], pick)
  },
  pick => { const n = pick(5, 9); return text(`把一个蛋糕平均分成 ${n} 份，每份是它的几分之几？`, `1/${n}`, [`1/${n + 3}`, `1/${n - 3}`, `${n}/${n}`], pick) },
  pick => {
    const d = pick(4, 9), n1 = pick(1, d - 2), n2 = pick(1, d - 1 - n1)
    return text(`${n1}/${d} 加 ${n2}/${d} 等于多少？`, `${n1 + n2}/${d}`,
      [`${n1 + n2}/${2 * d}`, `${n1 * n2}/${d}`, `${n1 + n2}/${d + 1}`], pick)
  },
  pick => {
    const a = pick(6, 12), b = pick(5, 10), c = pick(1, Math.min(a, b) - 1)
    return text(`参加跳绳的有 ${a} 人，参加踢毽的有 ${b} 人，两项都参加的有 ${c} 人，一共有多少人？`,
      a + b - c, [a + b, a + b + c, a + b - c + 1], pick)
  }
]

// 三年级下册：位置方向、除数是一位数、复式统计、两位数乘两位数、面积、年月日、小数、搭配
const g3b = [
  pick => text('早晨面向太阳，你的后面是哪个方向？', '西', ['东', '南', '北'], pick),
  pick => { const b = pick(3, 9), q = pick(12, 99); return arith({a: b * q, b, op: '÷'}, pick) },
  pick => {
    const a = pick(8, 15), b = pick(5, 12), c = pick(5, 12)
    if (b === c) return null
    return text(`复式统计表：三(1)班故事书 ${a} 本、连环画 ${b} 本，三(2)班故事书 ${c} 本。两个班故事书一共多少本？`,
      a + c, [a + b, a + c + 10, a + c - 10], pick)
  },
  pick => { const a = pick(12, 49), b = pick(12, 49); return arith({a, b, op: '×'}, pick) },
  pick => {
    const a = pick(4, 15), b = pick(3, 12)
    return text(`长方形长 ${a} 厘米、宽 ${b} 厘米，面积是多少平方厘米？`, a * b, [2 * (a + b), a + b, a * b + 2], pick)
  },
  pick => {
    const item = [['平年 2 月有多少天？', 28], ['闰年 2 月有多少天？', 29], ['大月（如 7 月）有多少天？', 31], ['小月（如 4 月）有多少天？', 30]][pick(0, 3)]
    return text(item[0], item[1], ['28', '29', '30', '31'].filter(x => x !== String(item[1])), pick)
  },
  pick => { const a = pick(1, 9); return text(`${a} 角等于多少元？`, `0.${a}`, [`${a}`, `0.0${a}`, `1.${a}`], pick) },
  pick => {
    const a = pick(2, 4), b = pick(2, 5)
    return text(`${a} 件上衣和 ${b} 条裤子搭配穿，一共有多少种穿法？`, a * b, [a + b, a * b + 1, a * b + 2], pick)
  }
]

// 四年级上册：大数、公顷平方千米、角的度量、三位数乘两位数、平行四边形梯形、两位数除法、条形统计图、优化
const g4a = [
  pick => {
    const n = pick(50000, 9999999), w = Math.round(n / 10000)
    return text(`把 ${n} 四舍五入到万位，约是多少？`, `${w} 万`, [`${w + 1} 万`, `${w - 1} 万`, `${w + 10} 万`], pick)
  },
  pick => {
    const yi = pick(1, 9), wan = pick(1, 9)
    return text(`由 ${yi} 个亿和 ${wan} 个万组成的数是多少？`, String(yi * 100000000 + wan * 10000),
      [String(yi * 100000000 + wan * 1000), String(yi * 10000000 + wan * 10000), String(yi * 100000000 + wan * 100000)], pick)
  },
  pick => text('1 公顷等于多少平方米？', 10000, [1000, 100, 100000], pick),
  pick => text('1 平方千米等于多少公顷？', 100, [10, 1000, 10000], pick),
  pick => {
    const a = pick(15, 75)
    if (a === 45) return null
    return text(`一个角是 ${a}°，与它拼成平角的另一个角是多少度？`, 180 - a, [90 - a, a, 360 - a], pick)
  },
  pick => {
    const a = pick(20, 70)
    if (a === 45) return null
    return text(`一个角是 ${a}°，与它拼成直角的另一个角是多少度？`, 90 - a, [90 + a, 180 - a, a], pick)
  },
  pick => { const a = pick(102, 899), b = pick(12, 98); return arith({a, b, op: '×'}, pick) },
  pick => text('只有一组对边平行的四边形是什么图形？', '梯形', ['平行四边形', '长方形', '正方形'], pick),
  pick => text('平行四边形有几组对边分别平行？', 2, [1, 3, 4], pick),
  pick => { const b = pick(12, 49), q = pick(4, 60); return arith({a: b * q, b, op: '÷'}, pick) },
  pick => {
    const g = pick(3, 9), u = pick(3, 9)
    return text(`条形统计图中，一格表示 ${g} 人，${u} 格表示多少人？`, g * u, [g + u, g * u + g, g * u - g], pick)
  },
  pick => text('烙 3 张饼，每面 3 分钟，锅里一次最多放 2 张，最少需要多少分钟？', 9, [12, 18, 6], pick),
  pick => text('沏茶：烧水 8 分钟，洗茶杯 2 分钟，找茶叶 1 分钟，最少需要多少分钟？', 8, [11, 10, 9], pick),
  pick => {
    const deg = [35, 50, 75, 90, 110, 140, 180, 360][pick(0, 7)]
    const kind = deg < 90 ? '锐角' : deg === 90 ? '直角' : deg < 180 ? '钝角' : deg === 180 ? '平角' : '周角'
    return text(`一个角是 ${deg}°，它是什么角？`, kind,
      ['锐角', '直角', '钝角', '平角', '周角'].filter(x => x !== kind), pick)
  },
  pick => {
    const g = pick(2, 10), a = pick(3, 9), b = pick(1, a - 1)
    return text(`条形统计图中，一格表示 ${g} 人。甲条有 ${a} 格，乙条有 ${b} 格，甲比乙多多少人？`,
      g * (a - b), [g * (a + b), g * (a - b) + g, g * (a - b) - g], pick)
  },
  pick => {
    const a = pick(2, 8) * 100 + pick(-3, 3), b = pick(2, 8) * 10 + pick(-2, 2)
    const est = Math.round(a / 100) * 100 * Math.round(b / 10) * 10
    return text(`把 ${a} 四舍五入到百位、${b} 四舍五入到十位，相乘等于多少？`, est, [est + 100, est - 100, est + 1000], pick)
  }
]

// 四年级下册：四则运算、观察物体、运算定律、小数意义、三角形、小数加减、图形运动、平均数、鸡兔同笼
const g4b = [
  pick => {
    const a = pick(2, 12), b = pick(2, 12), c = pick(2, 9), answer = (a + b) * c
    return text(`(${a} + ${b}) × ${c} 等于多少？`, answer, [a + b * c, answer + c, answer - c], pick)
  },
  pick => {
    const items = [
      ['0 乘任何数，结果是多少？', 0],
      ['0 除以一个不是 0 的数，商是多少？', 0],
      ['被减数与减数相等时，差是多少？', 0],
      ['一个数加上 0，结果是多少？', '原来的数']
    ]
    const [prompt, answer] = items[pick(0, 3)]
    return text(prompt, answer, answer === 0 ? [1, 2, -1] : [0, 1, 2], pick)
  },
  pick => {
    const items = [
      ['圆柱竖直放置，高大于底面直径，从正面看是什么图形？', '长方形'],
      ['从上面看一个正方体，看到的是什么图形？', '正方形'],
      ['从侧面看一个球，看到的是什么图形？', '圆'],
      ['一个长方体正面的长和宽不相等，这个面是什么图形？', '长方形']
    ]
    const [prompt, answer] = items[pick(0, 3)]
    return text(prompt, answer, ['正方形', '长方形', '三角形', '圆'].filter(x => x !== answer && !(answer === '正方形' && x === '长方形')), pick)
  },
  pick => {
    const items = [
      ['a × b = b × a 表示什么定律？', '乘法交换律'],
      ['(a + b) + c = a + (b + c) 表示什么定律？', '加法结合律'],
      ['a × (b + c) = a × b + a × c 表示什么定律？', '乘法分配律'],
      ['a + b = b + a 表示什么定律？', '加法交换律']
    ]
    const [prompt, answer] = items[pick(0, 3)]
    return text(prompt, answer, ['乘法交换律', '加法结合律', '乘法分配律', '加法交换律'].filter(x => x !== answer), pick)
  },
  pick => {
    if (pick(0, 1)) {
      const n = pick(2, 9)
      return text(`0.${n} 里面有几个 0.1？`, n, [n * 10, n + 1, n - 1], pick)
    }
    const n = pick(11, 99)
    return text(`0.${n} 里面有几个 0.01？`, n, [n * 10, Math.floor(n / 10), n + 1], pick)
  },
  pick => {
    const n = pick(1, 9)
    if (pick(0, 1)) return text(`把 0.${n}0 化简后是多少？`, `0.${n}`, [`0.0${n}`, `${n}`, `1.${n}`], pick)
    return text(`0.${n} 和 0.${n}0 相比，哪个大？`, '一样大', [`0.${n} 大`, `0.${n}0 大`, '无法比较'], pick)
  },
  pick => {
    if (pick(0, 1)) return text('三角形的内角和是多少度？', 180, [90, 360, 270], pick)
    const items = [
      [60, '锐角三角形'], [70, '锐角三角形'], [80, '锐角三角形'],
      [90, '直角三角形'], [100, '钝角三角形'], [120, '钝角三角形']
    ]
    const [deg, kind] = items[pick(0, items.length - 1)]
    return text(`三角形中最大的角是 ${deg}°，按角分类，它是什么三角形？`, kind,
      ['锐角三角形', '直角三角形', '钝角三角形'].filter(x => x !== kind), pick)
  },
  pick => {
    if (pick(0, 1)) {
      const top = pick(10, 50) * 2, base = (180 - top) / 2
      return text(`等腰三角形顶角是 ${top}°，一个底角是多少度？`, base, [180 - top, base + 10, top], pick)
    }
    const a = pick(3, 8), b = pick(3, 8), c = pick(3, 8)
    if (a + b <= c || a + c <= b || b + c <= a) return null
    return text(`三角形的三条边分别是 ${a} 厘米、${b} 厘米、${c} 厘米，它的周长是多少厘米？`,
      a + b + c, [a + b + c + 1, a * b * c, a + b], pick)
  },
  pick => {
    const a = pick(105, 995) / 100, b = pick(105, 995) / 100
    return arith({a, b, op: '+'}, pick)
  },
  pick => {
    const a = pick(105, 995) / 100
    let b = pick(105, 995) / 100
    if (a === b) b = round(a + 0.1)
    const [x, y] = a >= b ? [a, b] : [b, a]
    return arith({a: x, b: y, op: '-'}, pick)
  },
  pick => {
    const items = [
      ['正方形有几条对称轴？', '4 条'],
      ['长和宽不等的长方形有几条对称轴？', '2 条'],
      ['等边三角形有几条对称轴？', '3 条'],
      ['圆有多少条对称轴？', '无数条'],
      ['平移后的图形，形状和大小会改变吗？', '不会']
    ]
    const [prompt, answer] = items[pick(0, items.length - 1)]
    const wrong = answer === '不会' ? ['会', '变大', '变小']
      : ['1 条', '2 条', '3 条', '4 条', '无数条'].filter(x => x !== answer)
    return text(prompt, answer, wrong, pick)
  },
  pick => {
    const avg = pick(60, 95), d = pick(2, Math.min(10, 100 - avg))
    return text(`小明三次数学成绩分别是 ${avg - d} 分、${avg} 分、${avg + d} 分，平均是多少分？`, avg,
      [avg + 1, avg - 1, avg + d], pick)
  },
  pick => {
    const avg = pick(10, 50), a = pick(1, 5), b = pick(1, 5)
    return text(`四个小组植树，分别植了 ${avg + a} 棵、${avg - a} 棵、${avg + b} 棵、${avg - b} 棵，平均每组植多少棵？`,
      avg, [avg + 1, avg - 1, avg + a + b], pick)
  },
  pick => {
    const boys = pick(15, 30), girls = pick(10, boys - 1)
    return text(`复式条形统计图中，男生有 ${boys} 人，女生有 ${girls} 人，男生比女生多多少人？`, boys - girls,
      [boys + girls, boys - girls + 1, boys - girls - 1], pick)
  },
  pick => {
    const rabbits = pick(2, 8), chickens = pick(2, 10), heads = rabbits + chickens
    const legs = rabbits * 4 + chickens * 2
    if (pick(0, 1)) {
      return text(`鸡兔同笼，共有 ${heads} 个头、${legs} 条腿，鸡有几只？`, chickens,
        [rabbits, chickens + 1, chickens - 1], pick)
    }
    return text(`鸡兔同笼，共有 ${heads} 个头、${legs} 条腿，兔有几只？`, rabbits,
      [chickens, rabbits + 1, rabbits - 1], pick)
  }
]

// 五年级上册：小数乘法、位置、小数除法、可能性、简易方程、多边形面积、植树问题
const g5a = [
  pick => arith({a: pick(11, 99) / 10, b: pick(2, 9), op: '×'}, pick),
  pick => arith({a: pick(11, 99) / 10, b: pick(11, 99) / 10, op: '×'}, pick),
  pick => text('一个大于 0 的数乘 0.8，积比原数大还是小？', '小', ['大', '一样大', '无法比较'], pick),
  pick => {
    const col = pick(1, 9), row = pick(1, 9)
    return text(`小明坐在第 ${col} 列第 ${row} 行，用数对表示是？`, `(${col},${row})`,
      [`(${row},${col})`, `(${col + 1},${row})`, `(${col},${row + 1})`], pick)
  },
  pick => {
    const b = pick(2, 9) / 10, q = pick(2, 50), a = round(b * q)
    return text(`${a} ÷ ${b} 等于多少？`, q, [q + 1, q - 1, q + 10], pick)
  },
  pick => text('被除数和除数同时乘 10，商怎样变化？', '不变', ['乘 10', '除以 10', '增加 10'], pick),
  pick => {
    const red = pick(1, 9), white = pick(1, 9)
    const answer = red === white ? '一样大' : red > white ? '红球' : '白球'
    return text(`盒子里有 ${red} 个红球和 ${white} 个白球，任意摸一个，摸到哪种颜色的可能性更大？`, answer,
      ['红球', '白球', '一样大'].filter(x => x !== answer), pick)
  },
  pick => {
    const items = [
      ['太阳从东边升起，这件事是什么？', '一定'],
      ['太阳从西边升起，这件事是什么？', '不可能'],
      ['明天会下雨，这件事是什么？', '可能']
    ]
    const [prompt, answer] = items[pick(0, 2)]
    return text(prompt, answer, ['一定', '可能', '不可能'].filter(x => x !== answer), pick)
  },
  pick => {
    const type = pick(0, 3)
    if (type === 0) {
      const x = pick(2, 20), a = pick(1, 15)
      return text(`解方程：x + ${a} = ${x + a}，x 等于多少？`, x, [x + 1, x - 1, x + a], pick)
    }
    if (type === 1) {
      const x = pick(5, 25), a = pick(1, x - 1)
      return text(`解方程：x - ${a} = ${x - a}，x 等于多少？`, x, [x + 1, x - 1, x - a], pick)
    }
    if (type === 2) {
      const x = pick(2, 12), a = pick(2, 9)
      return text(`解方程：${a}x = ${a * x}，x 等于多少？`, x, [x + 1, x - 1, x + a], pick)
    }
    const a = pick(2, 9), q = pick(2, 12), x = a * q
    return text(`解方程：x ÷ ${a} = ${q}，x 等于多少？`, x, [x + 1, x - 1, x + a], pick)
  },
  pick => {
    const a = pick(3, 15), h = pick(3, 12)
    return text(`平行四边形底是 ${a} 厘米，高是 ${h} 厘米，面积是多少平方厘米？`, a * h,
      [a + h, 2 * (a + h), a * h + a], pick)
  },
  pick => {
    const a = pick(2, 12) * 2, h = pick(2, 12)
    return text(`三角形底是 ${a} 厘米，高是 ${h} 厘米，面积是多少平方厘米？`, a * h / 2,
      [a * h, a + h, 2 * (a + h)], pick)
  },
  pick => {
    const top = pick(2, 10), bottom = pick(top + 1, 14), h = pick(1, 5) * 2
    return text(`梯形上底 ${top} 厘米、下底 ${bottom} 厘米、高 ${h} 厘米，面积是多少平方厘米？`,
      (top + bottom) * h / 2, [(top + bottom) * h, top * bottom * h / 2, top + bottom + h], pick)
  },
  pick => {
    const spacing = pick(2, 5), intervals = pick(3, 12), length = spacing * intervals, mode = pick(0, 2)
    if (mode === 0) {
      return text(`在一条长 ${length} 米的小路一边每隔 ${spacing} 米栽一棵树，两端都栽，一共栽多少棵？`,
        intervals + 1, [intervals, intervals + 2, intervals - 1], pick)
    }
    if (mode === 1) {
      return text(`在一条长 ${length} 米的小路一边每隔 ${spacing} 米栽一棵树，两端都不栽，一共栽多少棵？`,
        intervals - 1, [intervals, intervals + 1, intervals - 2], pick)
    }
    return text(`围成一个周长 ${length} 米的圆形花坛，每隔 ${spacing} 米栽一棵花，一共栽多少棵？`,
      intervals, [intervals + 1, intervals - 1, intervals * 2], pick)
  }
]

// 五年级下册：观察物体、因数倍数、长方体正方体、分数意义、图形旋转、分数加减、折线统计图、找次品
const g5b = [
  pick => {
    const b = pick(2, 9), q = pick(2, 12)
    return arith({a: b * q, b, op: '÷'}, pick)
  },
  pick => {
    const a = pick(2, 8), b = pick(2, 8), c = pick(2, 8)
    return arith({a, b, op: '×', c, op2: '×'}, pick)
  },
  pick => {
    const n = pick(2, 5)
    return text(`用同样的小正方体摆成一个几何体，从正面看到 ${n} 个正方形排成一排，至少需要多少个小正方体？`,
      n, [n + 1, n - 1, n * 2], pick)
  },
  pick => text('一个几何体从正面看到的是 2 行 2 列的正方形，至少需要多少个小正方体？', 4, [2, 3, 6], pick),
  pick => {
    const items = [
      ['12 的因数一共有几个？', 6],
      ['在 1 到 20 中，质数一共有几个？', 8],
      ['最小的质数是多少？', 2],
      ['最小的合数是多少？', 4],
      ['既是 2 的倍数又是 5 的倍数的数，个位上一定是几？', 0]
    ]
    const [prompt, answer] = items[pick(0, items.length - 1)]
    return text(prompt, answer, [answer + 1, answer - 1, answer + 2], pick)
  },
  pick => {
    const n = 3 * pick(2, 12)
    return text('下面哪个数是 3 的倍数？', n, [n + 1, n + 2], pick)
  },
  pick => {
    const a = pick(2, 8), b = pick(2, 8), c = pick(2, 8)
    return text(`长方体长 ${a} 厘米、宽 ${b} 厘米、高 ${c} 厘米，表面积是多少平方厘米？`,
      2 * (a * b + b * c + a * c), [a * b * c, a * b + b * c + a * c, 2 * (a + b + c)], pick)
  },
  pick => {
    const a = pick(2, 9), b = pick(2, 9), c = pick(2, 9)
    return text(`长方体长 ${a} 厘米、宽 ${b} 厘米、高 ${c} 厘米，体积是多少立方厘米？`,
      a * b * c, [2 * (a * b + b * c + a * c), a * b + b * c + a * c, a * b * c + a], pick)
  },
  pick => {
    const a = pick(2, 9)
    if (pick(0, 1)) {
      return text(`正方体棱长 ${a} 厘米，表面积是多少平方厘米？`, 6 * a * a, [a * a * a, 4 * a * a, 12 * a], pick)
    }
    return text(`正方体棱长 ${a} 厘米，体积是多少立方厘米？`, a * a * a, [6 * a * a, a * a, 3 * a * a], pick)
  },
  pick => {
    const items = [
      ['1 立方分米等于多少升？', 1],
      ['1 升等于多少毫升？', 1000],
      ['1 立方米等于多少立方分米？', 1000],
      ['1 平方分米等于多少平方厘米？', 100]
    ]
    const [prompt, answer] = items[pick(0, 3)]
    return text(prompt, answer, [10, 100, 1000, 10000].filter(x => x !== answer), pick)
  },
  pick => {
    const bases = [[1, 2], [1, 3], [2, 3], [1, 4], [3, 4], [1, 5], [2, 5], [3, 5], [4, 5]]
    const [a, b] = bases[pick(0, bases.length - 1)], k = pick(2, 5)
    return text(`把 ${a * k}/${b * k} 约分成最简分数是多少？`, `${a}/${b}`,
      [fraction(a + 1, b), fraction(a, b + 1), fraction(a, b + 2)], pick)
  },
  pick => {
    const parts = pick(2, 9), each = pick(2, 5)
    return text(`把 ${parts * each} 个苹果平均分成 ${parts} 份，每份占总数的几分之几？`, `1/${parts}`,
      [`${parts}/1`, `1/${parts + 1}`, `${each}/${parts}`], pick)
  },
  pick => {
    const b = pick(2, 9), a = pick(1, b - 1)
    return text(`${a} 米长的绳子平均分成 ${b} 段，每段长多少米？（用最简分数表示）`, fraction(a, b),
      [fraction(b, a), fraction(a, b + 1), fraction(a + 1, b)], pick)
  },
  pick => {
    const den = pick(2, 10)
    let num = pick(1, den - 1)
    if (!pick(0, 1)) num = den + pick(1, 5)
    const answer = num < den ? '真分数' : '假分数'
    return text(`${num}/${den} 是什么分数？`, answer, ['真分数', '假分数', '带分数'].filter(x => x !== answer), pick)
  },
  pick => {
    const h = pick(1, 11)
    return text(`钟面上时针从 12 走到 ${h}，绕中心旋转了多少度？`, h * 30, [h * 30 + 30, h * 30 - 30, h * 60], pick)
  },
  pick => text('一个图形绕点 O 旋转后，形状和大小会改变吗？', '不会', ['会', '变大', '变小'], pick),
  pick => {
    const d = pick(5, 12), n1 = pick(1, d - 2), n2 = pick(1, d - 1 - n1)
    return text(`${n1}/${d} + ${n2}/${d} 等于多少？（用最简分数表示）`, fraction(n1 + n2, d),
      [fraction(n1 + n2, 2 * d), fraction(n1 + n2 + 1, d), fraction(n1 + n2, d + 1)], pick)
  },
  pick => {
    const d1 = pick(2, 5), d2 = d1 * pick(2, 3), n1 = pick(1, d1 - 1), n2 = pick(1, d2 - 1)
    const n = n1 * (d2 / d1) + n2
    return text(`${n1}/${d1} + ${n2}/${d2} 等于多少？（用最简分数表示）`, fraction(n, d2),
      [`${n1 + n2}/${d1 + d2}`, `${n}/${d2 + 1}`, `${n + 1}/${d2}`], pick)
  },
  pick => {
    const items = [
      ['折线统计图不仅能表示数量的多少，还能反映数量的什么？', '增减变化', ['大小比较', '排列顺序', '颜色变化']],
      ['要比较两组数据的增减变化情况，最好选用什么统计图？', '复式折线统计图', ['单式条形统计图', '复式条形统计图', '扇形统计图']],
      ['只表示一组数据的变化趋势，选用什么统计图比较合适？', '折线统计图', ['条形统计图', '扇形统计图', '统计表']]
    ]
    const [prompt, answer, wrong] = items[pick(0, 2)]
    return text(prompt, answer, wrong, pick)
  },
  pick => {
    const a = pick(5, 20), b = pick(1, a - 1)
    return text(`某地 1 月平均气温是 ${a}℃，2 月降到了 ${b}℃，2 月比 1 月低多少摄氏度？`, a - b,
      [a + b, a - b + 1, a - b - 1], pick)
  },
  pick => {
    const n = pick(3, 27)
    let k = 1, capacity = 3
    while (capacity < n) { k++; capacity *= 3 }
    return text(`有 ${n} 个零件，其中 1 个次品略轻，用天平至少称几次能保证找出次品？`, k,
      [k + 1, Math.max(1, k - 1), k + 2], pick)
  }
]

// 六年级上册：分数乘法、位置与方向、分数除法、比、圆、百分数、扇形统计图、数与形
const g6a = [
  pick => {
    const a = pick(1, 5), b = pick(2, 9), c = pick(1, 5), d = pick(2, 9)
    return text(`${a}/${b} × ${c}/${d} 等于多少？（用最简分数表示）`, fraction(a * c, b * d),
      [fraction(a * c, b + d), fraction(a + c, b * d), fraction(a * c + 1, b * d), fraction(a * c, b * d + 1)], pick)
  },
  pick => {
    const pairs = [[2, 3], [3, 4], [2, 5], [3, 5], [4, 5], [3, 7], [5, 6]]
    const [a, b] = pairs[pick(0, pairs.length - 1)]
    if (pick(0, 1)) return text(`${a}/${b} 的倒数是多少？`, fraction(b, a), [`${a}/${b}`, '1', '没有倒数'], pick)
    return text('1 的倒数是多少？', 1, [0, 2, '没有倒数'], pick)
  },
  pick => {
    const dirs = ['北偏东', '北偏西', '南偏东', '南偏西']
    const opposite = {北偏东: '南偏西', 北偏西: '南偏东', 南偏东: '北偏西', 南偏西: '北偏东'}
    const dir = dirs[pick(0, 3)], deg = pick(10, 80), dist = pick(1, 9) * 50
    return text(`A 在 B 的${dir} ${deg}° 方向 ${dist} 米处，B 在 A 的什么方向？`,
      `${opposite[dir]} ${deg}°`, [`${dir} ${deg}°`, `${opposite[dir]} ${180 - deg}°`, `${dir} ${180 - deg}°`], pick)
  },
  pick => text('地图上通常是按什么方向确定方向的？', '上北下南、左西右东', ['上南下北、左东右西', '上东下西、左北右南', '没有固定方向'], pick),
  pick => {
    const scale = [100, 200, 500, 1000][pick(0, 3)], cm = pick(1, 9), meters = cm * scale / 100
    return text(`在比例尺是 1:${scale} 的地图上，量得两地相距 ${cm} 厘米，实际距离是多少米？`, meters,
      [cm * scale, cm * scale / 10, meters * 10], pick)
  },
  pick => {
    const a = pick(1, 5), b = pick(2, 9), c = pick(1, 5), d = pick(2, 9)
    return text(`${a}/${b} ÷ ${c}/${d} 等于多少？（用最简分数表示）`, fraction(a * d, b * c),
      [`${a * c}/${b * d}`, `${a + c}/${b + d}`, `${a * d}/${b + c}`], pick)
  },
  pick => {
    const b = pick(2, 9), a = pick(1, b - 1), k = pick(2, 5)
    return text(`${a}/${b} 米长的绳子平均分成 ${k} 段，每段长多少米？（用最简分数表示）`, fraction(a, b * k),
      [`${a}/${b + k}`, fraction(a * k, b), `${a}/${b * k + 1}`], pick)
  },
  pick => {
    const k = pick(2, 5), n = pick(2, 9), part = pick(2, 8)
    return text(`一个数的 ${k}/${n} 是 ${part}，这个数是多少？（用最简分数表示）`, fraction(part * n, k),
      [fraction(part * k, n), fraction(part, n * k), fraction(part * (n + 1), k)], pick)
  },
  pick => {
    const k = pick(2, 6), a = pick(2, 9), b = pick(2, 9), g = gcd(a, b)
    return text(`化简比：${a * k} : ${b * k} = ?`, `${a / g}:${b / g}`,
      [`${a / g + 1}:${b / g}`, `${a / g}:${b / g + 1}`, `${b / g}:${a / g}`], pick)
  },
  pick => {
    const a = pick(1, 5)
    let b = pick(1, 5)
    if (b === a) b = a === 5 ? 4 : a + 1
    const unit = pick(2, 10), total = (a + b) * unit
    return text(`把 ${total} 个苹果按 ${a}:${b} 分给甲、乙两人，甲分到多少个？`, a * unit,
      [b * unit, a + b, total], pick)
  },
  pick => {
    const r = pick(1, 8), kind = pick(0, 2)
    if (kind === 0) {
      return text(`一个圆的半径是 ${r} 厘米，直径是多少厘米？`, 2 * r, [r, 3 * r, 2 * r + 1], pick)
    }
    const c = round(2 * 3.14 * r), area = round(3.14 * r * r)
    if (kind === 1) {
      return text(`一个圆的半径是 ${r} 厘米，周长是多少厘米？（π 取 3.14）`, c,
        [area, c + 1, round(3.14 * r)], pick)
    }
    return text(`一个圆的半径是 ${r} 厘米，面积是多少平方厘米？（π 取 3.14）`, area,
      [c, area + 1, round(3.14 * 2 * r * r)], pick)
  },
  pick => {
    const d = pick(1, 9)
    return text(`把 0.${d} 化成百分数是多少？`, `${d * 10}%`,
      [`${d}%`, `${d * 100}%`, `${d * 10 + 10}%`], pick)
  },
  pick => {
    const pairs = [[1, 2, '50%'], [1, 4, '25%'], [3, 4, '75%'], [1, 5, '20%'], [3, 5, '60%'], [7, 10, '70%']]
    const [a, b, answer] = pairs[pick(0, pairs.length - 1)]
    return text(`把 ${a}/${b} 化成百分数是多少？`, answer, [`${a}%`, `${b}%`, `${a * 10}%`], pick)
  },
  pick => {
    const absent = pick(1, 5), present = 50 - absent
    return text(`六年级共 50 人，今天有 ${absent} 人请假，今天的出勤率是多少？`, `${present * 2}%`,
      [`${absent * 2}%`, `${present}%`, `${present * 2 - 2}%`], pick)
  },
  pick => {
    const price = pick(2, 20) * 10, discount = pick(6, 9)
    return text(`一件商品原价 ${price} 元，打 ${discount} 折后是多少元？`, price * discount / 10,
      [price - price * discount / 10, price, price * discount / 10 + 10], pick)
  },
  pick => {
    const pct = pick(1, 9) * 10, angle = pct * 3.6
    if (pick(0, 1)) {
      return text(`扇形统计图中，某部分占 ${pct}%，它对应的圆心角是多少度？`, angle,
        [angle + 36, 360 - angle, angle / 2], pick)
    }
    return text(`一个扇形的圆心角是 ${angle}°，它占整个圆的百分之几？`, `${pct}%`,
      [`${pct + 10}%`, `${Math.max(10, pct - 10)}%`, `${360 - pct}%`], pick)
  },
  pick => {
    const n = pick(2, 10)
    if (pick(0, 1)) {
      const series = n <= 4 ? Array.from({length: n}, (_, i) => 2 * i + 1).join(' + ') : `1 + 3 + 5 + … + ${2 * n - 1}`
      return text(`${series} 等于多少？`, n * n,
        [n * (n + 1), n * n + 1, n * n - n], pick)
    }
    return text(`第 ${n} 个三角形数是多少？`, n * (n + 1) / 2,
      [n * n, n * (n + 1) / 2 + n, n * (n + 1)], pick)
  },
  pick => arith({a: pick(11, 99) / 10, b: pick(2, 9), op: '×'}, pick),
  pick => {
    const b = pick(2, 9), q = pick(2, 12)
    return arith({a: b * q, b, op: '÷'}, pick)
  }
]

// 六年级下册：负数、百分数应用、圆柱与圆锥、比例、鸽巢问题、整理与复习
const g6b = [
  pick => {
    const a = pick(1, 15)
    if (pick(0, 1)) {
      return text(`气温是零下 ${a}℃，用负数表示是多少？`, `-${a}℃`, [`${a}℃`, `-${a + 1}℃`, `+${a}℃`], pick)
    }
    return text(`比 0 小 ${a} 的数是正数还是负数？`, '负数', ['正数', '0', '无法确定'], pick)
  },
  pick => {
    const a = -pick(1, 15), b = pick(1, 15), c = -pick(1, 15), list = [a, b, c]
    const max = Math.max(...list)
    return text(`在 ${list.join('、')} 中，最大的数是多少？`, max,
      [Math.min(...list), 0, max + 1], pick)
  },
  pick => {
    const low = pick(1, 10), high = pick(1, 10)
    return text(`某地今天最高气温 ${high}℃，最低气温零下 ${low}℃，温差是多少摄氏度？`, high + low,
      [high - low, Math.max(high, low), high + low + 1], pick)
  },
  pick => {
    const price = pick(2, 20) * 10, discount = pick(6, 9)
    return text(`一件商品原价 ${price} 元，打 ${discount} 折后是多少元？`, price * discount / 10,
      [price - price * discount / 10, price, price * discount / 10 + 10], pick)
  },
  pick => {
    const original = pick(2, 20) * 10, discount = pick(5, 9), after = original * discount / 10
    return text(`一件商品打 ${discount} 折后是 ${after} 元，原价是多少元？`, original,
      [original + 10, original - 10, after], pick)
  },
  pick => {
    const last = pick(2, 10) * 5, now = last * 6 / 5
    return text(`今年小麦产量比去年增产二成，去年产量 ${last} 吨，今年产量多少吨？`, now,
      [last / 5, last, now + 10], pick)
  },
  pick => {
    const principal = pick(1, 10) * 100, rate = [2, 3, 4, 5][pick(0, 3)], interest = principal * rate * 2 / 100
    return text(`本金 ${principal} 元，年利率 ${rate}%，按单利存 2 年，到期利息是多少元？`, interest,
      [principal * rate / 100, interest + principal, interest + 10], pick)
  },
  pick => {
    const r = pick(1, 6), h = pick(1, 10), answer = round(3.14 * r * r * h)
    return text(`圆柱底面半径是 ${r} 厘米，高是 ${h} 厘米，体积是多少立方厘米？（π 取 3.14）`, answer,
      [round(3.14 * r * r * h * 3), round(3.14 * r * r * h + 10), round(3.14 * 2 * r * h)], pick)
  },
  pick => {
    const r = pick(1, 6), h = pick(1, 9)
    if ((r * r * h) % 3) return null
    const answer = round(3.14 * r * r * h / 3)
    return text(`圆锥底面半径是 ${r} 厘米，高是 ${h} 厘米，体积是多少立方厘米？（π 取 3.14）`, answer,
      [round(3.14 * r * r * h), round(answer + 10), round(answer * 2)], pick)
  },
  pick => {
    const d = pick(1, 8), h = pick(1, 10), answer = round(3.14 * d * h)
    return text(`圆柱底面直径是 ${d} 厘米，高是 ${h} 厘米，侧面积是多少平方厘米？（π 取 3.14）`, answer,
      [round(3.14 * d * h * 2), round(3.14 * d * d / 4 * h), round(3.14 * d * h + 10)], pick)
  },
  pick => text('等底等高的圆柱和圆锥，圆柱的体积是圆锥的几倍？', '3 倍', ['2 倍', '6 倍', '1/3'], pick),
  pick => {
    const a = pick(2, 9), b = pick(2, 9), k = pick(2, 6), x = a * k
    return text(`解比例：${a} : ${b} = x : ${b * k}，x 等于多少？`, x, [x + b, x - b, x + k], pick)
  },
  pick => {
    const items = [
      ['速度一定，路程和时间成什么比例？', '正比例'],
      ['路程一定，速度和时间成什么比例？', '反比例'],
      ['单价一定，总价和数量成什么比例？', '正比例'],
      ['总价一定，单价和数量成什么比例？', '反比例'],
      ['工作效率一定，工作总量和工作时间成什么比例？', '正比例']
    ]
    const [prompt, answer] = items[pick(0, items.length - 1)]
    return text(prompt, answer, ['正比例', '反比例', '不成比例'].filter(x => x !== answer), pick)
  },
  pick => {
    const scale = [1000, 2000, 5000, 10000][pick(0, 3)], cm = pick(1, 9), meters = cm * scale / 100
    return text(`在比例尺是 1:${scale} 的地图上，量得两地相距 ${cm} 厘米，实际距离是多少米？`, meters,
      [cm * scale / 10, meters * 10, meters + 10], pick)
  },
  pick => text('把图形按 2:1 放大，放大后的图形面积是原来的几倍？', 4, [2, 8, 3], pick),
  pick => {
    const drawers = pick(3, 9), per = pick(4, 12), total = (per - 1) * drawers + 1
    return text(`把 ${total} 个球放进 ${drawers} 个抽屉，总有一个抽屉至少放进多少个球？`, per,
      [per - 1, per + 1, total - drawers], pick)
  },
  pick => {
    const colors = pick(3, 6), answer = colors + 1
    return text(`从装有 ${colors} 种不同颜色球的盒子里摸球，至少摸出几个球才能保证有 2 个球颜色相同？`, answer,
      [colors, colors + 2, colors * 2], pick)
  },
  pick => {
    const items = [
      ['把 3/4 化成百分数是多少？', '75%', ['34%', '43%', '7.5%']],
      ['一个正方体的棱长总和是 36 厘米，它的棱长是多少厘米？', 3, [6, 9, 12]],
      ['一个圆的周长是 12.56 厘米，它的半径是多少厘米？（π 取 3.14）', 2, [4, 6.28, 3]],
      ['把 0.25 化成最简分数是多少？', '1/4', ['1/2', '2/5', '4/1']]
    ]
    const [prompt, answer, wrong] = items[pick(0, items.length - 1)]
    return text(prompt, answer, wrong, pick)
  },
  pick => arith({a: round(pick(11, 99) / 10), b: pick(2, 9), op: '×'}, pick),
  pick => {
    const b = pick(2, 9), q = pick(2, 12)
    return arith({a: b * q, b, op: '÷'}, pick)
  }
]

const banks = {g1a, g1b, g2a, g2b, g3a, g3b, g4a, g4b, g5a, g5b, g6a, g6b}

function signature(q) {
  if (isText(q)) return 'text|' + q.prompt
  return [q.a, q.op, q.b, q.c ?? '', q.op2 ?? ''].join('|')
}

export function nextQuestion(level = 'g4a', previous = null, rng = Math.random) {
  const pick = (low, high) => Math.min(high, low + Math.floor(rng() * (high - low + 1)))
  const bank = Object.hasOwn(banks, level) ? banks[level] : g4a
  let q = null
  for (let tries = 0; tries < 40 && !q; tries++) {
    q = bank[pick(0, bank.length - 1)](pick)
  }
  if (!q) {
    for (const make of bank) {
      q = make(pick)
      if (q) break
    }
  }
  if (!q) q = arith({a: 1, b: 1, op: '+'}, pick)
  if (previous && signature(q) === signature(previous)) {
    for (let tries = 0; tries < 8; tries++) {
      const candidate = bank[pick(0, bank.length - 1)](pick)
      if (candidate && signature(candidate) !== signature(previous)) {
        q = candidate
        break
      }
    }
  }
  return q
}
