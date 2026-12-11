<template>
  <div class="page container">
    <HandoffPanel
      module="信息审核"
      file="src/views/admin/AdminItems.vue"
      :tasks="[
        '待审核 / 招领中 / 已下架的分类表格，支持关键词与地点筛选',
        '审核抽屉：展示完整信息与核验特征，通过或驳回并填写原因',
        '通过后调用 itemApi.review(id, \'approve\')，触发订阅匹配与站内提醒',
        '驳回、下架需二次确认，操作结果写入处理记录',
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
