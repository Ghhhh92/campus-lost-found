<template>
  <div class="empty">
    <div class="empty__art" aria-hidden="true">
      <svg viewBox="0 0 120 100" fill="none">
        <ellipse cx="60" cy="86" rx="34" ry="6" fill="currentColor" opacity=".07" />
        <rect x="30" y="30" width="60" height="42" rx="8" stroke="currentColor" stroke-width="2.4" opacity=".45" />
        <path
          d="M42 46h20M42 54h30M42 62h14"
          stroke="currentColor"
          stroke-width="2.4"
          stroke-linecap="round"
          opacity=".3"
        />
        <circle cx="82" cy="30" r="16" fill="var(--surface)" stroke="currentColor" stroke-width="2.4" opacity=".55" />
        <path d="M75 30h14M82 23v14" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" opacity=".55" />
      </svg>
    </div>
    <h3 class="empty__title">{{ title }}</h3>
    <p v-if="description" class="empty__desc">{{ description }}</p>
    <div v-if="$slots.action" class="empty__action">
      <slot name="action" />
    </div>
  </div>
</template>

<script setup>
defineProps({
  title: { type: String, default: '暂时没有数据' },
  description: { type: String, default: '' },
})
</script>

<style scoped>
.empty {
  display: flex;
  flex-direction: column;
  align-items: center;
  text-align: center;
  padding: var(--space-16) var(--space-6);
  color: var(--ink-500);
}

.empty__art {
  width: 132px;
  color: var(--brand-500);
  margin-bottom: var(--space-4);
}

.empty__title {
  font-size: var(--text-md);
  font-weight: 700;
  color: var(--ink-800);
}

.empty__desc {
  margin-top: var(--space-2);
  font-size: var(--text-sm);
  max-width: 320px;
  line-height: 1.7;
}

.empty__action {
  margin-top: var(--space-5);
}
</style>
