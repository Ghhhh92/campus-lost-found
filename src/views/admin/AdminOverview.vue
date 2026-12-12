<template>
  <div class="overview">
    <header class="overview__head">
      <div>
        <h1>工作台</h1>
        <p>失物招领点的待办与数据总览</p>
      </div>
      <el-button type="primary" round @click="router.push('/admin/items')">去处理待审核信息</el-button>
    </header>

    <div v-if="loading" class="overview__grid">
      <div v-for="i in 8" :key="i" class="skeleton overview__skeleton"></div>
    </div>

    <template v-else-if="data">
      <section class="todo-bar card" :class="{ 'is-clear': !data.pendingItems && !data.pendingClaims }">
        <div class="todo-bar__text">
          <span class="todo-bar__dot"></span>
          <strong>今日待办</strong>
          <span v-if="data.pendingItems || data.pendingClaims">
            {{ data.pendingItems }} 条信息待审 · {{ data.pendingClaims }} 条认领待核
          </span>
          <span v-else>今天的审核都处理完了，保持这个节奏。</span>
        </div>
        <div v-if="data.pendingItems || data.pendingClaims" class="todo-bar__actions">
          <el-button v-if="data.pendingItems" round @click="router.push('/admin/items')"> 审核信息 </el-button>
          <el-button v-if="data.pendingClaims" type="primary" round @click="router.push('/admin/claims')">
            核对认领
          </el-button>
        </div>
      </section>

      <section class="stat-grid">
        <button type="button" class="stat-card card" @click="router.push('/admin/items')">
          <span class="stat-card__head">
            <span class="stat-card__icon stat-card__icon--alert"
              ><el-icon :size="18"><Document /></el-icon
            ></span>
            <span class="stat-card__label">待审核信息</span>
          </span>
          <strong class="stat-card__value numeric">{{ data.pendingItems }}</strong>
          <span class="stat-card__hint">需要今天处理</span>
        </button>
        <button type="button" class="stat-card card" @click="router.push('/admin/claims')">
          <span class="stat-card__head">
            <span class="stat-card__icon stat-card__icon--alert"
              ><el-icon :size="18"><Stamp /></el-icon
            ></span>
            <span class="stat-card__label">待审核认领</span>
          </span>
          <strong class="stat-card__value numeric">{{ data.pendingClaims }}</strong>
          <span class="stat-card__hint">核对未公开特征</span>
        </button>
        <div class="stat-card stat-card--static card">
          <span class="stat-card__head">
            <span class="stat-card__icon"
              ><el-icon :size="18"><Box /></el-icon
            ></span>
            <span class="stat-card__label">在架物品</span>
          </span>
          <strong class="stat-card__value numeric">{{
            (data.byStatus.available || 0) + (data.byStatus.claiming || 0)
          }}</strong>
          <span class="stat-card__hint">正在等待失主</span>
        </div>
        <div class="stat-card stat-card--static card">
          <span class="stat-card__head">
            <span class="stat-card__icon"
              ><el-icon :size="18"><CircleCheck /></el-icon
            ></span>
            <span class="stat-card__label">归还率</span>
          </span>
          <strong class="stat-card__value numeric">{{ data.returnRate }}<em>%</em></strong>
          <span class="stat-card__hint">已归还 / 全部登记</span>
        </div>
      </section>

      <section class="overview__grid">
        <div class="panel card">
          <div class="panel__head">
            <h2>近 7 天拾获趋势</h2>
            <span class="panel__hint">按拾获日期统计</span>
          </div>
          <div class="bars">
            <div v-for="day in data.last7" :key="day.date" class="bars__item">
              <span class="bars__value">{{ day.count }}</span>
              <div class="bars__track">
                <div
                  class="bars__fill"
                  :class="{ 'is-peak': day.count === maxLast7 }"
                  :style="{ height: barHeight(day.count) }"
                ></div>
              </div>
              <span class="bars__label">{{ day.label }}</span>
            </div>
          </div>
          <p class="bars__summary">
            7 天共拾获 <strong class="numeric">{{ weekTotal }}</strong> 件 · 峰值 {{ peakDay.label }}（{{
              peakDay.count
            }}
            件）
          </p>
        </div>

        <div class="panel card">
          <div class="panel__head">
            <h2>地点分布</h2>
          </div>
          <ul class="loc-list">
            <li v-for="l in data.byLocation" :key="l.id">
              <div class="loc-list__top">
                <span>{{ l.name }}</span>
                <strong>{{ l.count }}</strong>
              </div>
              <div class="loc-list__track">
                <div
                  class="loc-list__fill"
                  :class="{ 'is-top': l.count === maxLocation }"
                  :style="{ width: locWidth(l.count) }"
                ></div>
              </div>
            </li>
          </ul>
        </div>
      </section>

      <section class="panel card">
        <div class="panel__head">
          <h2>最近认领</h2>
          <el-button text type="primary" @click="router.push('/admin/claims')">查看全部</el-button>
        </div>
        <el-table :data="data.recentClaims" stripe>
          <el-table-column prop="itemTitle" label="物品" min-width="180" />
          <el-table-column prop="applicantName" label="申请人" width="110" />
          <el-table-column label="状态" width="110">
            <template #default="{ row }">
              <span class="mini-badge" :style="claimStyle(row.status)">{{ claimLabel(row.status) }}</span>
            </template>
          </el-table-column>
          <el-table-column label="提交时间" width="150">
            <template #default="{ row }">{{ formatDateTime(row.createdAt) }}</template>
          </el-table-column>
        </el-table>
      </section>
    </template>
  </div>
</template>

<script setup>
import { computed, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import { adminApi } from '@/api'
import { CLAIM_STATUS_MAP } from '@/constants'
import { formatDateTime } from '@/utils/format'

const router = useRouter()
const loading = ref(true)
const data = ref(null)

const maxLast7 = computed(() => Math.max(1, ...(data.value?.last7 || []).map((d) => d.count)))
const maxLocation = computed(() => Math.max(1, ...(data.value?.byLocation || []).map((l) => l.count)))
const weekTotal = computed(() => (data.value?.last7 || []).reduce((sum, day) => sum + day.count, 0))
const peakDay = computed(
  () => [...(data.value?.last7 || [])].sort((a, b) => b.count - a.count)[0] || { label: '—', count: 0 }
)

function barHeight(count) {
  return `${Math.max(4, Math.round((count / maxLast7.value) * 100))}%`
}

function locWidth(count) {
  return `${Math.round((count / maxLocation.value) * 100)}%`
}

function claimLabel(status) {
  return CLAIM_STATUS_MAP[status]?.label || status
}

function claimStyle(status) {
  const m = CLAIM_STATUS_MAP[status]
  return m ? { color: m.color, background: m.bg } : {}
}

onMounted(async () => {
  try {
    data.value = await adminApi.overview()
  } catch (e) {
    ElMessage.error(e.message || '加载失败')
  } finally {
    loading.value = false
  }
})
</script>

<style scoped>
.overview__head {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: var(--space-4);
  margin-bottom: var(--space-6);
}

.overview__head h1 {
  margin: 0;
  font-size: var(--text-xl);
  font-weight: 800;
}

.overview__head p {
  margin: 4px 0 0;
  color: var(--ink-500);
}

.todo-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-4);
  margin-bottom: var(--space-4);
  padding: var(--space-3) var(--space-5);
  border-color: #f0ddc0;
  background: linear-gradient(90deg, #fffaf2, #fff);
}

.todo-bar__text {
  display: flex;
  align-items: center;
  gap: var(--space-3);
  min-width: 0;
  color: var(--ink-600);
  font-size: var(--text-sm);
}

.todo-bar__text strong {
  flex: none;
  color: var(--ink-800);
}

.todo-bar__dot {
  flex: none;
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: var(--accent-500);
  box-shadow: 0 0 0 4px rgba(217, 148, 47, 0.14);
}

.todo-bar.is-clear {
  border-color: var(--brand-100);
  background: var(--brand-50);
}

.todo-bar.is-clear .todo-bar__dot {
  background: var(--brand-500);
  box-shadow: 0 0 0 4px rgba(22, 107, 87, 0.12);
}

.todo-bar__actions {
  display: flex;
  flex: none;
  gap: var(--space-2);
}

.todo-bar__actions :deep(.el-button + .el-button) {
  margin-left: 0;
}

.stat-grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: var(--space-4);
}

.stat-card {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 0;
  padding: var(--space-4) var(--space-5) var(--space-5);
  text-align: left;
  cursor: pointer;
  transition:
    transform var(--duration-base) var(--ease-out),
    border-color var(--duration-base) var(--ease-out),
    box-shadow var(--duration-base) var(--ease-out);
}

.stat-card:hover {
  transform: translateY(-2px);
  border-color: var(--brand-200);
  box-shadow: var(--shadow-sm);
}

.stat-card--static {
  cursor: default;
}

.stat-card--static:hover {
  transform: none;
  border-color: var(--line);
  box-shadow: var(--shadow-xs);
}

.stat-card__head {
  width: 100%;
  display: flex;
  align-items: center;
  gap: 8px;
}

.stat-card__icon {
  flex: none;
  width: 32px;
  height: 32px;
  display: grid;
  place-items: center;
  border-radius: 10px;
  background: var(--brand-50);
  color: var(--brand-600);
}

.stat-card__icon--alert {
  background: var(--accent-50);
  color: var(--accent-600);
}

.stat-card__label {
  color: var(--ink-500);
  font-size: var(--text-sm);
  font-weight: 500;
}

.stat-card__value {
  margin-top: 12px;
  font-size: 34px;
  line-height: 1;
  font-weight: 800;
  letter-spacing: -0.03em;
  color: var(--ink-900);
}

.stat-card__value em {
  margin-left: 1px;
  font-style: normal;
  font-size: 17px;
  font-weight: 700;
  color: var(--ink-400);
}

.stat-card__hint {
  margin-top: 6px;
  font-size: 11px;
  color: var(--ink-300);
  letter-spacing: 0.02em;
}

.overview__grid {
  margin-top: var(--space-5);
  display: grid;
  grid-template-columns: 1.4fr 1fr;
  gap: var(--space-5);
  align-items: start;
}

.panel {
  padding: var(--space-5);
}

.panel + .panel {
  margin-top: var(--space-5);
}

.panel__head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: var(--space-5);
}

.panel__head h2 {
  margin: 0;
  font-size: var(--text-md);
  font-weight: 700;
}

.panel__hint {
  color: var(--ink-400);
  font-size: var(--text-xs);
}

.bars {
  height: 196px;
  display: grid;
  grid-template-columns: repeat(7, 1fr);
  gap: var(--space-3);
}

.bars__summary {
  margin-top: var(--space-4);
  padding-top: var(--space-3);
  border-top: 1px solid var(--line);
  font-size: var(--text-xs);
  color: var(--ink-400);
}

.bars__summary strong {
  color: var(--ink-800);
  font-weight: 700;
}

.bars__item {
  display: grid;
  grid-template-rows: auto 1fr auto;
  justify-items: center;
  gap: 6px;
}

.bars__value {
  font-size: var(--text-xs);
  color: var(--ink-500);
}

.bars__track {
  width: 100%;
  display: flex;
  align-items: flex-end;
}

.bars__fill {
  width: 100%;
  min-height: 4px;
  border-radius: 6px 6px 0 0;
  background: var(--brand-300);
  transition: height var(--duration-slow) var(--ease-out);
}

.bars__fill.is-peak {
  background: var(--accent-500);
}

.bars__label {
  font-size: 11px;
  color: var(--ink-400);
}

.loc-list {
  display: grid;
  gap: var(--space-4);
  padding: 0;
  margin: 0;
  list-style: none;
}

.loc-list__top {
  display: flex;
  justify-content: space-between;
  font-size: var(--text-sm);
  color: var(--ink-600);
  margin-bottom: 6px;
}

.loc-list__track {
  height: 8px;
  border-radius: 4px;
  background: var(--surface-sunken);
  overflow: hidden;
}

.loc-list__fill {
  height: 100%;
  border-radius: 4px;
  background: var(--brand-200);
}

.loc-list__fill.is-top {
  background: var(--brand-600);
}

.mini-badge {
  display: inline-flex;
  padding: 2px 9px;
  border-radius: var(--radius-pill);
  font-size: var(--text-xs);
  font-weight: 700;
}

.overview__skeleton {
  height: 120px;
  border-radius: var(--radius-lg);
}

@media (max-width: 900px) {
  .stat-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .overview__grid {
    grid-template-columns: 1fr;
  }
}

@media (max-width: 640px) {
  .overview__head {
    align-items: flex-start;
    flex-direction: column;
  }

  .todo-bar {
    align-items: flex-start;
    flex-direction: column;
  }

  .todo-bar__text {
    flex-wrap: wrap;
  }
}
</style>
