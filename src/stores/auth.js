import { computed, ref } from 'vue'
import { defineStore } from 'pinia'
import { authApi } from '@/api'
import { tokenStorage } from '@/api/request'

const USER_KEY = 'shiguang.user'

function readUser() {
  try {
    return JSON.parse(localStorage.getItem(USER_KEY) || 'null')
  } catch {
    return null
  }
}

export const useAuthStore = defineStore('auth', () => {
  const user = ref(readUser())
  const loading = ref(false)
  const redirect = ref('/')

  const isLoggedIn = computed(() => !!user.value)
  const isAdmin = computed(() => user.value?.role === 'admin')

  async function login(account, password) {
    loading.value = true
    try {
      const res = await authApi.login({ account, password })
      user.value = res.user
      localStorage.setItem(USER_KEY, JSON.stringify(res.user))
      tokenStorage.set(res.token)
      return res.user
    } finally {
      loading.value = false
    }
  }

  function logout() {
    user.value = null
    localStorage.removeItem(USER_KEY)
    localStorage.removeItem('shiguang.token')
  }

  function setRedirect(path) {
    redirect.value = path
  }

  return { user, loading, redirect, isLoggedIn, isAdmin, login, logout, setRedirect }
})
