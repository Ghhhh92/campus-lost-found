<script setup>
import { computed } from 'vue'
import AppIcon from './AppIcon.vue'
import { CATEGORY_MAP } from '@/data/mapMeta'
import { formatDateTime } from '@/utils/mapFormat'

const props = defineProps({
  item: { type: Object, default: null },
})

const emit = defineEmits(['close', 'claim'])

const category = computed(() => CATEGORY_MAP[props.item?.category] || CATEGORY_MAP.other)
const claimed = computed(() => props.item?.status === 'claimed')
</script>

<template>
  <Transition name="detail">
    <article v-if="item" class="detail-card" :style="{ '--cat': category.color, '--cat-soft': category.soft }">
      <div class="detail-card__top">
        <span class="detail-card__badge">{{ category.short }}</span>
        <div class="detail-card__eyebrow">
          <span>{{ category.name }}</span>
          <i />
          <span>{{ claimed ? '已归还' : '正在等待失主' }}</span>
        </div>
        <button class="detail-card__close" type="button" aria-label="关闭物品详情" @click="emit('close')">
          <AppIcon name="close" :size="17" />
        </button>
      </div>

      <h3>{{ item.title }}</h3>

      <p class="detail-card__location">
        <span class="detail-card__pin">
          <AppIcon name="pin" :size="15" />
        </span>
        <strong>{{ item.locationName }}</strong>
        <span v-if="item.spot">{{ item.spot }}</span>
      </p>

      <div class="detail-card__meta">
        <span>
          <AppIcon name="user" :size="14" />
          {{ item.finder }}
        </span>
        <span>
          <AppIcon name="clock" :size="14" />
          {{ formatDateTime(item.foundAt) }}
        </span>
      </div>

      <p class="detail-card__note">{{ item.note }}</p>

      <footer class="detail-card__footer">
        <span class="status-pill" :class="{ 'is-claimed': claimed }">
          <i />
          {{ claimed ? '已归还' : '待认领' }}
        </span>
        <button v-if="!claimed" class="detail-card__action" type="button" @click="emit('claim', item)">
          这是我丢的
          <AppIcon name="arrow" :size="16" />
        </button>
        <span v-else class="detail-card__done">
          <AppIcon name="check" :size="15" />
          已找到失主
        </span>
      </footer>
    </article>
  </Transition>
</template>

<style scoped>
.detail-card {
  position: absolute;
  right: 18px;
  bottom: 18px;
  z-index: 30;
  width: min(350px, calc(100% - 36px));
  padding: 18px 19px 16px;
  border: 1px solid rgba(24, 63, 54, 0.14);
  border-radius: 19px;
  background: radial-gradient(300px 160px at 100% 0%, var(--cat-soft), transparent 70%), var(--card);
  box-shadow: 0 24px 50px rgba(24, 63, 54, 0.2);
  backdrop-filter: blur(10px);
}

.detail-card__top {
  display: flex;
  align-items: center;
  gap: 8px;
}

.detail-card__badge {
  display: grid;
  place-items: center;
  width: 27px;
  height: 27px;
  border-radius: 8px;
  background: var(--cat);
  color: #fffdf7;
  font-size: 11px;
  font-weight: 800;
  box-shadow: 0 5px 10px rgba(24, 63, 54, 0.12);
}

.detail-card__eyebrow {
  display: flex;
  align-items: center;
  gap: 6px;
  min-width: 0;
  color: var(--cat);
  font-size: 9px;
  font-weight: 800;
  letter-spacing: 0.08em;
  text-transform: uppercase;
}

.detail-card__eyebrow i {
  width: 3px;
  height: 3px;
  border-radius: 50%;
  background: var(--cat);
}

.detail-card__close {
  display: grid;
  place-items: center;
  width: 27px;
  height: 27px;
  margin-left: auto;
  border: 1px solid var(--line);
  border-radius: 50%;
  background: rgba(255, 253, 247, 0.72);
  color: var(--muted);
  transition: 150ms ease;
}

.detail-card__close:hover {
  color: var(--ink);
  transform: rotate(6deg);
}

.detail-card h3 {
  margin: 12px 0 10px;
  font-family: var(--font-serif);
  font-size: 22px;
  font-weight: 700;
  letter-spacing: -0.015em;
  line-height: 1.22;
}

.detail-card__location {
  display: flex;
  align-items: center;
  gap: 5px;
  margin: 0;
  color: var(--ink-soft);
  font-size: 11px;
  line-height: 1.5;
}

.detail-card__pin {
  display: grid;
  place-items: center;
  width: 22px;
  height: 22px;
  border-radius: 7px;
  background: var(--cat-soft);
  color: var(--cat);
}

.detail-card__location strong {
  font-weight: 700;
}

.detail-card__location span:last-child {
  overflow: hidden;
  color: var(--muted);
  text-overflow: ellipsis;
  white-space: nowrap;
}

.detail-card__meta {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
  margin-top: 10px;
  color: var(--muted);
  font-size: 10px;
}

.detail-card__meta span {
  display: inline-flex;
  align-items: center;
  gap: 4px;
}

.detail-card__note {
  margin: 12px 0 0;
  padding: 10px 11px;
  border-radius: 9px;
  background: rgba(251, 247, 236, 0.74);
  color: var(--ink-soft);
  font-size: 11px;
  line-height: 1.7;
}

.detail-card__footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  margin-top: 14px;
  padding-top: 12px;
  border-top: 1px solid var(--line);
}

.status-pill {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  color: var(--green);
  font-size: 10px;
  font-weight: 700;
}

.status-pill i {
  width: 5px;
  height: 5px;
  border-radius: 50%;
  background: var(--amber);
  box-shadow: 0 0 0 4px rgba(217, 154, 61, 0.14);
}

.status-pill.is-claimed {
  color: var(--muted);
}

.status-pill.is-claimed i {
  background: #8b968d;
  box-shadow: 0 0 0 4px rgba(139, 150, 141, 0.12);
}

.detail-card__action {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  min-height: 36px;
  padding: 0 13px;
  border-radius: 999px;
  background: var(--green-dark);
  color: #fffdf7;
  font-size: 11px;
  font-weight: 700;
  transition: 160ms ease;
}

.detail-card__action:hover {
  background: var(--green);
  transform: translateY(-1px);
}

.detail-card__done {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  color: var(--muted);
  font-size: 10px;
  font-weight: 600;
}

.detail-enter-active,
.detail-leave-active {
  transition:
    opacity 200ms ease,
    transform 240ms cubic-bezier(0.22, 1, 0.36, 1);
}

.detail-enter-from,
.detail-leave-to {
  opacity: 0;
  transform: translateY(12px) scale(0.98);
}

@media (max-width: 640px) {
  .detail-card {
    right: 12px;
    bottom: 78px;
    left: 12px;
    width: auto;
    padding: 16px;
  }

  .detail-card h3 {
    font-size: 20px;
  }
}
</style>
