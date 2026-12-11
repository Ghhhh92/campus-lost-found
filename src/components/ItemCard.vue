<template>
  <article class="item-card card card--hover" :style="{ '--delay': `${Math.min(index, 8) * 40}ms` }">
    <router-link :to="`/items/${item.id}`" class="item-card__link" :aria-label="`查看 ${item.title} 的详情`">
      <div class="item-card__media">
        <img
          v-if="cover"
          :src="cover"
          :alt="item.title"
          class="item-card__img"
          loading="lazy"
          decoding="async"
        />
        <ItemIllustration v-else :category="item.category" :color="item.categoryColor" />
        <div class="item-card__status">
          <StatusTag :status="item.status" size="sm" />
        </div>
      </div>

      <div class="item-card__body">
        <div class="item-card__kicker">
          <span class="item-card__cat" :style="{ color: item.categoryColor }">{{ item.categoryName }}</span>
          <span class="item-card__views numeric">
            <el-icon><View /></el-icon>{{ item.views }}
          </span>
        </div>

        <h3 class="item-card__title">{{ item.title }}</h3>
        <p class="item-card__desc">{{ truncate(item.description, 40) }}</p>

        <div class="item-card__meta">
          <span class="item-card__meta-item">
            <el-icon><LocationInformation /></el-icon>
            {{ item.locationName }}
          </span>
          <span class="item-card__dot" aria-hidden="true">·</span>
          <span class="item-card__meta-item">{{ relativeTime(item.foundAt) }}</span>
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

const props = defineProps({
  item: { type: Object, required: true },
  index: { type: Number, default: 0 },
})

const cover = computed(() => (Array.isArray(props.item.images) && props.item.images[0]) || '')
</script>

<style scoped>
.item-card {
  overflow: hidden;
  animation: card-in 520ms var(--ease-out) both;
  animation-delay: var(--delay);
}

@keyframes card-in {
  from {
    opacity: 0;
    transform: translateY(12px);
  }
}

.item-card__link {
  display: block;
  height: 100%;
}

.item-card__media {
  position: relative;
  --illus-ratio: 4 / 3;
}

.item-card__img {
  width: 100%;
  aspect-ratio: 4 / 3;
  object-fit: cover;
}

.item-card__status {
  position: absolute;
  top: 12px;
  left: 12px;
}

.item-card__body {
  padding: var(--space-4) var(--space-5) var(--space-5);
}

.item-card__kicker {
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-size: var(--text-xs);
  margin-bottom: 6px;
}

.item-card__cat {
  font-weight: 700;
  letter-spacing: 0.02em;
}

.item-card__views {
  display: inline-flex;
  align-items: center;
  gap: 3px;
  color: var(--ink-300);
}

.item-card__title {
  font-size: var(--text-md);
  font-weight: 700;
  line-height: 1.45;
  color: var(--ink-900);
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
  min-height: 2.9em;
}

.item-card__desc {
  margin-top: 6px;
  font-size: var(--text-sm);
  color: var(--ink-500);
  line-height: 1.6;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

.item-card__meta {
  margin-top: var(--space-4);
  padding-top: var(--space-3);
  border-top: 1px dashed var(--line);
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
  overflow: hidden;
  text-overflow: ellipsis;
}

.item-card__dot {
  opacity: 0.5;
}

@media (max-width: 768px) {
  .item-card__media {
    --illus-ratio: 16 / 9;
  }

  .item-card__title {
    min-height: 0;
  }
}
</style>
