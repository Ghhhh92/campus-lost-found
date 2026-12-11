<template>
  <div class="page container">
    <HandoffPanel
      module="后台工作台"
      file="src/views/admin/AdminOverview.vue"
      :tasks="[
        '顶部四张指标卡：待审核信息、待审核认领、在架物品、归还率',
        '近 7 天拾获趋势折线或柱状图，地点分布',
        '待办快捷入口，点击进入对应审核列表',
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
