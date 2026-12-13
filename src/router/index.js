import { createRouter, createWebHistory } from 'vue-router'
import { useAuthStore } from '@/stores/auth'

const routes = [
  {
    path: '/',
    component: () => import('@/layouts/StudentLayout.vue'),
    children: [
      {
        path: '',
        name: 'home',
        component: () => import('@/views/HomeView.vue'),
        meta: { title: '失物招领' },
      },
      {
        path: 'map',
        name: 'map',
        component: () => import('@/views/MapView.vue'),
        meta: { title: '拾物地图' },
      },
      {
        path: 'items/:id',
        name: 'item-detail',
        component: () => import('@/views/ItemDetailView.vue'),
        meta: { title: '物品详情' },
      },
      {
        path: 'publish',
        name: 'publish',
        component: () => import('@/views/PublishView.vue'),
        meta: { title: '发布招领', requiresAuth: true },
      },
      {
        path: 'mine',
        name: 'mine',
        component: () => import('@/views/MineView.vue'),
        meta: { title: '个人中心', requiresAuth: true },
      },
    ],
  },
  {
    path: '/login',
    name: 'login',
    component: () => import('@/views/LoginView.vue'),
    meta: { title: '登录' },
  },
  {
    path: '/admin',
    component: () => import('@/layouts/AdminLayout.vue'),
    meta: { requiresAuth: true, role: 'admin' },
    children: [
      {
        path: '',
        name: 'admin-overview',
        component: () => import('@/views/admin/AdminOverview.vue'),
        meta: { title: '工作台' },
      },
      {
        path: 'items',
        name: 'admin-items',
        component: () => import('@/views/admin/AdminItems.vue'),
        meta: { title: '信息审核' },
      },
      {
        path: 'claims',
        name: 'admin-claims',
        component: () => import('@/views/admin/AdminClaims.vue'),
        meta: { title: '认领审核' },
      },
      {
        path: 'dictionary',
        name: 'admin-dictionary',
        component: () => import('@/views/admin/AdminDictionary.vue'),
        meta: { title: '字典维护' },
      },
    ],
  },
  {
    path: '/:pathMatch(.*)*',
    name: 'not-found',
    component: () => import('@/views/NotFoundView.vue'),
    meta: { title: '页面不存在' },
  },
]

const router = createRouter({
  history: createWebHistory(),
  routes,
  scrollBehavior(to, from, savedPosition) {
    if (savedPosition) return savedPosition
    if (to.hash) return { el: to.hash, behavior: 'smooth', top: 88 }
    return { top: 0 }
  },
})

router.beforeEach((to) => {
  const auth = useAuthStore()

  if (to.meta.requiresAuth && !auth.isLoggedIn) {
    auth.setRedirect(to.fullPath)
    return { name: 'login', query: { redirect: to.fullPath } }
  }

  if (to.meta.role === 'admin' && !auth.isAdmin) {
    return { name: 'home' }
  }

  if (to.name === 'login' && auth.isLoggedIn) {
    return auth.isAdmin ? { name: 'admin-overview' } : { name: 'home' }
  }

  return true
})

router.afterEach((to) => {
  const base = '拾光 · 浙江工商大学校园失物招领'
  document.title = to.meta.title ? `${to.meta.title} | ${base}` : base
})

export default router
