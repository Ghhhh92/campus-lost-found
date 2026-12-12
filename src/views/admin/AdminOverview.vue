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
      <section class="stat-grid">
        <button type="button" class="stat-card card" @click="router.push('/admin/items')">
          <span class="stat-card__icon" style="background: #fdf4e3; color: #b8781f"
            ><el-icon :size="20"><Document /></el-icon
          ></span>
          <span class="stat-card__meta">
            <strong>{{ data.pendingItems }}</strong>
            <span>待审核信息</span>
          </span>
        </button>
        <button type="button" class="stat-card card" @click="router.push('/admin/claims')">
          <span class="stat-card__icon" style="background: #eef3f9; color: #3f6fa8"
            ><el-icon :size="20"><Stamp /></el-icon
          ></span>
          <span class="stat-card__meta">
            <strong>{{ data.pendingClaims }}</strong>
            <span>待审核认领</span>
          </span>
        </button>
        <div class="stat-card card">
          <span class="stat-card__icon" style="background: #ebf5f1; color: #166b57"
            ><el-icon :size="20"><Box /></el-icon
          ></span>
          <span class="stat-card__meta">
            <strong>{{ (data.byStatus.available || 0) + (data.byStatus.claiming || 0) }}</strong>
            <span>在架物品</span>
          </span>
        </div>
        <div class="stat-card card">
          <span class="stat-card__icon" style="background: #f6f0fb; color: #7a4aa8"
            ><el-icon :size="20"><CircleCheck /></el-icon
          ></span>
          <span class="stat-card__meta">
            <strong>{{ data.returnRate }}%</strong>
            <span>归还率</span>
          </span>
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
                <div class="bars__fill" :style="{ height: barHeight(day.count) }"></div>
              </div>
              <span class="bars__label">{{ day.label }}</span>
            </div>
          </div>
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
                <div class="loc-list__fill" :style="{ width: locWidth(l.count) }"></div>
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

.stat-grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: var(--space-4);
}

.stat-card {
  display: flex;
  align-items: center;
  gap: var(--space-3);
  padding: var(--space-5);
  text-align: left;
  cursor: pointer;
}

.stat-card__icon {
  flex: none;
  width: 42px;
  height: 42px;
  display: grid;
  place-items: center;
  border-radius: var(--radius-md);
}

.stat-card__meta {
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.stat-card__meta strong {
  font-size: var(--text-xl);
  font-weight: 800;
  color: var(--ink-900);
}

.stat-card__meta span {
  color: var(--ink-500);
  font-size: var(--text-sm);
}

.overview__grid {
  margin-top: var(--space-5);
  display: grid;
  grid-template-columns: 1.4fr 1fr;
  gap: var(--space-5);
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
  height: 190px;
  display: grid;
  grid-template-columns: repeat(7, 1fr);
  gap: var(--space-3);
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
  background: var(--brand-400);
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
  background: var(--brand-500);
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
</style>
