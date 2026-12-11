<template>
  <span class="status-tag" :class="[`status-tag--${size}`]" :style="style">
    <i class="status-tag__dot" aria-hidden="true"></i>
    {{ meta.label }}
  </span>
</template>

<script setup>
import { computed } from 'vue'
import { STATUS_MAP } from '@/constants'

const props = defineProps({
  status: { type: String, default: 'available' },
  size: { type: String, default: 'md' },
})

const meta = computed(() => STATUS_MAP[props.status] || STATUS_MAP.available)
const style = computed(() => ({
  color: meta.value.color,
  background: meta.value.bg,
  borderColor: meta.value.border,
}))
</script>

<style scoped>
.status-tag {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 3px 10px;
  border: 1px solid transparent;
  border-radius: var(--radius-pill);
  font-size: var(--text-xs);
  font-weight: 600;
  line-height: 1.6;
  white-space: nowrap;
}

.status-tag--sm {
  padding: 2px 8px;
  font-size: 11px;
}

.status-tag__dot {
  width: 5px;
  height: 5px;
  border-radius: 50%;
  background: currentColor;
}
</style>
