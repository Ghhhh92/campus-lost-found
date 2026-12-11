/**
 * Mock 数据库：以 db.json 为种子，运行时写入 localStorage
 *
 * 两个关键设计：
 * 1. 持久化：刷新页面数据不丢，演示可复现；
 * 2. 日期平移：种子数据以固定基准日生成，读取时整体平移到"今天"，
 *    保证无论什么时候演示，"昨天下午"这类相对时间都能对上，不用重新造数。
 */
import seed from './db.json'

const STORAGE_KEY = 'shiguang.db.v1'
const DAY = 86400000

let cache = null

const pad = (n) => String(n).padStart(2, '0')
const dateKey = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`

function shiftISO(value, days) {
  if (!value) return value
  const t = new Date(value).getTime()
  if (Number.isNaN(t)) return value
  return new Date(t + days * DAY).toISOString()
}

function shiftDB(db) {
  const from = db.meta.shiftedTo || db.meta.anchorDate
  const today = dateKey(new Date())
  const days = Math.round(
    (new Date(`${today}T00:00:00`).getTime() - new Date(`${from}T00:00:00`).getTime()) / DAY
  )
  if (!days) return false

  const fields = ['foundAt', 'createdAt', 'updatedAt', 'reviewedAt', 'publishedAt', 'lastHitAt']
  const walk = (rows = []) => {
    rows.forEach((row) => {
      fields.forEach((f) => {
        if (row[f]) row[f] = shiftISO(row[f], days)
      })
    })
  }
  walk(db.items)
  walk(db.claims)
  walk(db.notifications)
  walk(db.subscriptions)

  db.meta.shiftedTo = today
  return true
}

export function getDB() {
  if (cache) return cache
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (raw) {
      const parsed = JSON.parse(raw)
      if (parsed?.meta?.version === seed.meta.version) {
        cache = parsed
        if (shiftDB(cache)) persist()
        return cache
      }
    }
  } catch {
    /* 解析失败则回落到种子数据 */
  }
  cache = JSON.parse(JSON.stringify(seed))
  shiftDB(cache)
  persist()
  return cache
}

export function persist() {
  if (!cache) return
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(cache))
  } catch {
    /* 超出配额时静默失败，内存数据仍然可用 */
  }
}

export function resetDB() {
  cache = JSON.parse(JSON.stringify(seed))
  shiftDB(cache)
  persist()
  return cache
}

export function nextSeq(prefix, list) {
  const max = list.reduce((acc, cur) => {
    const n = Number(String(cur.id).replace(prefix, ''))
    return Number.isFinite(n) ? Math.max(acc, n) : acc
  }, 0)
  return `${prefix}${String(max + 1).padStart(3, '0')}`
}

export { seed }
