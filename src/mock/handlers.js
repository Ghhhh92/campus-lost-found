/**
 * Mock 接口处理器
 *
 * 约定：
 * - 每个处理器返回纯数据，由适配器包装成 { code, data, message }
 * - 抛 ApiError 表示业务错误，由适配器转成 HTTP 错误
 * - 所有写操作都会 persist()，刷新页面不丢数据
 */
import { getDB, persist, resetDB, nextSeq } from './db'
import { matchItem, dayStart, dayEnd } from './matcher'
import { PUBLIC_STATUSES } from '@/constants'

export class ApiError extends Error {
  constructor(status, message) {
    super(message)
    this.status = status
  }
}

const nowISO = () => new Date().toISOString()
const today = () => {
  const d = new Date()
  const p = (n) => String(n).padStart(2, '0')
  return `${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}`
}

function resolveUser(config) {
  const raw =
    config.headers?.Authorization ||
    config.headers?.authorization ||
    (typeof config.headers?.get === 'function' ? config.headers.get('Authorization') : null)
  if (!raw) return null
  const token = String(raw).replace(/^Bearer\s+/i, '')
  const id = token.replace(/^mock-token-/, '')
  return getDB().users.find((u) => u.id === id) || null
}

function requireUser(ctx) {
  if (!ctx.user) throw new ApiError(401, '登录状态已失效，请重新登录')
  return ctx.user
}

function requireAdmin(ctx) {
  const user = requireUser(ctx)
  if (user.role !== 'admin') throw new ApiError(403, '没有该操作的权限')
  return user
}

function publicUser(user) {
  if (!user) return null
  const { password, ...safe } = user
  return safe
}

function decorate(item, viewer) {
  const db = getDB()
  const category = db.categories.find((c) => c.id === item.category)
  const location = db.locations.find((l) => l.id === item.locationId)
  const publisher = db.users.find((u) => u.id === item.publisherId)
  const result = {
    ...item,
    categoryName: category?.name || '其他',
    categoryColor: category?.color || '#6b7a75',
    locationName: location?.name || '未知地点',
    publisher: publisher
      ? { id: publisher.id, name: publisher.name, college: publisher.college, grade: publisher.grade }
      : null,
    claimCount: db.claims.filter((c) => c.itemId === item.id && c.status !== 'rejected').length,
  }
  if (viewer?.role !== 'admin' && viewer?.id !== item.publisherId) {
    delete result.secretFeature
  }
  return result
}

function notify(userId, type, title, content, relatedId = null) {
  const db = getDB()
  db.notifications.unshift({
    id: `NT${Date.now().toString(36)}${Math.floor(Math.random() * 1000)}`,
    userId,
    type,
    title,
    content,
    relatedId,
    read: false,
    createdAt: nowISO(),
  })
}

/* ------------------------------------------------------------------ */
/* 认证与基础数据                                                       */
/* ------------------------------------------------------------------ */

function login(ctx) {
  const db = getDB()
  const { account, password } = ctx.body
  const user = db.users.find((u) => u.studentNo === String(account).trim() || u.name === String(account).trim())
  if (!user || user.password !== password) {
    throw new ApiError(401, '账号或密码不正确，请检查后重试')
  }
  return { token: `mock-token-${user.id}`, user: publicUser(user) }
}

function me(ctx) {
  return publicUser(requireUser(ctx))
}

function meta() {
  const db = getDB()
  const visible = db.items.filter((i) => ['available', 'claiming'].includes(i.status))
  const countBy = (key) =>
    visible.reduce((acc, cur) => {
      acc[cur[key]] = (acc[cur[key]] || 0) + 1
      return acc
    }, {})
  return {
    categories: db.categories.map((c) => ({ ...c, count: countBy('category')[c.id] || 0 })),
    locations: db.locations.map((l) => ({ ...l, count: countBy('locationId')[l.id] || 0 })),
    totalVisible: visible.length,
    returned: db.items.filter((i) => i.status === 'returned').length,
  }
}

/* ------------------------------------------------------------------ */
/* 物品                                                                */
/* ------------------------------------------------------------------ */

function listItems(ctx) {
  const db = getDB()
  const { query } = ctx
  let list = db.items.slice()

  const isAdminScope = query.scope === 'admin'
  if (isAdminScope) {
    requireAdmin(ctx)
  } else {
    const status = query.status
    if (status && status !== 'all') {
      list = list.filter((i) => i.status === status)
    } else if (status === 'all') {
      list = list.filter((i) => PUBLIC_STATUSES.includes(i.status))
    } else {
      list = list.filter((i) => ['available', 'claiming'].includes(i.status))
    }
  }

  if (isAdminScope && query.status && query.status !== 'all') {
    list = list.filter((i) => i.status === query.status)
  }

  if (query.category && query.category !== 'all') {
    list = list.filter((i) => i.category === query.category)
  }
  if (query.locationId && query.locationId !== 'all') {
    list = list.filter((i) => i.locationId === query.locationId)
  }
  if (query.keyword) {
    const kw = String(query.keyword).trim().toLowerCase()
    list = list.filter((i) =>
      [i.title, i.description, i.color, ...(i.publicFeatures || []), i.secretFeature]
        .join(' ')
        .toLowerCase()
        .includes(kw)
    )
  }
  if (query.dateFrom) {
    list = list.filter((i) => new Date(i.foundAt).getTime() >= dayStart(query.dateFrom))
  }
  if (query.dateTo) {
    list = list.filter((i) => new Date(i.foundAt).getTime() <= dayEnd(query.dateTo))
  }
  if (query.hourFrom != null || query.hourTo != null) {
    const from = query.hourFrom != null ? Number(query.hourFrom) : 0
    const to = query.hourTo != null ? Number(query.hourTo) : 23
    list = list.filter((i) => {
      const h = new Date(i.foundAt).getHours()
      return h >= from && h <= to
    })
  }
  if (query.colors) {
    const colors = String(query.colors).split(',').filter(Boolean)
    if (colors.length) {
      list = list.filter((i) => colors.some((c) => (i.color || '').includes(c) || c.includes(i.color || '')))
    }
  }

  const sort = query.sort || 'latest'
  list.sort((a, b) => {
    if (sort === 'oldest') return new Date(a.foundAt).getTime() - new Date(b.foundAt).getTime()
    if (sort === 'popular') return (b.views || 0) - (a.views || 0)
    return new Date(b.foundAt).getTime() - new Date(a.foundAt).getTime()
  })

  const total = list.length
  const page = Math.max(1, Number(query.page) || 1)
  const pageSize = Math.min(48, Number(query.pageSize) || 12)
  const start = (page - 1) * pageSize
  const paged = list.slice(start, start + pageSize).map((i) => decorate(i, ctx.user))

  return { list: paged, total, page, pageSize, hasMore: start + pageSize < total }
}

function getItem(ctx) {
  const db = getDB()
  const item = db.items.find((i) => i.id === ctx.params.id)
  if (!item) throw new ApiError(404, '该物品不存在或已被删除')

  const isOwner = ctx.user?.id === item.publisherId
  const isAdmin = ctx.user?.role === 'admin'
  if (['pending_review', 'removed'].includes(item.status) && !isOwner && !isAdmin) {
    throw new ApiError(403, '该信息尚未公开，暂时无法查看')
  }

  item.views = (item.views || 0) + 1
  persist()

  const related = db.items
    .filter((i) => i.id !== item.id && i.category === item.category && ['available', 'claiming'].includes(i.status))
    .slice(0, 3)
    .map((i) => decorate(i, ctx.user))

  return { ...decorate(item, ctx.user), related, isOwner, isAdmin }
}

function createItem(ctx) {
  const db = getDB()
  const user = requireUser(ctx)
  if (user.role === 'admin') throw new ApiError(403, '管理员账号不用于发布拾物')

  const {
    title,
    category,
    color,
    locationId,
    mapPoint = null,
    mapLandmark = '',
    foundAt,
    description,
    publicFeatures = [],
    secretFeature,
    storage,
    images = [],
  } = ctx.body

  if (!title || String(title).trim().length < 4) throw new ApiError(400, '物品名称至少 4 个字')
  if (!db.categories.some((c) => c.id === category)) throw new ApiError(400, '请选择物品分类')
  if (!db.locations.some((l) => l.id === locationId)) throw new ApiError(400, '请选择拾获地点')
  if (!foundAt) throw new ApiError(400, '请选择拾获时间')
  if (!description || String(description).trim().length < 10)
    throw new ApiError(400, '公开描述至少 10 个字，便于失主判断')
  if (!secretFeature || String(secretFeature).trim().length < 4)
    throw new ApiError(400, '请填写至少一项不公开的核验特征')
  if (images.length > 3) throw new ApiError(400, '最多上传 3 张图片')

  const mapPointValue =
    mapPoint && Number.isFinite(Number(mapPoint.x)) && Number.isFinite(Number(mapPoint.y))
      ? { x: Number(mapPoint.x), y: Number(mapPoint.y) }
      : null

  const id = `LF${today()}${String(db.items.length + 1).padStart(3, '0')}`
  const item = {
    id,
    title: String(title).trim(),
    category,
    color: color || '',
    locationId,
    mapPoint: mapPointValue,
    mapLandmark: String(mapLandmark || '').trim(),
    foundAt,
    description: String(description).trim(),
    publicFeatures: publicFeatures.filter(Boolean).slice(0, 6),
    secretFeature: String(secretFeature).trim(),
    storage: storage || '',
    images,
    status: 'pending_review',
    publisherId: user.id,
    views: 0,
    createdAt: nowISO(),
    updatedAt: nowISO(),
  }
  db.items.unshift(item)
  persist()
  return decorate(item, user)
}

function updateItem(ctx) {
  const db = getDB()
  const user = requireUser(ctx)
  const item = db.items.find((i) => i.id === ctx.params.id)
  if (!item) throw new ApiError(404, '物品不存在')

  const { action, note = '' } = ctx.body
  const isAdmin = user.role === 'admin'
  const isOwner = user.id === item.publisherId

  if (!isAdmin) {
    if (!isOwner || action !== 'withdraw') throw new ApiError(403, '没有该操作的权限')
    item.status = 'removed'
    item.updatedAt = nowISO()
    // 撤销发布时连带关闭进行中的认领，避免后台留下“物品已下架、申请仍待审”的孤儿记录
    db.claims
      .filter((c) => c.itemId === item.id && ['pending', 'need_more'].includes(c.status))
      .forEach((c) => {
        c.status = 'rejected'
        c.reviewedAt = nowISO()
        c.reviewNote = '发布者已撤销该信息，申请自动关闭'
        notify(c.applicantId, 'claim', '认领申请已关闭', `「${item.title}」已被发布者撤销，申请自动关闭。`, item.id)
      })
    persist()
    return decorate(item, user)
  }

  const map = {
    approve: 'available',
    reject: 'removed',
    remove: 'removed',
    return: 'returned',
    restore: 'available',
  }
  const nextStatus = map[action]
  if (!nextStatus) throw new ApiError(400, '未知的审核操作')

  item.status = nextStatus
  item.reviewedAt = nowISO()
  item.reviewerId = user.id
  item.reviewNote = note
  item.updatedAt = nowISO()

  if (action === 'approve') {
    item.publishedAt = nowISO()
    // 订阅匹配：新物品上架后触发站内提醒
    const locationMap = Object.fromEntries(db.locations.map((l) => [l.id, l.name]))
    for (const sub of db.subscriptions) {
      if (!sub.enabled) continue
      const result = matchItem(
        { ...item, categoryName: db.categories.find((c) => c.id === item.category)?.name },
        sub.conditions,
        locationMap
      )
      if (result.matched) {
        sub.hitCount = (sub.hitCount || 0) + 1
        sub.lastHitAt = nowISO()
        notify(
          sub.userId,
          'match',
          '有新的拾物可能与你有关',
          `「${item.title}」命中你保存的查询「${sub.rawText}」。匹配依据：${result.reasons.join('；')}。`,
          item.id
        )
      }
    }
    if (item.publisherId) {
      notify(
        item.publisherId,
        'item',
        '你发布的物品已上架',
        `「${item.title}」已通过信息审核，现可在首页被检索到。`,
        item.id
      )
    }
  }

  if (action === 'reject' || action === 'remove') {
    notify(
      item.publisherId,
      'item',
      action === 'reject' ? '你发布的物品未通过审核' : '你发布的物品已下架',
      `「${item.title}」${note ? `：${note}` : '，如有疑问请联系失物招领点。'}`,
      item.id
    )
  }

  persist()
  return decorate(item, user)
}

/* ------------------------------------------------------------------ */
/* 我的                                                                */
/* ------------------------------------------------------------------ */

function myPublished(ctx) {
  const db = getDB()
  const user = requireUser(ctx)
  const list = db.items
    .filter((i) => i.publisherId === user.id)
    .sort((a, b) => new Date(b.createdAt || b.foundAt).getTime() - new Date(a.createdAt || a.foundAt).getTime())
    .map((i) => decorate(i, user))
  return { list, total: list.length }
}

function myClaims(ctx) {
  const db = getDB()
  const user = requireUser(ctx)
  const list = db.claims
    .filter((c) => c.applicantId === user.id)
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
    .map((c) => {
      const item = db.items.find((i) => i.id === c.itemId)
      return {
        ...c,
        item: item ? decorate(item, user) : null,
      }
    })
  return { list, total: list.length }
}

/* ------------------------------------------------------------------ */
/* 认领                                                                */
/* ------------------------------------------------------------------ */

function createClaim(ctx) {
  const db = getDB()
  const user = requireUser(ctx)
  if (user.role === 'admin') throw new ApiError(403, '管理员不能提交认领申请')

  const item = db.items.find((i) => i.id === ctx.params.id)
  if (!item) throw new ApiError(404, '物品不存在')
  if (item.status !== 'available') throw new ApiError(409, '该物品当前不可认领，可能已有人在审核中')

  const existed = db.claims.find(
    (c) => c.itemId === item.id && c.applicantId === user.id && ['pending', 'need_more'].includes(c.status)
  )
  if (existed) throw new ApiError(409, '你已提交过该物品的认领申请，请等待审核')

  const { reason, evidence, contact } = ctx.body
  if (!reason || String(reason).trim().length < 10) throw new ApiError(400, '请描述遗失经过，至少 10 个字')
  if (!evidence || String(evidence).trim().length < 6) throw new ApiError(400, '请填写至少一项只有失主知道的特征')

  const claim = {
    id: `CL${today()}${String(db.claims.length + 1).padStart(3, '0')}`,
    itemId: item.id,
    applicantId: user.id,
    applicantName: user.name,
    reason: String(reason).trim(),
    evidence: String(evidence).trim(),
    contact: contact || user.phone,
    status: 'pending',
    createdAt: nowISO(),
    reviewedAt: null,
    reviewerId: null,
    reviewNote: '',
  }
  db.claims.unshift(claim)
  item.status = 'claiming'
  item.updatedAt = nowISO()

  notify(
    user.id,
    'claim',
    '认领申请已提交',
    `你申请的「${item.title}」已提交，值班人员会在 1 个工作日内核验。`,
    item.id
  )
  notify(
    item.publisherId,
    'claim',
    '你的拾物有新的认领申请',
    `「${item.title}」收到一份认领申请，等待值班人员审核。`,
    item.id
  )

  persist()
  return claim
}

function listClaims(ctx) {
  const db = getDB()
  const user = requireUser(ctx)
  if (user.role !== 'admin') throw new ApiError(403, '没有查看认领队列的权限')

  let list = db.claims.slice()
  if (ctx.query.status && ctx.query.status !== 'all') {
    list = list.filter((c) => c.status === ctx.query.status)
  }
  list.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
  return {
    list: list.map((c) => {
      const item = db.items.find((i) => i.id === c.itemId)
      return {
        ...c,
        item: item ? decorate(item, user) : null,
      }
    }),
    total: list.length,
  }
}

function reviewClaim(ctx) {
  const db = getDB()
  const admin = requireAdmin(ctx)
  const claim = db.claims.find((c) => c.id === ctx.params.id)
  if (!claim) throw new ApiError(404, '认领申请不存在')
  const item = db.items.find((i) => i.id === claim.itemId)
  if (!item) throw new ApiError(404, '关联物品不存在')

  const { action, note = '' } = ctx.body
  if (!['approve', 'reject', 'need_more'].includes(action)) throw new ApiError(400, '未知的审核操作')

  claim.reviewedAt = nowISO()
  claim.reviewerId = admin.id
  claim.reviewNote = note

  if (action === 'approve') {
    claim.status = 'approved'
    item.status = 'returned'
    item.updatedAt = nowISO()
    db.claims
      .filter((c) => c.itemId === item.id && c.id !== claim.id && ['pending', 'need_more'].includes(c.status))
      .forEach((c) => {
        c.status = 'rejected'
        c.reviewNote = '物品已归还其他申请人'
        c.reviewedAt = nowISO()
        notify(c.applicantId, 'claim', '认领申请未通过', `「${item.title}」已由其他申请人完成核验并领取。`, item.id)
      })
    notify(
      claim.applicantId,
      'claim',
      '认领申请已通过',
      `「${item.title}」核验通过，请携带学生证到${item.storage || '失物招领点'}领取。`,
      item.id
    )
    notify(item.publisherId, 'item', '你发布的物品已归还', `「${item.title}」已完成交还，感谢你的拾金不昧。`, item.id)
  } else if (action === 'reject') {
    claim.status = 'rejected'
    const others = db.claims.some(
      (c) => c.itemId === item.id && c.id !== claim.id && ['pending', 'need_more'].includes(c.status)
    )
    if (!others) item.status = 'available'
    notify(
      claim.applicantId,
      'claim',
      '认领申请未通过',
      `「${item.title}」：${note || '所提供特征与物品不符。'}`,
      item.id
    )
  } else {
    claim.status = 'need_more'
    notify(
      claim.applicantId,
      'claim',
      '认领申请需要补充材料',
      `「${item.title}」：${note || '请补充更多物品特征。'}`,
      item.id
    )
  }

  persist()
  return claim
}

/* ------------------------------------------------------------------ */
/* 消息                                                                */
/* ------------------------------------------------------------------ */

function listNotifications(ctx) {
  const db = getDB()
  const user = requireUser(ctx)
  const list = db.notifications
    .filter((n) => n.userId === user.id)
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
  return { list, unread: list.filter((n) => !n.read).length }
}

function readNotification(ctx) {
  const db = getDB()
  const user = requireUser(ctx)
  const n = db.notifications.find((x) => x.id === ctx.params.id && x.userId === user.id)
  if (!n) throw new ApiError(404, '消息不存在')
  n.read = true
  persist()
  return n
}

function readAllNotifications(ctx) {
  const db = getDB()
  const user = requireUser(ctx)
  db.notifications.forEach((n) => {
    if (n.userId === user.id) n.read = true
  })
  persist()
  return { ok: true }
}

/* ------------------------------------------------------------------ */
/* 订阅                                                                */
/* ------------------------------------------------------------------ */

function listSubscriptions(ctx) {
  const db = getDB()
  const user = requireUser(ctx)
  return {
    list: db.subscriptions.filter((s) => s.userId === user.id),
  }
}

function createSubscription(ctx) {
  const db = getDB()
  const user = requireUser(ctx)
  const { rawText, conditions, title } = ctx.body
  if (!conditions) throw new ApiError(400, '查询条件为空，无法保存')

  const existed = db.subscriptions.find((s) => s.userId === user.id && s.rawText === rawText)
  if (existed) throw new ApiError(409, '相同的查询已订阅，无需重复保存')

  const sub = {
    id: `SB${Date.now().toString(36)}`,
    userId: user.id,
    rawText: rawText || '自定义查询',
    title: title || rawText || '自定义查询',
    conditions,
    enabled: true,
    hitCount: 0,
    createdAt: nowISO(),
    lastHitAt: null,
  }
  db.subscriptions.unshift(sub)
  persist()
  return sub
}

function deleteSubscription(ctx) {
  const db = getDB()
  const user = requireUser(ctx)
  const idx = db.subscriptions.findIndex((s) => s.id === ctx.params.id && s.userId === user.id)
  if (idx < 0) throw new ApiError(404, '订阅不存在')
  db.subscriptions.splice(idx, 1)
  persist()
  return { ok: true }
}

function toggleSubscription(ctx) {
  const db = getDB()
  const user = requireUser(ctx)
  const sub = db.subscriptions.find((s) => s.id === ctx.params.id && s.userId === user.id)
  if (!sub) throw new ApiError(404, '订阅不存在')
  sub.enabled = !sub.enabled
  persist()
  return sub
}

/* ------------------------------------------------------------------ */
/* 字典维护                                                            */
/* ------------------------------------------------------------------ */

function listDictionaryCategories(ctx) {
  requireAdmin(ctx)
  const db = getDB()
  return { list: db.categories.map((c) => ({ ...c, itemCount: db.items.filter((i) => i.category === c.id).length })) }
}

function createDictionaryCategory(ctx) {
  requireAdmin(ctx)
  const db = getDB()
  const { name, color } = ctx.body
  if (!name || !String(name).trim()) throw new ApiError(400, '请填写分类名称')
  const id = nextSeq('c', db.categories)
  const category = { id, name: String(name).trim(), en: '', color: color || '#6b7a75' }
  db.categories.push(category)
  persist()
  return category
}

function updateDictionaryCategory(ctx) {
  requireAdmin(ctx)
  const db = getDB()
  const category = db.categories.find((c) => c.id === ctx.params.id)
  if (!category) throw new ApiError(404, '分类不存在')
  const { name, color } = ctx.body
  if (name !== undefined) category.name = String(name).trim()
  if (color !== undefined) category.color = color
  persist()
  return category
}

function deleteDictionaryCategory(ctx) {
  requireAdmin(ctx)
  const db = getDB()
  const category = db.categories.find((c) => c.id === ctx.params.id)
  if (!category) throw new ApiError(404, '分类不存在')
  if (db.items.some((i) => i.category === category.id)) throw new ApiError(409, '该分类下仍有物品，不能删除')
  db.categories = db.categories.filter((c) => c.id !== category.id)
  persist()
  return { ok: true }
}

function listDictionaryLocations(ctx) {
  requireAdmin(ctx)
  const db = getDB()
  return { list: db.locations.map((l) => ({ ...l, itemCount: db.items.filter((i) => i.locationId === l.id).length })) }
}

function createDictionaryLocation(ctx) {
  requireAdmin(ctx)
  const db = getDB()
  const { name, short, aliases = [] } = ctx.body
  if (!name || !String(name).trim()) throw new ApiError(400, '请填写地点名称')
  const id = nextSeq('loc', db.locations)
  const location = {
    id,
    name: String(name).trim(),
    short: String(short || name)
      .trim()
      .slice(0, 8),
    aliases: (Array.isArray(aliases) ? aliases : [aliases]).filter(Boolean),
  }
  db.locations.push(location)
  persist()
  return location
}

function updateDictionaryLocation(ctx) {
  requireAdmin(ctx)
  const db = getDB()
  const location = db.locations.find((l) => l.id === ctx.params.id)
  if (!location) throw new ApiError(404, '地点不存在')
  const { name, short, aliases } = ctx.body
  if (name !== undefined) location.name = String(name).trim()
  if (short !== undefined) location.short = String(short).trim()
  if (aliases !== undefined) location.aliases = (Array.isArray(aliases) ? aliases : [aliases]).filter(Boolean)
  persist()
  return location
}

function deleteDictionaryLocation(ctx) {
  requireAdmin(ctx)
  const db = getDB()
  const location = db.locations.find((l) => l.id === ctx.params.id)
  if (!location) throw new ApiError(404, '地点不存在')
  if (db.items.some((i) => i.locationId === location.id)) throw new ApiError(409, '该地点下仍有物品，不能删除')
  db.locations = db.locations.filter((l) => l.id !== location.id)
  persist()
  return { ok: true }
}

/* ------------------------------------------------------------------ */
/* 管理概览与系统                                                        */
/* ------------------------------------------------------------------ */

function overview(ctx) {
  requireAdmin(ctx)
  const db = getDB()
  const byStatus = db.items.reduce((acc, i) => {
    acc[i.status] = (acc[i.status] || 0) + 1
    return acc
  }, {})
  const pendingClaims = db.claims.filter((c) => c.status === 'pending').length
  const pendingItems = db.items.filter((i) => i.status === 'pending_review').length

  const last7 = Array.from({ length: 7 }, (_, idx) => {
    const d = new Date()
    d.setDate(d.getDate() - (6 - idx))
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
    return {
      date: key,
      label: `${d.getMonth() + 1}/${d.getDate()}`,
      count: db.items.filter((i) => String(i.foundAt).slice(0, 10) === key).length,
    }
  })

  const byLocation = db.locations.map((l) => ({
    ...l,
    count: db.items.filter((i) => i.locationId === l.id).length,
  }))

  const returned = db.items.filter((i) => i.status === 'returned').length
  const total = db.items.length

  return {
    byStatus,
    pendingClaims,
    pendingItems,
    totalItems: total,
    returned,
    returnRate: total ? Math.round((returned / total) * 100) : 0,
    last7,
    byLocation,
    recentClaims: db.claims.slice(0, 5).map((c) => {
      const item = db.items.find((i) => i.id === c.itemId)
      return { ...c, itemTitle: item?.title || '—' }
    }),
  }
}

function reset(ctx) {
  requireAdmin(ctx)
  resetDB()
  return { ok: true, message: '演示数据已恢复到初始状态' }
}

/* ------------------------------------------------------------------ */
/* 路由表                                                              */
/* ------------------------------------------------------------------ */

/** @type {Array<[string, RegExp, (ctx: any) => any, string[]?]>} */
const routes = [
  ['POST', /^\/auth\/login$/, login],
  ['GET', /^\/auth\/me$/, me],
  ['GET', /^\/meta$/, meta],
  ['GET', /^\/items$/, listItems],
  ['POST', /^\/items$/, createItem],
  ['GET', /^\/items\/([^/]+)$/, getItem, ['id']],
  ['PATCH', /^\/items\/([^/]+)$/, updateItem, ['id']],
  ['GET', /^\/my\/published$/, myPublished],
  ['GET', /^\/my\/claims$/, myClaims],
  ['POST', /^\/items\/([^/]+)\/claims$/, createClaim, ['id']],
  ['GET', /^\/claims$/, listClaims],
  ['PATCH', /^\/claims\/([^/]+)$/, reviewClaim, ['id']],
  ['GET', /^\/notifications$/, listNotifications],
  ['PATCH', /^\/notifications\/([^/]+)\/read$/, readNotification, ['id']],
  ['POST', /^\/notifications\/read-all$/, readAllNotifications],
  ['GET', /^\/subscriptions$/, listSubscriptions],
  ['POST', /^\/subscriptions$/, createSubscription],
  ['PATCH', /^\/subscriptions\/([^/]+)\/toggle$/, toggleSubscription, ['id']],
  ['DELETE', /^\/subscriptions\/([^/]+)$/, deleteSubscription, ['id']],
  ['GET', /^\/dictionary\/categories$/, listDictionaryCategories],
  ['POST', /^\/dictionary\/categories$/, createDictionaryCategory],
  ['PATCH', /^\/dictionary\/categories\/([^/]+)$/, updateDictionaryCategory, ['id']],
  ['DELETE', /^\/dictionary\/categories\/([^/]+)$/, deleteDictionaryCategory, ['id']],
  ['GET', /^\/dictionary\/locations$/, listDictionaryLocations],
  ['POST', /^\/dictionary\/locations$/, createDictionaryLocation],
  ['PATCH', /^\/dictionary\/locations\/([^/]+)$/, updateDictionaryLocation, ['id']],
  ['DELETE', /^\/dictionary\/locations\/([^/]+)$/, deleteDictionaryLocation, ['id']],
  ['GET', /^\/admin\/overview$/, overview],
  ['POST', /^\/system\/reset$/, reset],
]

export async function handleRequest(config) {
  const method = String(config.method || 'get').toUpperCase()
  const rawUrl = String(config.url || '')
  const path = rawUrl
    .replace(/^https?:\/\/[^/]+/, '')
    .replace(/^\/api/, '')
    .split('?')[0]

  let body = {}
  if (config.data) {
    if (typeof config.data === 'string') {
      try {
        body = JSON.parse(config.data)
      } catch {
        body = {}
      }
    } else {
      body = config.data
    }
  }

  for (const [m, pattern, handler, keys] of routes) {
    if (m !== method) continue
    const match = path.match(pattern)
    if (!match) continue
    const params = {}
    ;(keys || []).forEach((key, idx) => {
      params[key] = decodeURIComponent(match[idx + 1])
    })
    return handler({
      user: resolveUser(config),
      params,
      query: config.params || {},
      body,
      config,
    })
  }

  throw new ApiError(404, `Mock 接口未实现：${method} ${path}`)
}
