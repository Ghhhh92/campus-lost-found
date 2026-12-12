<template>
  <article class="item-card card card--hover" :style="{ '--delay': `${Math.min(index, 8) * 40}ms` }">
    <router-link :to="`/items/${item.id}`" class="item-card__link" :aria-label="`查看 ${item.title} 的详情`">
      <div class="item-card__media">
        <img v-if="cover" :src="cover" :alt="item.title" class="item-card__img" loading="lazy" decoding="async" />
        <ItemIllustration v-else :category="item.category" :color="item.categoryColor" />

        <div class="item-card__status">
          <StatusTag :status="item.status" size="sm" />
        </div>
        <span v-if="archiveNo" class="item-card__no numeric">NO. {{ archiveNo }}</span>
      </div>

      <div class="item-card__body">
        <div class="item-card__kicker">
          <span class="item-card__cat" :style="{ color: item.categoryColor }">
            <i class="item-card__cat-dot" :style="{ background: item.categoryColor }" aria-hidden="true"></i>
            {{ item.categoryName }}
          </span>
          <span class="item-card__views numeric">
            <el-icon><View /></el-icon>{{ item.views }}
          </span>
        </div>

        <h3 class="item-card__title">{{ item.title }}</h3>
        <p class="item-card__desc">{{ truncate(item.description, 42) }}</p>

        <div class="item-card__meta">
          <span class="item-card__meta-item item-card__meta-item--place">
            <el-icon><LocationInformation /></el-icon>
            {{ item.locationName }}
          </span>
          <span class="item-card__dot" aria-hidden="true">·</span>
          <span class="item-card__meta-item">{{ relativeTime(item.foundAt) }}</span>
          <span class="item-card__action" aria-hidden="true">
            <el-icon :size="14"><ArrowRight /></el-icon>
          </span>
        </div>
      </div>
    </router-link>
  </article>
</template>

<script setup>
import { computed } from 'vue'
import ItemIllustration from './ItemIllustration.vue'
import StatusTag from './StatusTag.vue'
import { relativeTime, truncate } from '@/utils/format'
import { itemPhoto, itemArchiveNo } from '@/utils/itemImage'

const props = defineProps({
  item: { type: Object, required: true },
  index: { type: Number, default: 0 },
})

const cover = computed(() => itemPhoto(props.item))
const archiveNo = computed(() => itemArchiveNo(props.item))
</script>

<style scoped>
.item-card {
  position: relative;
  overflow: hidden;
  animation: card-in 520ms var(--ease-out) both;
  animation-delay: var(--delay);
  transition:
    transform var(--duration-base) var(--ease-out),
    box-shadow var(--duration-base) var(--ease-out),
    border-color var(--duration-base) var(--ease-out);
}

@keyframes card-in {
  from {
    opacity: 0;
    transform: translateY(14px);
  }
}

.item-card:hover {
  transform: translateY(-4px);
  box-shadow: 0 22px 44px -26px rgba(20, 32, 28, 0.4);
  border-color: var(--brand-200);
}

.item-card__link {
  display: flex;
  flex-direction: column;
  height: 100%;
}

.item-card__media {
  position: relative;
  --illus-ratio: 4 / 3;
  aspect-ratio: 4 / 3;
  overflow: hidden;
  background: var(--surface-sunken);
}

.item-card__img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  transform: scale(1.001);
  transition: transform 620ms var(--ease-out);
}

.item-card:hover .item-card__img {
  transform: scale(1.045);
}

.item-card__media::after {
  content: '';
  position: absolute;
  inset: auto 0 0;
  height: 34%;
  background: linear-gradient(180deg, rgba(20, 32, 28, 0) 0%, rgba(20, 32, 28, 0.28) 100%);
  opacity: 0;
  transition: opacity var(--duration-base) var(--ease-out);
  pointer-events: none;
}

.item-card:hover .item-card__media::after {
  opacity: 1;
}

.item-card__status {
  position: absolute;
  top: 12px;
  left: 12px;
  z-index: 1;
  padding: 3px;
  border-radius: var(--radius-pill);
  background: rgba(255, 255, 255, 0.78);
  backdrop-filter: blur(8px);
  box-shadow: 0 2px 8px rgba(20, 32, 28, 0.08);
}

.item-card__no {
  position: absolute;
  right: 14px;
  bottom: 12px;
  z-index: 1;
  font-family: var(--font-mono);
  font-size: 10px;
  letter-spacing: 0.06em;
  color: rgba(255, 255, 255, 0.92);
  text-shadow: 0 1px 6px rgba(20, 32, 28, 0.45);
  opacity: 0;
  transform: translateY(4px);
  transition:
    opacity var(--duration-base) var(--ease-out),
    transform var(--duration-base) var(--ease-out);
}

.item-card:hover .item-card__no {
  opacity: 1;
  transform: none;
}

.item-card__body {
  display: flex;
  flex: 1;
  flex-direction: column;
  padding: var(--space-4) var(--space-5) var(--space-4);
}

.item-card__kicker {
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-size: var(--text-xs);
  margin-bottom: 8px;
}

.item-card__cat {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-weight: 700;
  letter-spacing: 0.02em;
}

.item-card__cat-dot {
  width: 5px;
  height: 5px;
  border-radius: 50%;
  flex: none;
}

.item-card__views {
  display: inline-flex;
  align-items: center;
  gap: 3px;
  color: var(--ink-300);
}

.item-card__title {
  font-size: 17px;
  font-weight: 700;
  line-height: 1.42;
  color: var(--ink-900);
  letter-spacing: -0.01em;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
  min-height: 2.84em;
  transition: color var(--duration-fast) var(--ease-out);
}

.item-card:hover .item-card__title {
  color: var(--brand-700);
}

.item-card__desc {
  margin-top: 5px;
  font-size: var(--text-sm);
  color: var(--ink-500);
  line-height: 1.6;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

.item-card__meta {
  margin-top: auto;
  padding-top: var(--space-4);
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: var(--text-xs);
  color: var(--ink-400);
}

.item-card__meta-item {
  display: inline-flex;
  align-items: center;
  gap: 3px;
  white-space: nowrap;
}

.item-card__meta-item--place {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
}

.item-card__dot {
  opacity: 0.5;
}

.item-card__action {
  margin-left: auto;
  display: grid;
  place-items: center;
  width: 24px;
  height: 24px;
  border-radius: 50%;
  color: var(--ink-300);
  background: transparent;
  transition:
    color var(--duration-fast) var(--ease-out),
    background var(--duration-fast) var(--ease-out),
    transform var(--duration-fast) var(--ease-out);
}

.item-card:hover .item-card__action {
  color: var(--brand-700);
  background: var(--brand-50);
  transform: translateX(2px);
}

@media (max-width: 768px) {
  .item-card__media {
    aspect-ratio: 16 / 9;
    --illus-ratio: 16 / 9;
  }

  .item-card__title {
    min-height: 0;
    font-size: 16px;
  }
}
</style>
