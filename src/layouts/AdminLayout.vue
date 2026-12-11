<template>
  <div class="admin-shell">
    <router-view />
  </div>
</template>

<script setup>
// 管理后台外壳：侧边栏、权限提示与内容区由林炜博按分工实现
</script>

<style scoped>
.admin-shell {
  min-height: 100vh;
  background: var(--bg);
}
</style>
