/**
 * 业务接口集合
 * 页面只依赖这一层，不直接写 URL
 */
import request from './request'

export const authApi = {
  login: (data) => request.post('/auth/login', data),
  me: () => request.get('/auth/me'),
}

export const metaApi = {
  get: () => request.get('/meta'),
}

export const itemApi = {
  list: (params) => request.get('/items', { params }),
  detail: (id) => request.get(`/items/${id}`),
  create: (data) => request.post('/items', data),
  review: (id, action, note = '') => request.patch(`/items/${id}`, { action, note }),
  mine: () => request.get('/my/published'),
}

export const claimApi = {
  create: (itemId, data) => request.post(`/items/${itemId}/claims`, data),
  list: (params) => request.get('/claims', { params }),
  review: (id, action, note = '') => request.patch(`/claims/${id}`, { action, note }),
  mine: () => request.get('/my/claims'),
}

export const notifyApi = {
  list: () => request.get('/notifications'),
  read: (id) => request.patch(`/notifications/${id}/read`),
  readAll: () => request.post('/notifications/read-all'),
}

export const subscriptionApi = {
  list: () => request.get('/subscriptions'),
  create: (data) => request.post('/subscriptions', data),
  remove: (id) => request.delete(`/subscriptions/${id}`),
  toggle: (id) => request.patch(`/subscriptions/${id}/toggle`),
}

export const adminApi = {
  overview: () => request.get('/admin/overview'),
  reset: () => request.post('/system/reset'),
}

export const dictionaryApi = {
  categories: () => request.get('/dictionary/categories'),
  createCategory: (data) => request.post('/dictionary/categories', data),
  updateCategory: (id, data) => request.patch(`/dictionary/categories/${id}`, data),
  removeCategory: (id) => request.delete(`/dictionary/categories/${id}`),
  locations: () => request.get('/dictionary/locations'),
  createLocation: (data) => request.post('/dictionary/locations', data),
  updateLocation: (id, data) => request.patch(`/dictionary/locations/${id}`, data),
  removeLocation: (id) => request.delete(`/dictionary/locations/${id}`),
}
