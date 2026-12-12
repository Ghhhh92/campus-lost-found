<template>
  <div class="notification-panel">
    <div class="notification-panel__bar">
      <p>
        共 {{ notify.list.length }} 条消息
        <span v-if="notify.unread" class="notification-panel__unread">{{ notify.unread }} 条未读</span>
      </p>
      <el-button v-if="notify.unread" text type="primary" @click="markAll">全部已读</el-button>
    </div>

    <div v-if="notify.loading" class="notification-panel__list">
      <div v-for="i in 4" :key="i" class="skeleton notification-panel__skeleton"></div>
    </div>

    <EmptyState
      v-else-if="!notify.list.length"
      title="还没有消息"
      description="发布审核结果、认领进度和新拾物提醒会出现在这里。"
    />

    <ul v-else class="notification-panel__list">
      <li v-for="n in notify.list" :key="n.id">
        <button
          type="button"
          class="notification-panel__item"
          :class="{ 'is-unread': !n.read }"
          @click="open(n)"
        >
          <span class="notification-panel__dot" aria-hidden="true"></span>
          <span class="notification-panel__content">
            <span class="notification-panel__title">{{ n.title }}</span>
            <span class="notification-panel__text">{{ n.content }}</span>
            <span class="notification-panel__time">{{ timeAgo(n.createdAt) }}</span>
          </span>
          <el-icon v-if="n.relatedId" class="notification-panel__arrow" :size="14"><ArrowRight /></el-icon>
        </button>
      </li>
    </ul>
  </div>
</template>

<script setup>
import { onMounted } from 'vue'
import { useRouter } from 'vue-router'
import EmptyState from '@/components/EmptyState.vue'
import { useNotifyStore } from '@/stores'
import { timeAgo } from '@/utils/format'

const router = useRouter()
const notify = useNotifyStore()

async function open(n) {
  if (!n.read) await notify.readOne(n.id)
  if (n.relatedId) router.push(`/items/${n.relatedId}`)
}

async function markAll() {
  await notify.readAll()
}

onMounted(() => notify.load())
</script>

<style scoped>
.notification-panel__bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-3);
  margin-bottom: var(--space-4);
  color: var(--ink-500);
  font-size: var(--text-sm);
}

.notification-panel__unread {
  margin-left: var(--space-2);
  color: var(--brand-600);
  font-weight: 700;
}

.notification-panel__list {
  display: grid;
  gap: var(--space-3);
  padding: 0;
  margin: 0;
  list-style: none;
}

.notification-panel__skeleton {
  height: 86px;
  border-radius: var(--radius-md);
}

.notification-panel__item {
  position: relative;
  width: 100%;
  display: flex;
  align-items: flex-start;
  gap: var(--space-3);
  padding: var(--space-4);
  text-align: left;
  background: var(--surface);
  border: 1px solid var(--line);
  border-radius: var(--radius-md);
  cursor: pointer;
  transition: border-color var(--duration-fast) var(--ease-out), box-shadow var(--duration-fast) var(--ease-out);
}

.notification-panel__item:hover {
  border-color: var(--brand-200);
  box-shadow: var(--shadow-xs);
}

.notification-panel__item.is-unread {
  border-color: var(--brand-100);
  background: #fbfefd;
}

.notification-panel__dot {
  flex: none;
  width: 8px;
  height: 8px;
  margin-top: 6px;
  border-radius: 50%;
  background: transparent;
}

.is-unread .notification-panel__dot {
  background: var(--brand-500);
}

.notification-panel__content {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 3px;
  min-width: 0;
}

.notification-panel__title {
  font-size: var(--text-base);
  font-weight: 700;
  color: var(--ink-800);
}

.notification-panel__text {
  color: var(--ink-500);
  line-height: 1.7;
}

.notification-panel__time {
  font-size: var(--text-xs);
  color: var(--ink-300);
}

.notification-panel__arrow {
  flex: none;
  margin-top: 8px;
  color: var(--ink-300);
}
</style>
