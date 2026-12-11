<template>
  <div class="page container">
    <HandoffPanel
      module="个人中心 · 我的发布 / 我的认领 / 我的订阅 / 消息"
      file="src/views/MineView.vue、src/components/NotificationPanel.vue"
      :tasks="[
        '三个 Tab：我的发布、我的认领、我的订阅，支持空状态',
        '消息列表：未读标记、单条已读、全部已读、点击跳转关联物品',
        '认领记录展示审核状态与驳回原因，待补证可再次提交',
        '订阅列表展示原始描述、结构化条件、命中次数，可停用或删除',
      ]"
    />
  </div>
</template>

<script setup>
import HandoffPanel from '@/components/HandoffPanel.vue'
</script>

<style scoped>
.page {
  padding-top: var(--space-4);
}
</style>
