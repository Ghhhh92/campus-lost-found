<template>
  <div class="page container">
    <HandoffPanel
      module="发布招领"
      file="src/views/PublishView.vue、src/components/ImageUploader.vue"
      :tasks="[
        '物品名称、分类、地点、拾获时间、公开描述、核验特征的表单与校验',
        '图片上传：最多 3 张，长边压缩至 1200px、体积控制在 500KB 内，可预览可删除',
        '提交调用 itemApi.create，成功后跳转「我的发布」并提示待审核',
        '失败时保留已填内容，移动端单列布局',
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
