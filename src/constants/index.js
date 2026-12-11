/**
 * 全局业务常量
 * 状态、文案、颜色集中在此，避免散落在组件里
 */

export const STATUS_MAP = {
  pending_review: {
    label: '待审核',
    tone: 'warning',
    color: '#b8781f',
    bg: '#fdf4e3',
    border: '#f2ddb4',
    desc: '已提交，等待值班人员核对信息',
  },
  available: {
    label: '招领中',
    tone: 'success',
    color: '#166b57',
    bg: '#ebf5f1',
    border: '#c6e3d9',
    desc: '信息已上架，失主可以检索并提交认领',
  },
  claiming: {
    label: '认领审核中',
    tone: 'info',
    color: '#3f6fa8',
    bg: '#eef3f9',
    border: '#cfdff0',
    desc: '已有失主提交申请，等待值班人员核验',
  },
  returned: {
    label: '已归还',
    tone: 'neutral',
    color: '#5e726b',
    bg: '#f1f4f2',
    border: '#dde5e1',
    desc: '物品已交还失主，流程结束',
  },
  removed: {
    label: '已下架',
    tone: 'danger',
    color: '#c8483f',
    bg: '#fbeeed',
    border: '#f2cfcc',
    desc: '信息已下架，不再对外展示',
  },
}

/** 公开列表可见状态 */
export const PUBLIC_STATUSES = ['available', 'claiming', 'returned']

export const STATUS_ORDER = ['pending_review', 'available', 'claiming', 'returned', 'removed']

export const TIME_RANGES = [
  { value: 'today', label: '今天' },
  { value: '3d', label: '近 3 天' },
  { value: '7d', label: '近 7 天' },
  { value: '30d', label: '近 30 天' },
  { value: 'all', label: '全部时间' },
]

export const SORT_OPTIONS = [
  { value: 'latest', label: '最新拾获' },
  { value: 'oldest', label: '最早拾获' },
  { value: 'popular', label: '最多浏览' },
]

export const CLAIM_STATUS_MAP = {
  pending: { label: '待审核', color: '#b8781f', bg: '#fdf4e3' },
  need_more: { label: '待补证', color: '#3f6fa8', bg: '#eef3f9' },
  approved: { label: '已通过', color: '#166b57', bg: '#ebf5f1' },
  rejected: { label: '未通过', color: '#c8483f', bg: '#fbeeed' },
}

export const CATEGORY_FALLBACK = {
  id: 'other',
  name: '其他',
  color: '#6b7a75',
}

export const ROLE_MAP = {
  student: '学生',
  admin: '值班管理员',
}

export const PAGE_SIZE = 12

export const DEMO_ACCOUNTS = [
  { account: '2412190701', password: '123456', name: '陈嘉禾', role: 'student', note: '失主视角，已有认领记录' },
  { account: '2412190702', password: '123456', name: '李思远', role: 'student', note: '拾得者视角，发布过多条拾物' },
  { account: '2412190703', password: '123456', name: '王雨桐', role: 'student', note: '综合视角，有已归还记录' },
  { account: '2412190704', password: '123456', name: '赵子涵', role: 'student', note: '新用户，数据较少' },
  { account: 'T2026001', password: 'admin123', name: '周明远', role: 'admin', note: '管理后台，审核与字典维护' },
]
