/**
 * Axios 统一封装
 *
 * 关键设计：Mock 以「自定义 adapter」的形式挂在 axios 上，
 * 业务代码始终写 request.get('/items')，不感知 Mock 的存在。
 * 接真实后端时，只需把 VITE_USE_MOCK 设为 false 并配置代理，
 * 页面与 store 一行都不用改 —— 这是答辩时可以讲的解耦点。
 */
import axios from 'axios'
import { ElMessage } from 'element-plus'
import { handleRequest } from '@/mock/handlers'

const USE_MOCK = import.meta.env.VITE_USE_MOCK !== 'false'
const TOKEN_KEY = 'shiguang.token'

export const tokenStorage = {
  get: () => localStorage.getItem(TOKEN_KEY) || '',
  set: (v) => localStorage.setItem(TOKEN_KEY, v),
  clear: () => localStorage.removeItem(TOKEN_KEY),
}

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

/** 模拟网络：随机延迟 + 统一响应包装，让加载态在演示中真实可见 */
async function mockAdapter(config) {
  await sleep(160 + Math.random() * 280)
  try {
    const data = await handleRequest(config)
    return {
      data: { code: 0, data, message: 'ok' },
      status: 200,
      statusText: 'OK',
      headers: {},
      config,
      request: {},
    }
  } catch (error) {
    const status = error.status || 500
    const response = {
      data: { code: status, message: error.message },
      status,
      statusText: 'ERROR',
      headers: {},
      config,
      request: {},
    }
    const err = /** @type {Error & { response?: any, config?: any, isAxiosError?: boolean }} */ (
      new Error(error.message || '请求失败')
    )
    err.response = response
    err.config = config
    err.isAxiosError = true
    throw err
  }
}

const service = axios.create({
  baseURL: '/api',
  timeout: 15000,
  headers: { 'Content-Type': 'application/json' },
})

if (USE_MOCK) {
  service.defaults.adapter = mockAdapter
}

service.interceptors.request.use((config) => {
  const token = tokenStorage.get()
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

service.interceptors.response.use(
  (response) => {
    const payload = response.data
    if (payload && typeof payload === 'object' && 'code' in payload) {
      if (payload.code === 0) return payload.data
      return Promise.reject(new Error(payload.message || '请求失败'))
    }
    return payload
  },
  (error) => {
    const status = error.response?.status
    const message = error.response?.data?.message || '网络异常，请稍后重试'

    if (status === 401) {
      tokenStorage.clear()
      localStorage.removeItem('shiguang.user')
      if (!location.hash.includes('/login')) {
        // 交由路由守卫处理，这里只清理凭证
      }
    }

    if (!error.config?.silent) {
      ElMessage.error(message)
    }
    return Promise.reject(Object.assign(new Error(message), { status }))
  }
)

export default service
