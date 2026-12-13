const pad = (value) => String(value).padStart(2, '0')

export function formatDate(iso) {
  if (!iso) return '时间未填'
  const value = new Date(iso)
  if (Number.isNaN(value.getTime())) return '时间未填'

  const now = new Date()
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate())
  const target = new Date(value.getFullYear(), value.getMonth(), value.getDate())
  const diffDays = Math.round((today.getTime() - target.getTime()) / 86400000)
  const time = `${pad(value.getHours())}:${pad(value.getMinutes())}`

  if (diffDays === 0) return `今天 ${time}`
  if (diffDays === 1) return `昨天 ${time}`
  if (diffDays === 2) return `前天 ${time}`
  return `${value.getMonth() + 1} 月 ${value.getDate()} 日 ${time}`
}

export function formatDateTime(iso) {
  if (!iso) return '时间未填'
  const value = new Date(iso)
  if (Number.isNaN(value.getTime())) return '时间未填'
  return `${value.getMonth() + 1} 月 ${value.getDate()} 日 ${pad(value.getHours())}:${pad(value.getMinutes())}`
}

export function toDateTimeLocal(iso = new Date().toISOString()) {
  const value = new Date(iso)
  if (Number.isNaN(value.getTime())) return ''
  return `${value.getFullYear()}-${pad(value.getMonth() + 1)}-${pad(value.getDate())}T${pad(value.getHours())}:${pad(value.getMinutes())}`
}

export function clamp(value, min, max) {
  return Math.min(Math.max(value, min), max)
}

export function escapeHtml(value = '') {
  return String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#039;')
}
