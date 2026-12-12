/**
 * 物品图像：优先使用用户上传的图片，其次按物品编号取专属静物图，
 * 最后回落到分类静物图。图片均放在 public/items，按需加载，不写入 localStorage。
 */

const ITEM_PHOTOS = {
  LF20261210001: 'LF20261210001.jpg',
  LF20261210011: 'LF20261210011.jpg',
  LF20261209002: 'LF20261209002.jpg',
  LF20261208003: 'LF20261208003.jpg',
  LF20261208004: 'LF20261208004.jpg',
  LF20261207005: 'LF20261207005.jpg',
  LF20261206006: 'LF20261206006.jpg',
  LF20261205007: 'LF20261205007.jpg',
  LF20261204008: 'LF20261204008.jpg',
  LF20261203009: 'LF20261203009.jpg',
  LF20261210010: 'LF20261210010.jpg',
  LF20261125021: 'LF20261125021.jpg',
  LF20261122022: 'LF20261122022.jpg',
  LF20261201049: 'LF20261201049.jpg',
  LF20261207048: 'LF20261207048.jpg',
  LF20261125046: 'LF20261125046.jpg',
  LF20261124047: 'LF20261124047.jpg',
  LF20261114045: 'LF20261114045.jpg',
  LF20261118034: 'LF20261118034.jpg',
  LF20261122050: 'LF20261118034.jpg',
  LF20261203032: 'LF20261203032.jpg',
  LF20261126035: 'LF20261126035.jpg',
  LF20261130044: 'LF20261130044.jpg',
}

const CATEGORY_PHOTOS = {
  electronics: 'cat-electronics.jpg',
  umbrella: 'cat-umbrella.jpg',
  card: 'cat-card.jpg',
  keys: 'cat-keys.jpg',
  books: 'cat-books.jpg',
  clothing: 'cat-clothing.jpg',
  sports: 'cat-sports.jpg',
  other: 'cat-other.jpg',
}

const BASE = import.meta.env.BASE_URL || '/'

function asset(file) {
  return `${BASE.replace(/\/$/, '')}/items/${file}`
}

export function hasItemPhoto(item) {
  return Boolean(item && (item.images?.[0] || ITEM_PHOTOS[item.id] || CATEGORY_PHOTOS[item.category]))
}

export function itemPhoto(item) {
  if (!item) return ''
  if (Array.isArray(item.images) && item.images[0]) return item.images[0]
  const specific = ITEM_PHOTOS[item.id]
  if (specific) return asset(specific)
  const category = CATEGORY_PHOTOS[item.category]
  return category ? asset(category) : ''
}

export function categoryPhoto(category) {
  const file = CATEGORY_PHOTOS[category]
  return file ? asset(file) : ''
}

export function itemArchiveNo(item) {
  return item?.id ? String(item.id).replace(/^LF/, '') : ''
}
