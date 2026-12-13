<template>
  <nav class="tabbar" aria-label="移动端导航">
    <router-link
      v-for="item in tabs"
      :key="item.to"
      :to="item.to"
      class="tabbar__item"
      :class="{ 'is-active': isActive(item) }"
    >
      <el-icon :size="21"><component :is="item.icon" /></el-icon>
      <span>{{ item.label }}</span>
      <i v-if="item.badge && notify.unread" class="tabbar__badge">{{ notify.unread > 99 ? '99+' : notify.unread }}</i>
    </router-link>
  </nav>
</template>

<script setup>
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import { useAuthStore } from '@/stores/auth'
import { useNotifyStore } from '@/stores'

const route = useRoute()
const auth = useAuthStore()
const notify = useNotifyStore()

const tabs = computed(() => [
  { to: '/', label: '首页', icon: 'HomeFilled', match: 'home' },
  { to: '/map', label: '地图', icon: 'MapLocation', match: 'map' },
  { to: '/publish', label: '发布', icon: 'CirclePlusFilled', match: 'publish' },
  { to: '/mine?tab=notifications', label: '消息', icon: 'ChatDotRound', match: 'mine', badge: true },
  {
    to: auth.isLoggedIn ? '/mine' : '/login',
    label: auth.isLoggedIn ? '我的' : '登录',
    icon: 'UserFilled',
    match: auth.isLoggedIn ? 'mine' : 'login',
  },
])

function isActive(item) {
  if (item.match === 'home') return route.name === 'home'
  return route.name === item.match && !route.query.tab
}
</script>

<style scoped>
.tabbar {
  display: none;
}

@media (max-width: 768px) {
  .tabbar {
    position: fixed;
    left: 0;
    right: 0;
    bottom: 0;
    z-index: var(--z-tabbar);
    height: calc(var(--tabbar-h) + env(safe-area-inset-bottom));
    padding-bottom: env(safe-area-inset-bottom);
    display: grid;
    grid-template-columns: repeat(5, 1fr);
    background: rgba(255, 255, 255, 0.94);
    backdrop-filter: blur(14px);
    border-top: 1px solid var(--line);
  }

  .tabbar__item {
    position: relative;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 3px;
    font-size: 11px;
    color: var(--ink-400);
    transition: color var(--duration-fast) var(--ease-out);
  }

  .tabbar__item.is-active {
    color: var(--brand-600);
    font-weight: 700;
  }

  .tabbar__item.is-active::before {
    content: '';
    position: absolute;
    top: 0;
    left: 50%;
    width: 22px;
    height: 3px;
    border-radius: 0 0 3px 3px;
    background: var(--brand-600);
    transform: translateX(-50%);
  }

  .tabbar__item.is-active :deep(.el-icon) {
    transform: translateY(-1px);
  }

  .tabbar__badge {
    position: absolute;
    top: 6px;
    left: 50%;
    transform: translateX(6px);
    min-width: 16px;
    height: 16px;
    padding: 0 4px;
    border-radius: 8px;
    background: var(--danger-500);
    color: #fff;
    font-size: 10px;
    font-style: normal;
    line-height: 16px;
    text-align: center;
  }
}
</style>
