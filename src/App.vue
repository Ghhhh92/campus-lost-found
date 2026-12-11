<template>
  <a class="skip-link" href="#main">跳到主要内容</a>
  <router-view v-slot="{ Component }">
    <transition name="fade-slide" mode="out-in">
      <component :is="Component" />
    </transition>
  </router-view>
</template>

<script setup>
// 根组件只负责页面切换与无障碍跳转链接
</script>
