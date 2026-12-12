/**
 * 无依赖的静态服务器，用于演示构建产物（dist）。
 * 用法：npm run demo（会自动 build 并打开浏览器）
 */
import http from 'node:http'
import { createReadStream } from 'node:fs'
import { stat } from 'node:fs/promises'
import path from 'node:path'
import { exec } from 'node:child_process'

const ROOT = path.resolve('dist')
const PORT = Number(process.env.PORT || 4173)
const OPEN = process.env.NO_OPEN !== '1'

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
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
  '.map': 'application/json; charset=utf-8',
}

function resolveFile(urlPath) {
  const safePath = path.normalize(decodeURIComponent(urlPath)).replace(/^(\.\.[/\\])+/, '')
  const target = path.join(ROOT, safePath)
  if (!target.startsWith(ROOT)) return null
  return target
}

const server = http.createServer(async (req, res) => {
  const urlPath = new URL(req.url, 'http://localhost').pathname
  let filePath = resolveFile(urlPath)
  let found = false

  if (filePath) {
    try {
      const s = await stat(filePath)
      if (s.isDirectory()) filePath = path.join(filePath, 'index.html')
      const finalStat = await stat(filePath)
      found = finalStat.isFile()
    } catch {
      found = false
    }
  }

  if (!found) {
    // 有扩展名的资源找不到就 404，其余交给前端路由
    if (path.extname(urlPath)) {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' })
      res.end('404 Not Found')
      return
    }
    filePath = path.join(ROOT, 'index.html')
  }

  const ext = path.extname(filePath).toLowerCase()
  res.writeHead(200, {
    'Content-Type': MIME[ext] || 'application/octet-stream',
    'Cache-Control': 'no-store',
  })
  createReadStream(filePath)
    .on('error', () => {
      res.writeHead(500)
      res.end('读取失败')
    })
    .pipe(res)
})

server.listen(PORT, () => {
  const url = `http://localhost:${PORT}`
  console.log(`拾光演示已启动：${url}`)
  console.log('按 Ctrl+C 停止服务')
  if (OPEN) {
    const cmd = process.platform === 'win32' ? `start "" "${url}"` : `open "${url}"`
    exec(cmd, () => {})
  }
})
