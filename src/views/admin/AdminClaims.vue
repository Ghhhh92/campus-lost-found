<template>
  <div class="page container">
    <HandoffPanel
      module="认领审核"
      file="src/views/admin/AdminClaims.vue"
      :tasks="[
        '认领队列按待审核、待补证、已通过、未通过分组',
        '并排展示申请人证据与物品未公开特征，标记一致与冲突项',
        '支持通过、驳回、要求补证三种操作，补证意见写入站内消息',
        '同一物品多人认领时并排对比，通过一人后其余自动驳回',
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
