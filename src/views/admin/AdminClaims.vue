<template>
  <div class="admin-page">
    <header class="admin-page__head">
      <h1>认领审核</h1>
      <p>对比申请人证据与物品未公开特征，核验归属后再交还。</p>
    </header>

    <div class="admin-page__tabs">
      <button
        v-for="tab in statusTabs"
        :key="tab.value"
        type="button"
        class="admin-page__tab"
        :class="{ 'is-active': filters.status === tab.value }"
        @click="setStatus(tab.value)"
      >
        {{ tab.label }}
      </button>
    </div>

    <div v-if="loading" class="claim-list">
      <div v-for="i in 4" :key="i" class="skeleton claim-skeleton"></div>
    </div>

    <EmptyState
      v-else-if="!list.length"
      title="该分类下暂无认领申请"
      description="学生提交认领后会进入待审核队列。"
    />

    <div v-else class="claim-list">
      <article v-for="c in list" :key="c.id" class="claim-card card">
        <div class="claim-card__head">
          <div>
            <h3>{{ c.item?.title || '物品已移除' }}</h3>
            <p>{{ c.applicantName }} · {{ formatDateTime(c.createdAt) }}</p>
          </div>
          <span class="claim-badge" :style="claimStyle(c.status)">{{ claimLabel(c.status) }}</span>
        </div>

        <div class="claim-card__body">
          <div class="claim-card__col">
            <span class="claim-card__label">申请人证据</span>
            <p class="claim-card__text">{{ c.reason }}</p>
            <p class="claim-card__text claim-card__text--strong">{{ c.evidence }}</p>
            <p class="claim-card__meta">联系方式：{{ c.contact }}</p>
          </div>
          <div class="claim-card__col claim-card__col--secret">
            <span class="claim-card__label"><el-icon><Lock /></el-icon>物品核验特征（不公开）</span>
            <p class="claim-card__text">{{ c.item?.secretFeature || '未填写' }}</p>
          </div>
        </div>

        <div v-if="c.reviewNote" class="claim-card__note">
          <el-icon><InfoFilled /></el-icon>{{ c.reviewNote }}
        </div>

        <div class="claim-card__foot">
          <span class="claim-card__meta">同一物品还有 {{ otherPending(c) }} 份在审申请</span>
          <div class="claim-card__ops">
            <el-button
              v-if="['pending', 'need_more'].includes(c.status)"
              text
              type="primary"
              @click="open(c)"
            >
              审核
            </el-button>
            <el-button v-else text @click="open(c)">查看</el-button>
          </div>
        </div>
      </article>
    </div>

    <el-drawer v-model="drawer" :size="drawerSize" title="认领审核" destroy-on-close>
      <div v-if="current" class="review">
        <h2 class="review__title">{{ current.item?.title || '物品已移除' }}</h2>
        <p class="review__sub">申请人：{{ current.applicantName }} · {{ formatDateTime(current.createdAt) }}</p>

        <div class="review__compare">
          <section class="review__panel">
            <h3>申请人提交</h3>
            <p class="review__label">遗失经过</p>
            <p>{{ current.reason }}</p>
            <p class="review__label">核验特征</p>
            <p class="review__strong">{{ current.evidence }}</p>
            <p class="review__label">联系方式</p>
            <p>{{ current.contact }}</p>
          </section>

          <section class="review__panel review__panel--secret">
            <h3>物品不公开特征</h3>
            <p>{{ current.item?.secretFeature || '未填写' }}</p>
          </section>
        </div>

        <div class="review__actions">
          <el-button type="success" round @click="act('approve')">核验通过并交还</el-button>
          <el-button type="warning" round @click="act('need_more', '请补充的材料')">要求补证</el-button>
          <el-button type="danger" round @click="act('reject', '驳回原因')">驳回</el-button>
        </div>
      </div>
    </el-drawer>
  </div>
</template>

<script setup>
import { onMounted, reactive, ref } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import EmptyState from '@/components/EmptyState.vue'
import { claimApi } from '@/api'
import { CLAIM_STATUS_MAP } from '@/constants'
import { formatDateTime } from '@/utils/format'

const statusTabs = [
  { value: 'pending', label: '待审核' },
  { value: 'need_more', label: '待补证' },
  { value: 'approved', label: '已通过' },
  { value: 'rejected', label: '未通过' },
  { value: 'all', label: '全部' },
]

const filters = reactive({ status: 'pending' })
const list = ref([])
const loading = ref(false)
const drawer = ref(false)
const current = ref(null)

const drawerSize = window.innerWidth < 560 ? '100%' : '560px'

function setStatus(status) {
  filters.status = status
  reload()
}

async function reload() {
  loading.value = true
  try {
    const res = await claimApi.list({ status: filters.status })
    list.value = res.list || []
  } catch (e) {
    ElMessage.error(e.message || '加载失败')
  } finally {
    loading.value = false
  }
}

function open(c) {
  current.value = c
  drawer.value = true
}

function otherPending(c) {
  return list.value.filter((x) => x.itemId === c.itemId && x.id !== c.id && ['pending', 'need_more'].includes(x.status)).length
}

function claimLabel(status) {
  return CLAIM_STATUS_MAP[status]?.label || status
}

function claimStyle(status) {
  const m = CLAIM_STATUS_MAP[status]
  return m ? { color: m.color, background: m.bg } : {}
}

async function act(action, label = '处理意见') {
  let note = ''
  if (action !== 'approve') {
    try {
      const res = await ElMessageBox.prompt(
        `请填写${label}，将发送给申请人`,
        label,
        {
          confirmButtonText: '确认',
          cancelButtonText: '取消',
          inputType: 'textarea',
          inputPlaceholder: `例如：请补充${label}`,
        }
      )
      note = res.value || ''
    } catch {
      return
    }
  } else {
    try {
      await ElMessageBox.confirm('通过后该物品将标记为已归还，其余在审申请会自动驳回。确认继续？', '核验通过', {
        confirmButtonText: '确认交还',
        cancelButtonText: '取消',
        type: 'warning',
      })
    } catch {
      return
    }
  }

  try {
    await claimApi.review(current.value.id, action, note)
    ElMessage.success('操作成功')
    drawer.value = false
    reload()
  } catch (e) {
    ElMessage.error(e.message || '操作失败')
  }
}

onMounted(reload)
</script>

<style scoped>
.admin-page__head h1 {
  margin: 0;
  font-size: var(--text-xl);
  font-weight: 800;
}

.admin-page__head p {
  margin: 4px 0 0;
  color: var(--ink-500);
}

.admin-page__tabs {
  margin-top: var(--space-5);
  display: flex;
  gap: var(--space-2);
  flex-wrap: wrap;
}

.admin-page__tab {
  padding: 7px 14px;
  border: 1px solid var(--line);
  border-radius: var(--radius-pill);
  background: var(--surface);
  color: var(--ink-500);
  font-size: var(--text-sm);
  cursor: pointer;
  transition: all var(--duration-fast) var(--ease-out);
}

.admin-page__tab:hover {
  border-color: var(--brand-300);
  color: var(--brand-600);
}

.admin-page__tab.is-active {
  background: var(--brand-600);
  border-color: var(--brand-600);
  color: #fff;
  font-weight: 700;
}

.claim-list {
  margin-top: var(--space-4);
  display: grid;
  gap: var(--space-4);
}

.claim-skeleton {
  height: 180px;
  border-radius: var(--radius-lg);
}

.claim-card {
  padding: var(--space-5);
}

.claim-card__head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: var(--space-3);
}

.claim-card__head h3 {
  margin: 0;
  font-size: var(--text-md);
  font-weight: 700;
  color: var(--ink-800);
}

.claim-card__head p {
  margin: 4px 0 0;
  color: var(--ink-400);
  font-size: var(--text-xs);
}

.claim-badge {
  flex: none;
  padding: 3px 10px;
  border-radius: var(--radius-pill);
  font-size: var(--text-xs);
  font-weight: 700;
}

.claim-card__body {
  margin-top: var(--space-4);
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: var(--space-4);
}

.claim-card__col {
  min-width: 0;
  padding: var(--space-4);
  background: var(--surface-sunken);
  border-radius: var(--radius-md);
}

.claim-card__col--secret {
  background: var(--accent-50);
  border: 1px solid var(--accent-100);
}

.claim-card__label {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  font-size: var(--text-xs);
  font-weight: 700;
  color: var(--ink-500);
}

.claim-card__text {
  margin: var(--space-2) 0 0;
  color: var(--ink-600);
  line-height: 1.8;
}

.claim-card__text--strong {
  padding: var(--space-2) var(--space-3);
  background: var(--surface);
  border-radius: var(--radius-sm);
  font-weight: 600;
  color: var(--ink-800);
}

.claim-card__meta {
  margin: var(--space-2) 0 0;
  font-size: var(--text-xs);
  color: var(--ink-400);
}

.claim-card__note {
  margin-top: var(--space-4);
  display: flex;
  align-items: flex-start;
  gap: 5px;
  padding: var(--space-3);
  background: var(--info-50);
  color: var(--info-500);
  border-radius: var(--radius-sm);
  font-size: var(--text-sm);
  line-height: 1.7;
}

.claim-card__foot {
  margin-top: var(--space-4);
  padding-top: var(--space-3);
  border-top: 1px solid var(--line);
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-3);
}

.claim-card__ops {
  display: flex;
  gap: var(--space-2);
}

.review__title {
  margin: 0;
  font-size: var(--text-lg);
  font-weight: 800;
}

.review__sub {
  margin: 6px 0 0;
  color: var(--ink-500);
  font-size: var(--text-sm);
}

.review__compare {
  margin-top: var(--space-5);
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: var(--space-4);
}

.review__panel {
  padding: var(--space-4);
  background: var(--surface-sunken);
  border-radius: var(--radius-md);
}

.review__panel--secret {
  background: var(--accent-50);
  border: 1px solid var(--accent-100);
}

.review__panel h3 {
  margin: 0 0 var(--space-3);
  font-size: var(--text-base);
  font-weight: 700;
}

.review__panel p {
  margin: 6px 0;
  color: var(--ink-600);
  line-height: 1.7;
}

.review__label {
  margin-top: var(--space-3) !important;
  font-size: var(--text-xs);
  color: var(--ink-400);
  font-weight: 700;
}

.review__strong {
  padding: var(--space-2) var(--space-3);
  background: var(--surface);
  border-radius: var(--radius-sm);
  font-weight: 600;
  color: var(--ink-800);
}

.review__actions {
  margin-top: var(--space-6);
  display: flex;
  gap: var(--space-3);
  flex-wrap: wrap;
}

@media (max-width: 700px) {
  .claim-card__body,
  .review__compare {
    grid-template-columns: 1fr;
  }
}
</style>
