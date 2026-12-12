<template>
  <div class="illus" :style="{ '--tint': tint, '--deep': deep }">
    <svg class="illus__svg" viewBox="0 0 120 90" fill="none" aria-hidden="true">
      <g v-if="category === 'card'" stroke="currentColor" stroke-width="3" stroke-linecap="round">
        <rect x="34" y="27" width="52" height="36" rx="6" />
        <circle cx="46" cy="39" r="5" />
        <path d="M58 37h18M58 45h12M42 54h34" opacity=".55" />
      </g>

      <g v-else-if="category === 'electronics'" stroke="currentColor" stroke-width="3" stroke-linecap="round">
        <path d="M38 53v-8a22 22 0 0 1 44 0v8" />
        <rect x="31" y="50" width="13" height="19" rx="6.5" />
        <rect x="76" y="50" width="13" height="19" rx="6.5" />
      </g>

      <g v-else-if="category === 'books'" stroke="currentColor" stroke-width="3" stroke-linecap="round">
        <rect x="37" y="28" width="46" height="10" rx="2" />
        <rect x="33" y="42" width="54" height="10" rx="2" />
        <rect x="41" y="56" width="38" height="10" rx="2" />
        <path d="M44 33h9M40 47h13M48 61h8" opacity=".5" />
      </g>

      <g v-else-if="category === 'keys'" stroke="currentColor" stroke-width="3" stroke-linecap="round">
        <circle cx="45" cy="38" r="9" />
        <path d="M52 45l21 21M66 59l6-6M73 66l6-6" />
      </g>

      <g v-else-if="category === 'clothing'" stroke="currentColor" stroke-width="3" stroke-linejoin="round">
        <path d="M47 29 32 37l6 11 8-4v25h28V44l8 4 6-11-15-8a9 9 0 0 1-18 0Z" />
      </g>

      <g v-else-if="category === 'sports'" stroke="currentColor" stroke-width="3" stroke-linecap="round">
        <ellipse cx="56" cy="40" rx="14" ry="17" />
        <path d="M56 57v18" stroke-width="4" />
        <g opacity=".4" stroke-width="1.4">
          <path d="M45 34h22M45 40h22M45 46h22M50 27v22M56 25v26M62 27v22" />
        </g>
      </g>

      <g v-else-if="category === 'umbrella'" stroke="currentColor" stroke-width="3" stroke-linecap="round">
        <path d="M30 48a30 30 0 0 1 60 0Z" />
        <path d="M60 48v20a7.5 7.5 0 0 1-15 0" />
        <path d="M60 21v5" />
      </g>

      <g v-else stroke="currentColor" stroke-width="3" stroke-linejoin="round">
        <path d="M40 37l20-8 20 8v19l-20 8-20-8Z" />
        <path d="M40 37l20 8 20-8M60 45v19" />
      </g>
    </svg>
  </div>
</template>

<script setup>
import { computed } from 'vue'

const props = defineProps({
  category: { type: String, default: 'other' },
  color: { type: String, default: '#166b57' },
})

const tint = computed(() => {
  const c = props.color || '#166b57'
  return `linear-gradient(140deg, ${hexToRgba(c, 0.12)}, ${hexToRgba(c, 0.03)})`
})
const deep = computed(() => props.color || '#166b57')

function hexToRgba(hex, alpha) {
  const value = hex.replace('#', '')
  const full =
    value.length === 3
      ? value
          .split('')
          .map((c) => c + c)
          .join('')
      : value
  const r = parseInt(full.slice(0, 2), 16)
  const g = parseInt(full.slice(2, 4), 16)
  const b = parseInt(full.slice(4, 6), 16)
  return `rgba(${r}, ${g}, ${b}, ${alpha})`
}
</script>

<style scoped>
.illus {
  position: relative;
  width: 100%;
  aspect-ratio: var(--illus-ratio, 4 / 3);
  background: var(--tint);
  color: var(--deep);
  display: grid;
  place-items: center;
  overflow: hidden;
}

.illus::before {
  content: '';
  position: absolute;
  width: 120%;
  aspect-ratio: 1;
  border-radius: 50%;
  border: 1px solid currentColor;
  opacity: 0.08;
  top: -45%;
  right: -30%;
}

.illus::after {
  content: '';
  position: absolute;
  width: 60%;
  aspect-ratio: 1;
  border-radius: 50%;
  background: currentColor;
  opacity: 0.04;
  bottom: -30%;
  left: -12%;
}

.illus__svg {
  width: 62%;
  max-width: 150px;
  opacity: 0.88;
  transition: transform var(--duration-slow) var(--ease-out);
}

:deep(.card--hover:hover) .illus__svg {
  transform: translateY(-3px) scale(1.04);
}
</style>
