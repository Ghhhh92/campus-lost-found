/**
 * 订阅匹配：判断一条新上架物品是否命中用户保存的查询条件
 * 返回命中结果与可读的匹配理由，用于站内提醒文案
 */

export function dayStart(dateStr) {
  return new Date(`${dateStr}T00:00:00+08:00`).getTime()
}

export function dayEnd(dateStr) {
  return new Date(`${dateStr}T23:59:59+08:00`).getTime()
}

export function matchItem(item, cond = {}, locationMap = {}) {
  const reasons = []
  const time = new Date(item.foundAt).getTime()

  if (cond.dateFrom && time < dayStart(cond.dateFrom)) return { matched: false }
  if (cond.dateTo && time > dayEnd(cond.dateTo)) return { matched: false }

  if (cond.hourFrom != null || cond.hourTo != null) {
    const hour = new Date(item.foundAt).getHours()
    const from = cond.hourFrom ?? 0
    const to = cond.hourTo ?? 23
    if (hour < from || hour > to) return { matched: false }
    reasons.push(`时间：${String(from).padStart(2, '0')}:00–${String(to).padStart(2, '0')}:00`)
  } else if (cond.dateFrom) {
    reasons.push(`时间：${cond.dateFrom}${cond.dateTo && cond.dateTo !== cond.dateFrom ? ` 至 ${cond.dateTo}` : ''}`)
  }

  if (cond.categories?.length) {
    if (!cond.categories.includes(item.category)) return { matched: false }
    reasons.push(`类别：${item.categoryName || item.category}`)
  }

  if (cond.locationId) {
    if (item.locationId !== cond.locationId) return { matched: false }
    reasons.push(`地点：${locationMap[cond.locationId] || item.locationName || cond.locationId}`)
  }

  if (cond.colors?.length) {
    const hit = cond.colors.some((c) => item.color?.includes(c) || c.includes(item.color || ''))
    if (!hit) return { matched: false }
    reasons.push(`颜色：${item.color}`)
  }

  if (cond.keywords?.length) {
    const haystack = [item.title, item.description, ...(item.publicFeatures || [])]
      .join(' ')
      .toLowerCase()
    const hit = cond.keywords.filter((k) => haystack.includes(String(k).toLowerCase()))
    if (!hit.length) return { matched: false }
    reasons.push(`关键词：${hit.join('、')}`)
  }

  return { matched: true, reasons }
}
