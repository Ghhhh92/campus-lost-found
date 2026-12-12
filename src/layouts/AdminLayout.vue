<template>
  <div class="admin">
    <aside class="admin__sidebar">
      <router-link to="/" class="admin__brand" aria-label="返回前台首页">
        <BrandMark tone="light" />
      </router-link>

      <nav class="admin__nav" aria-label="管理后台导航">
        <router-link
          v-for="item in navs"
          :key="item.to"
          :to="item.to"
          class="admin__nav-item"
          :class="{ 'is-active': isActive(item) }"
        >
          <el-icon :size="17"><component :is="item.icon" /></el-icon>
          <span>{{ item.label }}</span>
        </router-link>
      </nav>

      <div class="admin__foot">
        <div class="admin__user">
          <span class="admin__avatar">{{ auth.user?.name?.slice(0, 1) }}</span>
          <div>
            <strong>{{ auth.user?.name }}</strong>
            <span>值班管理员</span>
          </div>
        </div>
        <div class="admin__foot-ops">
          <button type="button" @click="router.push('/')">返回前台</button>
          <button type="button" @click="logout">退出登录</button>
        </div>
      </div>
    </aside>

    <div class="admin__main">
      <header class="admin__topbar">
        <div class="admin__mobile-nav">
          <router-link
            v-for="item in navs"
            :key="item.to"
            :to="item.to"
            class="admin__mobile-link"
            :class="{ 'is-active': isActive(item) }"
          >
            {{ item.label }}
          </router-link>
        </div>
        <div class="admin__topbar-right">
          <el-button text @click="router.push('/')">返回前台</el-button>
          <span class="admin__topbar-user">{{ auth.user?.name }}</span>
        </div>
      </header>

      <main class="admin__content">
        <router-view />
      </main>
    </div>
  </div>
</template>

<script setup>
import { useRoute, useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import BrandMark from '@/components/BrandMark.vue'
import { useAuthStore } from '@/stores/auth'
import { useNotifyStore } from '@/stores'

const route = useRoute()
const router = useRouter()
const auth = useAuthStore()
const notify = useNotifyStore()

const navs = [
  { to: '/admin', label: '工作台', icon: 'DataAnalysis', exact: true },
  { to: '/admin/items', label: '信息审核', icon: 'Files', exact: false },
  { to: '/admin/claims', label: '认领审核', icon: 'Stamp', exact: false },
  { to: '/admin/dictionary', label: '字典维护', icon: 'Collection', exact: false },
]

function isActive(item) {
  if (item.exact) return route.path === item.to
  return route.path.startsWith(item.to)
}

function logout() {
  auth.logout()
  notify.clear()
  ElMessage.success('已退出登录')
  router.push('/')
}
</script>

<style scoped>
.admin {
  display: grid;
  grid-template-columns: 236px minmax(0, 1fr);
  min-height: 100vh;
  background: var(--bg);
}

.admin__sidebar {
  position: sticky;
  top: 0;
  height: 100vh;
  display: flex;
  flex-direction: column;
  padding: var(--space-5);
  background: var(--ink-900);
  color: #fff;
}

.admin__brand {
  display: inline-flex;
  padding: var(--space-2) var(--space-3);
  border-radius: var(--radius-sm);
}

.admin__nav {
  margin-top: var(--space-8);
  display: grid;
  gap: var(--space-1);
}

.admin__nav-item {
  display: flex;
  align-items: center;
  gap: var(--space-3);
  padding: 11px 13px;
  border-radius: var(--radius-sm);
  color: rgba(255, 255, 255, 0.72);
  font-size: var(--text-base);
  font-weight: 500;
  transition:
    background var(--duration-fast) var(--ease-out),
    color var(--duration-fast) var(--ease-out);
}

.admin__nav-item:hover {
  background: rgba(255, 255, 255, 0.08);
  color: #fff;
}

.admin__nav-item.is-active {
  background: var(--brand-600);
  color: #fff;
  font-weight: 700;
}

.admin__foot {
  margin-top: auto;
  padding-top: var(--space-4);
  border-top: 1px solid rgba(255, 255, 255, 0.12);
}

.admin__user {
  display: flex;
  align-items: center;
  gap: var(--space-3);
}

.admin__avatar {
  width: 34px;
  height: 34px;
  display: grid;
  place-items: center;
  border-radius: 50%;
  background: var(--brand-500);
  color: #fff;
  font-weight: 700;
}

.admin__user strong {
  display: block;
  font-size: var(--text-sm);
}

.admin__user span {
  display: block;
  margin-top: 2px;
  font-size: 11px;
  color: rgba(255, 255, 255, 0.55);
}

.admin__foot-ops {
  margin-top: var(--space-3);
  display: grid;
  gap: 2px;
}

.admin__foot-ops button {
  width: 100%;
  padding: 8px 0;
  border: 0;
  background: transparent;
  color: rgba(255, 255, 255, 0.65);
  font-size: var(--text-xs);
  text-align: left;
  cursor: pointer;
}

.admin__foot-ops button:hover {
  color: #fff;
}

.admin__main {
  min-width: 0;
}

.admin__topbar {
  position: sticky;
  top: 0;
  z-index: 20;
  height: 60px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0 var(--space-6);
  background: rgba(255, 255, 255, 0.86);
  backdrop-filter: blur(12px);
  border-bottom: 1px solid var(--line);
}

.admin__topbar-user {
  color: var(--ink-500);
  font-size: var(--text-sm);
}

.admin__mobile-nav {
  display: none;
}

.admin__content {
  padding: var(--space-6);
  max-width: 1280px;
}

@media (max-width: 900px) {
  .admin {
    grid-template-columns: 1fr;
  }

  .admin__sidebar {
    display: none;
  }

  .admin__mobile-nav {
    display: flex;
    gap: var(--space-1);
    overflow-x: auto;
  }

  .admin__mobile-link {
    flex: none;
    padding: 8px 12px;
    border-radius: var(--radius-pill);
    color: var(--ink-500);
    font-size: var(--text-sm);
    white-space: nowrap;
  }

  .admin__mobile-link.is-active {
    background: var(--brand-50);
    color: var(--brand-700);
    font-weight: 700;
  }

  .admin__topbar-right {
    margin-left: auto;
    flex: none;
  }

  .admin__topbar-user {
    display: none;
  }

  .admin__content {
    padding: var(--space-4);
  }
}
</style>
