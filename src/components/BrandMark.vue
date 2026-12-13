<template>
  <span class="brand" :class="{ 'brand--compact': compact, 'brand--light': tone === 'light' }">
    <svg class="brand__mark" viewBox="0 0 40 40" aria-hidden="true">
      <rect width="40" height="40" rx="12" fill="currentColor" />
      <circle cx="18" cy="18" r="7" fill="none" stroke="#fff" stroke-width="2.5" />
      <circle cx="18" cy="18" r="2.4" fill="#8a9a3b" />
      <path d="M23.2 23.2 29.2 29.2" stroke="#fff" stroke-width="2.8" stroke-linecap="round" />
      <path d="M28.4 9.4v3.4M26.7 11.1h3.4" stroke="#c8d49a" stroke-width="1.4" stroke-linecap="round" />
    </svg>
    <span v-if="!compact" class="brand__text">
      <strong>拾光</strong>
      <em>浙商大 · 失物招领</em>
    </span>
  </span>
</template>

<script setup>
defineProps({
  compact: { type: Boolean, default: false },
  tone: { type: String, default: 'dark' },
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
  color: var(--zjsu-blue-600);
  filter: drop-shadow(0 6px 10px rgba(18, 74, 134, 0.18));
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

.brand--light .brand__text strong {
  color: #fff;
}

.brand--light .brand__mark {
  color: var(--zjsu-blue-100);
  filter: drop-shadow(0 6px 10px rgba(0, 0, 0, 0.18));
}

.brand--light .brand__text em {
  color: rgba(255, 255, 255, 0.52);
}
</style>
