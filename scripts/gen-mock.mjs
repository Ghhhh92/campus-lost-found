/**
 * 初始化数据生成器（可复现）
 * 运行：npm run mock:gen
 * 输出：src/mock/db.json
 *
 * 设计说明：
 * 1. 使用固定种子的 PRNG，保证每次生成的数据完全一致，便于答辩复现；
 * 2. 前 10 条为手工编排的"演示样本"，覆盖 A3 一句话寻物的完整剧情；
 * 3. 其余 40 条按模板批量生成，保证列表、筛选、分页有足够数据量。
 */

import { writeFileSync, mkdirSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = dirname(fileURLToPath(import.meta.url))
const OUT = resolve(__dirname, '../src/mock/db.json')

const SEED = 20261211

function mulberry32(a) {
  return function () {
    a |= 0
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}
const rand = mulberry32(SEED)
const pick = (arr) => arr[Math.floor(rand() * arr.length)]
const randInt = (min, max) => min + Math.floor(rand() * (max - min + 1))

const pad = (n) => String(n).padStart(2, '0')
const fmt = (d) =>
  `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}:00+08:00`
const fmtDate = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`

const ANCHOR = new Date('2026-12-11T09:00:00+08:00')
const daysAgo = (n, h = randInt(8, 20), m = randInt(0, 59)) => {
  const d = new Date(ANCHOR)
  d.setDate(d.getDate() - n)
  d.setHours(h, m, 0, 0)
  return d
}

/* ------------------------------------------------------------------ */
/* 字典                                                                */
/* ------------------------------------------------------------------ */

const categories = [
  { id: 'card', name: '证件卡类', en: 'Cards', color: '#3f6fa8' },
  { id: 'electronics', name: '电子产品', en: 'Electronics', color: '#166b57' },
  { id: 'books', name: '书籍资料', en: 'Books', color: '#b8781f' },
  { id: 'keys', name: '钥匙', en: 'Keys', color: '#8a6a3b' },
  { id: 'clothing', name: '衣物', en: 'Clothing', color: '#a85d6b' },
  { id: 'sports', name: '运动器材', en: 'Sports', color: '#3d7a5c' },
  { id: 'umbrella', name: '雨伞水杯', en: 'Umbrella', color: '#4a7dbf' },
  { id: 'other', name: '其他', en: 'Others', color: '#6b7a75' },
]

const locations = [
  { id: 'bld2', name: '第二教学楼', short: '二教', aliases: ['二教', '二教学楼', '教二', '第二教学楼'] },
  { id: 'lib', name: '图书馆', short: '图书馆', aliases: ['图书馆', '图书楼', '图书馆一楼', '图书馆三楼'] },
  { id: 'canteen', name: '第一食堂', short: '一食堂', aliases: ['一食堂', '食堂', '第一食堂', '饭堂'] },
  { id: 'gym', name: '体育馆', short: '体育馆', aliases: ['体育馆', '球场', '羽毛球馆', '健身房'] },
  { id: 'lab', name: '实验楼', short: '实验楼', aliases: ['实验楼', '实验室', '机房', '计算中心'] },
  { id: 'dorm', name: '东区宿舍', short: '东区宿舍', aliases: ['东区宿舍', '宿舍', '东区', '寝室'] },
]

const spots = {
  bld2: ['一楼大厅', '302 教室', '楼梯口', '二层自习区', '走廊长椅'],
  lib: ['一楼服务台', '三楼自习区', '借阅区', '存包柜旁', '二层靠窗座位'],
  canteen: ['一楼打饭窗口', '二楼靠窗餐桌', '餐具回收处', '门口台阶'],
  gym: ['羽毛球馆 3 号场', '看台', '器材室门口', '篮球场边'],
  lab: ['A305 机房', '一楼门厅', '电梯口', '实验室走廊'],
  dorm: ['6 号楼门厅', '洗衣房', '快递架旁', '楼梯间'],
}

const users = [
  {
    id: 'u1',
    name: '陈嘉禾',
    studentNo: '2412190701',
    role: 'student',
    college: '软件工程系',
    grade: '2024 级',
    avatarTone: '#166b57',
    phone: '138****2041',
    password: '123456',
  },
  {
    id: 'u2',
    name: '李思远',
    studentNo: '2412190702',
    role: 'student',
    college: '软件工程系',
    grade: '2024 级',
    avatarTone: '#3f6fa8',
    phone: '139****7782',
    password: '123456',
  },
  {
    id: 'u3',
    name: '王雨桐',
    studentNo: '2412190703',
    role: 'student',
    college: '计算机科学系',
    grade: '2023 级',
    avatarTone: '#a85d6b',
    phone: '137****5510',
    password: '123456',
  },
  {
    id: 'u4',
    name: '赵子涵',
    studentNo: '2412190704',
    role: 'student',
    college: '软件工程系',
    grade: '2024 级',
    avatarTone: '#b8781f',
    phone: '136****3308',
    password: '123456',
  },
  {
    id: 'u5',
    name: '周明远',
    studentNo: 'T2026001',
    role: 'admin',
    college: '后勤保障处 · 失物招领点',
    grade: '值班教师',
    avatarTone: '#33443e',
    phone: '0571-8888****',
    password: 'admin123',
  },
]

/* ------------------------------------------------------------------ */
/* 手工演示样本                                                        */
/* ------------------------------------------------------------------ */

const heroItems = [
  {
    id: 'LF20261210001',
    title: '黑色无线耳机（充电盒有贴纸）',
    category: 'electronics',
    color: '黑色',
    locationId: 'bld2',
    foundAt: fmt(daysAgo(1, 15, 40)),
    description:
      '下午巡楼时在 302 教室最后一排靠窗座位捡到，装在灰色充电盒里，盒盖有一张卡通贴纸。已放至二教一楼服务台，工作日 8:30—20:30 可领取。',
    publicFeatures: ['黑色入耳式', '灰色充电盒', '盒盖有贴纸'],
    secretFeature: '充电盒背面贴了一只蓝色小鲸鱼贴纸，右耳外壳有一道浅划痕',
    storage: '第二教学楼一楼服务台 A-02 号柜',
    status: 'available',
    publisherId: 'u2',
    views: 218,
    hero: true,
  },
  {
    id: 'LF20261210011',
    title: '黑色有线耳机（3.5mm 接口）',
    category: 'electronics',
    color: '黑色',
    locationId: 'bld2',
    foundAt: fmt(daysAgo(1, 14, 5)),
    description: '二教 302 教室讲台旁拾获，黑色有线耳机，3.5mm 圆孔插头，线材有使用痕迹。',
    publicFeatures: ['黑色', '有线', '3.5mm 接口'],
    secretFeature: '线材靠近插头处缠了一圈白色绝缘胶带',
    storage: '第二教学楼一楼服务台 A-03 号柜',
    status: 'available',
    publisherId: 'u4',
    views: 65,
    hero: true,
  },
  {
    id: 'LF20261209002',
    title: '白色蓝牙耳机（单只右耳）',
    category: 'electronics',
    color: '白色',
    locationId: 'lib',
    foundAt: fmt(daysAgo(2, 9, 20)),
    description: '图书馆三楼自习区桌面遗落，只有右耳一只，无充电盒。请描述耳机上的细节特征后认领。',
    publicFeatures: ['白色', '单只右耳', '无充电盒'],
    secretFeature: '耳机柄内侧刻有姓名缩写 "W.Y.T"',
    storage: '图书馆一楼服务台 B-11 号柜',
    status: 'available',
    publisherId: 'u3',
    views: 134,
    hero: true,
  },
  {
    id: 'LF20261208003',
    title: '深蓝色保温杯（500ml）',
    category: 'umbrella',
    color: '深蓝色',
    locationId: 'bld2',
    foundAt: fmt(daysAgo(3, 10, 15)),
    description: '二教二层自习区窗台拾获，杯身有轻微使用痕迹，杯底有防滑垫。',
    publicFeatures: ['深蓝色', '500ml', '直饮杯盖'],
    secretFeature: '杯盖内侧贴有一张写有 "考研加油" 的黄色便签',
    storage: '第二教学楼一楼服务台 A-05 号柜',
    status: 'available',
    publisherId: 'u2',
    views: 96,
    hero: true,
  },
  {
    id: 'LF20261208004',
    title: '校园一卡通（陈 * 禾）',
    category: 'card',
    color: '蓝色',
    locationId: 'canteen',
    foundAt: fmt(daysAgo(3, 12, 30)),
    description: '食堂二楼靠窗餐桌拾获，卡面姓名部分已做遮挡处理，已由本人领取。',
    publicFeatures: ['蓝色卡面', '2024 级本科生'],
    secretFeature: '卡号后四位 2041',
    storage: '第一食堂服务台',
    status: 'returned',
    publisherId: 'u4',
    views: 61,
    hero: true,
  },
  {
    id: 'LF20261207005',
    title: '钥匙串（三把钥匙 + 小熊挂件）',
    category: 'keys',
    color: '银色',
    locationId: 'dorm',
    foundAt: fmt(daysAgo(4, 19, 5)),
    description: '东区 6 号楼门厅地面拾到，三把钥匙，带一个棕色小熊挂件。',
    publicFeatures: ['三把钥匙', '棕色小熊挂件'],
    secretFeature: '其中一把钥匙柄上缠了红色胶带',
    storage: '东区宿舍管理室',
    status: 'claiming',
    publisherId: 'u1',
    views: 87,
    hero: true,
  },
  {
    id: 'LF20261206006',
    title: '考研数学复习全书（有笔记）',
    category: 'books',
    color: '米色',
    locationId: 'lib',
    foundAt: fmt(daysAgo(5, 16, 40)),
    description: '图书馆三楼自习区遗落，书内有大量荧光笔笔记，扉页已做遮挡。',
    publicFeatures: ['米色封面', '书脊有磨损', '内有笔记'],
    secretFeature: '第 128 页夹着一张蓝色便利贴，写着 "洛必达法则再练 10 题"',
    storage: '图书馆一楼服务台 B-03 号柜',
    status: 'available',
    publisherId: 'u3',
    views: 152,
    hero: true,
  },
  {
    id: 'LF20261205007',
    title: '黑色自动折叠伞',
    category: 'umbrella',
    color: '黑色',
    locationId: 'lab',
    foundAt: fmt(daysAgo(6, 18, 10)),
    description: '实验楼一楼门厅伞架遗留，自动伞，伞柄有磕碰痕迹。',
    publicFeatures: ['黑色', '自动折叠', '伞柄有磕碰'],
    secretFeature: '伞骨内侧用记号笔写了一个 "林" 字',
    storage: '实验楼一楼值班室',
    status: 'available',
    publisherId: 'u4',
    views: 73,
    hero: true,
  },
  {
    id: 'LF20261204008',
    title: '灰色连帽卫衣（L 码）',
    category: 'clothing',
    color: '灰色',
    locationId: 'gym',
    foundAt: fmt(daysAgo(7, 20, 25)),
    description: '体育馆看台拾获，L 码，无明显品牌标识，洗后有轻微起球。',
    publicFeatures: ['灰色', 'L 码', '连帽'],
    secretFeature: '左袖口内侧缝有一块姓名布标',
    storage: '体育馆器材室',
    status: 'available',
    publisherId: 'u1',
    views: 44,
    hero: true,
  },
  {
    id: 'LF20261203009',
    title: '羽毛球拍（李宁，黑色手胶）',
    category: 'sports',
    color: '黑色',
    locationId: 'gym',
    foundAt: fmt(daysAgo(8, 17, 50)),
    description: '羽毛球馆 3 号场拾获，已确认归还。',
    publicFeatures: ['李宁牌', '黑色手胶', '拍套为深蓝色'],
    secretFeature: '拍杆底部刻有 "WYT" 三个字母',
    storage: '体育馆器材室',
    status: 'returned',
    publisherId: 'u3',
    views: 118,
    hero: true,
  },
  {
    id: 'LF20261210010',
    title: '黑框眼镜（度数较高）',
    category: 'other',
    color: '黑色',
    locationId: 'bld2',
    foundAt: fmt(daysAgo(1, 18, 10)),
    description: '二教一楼大厅长椅拾获，黑色全框，镜片较厚，配深灰色镜盒。',
    publicFeatures: ['黑色全框', '深灰色镜盒'],
    secretFeature: '左镜腿内侧有白色划痕，镜盒里有一块浅蓝色眼镜布',
    storage: '第二教学楼一楼服务台 A-07 号柜',
    status: 'available',
    publisherId: 'u4',
    views: 52,
    hero: true,
  },
]

/* ------------------------------------------------------------------ */
/* 批量生成                                                            */
/* ------------------------------------------------------------------ */

const templates = {
  electronics: ['无线蓝牙耳机', '有线耳机', '充电宝', 'Type-C 数据线', 'U 盘', '无线鼠标', '电子手表', '耳机充电盒'],
  books: [
    '高等数学（上册）教材',
    '大学英语综合教程',
    '线性代数笔记本',
    '数据结构教材',
    '专业课实验报告册',
    '概率论习题集',
  ],
  card: ['校园一卡通', '学生证', '身份证', '银行卡', '图书借阅卡'],
  keys: ['宿舍钥匙', '钥匙串', '自行车钥匙', '柜子钥匙'],
  clothing: ['连帽卫衣', '针织围巾', '棒球帽', '手套', '防晒外套'],
  sports: ['羽毛球拍', '篮球', '跳绳', '护腕', '乒乓球拍'],
  umbrella: ['折叠雨伞', '长柄雨伞', '保温杯', '玻璃水杯', '运动水壶'],
  other: ['黑框眼镜', '钱包', '化妆包', '耳机收纳盒', '充电器'],
}

const colorPool = ['黑色', '白色', '深蓝色', '灰色', '银色', '棕色', '红色', '米色', '墨绿色']

const statusPool = [
  'removed',
  ...Array(23).fill('available'),
  ...Array(6).fill('pending_review'),
  ...Array(5).fill('claiming'),
  ...Array(4).fill('returned'),
]

const secretPool = [
  '内侧贴有姓名贴',
  '背面有卡通贴纸',
  '有轻微划痕',
  '夹层里有一张便签',
  '刻有姓名缩写',
  '挂件上系了红绳',
  '底部有记号笔标记',
]

const catIds = categories.map((c) => c.id)
const generated = []
let seq = 21

for (let i = 0; i < 39; i++) {
  const category = catIds[i % catIds.length]
  const location = locations[(i * 3 + 1) % locations.length]
  const title = pick(templates[category])
  const color = pick(colorPool)
  const status = statusPool[i] ?? 'available'
  const day = randInt(2, 30)
  const d = daysAgo(day)
  generated.push({
    id: `LF${fmtDate(d).replaceAll('-', '')}${String(seq).padStart(3, '0')}`,
    title: `${color}${title}`,
    category,
    color,
    locationId: location.id,
    foundAt: fmt(d),
    description: `在${location.name}${pick(spots[location.id])}拾到，外观${color}，请失主描述物品的独有特征后提交认领申请。`,
    publicFeatures: [color, pick(['外观完好', '有使用痕迹', '带收纳套', '无明显标识'])],
    secretFeature: pick(secretPool),
    storage: `${location.name}${pick(['服务台', '值班室', '管理室'])}待领区`,
    status,
    publisherId: pick(['u1', 'u2', 'u3', 'u4']),
    views: randInt(12, 320),
    hero: false,
  })
  seq++
}

const items = [...heroItems, ...generated]

/* ------------------------------------------------------------------ */
/* 认领申请                                                            */
/* ------------------------------------------------------------------ */

const claims = [
  {
    id: 'CL20261208001',
    itemId: 'LF20261208004',
    applicantId: 'u1',
    applicantName: '陈嘉禾',
    reason: '这是我周二中午在食堂二楼吃饭时落在桌上的校园卡，卡号后四位 2041。',
    evidence: '卡号后四位 2041，卡面有一道从右上角到中间的小划痕',
    contact: '138****2041',
    status: 'approved',
    createdAt: fmt(daysAgo(2, 14, 10)),
    reviewedAt: fmt(daysAgo(2, 16, 30)),
    reviewerId: 'u5',
    reviewNote: '信息核对一致，已当面交还。',
  },
  {
    id: 'CL20261208002',
    itemId: 'LF20261207005',
    applicantId: 'u1',
    applicantName: '陈嘉禾',
    reason: '钥匙串像我室友的，他周四晚上说钥匙丢了，我帮他先登记一下。',
    evidence: '三把钥匙，小熊挂件',
    contact: '138****2041',
    status: 'need_more',
    createdAt: fmt(daysAgo(3, 20, 12)),
    reviewedAt: fmt(daysAgo(3, 21, 0)),
    reviewerId: 'u5',
    reviewNote: '请补充：挂件颜色、钥匙柄上的标记，以及本人学生证照片。',
  },
  {
    id: 'CL20261207003',
    itemId: 'LF20261203009',
    applicantId: 'u3',
    applicantName: '王雨桐',
    reason: '周三在羽毛球馆 3 号场打球，走的时候把拍子落在场边了。',
    evidence: '拍杆底部刻有 WYT，手胶是上周刚换的黑色',
    contact: '137****5510',
    status: 'approved',
    createdAt: fmt(daysAgo(6, 19, 0)),
    reviewedAt: fmt(daysAgo(6, 20, 15)),
    reviewerId: 'u5',
    reviewNote: '刻字与描述一致，已归还。',
  },
  {
    id: 'CL20261206004',
    itemId: 'LF20261205007',
    applicantId: 'u2',
    applicantName: '李思远',
    reason: '周五晚去实验楼交作业，出来下雨，伞可能落在门厅了。',
    evidence: '黑色自动伞，伞柄有磕碰',
    contact: '139****7782',
    status: 'rejected',
    createdAt: fmt(daysAgo(5, 21, 30)),
    reviewedAt: fmt(daysAgo(5, 22, 0)),
    reviewerId: 'u5',
    reviewNote: '伞骨内侧标记为 "林"，与申请人信息不符，暂不予通过。',
  },
  {
    id: 'CL20261209005',
    itemId: 'LF20261209002',
    applicantId: 'u4',
    applicantName: '赵子涵',
    reason: '周二上午在图书馆三楼自习，走的时候只收了一只耳机。',
    evidence: '白色右耳，耳机柄内侧有姓名缩写',
    contact: '136****3308',
    status: 'pending',
    createdAt: fmt(daysAgo(1, 10, 5)),
    reviewedAt: null,
    reviewerId: null,
    reviewNote: '',
  },
  {
    id: 'CL20261210006',
    itemId: 'LF20261210011',
    applicantId: 'u3',
    applicantName: '王雨桐',
    reason: '周四下午在 302 上完课，耳机好像忘在座位上了。',
    evidence: '黑色入耳式，充电盒是灰色的',
    contact: '137****5510',
    status: 'pending',
    createdAt: fmt(daysAgo(1, 8, 45)),
    reviewedAt: null,
    reviewerId: null,
    reviewNote: '',
  },
]

/* 依据认领结果回填物品状态，保证数据自洽 */
for (const claim of claims) {
  const item = items.find((it) => it.id === claim.itemId)
  if (!item) continue
  if (claim.status === 'approved') item.status = 'returned'
  else if (claim.status === 'pending' || claim.status === 'need_more') item.status = 'claiming'
}

/* ------------------------------------------------------------------ */
/* 站内消息                                                            */
/* ------------------------------------------------------------------ */

const notifications = [
  {
    id: 'NT001',
    userId: 'u1',
    type: 'claim',
    title: '认领申请已通过',
    content: '你申请的「校园一卡通（陈 * 禾）」已通过审核，请携带学生证到第一食堂服务台领取。',
    relatedId: 'LF20261208004',
    read: true,
    createdAt: fmt(daysAgo(2, 16, 32)),
  },
  {
    id: 'NT002',
    userId: 'u1',
    type: 'claim',
    title: '认领申请需要补充材料',
    content: '「钥匙串（三把钥匙 + 小熊挂件）」的认领申请需要补充：挂件颜色、钥匙柄上的标记。',
    relatedId: 'LF20261207005',
    read: false,
    createdAt: fmt(daysAgo(3, 21, 2)),
  },
  {
    id: 'NT003',
    userId: 'u1',
    type: 'item',
    title: '你发布的物品已上架',
    content: '「灰色连帽卫衣（L 码）」已通过信息审核，现可在首页被检索到。',
    relatedId: 'LF20261204008',
    read: false,
    createdAt: fmt(daysAgo(6, 9, 10)),
  },
  {
    id: 'NT004',
    userId: 'u2',
    type: 'claim',
    title: '认领申请未通过',
    content: '你对「黑色自动折叠伞」的认领申请未通过：伞骨内侧标记与申请人信息不符。',
    relatedId: 'LF20261205007',
    read: false,
    createdAt: fmt(daysAgo(5, 22, 1)),
  },
  {
    id: 'NT005',
    userId: 'u3',
    type: 'system',
    title: '欢迎使用拾光',
    content: '你可以用一句话描述丢失经过，系统会自动帮你生成筛选条件，并在有匹配拾物时提醒你。',
    relatedId: null,
    read: true,
    createdAt: fmt(daysAgo(10, 9, 0)),
  },
]

/* ------------------------------------------------------------------ */
/* 输出                                                                */
/* ------------------------------------------------------------------ */

const db = {
  meta: {
    version: 1,
    seed: SEED,
    generatedAt: fmt(ANCHOR),
    anchorDate: fmtDate(ANCHOR),
    note: '模拟数据，仅用于课程演示，人物与事件均为虚构',
  },
  categories,
  locations,
  users,
  items,
  claims,
  notifications,
  subscriptions: [],
  stats: {
    totalItems: items.length,
    returned: items.filter((i) => i.status === 'returned').length,
    available: items.filter((i) => i.status === 'available').length,
    pendingReview: items.filter((i) => i.status === 'pending_review').length,
  },
}

mkdirSync(dirname(OUT), { recursive: true })
writeFileSync(OUT, JSON.stringify(db, null, 2), 'utf8')

console.log(`[mock] 已生成 ${items.length} 条物品、${claims.length} 条认领、${notifications.length} 条消息 -> ${OUT}`)
