<template>
  <el-drawer :model-value="modelValue" title="提交认领申请" size="480px" @close="$emit('update:modelValue', false)">
    <HandoffPanel
      module="认领申请抽屉"
      file="src/components/ClaimDrawer.vue"
      :tasks="[
        '遗失经过（≥ 10 字）、核验特征（≥ 6 字）、联系方式',
        '提示用户只填写未公开特征，说明冒领的处理规则',
        '调用 claimApi.create，成功后刷新详情页状态',
        '重复提交、物品已被他人认领时给出明确提示',
      ]"
    />
  </el-drawer>
</template>

<script setup>
import HandoffPanel from '@/components/HandoffPanel.vue'

defineProps({
  modelValue: { type: Boolean, default: false },
  item: { type: Object, default: null },
})
defineEmits(['update:modelValue', 'submitted'])
</script>
