<template>
  <div class="layout">
    <AppHeader />
    <main id="main" class="layout__main">
      <router-view />
    </main>
    <AppFooter />
    <MobileTabBar />
  </div>
</template>

<script setup>
import { onMounted } from 'vue'
import AppHeader from '@/components/AppHeader.vue'
import AppFooter from '@/components/AppFooter.vue'
import MobileTabBar from '@/components/MobileTabBar.vue'
import { useMetaStore } from '@/stores'

const meta = useMetaStore()

onMounted(() => meta.load())
</script>

<style scoped>
.layout {
  display: flex;
  flex-direction: column;
  min-height: 100vh;
}

.layout__main {
  flex: 1;
}

@media (max-width: 768px) {
  .layout__main {
    padding-bottom: calc(var(--tabbar-h) + env(safe-area-inset-bottom));
  }
}
</style>
