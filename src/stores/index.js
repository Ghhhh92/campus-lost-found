import { computed, ref } from 'vue'
import { defineStore } from 'pinia'
import { metaApi, notifyApi } from '@/api'

export const useMetaStore = defineStore('meta', () => {
  const categories = ref([])
  const locations = ref([])
  const totalVisible = ref(0)
  const returned = ref(0)
  const loading = ref(false)
  const loaded = ref(false)

  async function load(force = false) {
    if (loaded.value && !force) return
    loading.value = true
    try {
      const res = await metaApi.get()
      categories.value = res.categories || []
      locations.value = res.locations || []
      totalVisible.value = res.totalVisible || 0
      returned.value = res.returned || 0
      loaded.value = true
    } finally {
      loading.value = false
    }
  }

  const categoryMap = computed(() =>
    Object.fromEntries(categories.value.map((c) => [c.id, c]))
  )
  const locationMap = computed(() =>
    Object.fromEntries(locations.value.map((l) => [l.id, l]))
  )

  return {
    categories,
    locations,
    categoryMap,
    locationMap,
    totalVisible,
    returned,
    loading,
    loaded,
    load,
  }
})

export const useNotifyStore = defineStore('notify', () => {
  const list = ref([])
  const unread = ref(0)
  const loading = ref(false)

  async function load() {
    loading.value = true
    try {
      const res = await notifyApi.list()
      list.value = res.list || []
      unread.value = res.unread || 0
    } finally {
      loading.value = false
    }
  }

  async function readOne(id) {
    await notifyApi.read(id)
    const target = list.value.find((n) => n.id === id)
    if (target && !target.read) {
      target.read = true
      unread.value = Math.max(0, unread.value - 1)
    }
  }

  async function readAll() {
    await notifyApi.readAll()
    list.value.forEach((n) => (n.read = true))
    unread.value = 0
  }

  function clear() {
    list.value = []
    unread.value = 0
  }

  return { list, unread, loading, load, readOne, readAll, clear }
})
