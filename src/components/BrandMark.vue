<template>
  <span class="brand" :class="{ 'brand--compact': compact }">
    <svg class="brand__mark" viewBox="0 0 40 40" aria-hidden="true">
      <rect width="40" height="40" rx="12" fill="currentColor" />
      <circle cx="17.6" cy="17.6" r="6.8" fill="none" stroke="#fff" stroke-width="2.4" />
      <path d="M22.6 22.6 29 29" stroke="#fff" stroke-width="2.4" stroke-linecap="round" />
      <path d="M17.6 12.4a5.2 5.2 0 0 1 5.2 5.2" stroke="#e8ae52" stroke-width="2" stroke-linecap="round" />
    </svg>
    <span v-if="!compact" class="brand__text">
      <strong>拾光</strong>
      <em>校园失物招领</em>
    </span>
  </span>
</template>

<script setup>
defineProps({
  compact: { type: Boolean, default: false },
})
</script>

<style scoped>
.brand {
  display: inline-flex;
  align-items: center;
  gap: 10px;
  color: var(--brand-600);
}

.brand__mark {
  width: 38px;
  height: 38px;
  flex: none;
  filter: drop-shadow(0 6px 10px rgba(22, 107, 87, 0.18));
}

.brand__text {
  display: flex;
  flex-direction: column;
  line-height: 1.1;
}

.brand__text strong {
  font-size: 19px;
  letter-spacing: 0.12em;
  color: var(--ink-900);
  font-weight: 800;
}

.brand__text em {
  font-style: normal;
  font-size: 11px;
  letter-spacing: 0.18em;
  color: var(--ink-400);
  margin-top: 3px;
}

.brand--compact .brand__mark {
  width: 32px;
  height: 32px;
}
</style>
