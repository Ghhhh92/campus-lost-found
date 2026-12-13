/**
 * 用本机 Chrome + CDP 给页面截图（不依赖 puppeteer）。
 * 用法：先 npm run dev（端口 5173），再 node scripts/screenshot.mjs
 */
import { spawn } from 'node:child_process'
import { readFile, writeFile, mkdir, rm } from 'node:fs/promises'
import { existsSync } from 'node:fs'
import path from 'node:path'
import os from 'node:os'

const BASE = process.env.SHOT_BASE || 'http://localhost:5173'
const PORT = Number(process.env.SHOT_CDP_PORT || 9333)
const OUT_DIR = path.resolve('docs/screenshots')
const CHROME = process.env.CHROME_PATH || 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe'

const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
const MOBILE = { width: 390, height: 844, mobile: true }

async function waitFor(fn, timeout = 20000, interval = 300) {
  const start = Date.now()
  while (Date.now() - start < timeout) {
    try {
      const value = await fn()
      if (value) return value
    } catch {
      /* 继续等 */
    }
    await sleep(interval)
  }
  throw new Error('等待超时')
}

class CDP {
  constructor(ws) {
    this.ws = ws
    this.id = 0
    this.pending = new Map()
    this.listeners = new Map()
    ws.addEventListener('message', (ev) => {
      const msg = JSON.parse(ev.data)
      if (msg.id != null && this.pending.has(msg.id)) {
        const { resolve, reject } = this.pending.get(msg.id)
        this.pending.delete(msg.id)
        if (msg.error) reject(new Error(msg.error.message))
        else resolve(msg.result)
        return
      }
      if (msg.method) {
        const list = this.listeners.get(msg.method) || []
        list.forEach((fn) => fn(msg.params))
      }
    })
  }

  send(method, params = {}) {
    const id = ++this.id
    this.ws.send(JSON.stringify({ id, method, params }))
    return new Promise((resolve, reject) => {
      this.pending.set(id, { resolve, reject })
      setTimeout(() => {
        if (this.pending.has(id)) {
          this.pending.delete(id)
          reject(new Error(`CDP 超时: ${method}`))
        }
      }, 30000)
    })
  }

  once(method) {
    return new Promise((resolve) => {
      const handler = (params) => {
        const list = this.listeners.get(method) || []
        this.listeners.set(
          method,
          list.filter((fn) => fn !== handler)
        )
        resolve(params)
      }
      this.listeners.set(method, [...(this.listeners.get(method) || []), handler])
    })
  }
}

async function launchChrome(userDataDir) {
  const child = spawn(
    CHROME,
    [
      '--headless=new',
      `--remote-debugging-port=${PORT}`,
      `--user-data-dir=${userDataDir}`,
      '--no-first-run',
      '--no-default-browser-check',
      '--hide-scrollbars',
      '--force-device-scale-factor=1',
      '--window-size=1440,900',
      '--disable-extensions',
      'about:blank',
    ],
    { stdio: 'ignore', detached: false }
  )
  const version = await waitFor(async () => {
    const res = await fetch(`http://127.0.0.1:${PORT}/json/version`)
    return res.ok ? res.json() : null
  }, 25000)
  return { child, version }
}

async function newPage(targetUrl, viewport = {}) {
  const res = await fetch(`http://127.0.0.1:${PORT}/json/new?${encodeURIComponent(targetUrl)}`, { method: 'PUT' })
  const info = await res.json()
  const ws = new WebSocket(info.webSocketDebuggerUrl)
  await new Promise((resolve, reject) => {
    ws.addEventListener('open', resolve, { once: true })
    ws.addEventListener('error', reject, { once: true })
  })
  const cdp = new CDP(ws)
  await cdp.send('Page.enable')
  await cdp.send('Runtime.enable')
  const width = viewport.width || 1440
  const height = viewport.height || 900
  await cdp.send('Emulation.setDeviceMetricsOverride', {
    width,
    height,
    deviceScaleFactor: 1,
    mobile: Boolean(viewport.mobile),
    screenWidth: width,
    screenHeight: height,
  })
  return { cdp, info, width }
}

async function setSession(cdp, token, user) {
  const expression = `
    localStorage.setItem('shiguang.token', ${JSON.stringify(token)});
    localStorage.setItem('shiguang.user', ${JSON.stringify(JSON.stringify(user))});
    'ok'
  `
  await cdp.send('Runtime.evaluate', { expression, returnByValue: true })
}

async function goto(cdp, url, settle = 1400) {
  const loaded = cdp.once('Page.loadEventFired')
  await cdp.send('Page.navigate', { url })
  await Promise.race([loaded, sleep(15000)])
  await waitFor(async () => {
    const result = await cdp.send('Runtime.evaluate', {
      expression: `Boolean(document.querySelector('#app')?.children.length)`,
      returnByValue: true,
    })
    return result.result.value
  })
  await cdp.send('Runtime.evaluate', {
    expression: 'document.fonts && document.fonts.ready ? document.fonts.ready.then(() => true) : true',
    awaitPromise: true,
  })
  await sleep(settle)
}

async function freezeAnimations(cdp) {
  await cdp.send('Runtime.evaluate', {
    expression: `(() => {
      if (document.getElementById('shot-freeze')) return true
      const style = document.createElement('style')
      style.id = 'shot-freeze'
      style.textContent = '*,*::before,*::after{animation-duration:0s!important;animation-delay:0s!important;transition:none!important}'
      document.head.appendChild(style)
      return true
    })()`,
    returnByValue: true,
  })
  await sleep(120)
}

async function primeLazyImages(cdp) {
  await cdp.send('Runtime.evaluate', {
    expression: `(async () => {
      document.documentElement.style.scrollBehavior = 'auto'
      document.querySelectorAll('img[loading="lazy"]').forEach((img) => { img.loading = 'eager' })
      const step = Math.max(480, Math.floor(window.innerHeight * 0.8))
      for (let y = 0; y < document.body.scrollHeight; y += step) {
        window.scrollTo(0, y)
        await new Promise((resolve) => setTimeout(resolve, 140))
      }
      window.scrollTo(0, document.body.scrollHeight)
      const start = Date.now()
      while (Date.now() - start < 9000) {
        const images = Array.from(document.images)
        if (images.length && images.every((img) => img.complete)) break
        await new Promise((resolve) => setTimeout(resolve, 150))
      }
      window.scrollTo(0, 0)
      return true
    })()`,
    awaitPromise: true,
    returnByValue: true,
  })
  await sleep(400)
}

async function shoot(cdp, file, width, maxHeight = 3200, viewport = false) {
  if (viewport) {
    const result = await cdp.send('Page.captureScreenshot', { format: 'png' })
    const filePath = path.join(OUT_DIR, file)
    await writeFile(filePath, Buffer.from(result.data, 'base64'))
    console.log(`✓ ${file}  ${width}×视口（视口）`)
    return
  }
  const metrics = await cdp.send('Page.getLayoutMetrics')
  const size = metrics.cssContentSize || metrics.contentSize
  const height = Math.min(Math.ceil(size.height), maxHeight)
  const result = await cdp.send('Page.captureScreenshot', {
    format: 'png',
    captureBeyondViewport: true,
    clip: { x: 0, y: 0, width, height, scale: 1 },
  })
  const filePath = path.join(OUT_DIR, file)
  await writeFile(filePath, Buffer.from(result.data, 'base64'))
  console.log(`✓ ${file}  ${width}×${height}`)
}

async function main() {
  if (!existsSync(CHROME)) throw new Error(`找不到 Chrome：${CHROME}`)
  await mkdir(OUT_DIR, { recursive: true })

  const db = JSON.parse(await readFile(path.resolve('src/mock/db.json'), 'utf8'))
  const publicUser = (u) => {
    const { password, ...safe } = u
    return safe
  }
  const byId = Object.fromEntries(db.users.map((u) => [u.id, publicUser(u)]))
  const token = (id) => `mock-token-${id}`

  const shots = [
    { file: '01-首页-桌面.png', path: '/', user: byId.u1, maxHeight: 3800 },
    { file: '02-物品详情-桌面.png', path: '/items/LF20261210001', user: byId.u1 },
    { file: '03-登录-桌面.png', path: '/login' },
    { file: '04-首页-移动端.png', path: '/', user: byId.u1, device: MOBILE, viewport: true },
    { file: '05-发布拾得物-桌面.png', path: '/publish', user: byId.u1 },
    { file: '06-个人中心-桌面.png', path: '/mine', user: byId.u1, maxHeight: 1600 },
    { file: '07-后台工作台-桌面.png', path: '/admin', user: byId.u5 },
    { file: '08-信息审核-桌面.png', path: '/admin/items', user: byId.u5 },
    { file: '09-认领审核-桌面.png', path: '/admin/claims', user: byId.u5 },
    { file: '10-字典维护-桌面.png', path: '/admin/dictionary', user: byId.u5 },
    {
      file: '12-首页筛选-桌面.png',
      path: '/',
      user: byId.u1,
      scrollY: 720,
      viewport: true,
    },
    {
      file: '11-A3解析-桌面.png',
      path: '/',
      user: byId.u1,
      maxHeight: 2400,
      prepare: `(() => {
        const input = document.querySelector('.search__input')
        const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set
        setter.call(input, '昨天下午在二教丢了深色耳机')
        input.dispatchEvent(new Event('input', { bubbles: true }))
        document.querySelector('.search__btn').click()
        return true
      })()`,
      waitAfter: 1200,
    },
    { file: '13-拾物地图-桌面.png', path: '/map' },
    { file: '14-拾物地图-移动端.png', path: '/map', device: MOBILE, viewport: true },
  ]

  const userDataDir = path.join(os.tmpdir(), `shiguang-shot-${Date.now()}`)
  const { child } = await launchChrome(userDataDir)
  const pages = []
  try {
    for (const shot of shots) {
      const { cdp, info, width } = await newPage('about:blank', shot.device)
      pages.push({ cdp, info })
      if (shot.user) {
        await goto(cdp, `${BASE}/login`, 300)
        await setSession(cdp, token(shot.user.id), shot.user)
      } else {
        await goto(cdp, `${BASE}/login`, 300)
        await cdp.send('Runtime.evaluate', {
          expression: 'localStorage.clear(); sessionStorage.clear(); "ok"',
          returnByValue: true,
        })
      }
      await goto(cdp, `${BASE}${shot.path}`)
      if (shot.prepare) {
        await cdp.send('Runtime.evaluate', { expression: shot.prepare, returnByValue: true })
        await sleep(shot.waitAfter || 800)
      }
      await primeLazyImages(cdp)
      if (shot.scrollY) {
        await cdp.send('Runtime.evaluate', {
          expression: `(() => { document.documentElement.style.scrollBehavior='auto'; window.scrollTo({ top: ${shot.scrollY}, behavior: 'instant' }); return true })()`,
          returnByValue: true,
        })
        await sleep(500)
      }
      await freezeAnimations(cdp)
      await shoot(cdp, shot.file, width, shot.maxHeight, shot.viewport)
      await fetch(`http://127.0.0.1:${PORT}/json/close/${info.id}`)
    }
  } finally {
    for (const { cdp } of pages) {
      try {
        cdp.ws.close()
      } catch {
        /* ignore */
      }
    }
    child.kill()
    await sleep(500)
    await rm(userDataDir, { recursive: true, force: true }).catch(() => {})
  }
}

main().catch((err) => {
  console.error('截图失败：', err.message)
  process.exit(1)
})
