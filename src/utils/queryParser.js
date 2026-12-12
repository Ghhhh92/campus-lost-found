/**
 * A3 一句话寻物：把自然语言解析成可编辑的查询条件
 *
 * 设计取舍：
 * - 纯前端规则解析，不依赖任何外部 NLP 接口，演示零网络依赖；
 * - 解析结果全部落到结构化 conditions，用户可以逐项修改，避免"黑箱搜索"；
 * - 识别不了的部分不猜，明确提示"未识别"，交给用户手动补。
 */

const WEEK_MAP = { 一: 1, 二: 2, 三: 3, 四: 4, 五: 5, 六: 6, 日: 7, 天: 7 }

const PERIODS = [
  { key: 'dawn', words: ['凌晨'], from: 0, to: 5, label: '凌晨' },
  { key: 'morning', words: ['早上', '早晨', '上午', '清晨'], from: 6, to: 11, label: '上午' },
  { key: 'noon', words: ['中午', '正午'], from: 11, to: 13, label: '中午' },
  { key: 'afternoon', words: ['下午', '午后'], from: 13, to: 18, label: '下午' },
  { key: 'evening', words: ['傍晚'], from: 17, to: 19, label: '傍晚' },
  { key: 'night', words: ['晚上', '夜里', '晚间', '晚自习后'], from: 18, to: 23, label: '晚上' },
]

/** 物品词典：命中后同时决定分类与检索关键词 */
const OBJECT_DICT = [
  {
    cat: 'electronics',
    words: [
      '无线耳机',
      '蓝牙耳机',
      '耳机',
      '充电宝',
      '数据线',
      '充电线',
      'U盘',
      '优盘',
      '鼠标',
      '键盘',
      '手表',
      '手机',
      '平板',
      '电脑',
      '充电器',
    ],
  },
  { cat: 'card', words: ['校园卡', '一卡通', '学生证', '身份证', '银行卡', '饭卡', '借阅卡', '公交卡'] },
  { cat: 'books', words: ['教材', '课本', '笔记', '复习全书', '习题集', '资料', '书本', '真题', '实验报告'] },
  { cat: 'keys', words: ['钥匙串', '钥匙', '门禁卡'] },
  { cat: 'clothing', words: ['卫衣', '外套', '衣服', '围巾', '帽子', '手套', '羽绒服', 'T恤'] },
  { cat: 'sports', words: ['羽毛球拍', '球拍', '篮球', '足球', '跳绳', '护腕', '乒乓球拍', '瑜伽垫'] },
  { cat: 'umbrella', words: ['雨伞', '折叠伞', '伞', '保温杯', '水杯', '杯子', '水壶'] },
  { cat: 'other', words: ['眼镜', '钱包', '化妆包', '收纳盒', '耳机盒', '卡包', '背包', '书包'] },
]

const COLOR_WORDS = [
  '黑色',
  '白色',
  '深蓝色',
  '浅蓝色',
  '蓝色',
  '灰色',
  '银色',
  '棕色',
  '红色',
  '米色',
  '墨绿色',
  '绿色',
  '粉色',
  '黄色',
  '紫色',
]

const COLOR_GROUPS = {
  深色: ['黑色', '深蓝色', '深灰色', '墨绿色'],
  浅色: ['白色', '米色', '浅蓝色', '浅灰色'],
  暗色: ['黑色', '深蓝色', '深灰色'],
}

function pad(n) {
  return String(n).padStart(2, '0')
}

export function fmtDate(d) {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}

function startOfDay(d) {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate())
}

function addDays(d, n) {
  const next = new Date(d)
  next.setDate(next.getDate() + n)
  return next
}

function normalize(text) {
  return String(text || '')
    .replace(/[０-９]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 65248))
    .replace(/\s+/g, ' ')
    .trim()
}

/** 解析日期，返回 { date, text, label } */
function parseDate(text, now) {
  const today = startOfDay(now)

  const relative = [
    { words: ['大前天'], offset: -3, label: '大前天' },
    { words: ['前天'], offset: -2, label: '前天' },
    { words: ['昨天', '昨日', '昨儿'], offset: -1, label: '昨天' },
    { words: ['今天', '今日', '今儿'], offset: 0, label: '今天' },
  ]
  for (const item of relative) {
    const hit = item.words.find((w) => text.includes(w))
    if (hit) {
      const date = addDays(today, item.offset)
      return { date, text: hit, label: `${item.label} ${date.getMonth() + 1}-${date.getDate()}` }
    }
  }

  const daysAgo = text.match(/(\d{1,2})\s*天前/)
  if (daysAgo) {
    const date = addDays(today, -Number(daysAgo[1]))
    return { date, text: daysAgo[0], label: `${date.getMonth() + 1}-${date.getDate()}` }
  }

  const monthDay = text.match(/(\d{1,2})\s*月\s*(\d{1,2})\s*[日号]?/)
  if (monthDay) {
    const month = Number(monthDay[1])
    const day = Number(monthDay[2])
    let year = today.getFullYear()
    let date = new Date(year, month - 1, day)
    if (date.getTime() > today.getTime() + 86400000) {
      date = new Date(year - 1, month - 1, day)
    }
    return { date, text: monthDay[0], label: `${month}-${day}` }
  }

  const slash = text.match(/(\d{1,2})\s*\/\s*(\d{1,2})/)
  if (slash) {
    const month = Number(slash[1])
    const day = Number(slash[2])
    const date = new Date(today.getFullYear(), month - 1, day)
    return { date, text: slash[0], label: `${month}-${day}` }
  }

  const week = text.match(/(本周|这周|上周|上个星期|上星期|周|星期)([一二三四五六日天])/)
  if (week) {
    const prefix = week[1]
    const target = WEEK_MAP[week[2]]
    const current = today.getDay() === 0 ? 7 : today.getDay()
    const monday = addDays(today, 1 - current)
    let offset = target - 1
    if (prefix.startsWith('上')) offset -= 7
    const date = addDays(monday, offset)
    return {
      date,
      text: week[0],
      label: `${prefix}${week[2]} ${date.getMonth() + 1}-${date.getDate()}`,
    }
  }

  return null
}

function parsePeriod(text) {
  for (const p of PERIODS) {
    const hit = p.words.find((w) => text.includes(w))
    if (hit) return { ...p, text: hit }
  }
  return null
}

function parseLocation(text, locations) {
  const candidates = []
  for (const loc of locations) {
    const words = [loc.name, loc.short, ...(loc.aliases || [])].filter(Boolean)
    for (const w of words) {
      if (text.includes(w)) candidates.push({ loc, word: w, len: w.length })
    }
  }
  candidates.sort((a, b) => b.len - a.len)
  return candidates[0] || null
}

function parseObjects(text) {
  const hits = []
  for (const group of OBJECT_DICT) {
    for (const word of group.words) {
      if (text.includes(word)) hits.push({ cat: group.cat, word, len: word.length })
    }
  }
  hits.sort((a, b) => b.len - a.len)

  // 去掉被更长词包含的短词：命中「无线耳机」后就不再重复计「耳机」
  const unique = []
  for (const hit of hits) {
    if (unique.some((u) => u.word.includes(hit.word))) continue
    for (let i = unique.length - 1; i >= 0; i--) {
      if (hit.word.includes(unique[i].word)) unique.splice(i, 1)
    }
    unique.push(hit)
  }
  return unique
}

function parseColors(text) {
  const found = []
  for (const [group, list] of Object.entries(COLOR_GROUPS)) {
    if (text.includes(group)) found.push({ group, list })
  }
  const direct = COLOR_WORDS.filter((c) => text.includes(c))
  const colors = [...new Set([...found.flatMap((f) => f.list), ...direct])]
  return { colors, groups: found.map((f) => f.group), direct }
}

/**
 * 主入口
 * @param {string} raw 用户输入
 * @param {{ locations: Array, categories: Array }} meta 字典
 * @param {Date} now 便于测试注入
 */
export function parseQuery(raw, meta = { locations: [], categories: [] }, now = new Date()) {
  const text = normalize(raw)
  const conditions = {}
  const chips = []
  const warnings = []
  let score = 0

  if (!text) {
    return { conditions: {}, chips: [], warnings: ['请输入一句描述，例如：昨天下午在二教丢了深色耳机'], confidence: 0 }
  }

  const date = parseDate(text, now)
  const period = parsePeriod(text)
  if (date) {
    conditions.dateFrom = fmtDate(date.date)
    conditions.dateTo = fmtDate(date.date)
    score += 0.3
    const periodLabel = period ? ` ${period.label}` : ''
    chips.push({ key: 'date', label: `${date.label}${periodLabel}`, tone: 'brand' })
  } else if (period) {
    warnings.push('没有识别到具体日期，已按"全部时间"检索，可手动补充')
  } else {
    warnings.push('未识别到时间，已按"全部时间"检索')
  }

  if (period) {
    conditions.hourFrom = period.from
    conditions.hourTo = period.to
    if (!date) chips.push({ key: 'period', label: `时段：${period.label}`, tone: 'brand' })
  }

  const loc = parseLocation(text, meta.locations || [])
  if (loc) {
    conditions.locationId = loc.loc.id
    score += 0.3
    chips.push({ key: 'location', label: `地点：${loc.loc.name}`, tone: 'brand' })
  } else {
    warnings.push('未识别到地点，可在筛选中选择')
  }

  const objects = parseObjects(text)
  if (objects.length) {
    const categoryIds = [...new Set(objects.map((o) => o.cat))]
    conditions.categories = categoryIds
    conditions.keywords = [...new Set(objects.map((o) => o.word))].slice(0, 3)
    score += 0.2
    const names = categoryIds.map((id) => meta.categories?.find((c) => c.id === id)?.name || id)
    chips.push({ key: 'category', label: `类别：${names.join('/')}`, tone: 'brand' })
    chips.push({ key: 'keyword', label: `关键词：${conditions.keywords.join(' / ')}`, tone: 'neutral' })
  }

  const color = parseColors(text)
  if (color.colors.length) {
    conditions.colors = color.colors
    score += 0.2
    chips.push({
      key: 'color',
      label: `颜色：${color.groups.length ? `${color.groups.join('/')}（${color.colors.slice(0, 4).join('、')}）` : color.colors.join('、')}`,
      tone: 'neutral',
    })
  }

  return {
    conditions,
    chips,
    warnings,
    confidence: Math.min(1, Math.round(score * 10) / 10),
    rawText: text,
  }
}

/** 把条件转成一句可读的话，用于订阅列表 */
export function describeConditions(cond = {}, meta = {}) {
  const parts = []
  if (cond.dateFrom) {
    parts.push(cond.dateTo && cond.dateTo !== cond.dateFrom ? `${cond.dateFrom} 至 ${cond.dateTo}` : cond.dateFrom)
  }
  if (cond.hourFrom != null && cond.hourTo != null) {
    parts.push(`${pad(cond.hourFrom)}:00–${pad(cond.hourTo)}:00`)
  }
  if (cond.locationId) {
    const loc = (meta.locations || []).find((l) => l.id === cond.locationId)
    parts.push(loc?.name || cond.locationId)
  }
  if (cond.categories?.length) {
    const names = cond.categories.map((id) => (meta.categories || []).find((c) => c.id === id)?.name || id)
    parts.push(names.join('/'))
  }
  if (cond.colors?.length) parts.push(cond.colors.slice(0, 3).join('、'))
  if (cond.keywords?.length) parts.push(cond.keywords.join('、'))
  return parts.length ? parts.join(' · ') : '全部拾物'
}
