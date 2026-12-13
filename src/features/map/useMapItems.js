import { computed, ref } from 'vue'
import { mapApi } from '@/api/map'
import { MAP_SEED } from '@/data/mapSeed'

const cloneSeed = () => MAP_SEED.map((item) => ({ ...item }))

/**
 * 地图数据层：
 * - 后端在线时走共享接口，所有同学看到同一份数据
 * - 后端未启动时退回本机种子数据，保证纯前端演示也能打开
 */
export function useMapItems() {
  const items = ref([])
  const loading = ref(true)
  const mode = ref('loading')
  const error = ref('')
  const lastLoadedAt = ref('')

  const waitingCount = computed(() => items.value.filter((item) => item.status === 'waiting').length)
  const claimedCount = computed(() => items.value.filter((item) => item.status === 'claimed').length)

  async function load() {
    loading.value = true
    error.value = ''
    try {
      const list = await mapApi.list()
      items.value = Array.isArray(list) ? list : []
      mode.value = 'shared'
    } catch (err) {
      items.value = cloneSeed()
      mode.value = 'local'
      error.value = err?.message || '后端未连接'
    } finally {
      loading.value = false
      lastLoadedAt.value = new Date().toISOString()
    }
  }

  async function create(payload) {
    if (mode.value === 'shared') {
      const item = await mapApi.create(payload)
      items.value = [item, ...items.value]
      return item
    }

    const item = {
      id: `MAP-LOCAL-${Date.now().toString(36).toUpperCase()}`,
      ...payload,
      status: 'waiting',
      claimCount: 0,
      createdAt: new Date().toISOString(),
    }
    items.value = [item, ...items.value]
    return item
  }

  async function claim(item) {
    if (!item) return null
    if (mode.value === 'shared') {
      const updated = await mapApi.claim(item.id)
      items.value = items.value.map((row) => (row.id === updated.id ? updated : row))
      return updated
    }

    const updated = { ...item, claimCount: (item.claimCount || 0) + 1 }
    items.value = items.value.map((row) => (row.id === item.id ? updated : row))
    return updated
  }

  return {
    items,
    loading,
    mode,
    error,
    lastLoadedAt,
    waitingCount,
    claimedCount,
    load,
    create,
    claim,
  }
}
