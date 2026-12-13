<template>
  <header class="header">
    <div class="container header__inner">
      <router-link to="/" class="header__brand" aria-label="返回首页">
        <BrandMark />
      </router-link>

      <nav class="header__nav" aria-label="主导航">
        <router-link
          v-for="link in links"
          :key="link.to"
          :to="link.to"
          class="header__link"
          :class="{ 'is-active': isActive(link), 'header__link--cta': link.match === 'publish' }"
        >
          <el-icon v-if="link.match === 'publish'" :size="14"><Plus /></el-icon>
          {{ link.label }}
        </router-link>
      </nav>

      <div class="header__actions">
        <router-link v-if="auth.isLoggedIn" to="/mine?tab=notifications" class="header__icon-btn" aria-label="消息通知">
          <el-badge :value="notify.unread" :hidden="!notify.unread" :max="99">
            <el-icon :size="19"><Bell /></el-icon>
          </el-badge>
        </router-link>

        <el-dropdown v-if="auth.isLoggedIn" trigger="click" @command="onCommand">
          <button class="header__user" type="button">
            <span class="header__avatar" :style="{ background: auth.user?.avatarTone || '#124a86' }">
              {{ auth.user?.name?.slice(0, 1) }}
            </span>
            <span class="header__user-name">{{ auth.user?.name }}</span>
            <el-icon :size="12"><ArrowDown /></el-icon>
          </button>
          <template #dropdown>
            <el-dropdown-menu>
              <el-dropdown-item command="mine">个人中心</el-dropdown-item>
              <el-dropdown-item v-if="auth.isAdmin" command="admin">管理后台</el-dropdown-item>
              <el-dropdown-item divided command="logout">退出登录</el-dropdown-item>
            </el-dropdown-menu>
          </template>
        </el-dropdown>

        <router-link v-else :to="{ name: 'login' }" class="header__login">登录</router-link>
      </div>
    </div>
  </header>
</template>

<script setup>
import { computed, onMounted, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import BrandMark from './BrandMark.vue'
import { useAuthStore } from '@/stores/auth'
import { useNotifyStore } from '@/stores'

const route = useRoute()
const router = useRouter()
const auth = useAuthStore()
const notify = useNotifyStore()

const links = computed(() => [
  { to: '/', label: '失物招领', match: 'home' },
  { to: '/map', label: '拾物地图', match: 'map' },
  { to: '/publish', label: '发布招领', match: 'publish' },
  { to: '/mine', label: '个人中心', match: 'mine' },
])

function isActive(link) {
  return route.name === link.match || (link.match === 'home' && route.name === 'item-detail')
}

function onCommand(command) {
  if (command === 'logout') {
    auth.logout()
    notify.clear()
    ElMessage.success('已退出登录')
    router.push('/')
    return
  }
  if (command === 'admin') router.push('/admin')
  if (command === 'mine') router.push('/mine')
}

watch(
  () => auth.isLoggedIn,
  (logged) => {
    if (logged) notify.load()
  }
)

onMounted(() => {
  if (auth.isLoggedIn) notify.load()
})
</script>

<style scoped>
.header {
  position: sticky;
  top: 0;
  z-index: var(--z-header);
  height: var(--header-h);
  background: rgba(255, 255, 255, 0.82);
  backdrop-filter: saturate(180%) blur(14px);
  border-bottom: 1px solid rgba(226, 233, 229, 0.9);
}

.header::before {
  content: '';
  position: absolute;
  top: 0;
  right: 0;
  left: 0;
  height: 3px;
  background: linear-gradient(90deg, var(--zjsu-blue-600), var(--zjsu-olive-500));
  pointer-events: none;
}

.header__inner {
  height: 100%;
  display: flex;
  align-items: center;
  gap: var(--space-8);
}

.header__brand {
  flex: none;
}

.header__nav {
  display: flex;
  align-items: center;
  gap: var(--space-2);
}

.header__link {
  position: relative;
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 8px 14px;
  border-radius: var(--radius-sm);
  font-size: var(--text-base);
  font-weight: 500;
  color: var(--ink-600);
  transition:
    color var(--duration-fast) var(--ease-out),
    background var(--duration-fast) var(--ease-out);
}

.header__link:hover {
  color: var(--brand-600);
  background: var(--brand-50);
}

.header__link.is-active {
  color: var(--brand-700);
  font-weight: 700;
}

.header__link.is-active::after {
  content: '';
  position: absolute;
  left: 14px;
  right: 14px;
  bottom: 2px;
  height: 2px;
  border-radius: 2px;
  background: var(--brand-500);
}

.header__link--cta {
  margin-left: 4px;
  padding: 9px 16px;
  border-radius: var(--radius-pill);
  background: var(--brand-600);
  color: #fff;
  font-weight: 600;
  box-shadow: 0 6px 14px rgba(22, 107, 87, 0.16);
}

.header__link--cta:hover {
  background: var(--brand-700);
  color: #fff;
}

.header__link--cta.is-active {
  color: #fff;
}

.header__link--cta.is-active::after {
  display: none;
}

.header__actions {
  margin-left: auto;
  display: flex;
  align-items: center;
  gap: var(--space-3);
}

.header__icon-btn {
  display: grid;
  place-items: center;
  width: 38px;
  height: 38px;
  border-radius: 50%;
  color: var(--ink-600);
  transition:
    background var(--duration-fast) var(--ease-out),
    color var(--duration-fast) var(--ease-out);
}

.header__icon-btn:hover {
  background: var(--surface-sunken);
  color: var(--brand-600);
}

.header__user {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 4px 10px 4px 4px;
  border: 1px solid var(--line);
  border-radius: var(--radius-pill);
  background: var(--surface);
  cursor: pointer;
  transition: border-color var(--duration-fast) var(--ease-out);
}

.header__user:hover {
  border-color: var(--brand-300);
}

.header__avatar {
  width: 30px;
  height: 30px;
  border-radius: 50%;
  display: grid;
  place-items: center;
  color: #fff;
  font-size: 13px;
  font-weight: 700;
}

.header__user-name {
  font-size: var(--text-sm);
  font-weight: 600;
  color: var(--ink-700);
}

.header__login {
  padding: 8px 20px;
  border-radius: var(--radius-pill);
  background: var(--brand-600);
  color: #fff;
  font-size: var(--text-sm);
  font-weight: 600;
  box-shadow: var(--shadow-brand);
  transition:
    transform var(--duration-fast) var(--ease-out),
    background var(--duration-fast) var(--ease-out);
}

.header__login:hover {
  background: var(--brand-500);
  transform: translateY(-1px);
}

@media (max-width: 860px) {
  .header__nav {
    display: none;
  }

  .header__user-name {
    display: none;
  }

  .header__inner {
    gap: var(--space-3);
  }
}
</style>
