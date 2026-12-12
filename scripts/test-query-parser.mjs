/**
 * A3 一句话寻物的解析回归测试
 * 运行：node scripts/test-query-parser.mjs
 */
import { readFileSync } from 'node:fs'
import { resolve, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { parseQuery, describeConditions } from '../src/utils/queryParser.js'

const __dirname = dirname(fileURLToPath(import.meta.url))
const db = JSON.parse(readFileSync(resolve(__dirname, '../src/mock/db.json'), 'utf8'))
const meta = { locations: db.locations, categories: db.categories }
const now = new Date('2026-12-11T09:00:00+08:00')

const cases = [
  [
    '昨天下午在二教丢了深色耳机',
    {
      dateFrom: '2026-12-10',
      locationId: 'bld2',
      categories: ['electronics'],
      colors: ['黑色', '深蓝色', '深灰色', '墨绿色'],
      keywords: ['耳机'],
    },
  ],
  [
    '今天上午在图书馆丢了校园卡',
    { dateFrom: '2026-12-11', locationId: 'lib', categories: ['card'], keywords: ['校园卡'] },
  ],
  [
    '12月8日晚上体育馆丢了一串钥匙',
    { dateFrom: '2026-12-08', locationId: 'gym', categories: ['keys'], keywords: ['钥匙'] },
  ],
  [
    '前天中午在一食堂丢了雨伞',
    { dateFrom: '2026-12-09', locationId: 'canteen', categories: ['umbrella'], keywords: ['雨伞'] },
  ],
]

let failed = 0
for (const [text, expect] of cases) {
  const result = parseQuery(text, meta, now)
  const cond = result.conditions
  const problems = []
  for (const [key, value] of Object.entries(expect)) {
    if (Array.isArray(value)) {
      const actual = cond[key] || []
      if (!value.every((v) => actual.includes(v))) problems.push(`${key} 期望包含 ${value}，实际 ${actual}`)
    } else if (cond[key] !== value) {
      problems.push(`${key} 期望 ${value}，实际 ${cond[key]}`)
    }
  }
  if (problems.length) {
    failed++
    console.log(`✗ ${text}`)
    problems.forEach((p) => console.log(`   - ${p}`))
  } else {
    console.log(`✓ ${text}`)
    console.log(`   条件：${describeConditions(cond, meta)}`)
  }
}

const edge = parseQuery('我丢了一个东西', meta, now)
console.log(`\n边界用例「我丢了一个东西」：识别度 ${edge.confidence}，提示 ${edge.warnings.length} 条`)
console.log(edge.warnings.map((w) => `   · ${w}`).join('\n'))

if (failed) {
  console.error(`\n${failed} 个用例未通过`)
  process.exit(1)
}
console.log('\n全部用例通过')
