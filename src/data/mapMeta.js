export const CATEGORIES = [
  {
    id: 'card',
    name: '证件卡类',
    short: '卡',
    color: '#2f5f8a',
    soft: '#e7eff7',
  },
  {
    id: 'electronics',
    name: '电子产品',
    short: '电',
    color: '#255f4c',
    soft: '#e5f0eb',
  },
  {
    id: 'keys',
    name: '钥匙',
    short: '钥',
    color: '#b6682c',
    soft: '#faecdc',
  },
  {
    id: 'umbrella',
    name: '雨伞水杯',
    short: '伞',
    color: '#745b8f',
    soft: '#f0eaf6',
  },
  {
    id: 'clothing',
    name: '衣物',
    short: '衣',
    color: '#8a6347',
    soft: '#f4e9df',
  },
  {
    id: 'books',
    name: '书籍资料',
    short: '书',
    color: '#6b7f3a',
    soft: '#eef2df',
  },
  {
    id: 'sports',
    name: '运动器材',
    short: '球',
    color: '#b65c3a',
    soft: '#f7e6df',
  },
  {
    id: 'other',
    name: '其他',
    short: '物',
    color: '#6b6b63',
    soft: '#efeee8',
  },
]

export const CATEGORY_MAP = Object.fromEntries(CATEGORIES.map((category) => [category.id, category]))

export const ALL_CATEGORY = {
  id: 'all',
  name: '全部',
  short: '全',
  color: '#255f4c',
  soft: '#e5f0eb',
}

export const LANDMARKS = [
  { name: '图书馆', x: 58.5, y: 67.2 },
  { name: '综合大楼', x: 54.5, y: 77.8 },
  { name: 'B 教学楼', x: 65.5, y: 62.8 },
  { name: '第一田径场', x: 35.2, y: 75.2 },
  { name: '学生活动中心', x: 44.3, y: 65.6 },
  { name: '钱江湾生活区', x: 71.5, y: 35.2 },
  { name: '金沙港生活区', x: 18.2, y: 38.5 },
  { name: '文体中心', x: 30.3, y: 66.0 },
  { name: '艺术设计学院', x: 49.0, y: 83.7 },
  { name: '鸽子广场', x: 75.3, y: 77.2 },
  { name: '南大门 · 飞翔门', x: 52.2, y: 88.2 },
  { name: '北大门 · 凯旋门', x: 52.0, y: 54.8 },
]

export function nearestLandmark(x, y) {
  let best = LANDMARKS[0]
  let bestDistance = Number.POSITIVE_INFINITY
  LANDMARKS.forEach((landmark) => {
    const dx = (x - landmark.x) * 1.35
    const dy = y - landmark.y
    const distance = dx * dx + dy * dy
    if (distance < bestDistance) {
      bestDistance = distance
      best = landmark
    }
  })
  return best
}

/**
 * 地图地标到发布表单地点字典的映射。
 * 只映射语义明确的地标，拿不准的留给用户在选点弹窗里手动选择。
 */
export function locationIdForLandmark(name) {
  if (!name) return ''
  if (name.includes('图书馆')) return 'lib'
  if (name.includes('教学楼')) return 'bld2'
  if (name.includes('田径场') || name.includes('文体中心')) return 'gym'
  if (name.includes('生活区')) return 'dorm'
  return ''
}
