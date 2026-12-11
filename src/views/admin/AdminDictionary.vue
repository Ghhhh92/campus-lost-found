<template>
  <div class="page container">
    <HandoffPanel
      module="字典维护"
      file="src/views/admin/AdminDictionary.vue"
      :tasks="[
        '分类与地点的增删改，改动后首页筛选与发布表单同步生效',
        '地点别名维护，供一句话寻物解析使用',
        '危险操作二次确认，禁止删除仍被物品引用的字典项',
        '重置演示数据按钮，恢复 db.json 初始状态',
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
