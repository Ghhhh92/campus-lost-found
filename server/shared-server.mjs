import { createServer } from 'node:http'
import { randomUUID } from 'node:crypto'
import { exec } from 'node:child_process'
import { mkdir, readFile, stat, writeFile } from 'node:fs/promises'
import { networkInterfaces } from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { MAP_SEED } from '../src/data/mapSeed.js'

const HERE = path.dirname(fileURLToPath(import.meta.url))
const ROOT = path.resolve(HERE, '..')
const DIST_DIR = path.join(ROOT, 'dist')
const DATA_DIR = path.join(HERE, 'data')
const DATA_FILE = path.join(DATA_DIR, 'map-items.json')

const PORT = Number(process.env.MAP_PORT || 5174)
const HOST = process.env.MAP_HOST || '0.0.0.0'
const MAX_BODY = 64 * 1024
const MAX_ITEMS = 500
const CATEGORY_IDS = new Set(['card', 'electronics', 'keys', 'umbrella', 'clothing', 'books', 'sports', 'other'])

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.ttf': 'font/ttf',
}

let storePromise = null

function seedState() {
  return {
    version: 1,
    updatedAt: new Date().toISOString(),
    items: MAP_SEED.map((item) => ({
      ...item,
      claimCount: 0,
    })),
  }
}

function normalizeState(raw) {
  if (!raw || !Array.isArray(raw.items)) {
    return seedState()
  }
  return {
    version: 1,
    updatedAt: raw.updatedAt || new Date().toISOString(),
    items: raw.items
      .filter((item) => item && typeof item.id === 'string')
      .slice(0, MAX_ITEMS)
      .map((item) => ({
        ...item,
        claimCount: Number.isFinite(Number(item.claimCount)) ? Number(item.claimCount) : 0,
        status: item.status === 'claimed' ? 'claimed' : 'waiting',
      })),
  }
}

async function persist(state) {
  await mkdir(DATA_DIR, { recursive: true })
  state.updatedAt = new Date().toISOString()
  await writeFile(DATA_FILE, `${JSON.stringify(state, null, 2)}\n`, 'utf8')
}

async function getStore() {
  if (!storePromise) {
    storePromise = (async () => {
      await mkdir(DATA_DIR, { recursive: true })
      try {
        const raw = await readFile(DATA_FILE, 'utf8')
        return normalizeState(JSON.parse(raw))
      } catch (err) {
        if (err.code !== 'ENOENT') {
          console.warn('[map] 数据文件读取失败，使用种子数据重新开始：', err.message)
        }
        const state = seedState()
        await persist(state)
        return state
      }
    })()
  }
  return storePromise
}

function sendJson(res, status, payload) {
  const body = JSON.stringify(payload)
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    'Content-Length': Buffer.byteLength(body),
  })
  res.end(body)
}

function sendText(res, status, text) {
  res.writeHead(status, { 'Content-Type': 'text/plain; charset=utf-8' })
  res.end(text)
}

function cors(res) {
  res.setHeader('Access-Control-Allow-Origin', '*')
  res.setHeader('Access-Control-Allow-Methods', 'GET,POST,PATCH,OPTIONS')
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type')
}

async function readJsonBody(req) {
  let size = 0
  const chunks = []
  for await (const chunk of req) {
    size += chunk.length
    if (size > MAX_BODY) {
      const error = new Error('请求内容过大')
      error.status = 413
      throw error
    }
    chunks.push(chunk)
  }
  if (!chunks.length) return {}
  try {
    return JSON.parse(Buffer.concat(chunks).toString('utf8'))
  } catch {
    const error = new Error('请求内容不是合法 JSON')
    error.status = 400
    throw error
  }
}

function text(value, maxLength) {
  return String(value ?? '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, maxLength)
}

function cleanNewItem(input) {
  const title = text(input.title, 40)
  const locationName = text(input.locationName, 40)
  const x = Number(input.x)
  const y = Number(input.y)
  const category = CATEGORY_IDS.has(input.category) ? input.category : 'other'
  const parsedFoundAt = input.foundAt ? new Date(input.foundAt) : new Date()
  const foundAt = Number.isNaN(parsedFoundAt.getTime()) ? new Date() : parsedFoundAt

  if (!title) {
    const error = new Error('物品名称不能为空')
    error.status = 400
    throw error
  }
  if (!locationName) {
    const error = new Error('拾到地点不能为空')
    error.status = 400
    throw error
  }
  if (!Number.isFinite(x) || !Number.isFinite(y) || x < 0 || x > 100 || y < 0 || y > 100) {
    const error = new Error('地图坐标不合法')
    error.status = 400
    throw error
  }

  return {
    id: `MAP-${randomUUID().slice(0, 8).toUpperCase()}`,
    title,
    category,
    x: Number(x.toFixed(2)),
    y: Number(y.toFixed(2)),
    locationName,
    spot: text(input.spot, 50),
    foundAt: foundAt.toISOString(),
    finder: text(input.finder, 20) || '匿名拾得者',
    note: text(input.note, 240),
    status: 'waiting',
    claimCount: 0,
    createdAt: new Date().toISOString(),
  }
}

async function handleApi(req, res, url) {
  cors(res)

  if (req.method === 'OPTIONS') {
    res.writeHead(204)
    res.end()
    return
  }

  if (url.pathname === '/api/map/health' && req.method === 'GET') {
    const state = await getStore()
    sendJson(res, 200, {
      ok: true,
      mode: 'shared',
      count: state.items.length,
      updatedAt: state.updatedAt,
    })
    return
  }

  if (url.pathname === '/api/map/items' && req.method === 'GET') {
    const state = await getStore()
    sendJson(res, 200, { ok: true, items: state.items })
    return
  }

  if (url.pathname === '/api/map/items' && req.method === 'POST') {
    const body = await readJsonBody(req)
    const state = await getStore()
    if (state.items.length >= MAX_ITEMS) {
      sendJson(res, 429, { ok: false, message: '地图标注已达上限，请联系管理员清理' })
      return
    }
    const item = cleanNewItem(body)
    state.items.unshift(item)
    await persist(state)
    sendJson(res, 201, { ok: true, item })
    return
  }

  const claimMatch = url.pathname.match(/^\/api\/map\/items\/([^/]+)\/claim$/)
  if (claimMatch && req.method === 'PATCH') {
    const state = await getStore()
    const id = decodeURIComponent(claimMatch[1])
    const item = state.items.find((entry) => entry.id === id)
    if (!item) {
      sendJson(res, 404, { ok: false, message: '这条拾物不存在或已被清除' })
      return
    }
    if (item.status === 'claimed') {
      sendJson(res, 409, { ok: false, message: '这件物品已经归还' })
      return
    }
    item.claimCount = Number(item.claimCount || 0) + 1
    item.lastClaimAt = new Date().toISOString()
    await persist(state)
    sendJson(res, 200, { ok: true, item })
    return
  }

  sendJson(res, 404, { ok: false, message: '接口不存在' })
}

async function serveStatic(req, res, url) {
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    sendText(res, 405, 'Method Not Allowed')
    return
  }

  let pathname = decodeURIComponent(url.pathname)
  if (pathname === '/') pathname = '/index.html'
  const relative = pathname.replace(/^\/+/, '')
  let filePath = path.resolve(DIST_DIR, relative)

  if (!filePath.startsWith(`${DIST_DIR}${path.sep}`)) {
    sendText(res, 403, 'Forbidden')
    return
  }

  let fileStat = null
  try {
    fileStat = await stat(filePath)
  } catch {
    // SPA fallback
  }

  if (fileStat?.isDirectory()) {
    filePath = path.join(filePath, 'index.html')
    try {
      fileStat = await stat(filePath)
    } catch {
      fileStat = null
    }
  }

  if (!fileStat) {
    if (path.extname(pathname)) {
      sendText(res, 404, 'Not Found')
      return
    }
    filePath = path.join(DIST_DIR, 'index.html')
    try {
      fileStat = await stat(filePath)
    } catch {
      fileStat = null
    }
  }

  if (!fileStat) {
    sendText(res, 503, '前端尚未构建。请先在项目根目录执行 npm run build，或直接运行 npm run demo。')
    return
  }

  try {
    const content = await readFile(filePath)
    const ext = path.extname(filePath).toLowerCase()
    res.writeHead(200, {
      'Content-Type': MIME[ext] || 'application/octet-stream',
      'Content-Length': content.length,
      'Cache-Control': ext === '.html' ? 'no-cache' : 'public, max-age=3600',
    })
    if (req.method === 'HEAD') {
      res.end()
      return
    }
    res.end(content)
  } catch {
    sendText(res, 500, '读取文件失败')
  }
}

function lanAddresses() {
  const addresses = []
  Object.entries(networkInterfaces()).forEach(([name, entries]) => {
    ;(entries || []).forEach((entry) => {
      if (entry.family === 'IPv4' && !entry.internal) {
        addresses.push({ name, address: entry.address })
      }
    })
  })
  return addresses
}

const server = createServer(async (req, res) => {
  try {
    const url = new URL(req.url || '/', `http://${req.headers.host || 'localhost'}`)
    if (url.pathname.startsWith('/api/')) {
      await handleApi(req, res, url)
      return
    }
    await serveStatic(req, res, url)
  } catch (err) {
    console.error('[server]', err)
    if (!res.headersSent) {
      sendJson(res, err.status || 500, { ok: false, message: err.message || '服务器内部错误' })
    } else {
      res.end()
    }
  }
})

server.listen(PORT, HOST, () => {
  const localUrl = `http://127.0.0.1:${PORT}`
  console.log('')
  console.log('  拾光 · 校园失物招领 共享演示')
  console.log(`  本机访问  ${localUrl}`)
  lanAddresses().forEach(({ name, address }) => {
    console.log(`  局域网    http://${address}:${PORT}  (${name})`)
  })
  console.log(`  数据文件  ${DATA_FILE}`)
  console.log('')

  if (process.env.MAP_OPEN === '1') {
    if (process.platform === 'win32') {
      exec(`start "" "${localUrl}"`)
    } else if (process.platform === 'darwin') {
      exec(`open "${localUrl}"`)
    }
  }
})
