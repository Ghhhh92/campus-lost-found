const BASE = import.meta.env.VITE_MAP_API_BASE || '/api/map'

async function request(path, options = {}) {
  const response = await fetch(`${BASE}${path}`, {
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
    ...options,
  })

  let payload = null
  try {
    payload = await response.json()
  } catch {
    /* 非 JSON 响应走下面的统一错误 */
  }

  if (!response.ok || !payload || payload.ok === false) {
    throw new Error(payload?.message || '地图服务暂时不可用')
  }

  return payload
}

export const mapApi = {
  list: async () => {
    const payload = await request('/items')
    return payload.items
  },
  create: async (data) => {
    const payload = await request('/items', {
      method: 'POST',
      body: JSON.stringify(data),
    })
    return payload.item
  },
  claim: async (id) => {
    const payload = await request(`/items/${encodeURIComponent(id)}/claim`, {
      method: 'PATCH',
    })
    return payload.item
  },
  health: () => request('/health'),
}
