<template>
  <div class="mine container">
    <header class="mine__profile card">
      <div class="mine__identity">
        <span class="mine__avatar" :style="{ background: auth.user?.avatarTone || '#124a86' }">
          {{ auth.user?.name?.slice(0, 1) || '我' }}
        </span>
        <div>
          <p class="mine__kicker">ZJSU · 我的商大</p>
          <h1>{{ auth.user?.name || '我的失物招领' }}</h1>
          <p v-if="auth.user" class="mine__sub">
            浙江工商大学 · {{ auth.user.college }} · {{ auth.user.grade }} · 学号 {{ auth.user.studentNo }}
          </p>
        </div>
      </div>

      <dl class="mine__stats">
        <div>
          <dt>我的发布</dt>
          <dd class="numeric">{{ published.length }}</dd>
        </div>
        <div>
          <dt>我的认领</dt>
          <dd class="numeric">{{ claims.length }}</dd>
        </div>
        <div>
          <dt>我的订阅</dt>
          <dd class="numeric">{{ subscriptions.length }}</dd>
        </div>
        <div>
          <dt>未读消息</dt>
          <dd class="numeric">{{ notify.unread }}</dd>
        </div>
      </dl>
    </header>

    <div class="mine__toolbar">
      <div class="mine__tabs" role="tablist" aria-label="个人中心导航">
        <button
          v-for="tab in tabs"
          :key="tab.key"
          type="button"
          class="mine__tab"
          :class="{ 'is-active': activeTab === tab.key }"
          @click="switchTab(tab.key)"
        >
          <el-icon :size="15"><component :is="tab.icon" /></el-icon>
          <span>{{ tab.label }}</span>
          <i v-if="tab.key === 'notifications' && notify.unread" class="mine__badge">{{ notify.unread }}</i>
        </button>
      </div>
      <p class="mine__count">
        共 <strong class="numeric">{{ currentList.length }}</strong> 条
      </p>
    </div>

    <section class="mine__content">
      <div v-if="activeTab === 'notifications'">
        <NotificationPanel />
      </div>

      <template v-else>
        <div v-if="loading" class="mine__list">
          <div v-for="i in 3" :key="i" class="skeleton mine__skeleton"></div>
        </div>

        <EmptyState
          v-else-if="!currentList.length"
          :title="tabs.find((t) => t.key === activeTab)?.emptyTitle || '暂时没有数据'"
          :description="tabs.find((t) => t.key === activeTab)?.emptyDesc || ''"
        >
          <template v-if="activeTab === 'published'" #action>
            <el-button type="primary" round @click="router.push('/publish')">去发布招领</el-button>
          </template>
        </EmptyState>

        <div v-else class="mine__list">
          <article v-for="row in currentList" :key="row.id" class="mine__card card">
            <template v-if="activeTab === 'published'">
              <div class="mine__card-head">
                <StatusTag :status="row.status" />
                <span class="mine__time">{{ formatDateTime(row.foundAt) }}</span>
              </div>
              <div class="mine__card-body">
                <img v-if="itemPhoto(row)" :src="itemPhoto(row)" :alt="row.title" class="mine__thumb" />
                <div v-else class="mine__thumb mine__thumb--placeholder">
                  <ItemIllustration :category="row.category" :color="row.categoryColor" />
                </div>
                <div class="mine__info">
                  <h3>{{ row.title }}</h3>
                  <p>{{ row.categoryName }} · {{ row.locationName }}</p>
                  <p class="mine__desc">{{ row.description }}</p>
                </div>
              </div>
              <div class="mine__card-foot">
                <span class="mine__hint">浏览 {{ row.views || 0 }} 次</span>
                <div class="mine__ops">
                  <el-button text type="primary" @click="router.push(`/items/${row.id}`)">查看详情</el-button>
                  <el-button
                    v-if="['pending_review', 'available'].includes(row.status)"
                    text
                    type="danger"
                    @click="withdraw(row)"
                  >
                    撤销发布
                  </el-button>
                </div>
              </div>
            </template>

            <template v-else-if="activeTab === 'claims'">
              <div class="mine__card-head">
                <span class="claim-badge" :style="claimStyle(row.status)">{{ claimLabel(row.status) }}</span>
                <span class="mine__time">{{ formatDateTime(row.createdAt) }}</span>
              </div>
              <div class="mine__card-body">
                <div v-if="itemPhoto(row.item)" class="mine__thumb">
                  <img :src="itemPhoto(row.item)" :alt="row.item.title" />
                </div>
                <div v-else class="mine__thumb mine__thumb--placeholder">
                  <ItemIllustration :category="row.item?.category" :color="row.item?.categoryColor" />
                </div>
                <div class="mine__info">
                  <h3>{{ row.item?.title || '物品已移除' }}</h3>
                  <p>我的核验特征：{{ row.evidence }}</p>
                  <p class="mine__desc">{{ row.reason }}</p>
                  <p v-if="row.reviewNote" class="mine__note">
                    <el-icon><InfoFilled /></el-icon>{{ row.reviewNote }}
                  </p>
                </div>
              </div>
              <div class="mine__card-foot">
                <span class="mine__hint">联系方式：{{ row.contact }}</span>
                <el-button v-if="row.item" text type="primary" @click="router.push(`/items/${row.item.id}`)">
                  查看物品
                </el-button>
              </div>
            </template>

            <template v-else-if="activeTab === 'subscriptions'">
              <div class="mine__card-head">
                <span class="sub-tag" :class="{ 'is-off': !row.enabled }">{{ row.enabled ? '订阅中' : '已停用' }}</span>
                <span class="mine__time">{{ row.hitCount || 0 }} 次命中</span>
              </div>
              <div class="mine__sub-body">
                <h3>“{{ row.rawText }}”</h3>
                <p class="mine__desc">{{ describeConditions(row.conditions, meta) }}</p>
                <p class="mine__time">创建于 {{ formatDate(row.createdAt) }}</p>
              </div>
              <div class="mine__card-foot">
                <span class="mine__hint">新拾物命中时会发送站内提醒</span>
                <div class="mine__ops">
                  <el-button text type="primary" @click="toggleSub(row)">
                    {{ row.enabled ? '停用' : '启用' }}
                  </el-button>
                  <el-button text type="danger" @click="removeSub(row)">删除</el-button>
                </div>
              </div>
            </template>
          </article>
        </div>
      </template>
    </section>
  </div>
</template>

<script setup>
import { computed, onMounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ElMessage, ElMessageBox } from 'element-plus'
import EmptyState from '@/components/EmptyState.vue'
import StatusTag from '@/components/StatusTag.vue'
import ItemIllustration from '@/components/ItemIllustration.vue'
import NotificationPanel from '@/components/NotificationPanel.vue'
import { itemApi, claimApi, subscriptionApi } from '@/api'
import { useAuthStore } from '@/stores/auth'
import { useMetaStore, useNotifyStore } from '@/stores'
import { CLAIM_STATUS_MAP } from '@/constants'
import { describeConditions } from '@/utils/queryParser'
import { formatDate, formatDateTime } from '@/utils/format'
import { itemPhoto } from '@/utils/itemImage'

const route = useRoute()
const router = useRouter()
const auth = useAuthStore()
const meta = useMetaStore()
const notify = useNotifyStore()

const tabs = [
  {
    key: 'published',
    label: '我的发布',
    icon: 'Document',
    emptyTitle: '还没有发布过招领',
    emptyDesc: '捡到失物时，可以发布在这里帮助同学找回。',
  },
  {
    key: 'claims',
    label: '我的认领',
    icon: 'Stamp',
    emptyTitle: '还没有认领申请',
    emptyDesc: '在物品详情页提交认领申请后，进度会显示在这里。',
  },
  {
    key: 'subscriptions',
    label: '我的订阅',
    icon: 'Bell',
    emptyTitle: '还没有保存查询',
    emptyDesc: '在首页用一句话描述失物并保存，新拾物入库时会提醒你。',
  },
  { key: 'notifications', label: '消息通知', icon: 'ChatDotRound', emptyTitle: '还没有消息', emptyDesc: '' },
]

const activeTab = ref(route.query.tab || 'published')
const loading = ref(false)
const published = ref([])
const claims = ref([])
const subscriptions = ref([])

const currentList = computed(() => {
  if (activeTab.value === 'published') return published.value
  if (activeTab.value === 'claims') return claims.value
  if (activeTab.value === 'subscriptions') return subscriptions.value
  return []
})

function switchTab(key) {
  activeTab.value = key
  router.replace({ query: { tab: key } })
}

async function loadAll() {
  loading.value = true
  try {
    const [publishedRes, claimsRes, subscriptionsRes] = await Promise.all([
      itemApi.mine(),
      claimApi.mine(),
      subscriptionApi.list(),
    ])
    published.value = publishedRes.list || []
    claims.value = claimsRes.list || []
    subscriptions.value = subscriptionsRes.list || []
  } catch (e) {
    ElMessage.error(e.message || '加载失败')
  } finally {
    loading.value = false
  }
}

async function loadCurrent() {
  if (activeTab.value === 'notifications') return
  loading.value = true
  try {
    if (activeTab.value === 'published') {
      const res = await itemApi.mine()
      published.value = res.list || []
    } else if (activeTab.value === 'claims') {
      const res = await claimApi.mine()
      claims.value = res.list || []
    } else if (activeTab.value === 'subscriptions') {
      const res = await subscriptionApi.list()
      subscriptions.value = res.list || []
    }
  } catch (e) {
    ElMessage.error(e.message || '加载失败')
  } finally {
    loading.value = false
  }
}

async function withdraw(row) {
  try {
    await ElMessageBox.confirm('撤销后该信息将下架，确定要撤销吗？', '撤销发布', {
      confirmButtonText: '确认撤销',
      cancelButtonText: '再想想',
      type: 'warning',
    })
    await itemApi.review(row.id, 'withdraw')
    ElMessage.success('已撤销发布')
    loadCurrent()
  } catch (e) {
    if (e !== 'cancel' && e !== 'close') ElMessage.error(e.message || '操作失败')
  }
}

async function toggleSub(row) {
  await subscriptionApi.toggle(row.id)
  loadCurrent()
}

async function removeSub(row) {
  try {
    await ElMessageBox.confirm('删除后无法恢复，确定删除这条订阅吗？', '删除订阅', {
      confirmButtonText: '删除',
      cancelButtonText: '取消',
      type: 'warning',
    })
    await subscriptionApi.remove(row.id)
    ElMessage.success('已删除订阅')
    loadCurrent()
  } catch (e) {
    if (e !== 'cancel' && e !== 'close') ElMessage.error(e.message || '操作失败')
  }
}

function claimLabel(status) {
  return CLAIM_STATUS_MAP[status]?.label || status
}

function claimStyle(status) {
  const map = CLAIM_STATUS_MAP[status]
  return map ? { color: map.color, background: map.bg } : {}
}

watch(
  () => route.query.tab,
  (val) => {
    const key = tabs.some((t) => t.key === val) ? val : 'published'
    if (activeTab.value !== key) activeTab.value = key
    loadCurrent()
  }
)

onMounted(async () => {
  await meta.load()
  if (auth.isLoggedIn) notify.load()
  loadAll()
})
</script>

<style scoped>
.mine {
  max-width: 1080px;
  padding-top: var(--space-8);
  padding-bottom: var(--space-16);
}

.mine__profile {
  position: relative;
  overflow: hidden;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-8);
  padding: var(--space-8);
  border-color: var(--brand-100);
  background: linear-gradient(135deg, #fff 0%, var(--brand-50) 100%);
}

.mine__profile::after {
  content: '';
  position: absolute;
  top: -120px;
  right: -80px;
  width: 320px;
  height: 320px;
  border-radius: 50%;
  background: radial-gradient(circle, rgba(217, 148, 47, 0.16), transparent 68%);
  pointer-events: none;
}

.mine__identity {
  position: relative;
  z-index: 1;
  display: flex;
  align-items: center;
  gap: var(--space-4);
}

.mine__avatar {
  flex: none;
  display: grid;
  place-items: center;
  width: 64px;
  height: 64px;
  border: 3px solid #fff;
  border-radius: 20px;
  color: #fff;
  font-size: 24px;
  font-weight: 800;
  box-shadow: 0 10px 22px rgba(20, 32, 28, 0.16);
}

.mine__kicker {
  margin: 0 0 4px;
  color: var(--brand-600);
  font-size: 11px;
  font-weight: 800;
  letter-spacing: 0.12em;
}

.mine__profile h1 {
  margin: 0;
  font-size: 26px;
  font-weight: 800;
  letter-spacing: -0.02em;
}

.mine__sub {
  margin: 4px 0 0;
  color: var(--ink-500);
  font-size: var(--text-sm);
}

.mine__stats {
  position: relative;
  z-index: 1;
  display: flex;
  margin: 0;
}

.mine__stats div {
  min-width: 84px;
  padding: 0 var(--space-4);
  border-left: 1px solid var(--line);
  text-align: center;
}

.mine__stats div:first-child {
  border-left: 0;
}

.mine__stats dt {
  color: var(--ink-400);
  font-size: 11px;
}

.mine__stats dd {
  margin: 2px 0 0;
  color: var(--brand-700);
  font-size: 24px;
  font-weight: 800;
  line-height: 1.2;
}

.mine__toolbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-4);
  margin: var(--space-6) 0 var(--space-5);
  border-bottom: 1px solid var(--line);
}

.mine__tabs {
  display: flex;
  gap: 4px;
  overflow-x: auto;
  scrollbar-width: none;
}

.mine__tabs::-webkit-scrollbar {
  display: none;
}

.mine__tab {
  position: relative;
  display: inline-flex;
  align-items: center;
  gap: 6px;
  flex: none;
  padding: 10px 14px;
  border: 0;
  border-radius: 10px 10px 0 0;
  background: transparent;
  color: var(--ink-500);
  font-size: var(--text-sm);
  cursor: pointer;
  transition:
    background var(--duration-fast) var(--ease-out),
    color var(--duration-fast) var(--ease-out);
}

.mine__tab:hover {
  background: var(--surface-sunken);
}

.mine__tab.is-active {
  background: var(--brand-50);
  color: var(--brand-700);
  font-weight: 700;
}

.mine__tab.is-active::after {
  content: '';
  position: absolute;
  right: 14px;
  bottom: -1px;
  left: 14px;
  height: 2px;
  border-radius: 2px;
  background: var(--brand-500);
}

.mine__count {
  margin: 0;
  color: var(--ink-400);
  font-size: var(--text-xs);
  white-space: nowrap;
}

.mine__count strong {
  color: var(--ink-700);
}

.mine__badge {
  min-width: 18px;
  height: 18px;
  padding: 0 5px;
  border-radius: 9px;
  background: var(--danger-500);
  color: #fff;
  font-size: 11px;
  font-style: normal;
  line-height: 18px;
  text-align: center;
}

.mine__list {
  position: relative;
  display: grid;
  gap: var(--space-4);
  padding-left: 24px;
}

.mine__list::before {
  content: '';
  position: absolute;
  top: 10px;
  bottom: 10px;
  left: 7px;
  width: 2px;
  border-radius: 2px;
  background: linear-gradient(var(--brand-200), var(--line) 70%, transparent);
}

.mine__skeleton {
  height: 150px;
  border-radius: var(--radius-lg);
}

.mine__card {
  position: relative;
  padding: var(--space-5);
}

.mine__card::before {
  content: '';
  position: absolute;
  top: 28px;
  left: -24px;
  width: 12px;
  height: 12px;
  border: 2px solid var(--brand-300);
  border-radius: 50%;
  background: var(--surface);
  box-shadow: 0 0 0 4px var(--brand-50);
}

.mine__card-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-3);
  margin-bottom: var(--space-4);
}

.mine__time {
  color: var(--ink-400);
  font-size: var(--text-xs);
}

.mine__card-body {
  display: flex;
  gap: var(--space-4);
  align-items: flex-start;
}

.mine__thumb {
  flex: none;
  width: 92px;
  height: 92px;
  border-radius: var(--radius-md);
  overflow: hidden;
  object-fit: cover;
  background: var(--surface-sunken);
  border: 1px solid var(--line);
}

.mine__thumb img,
.mine__thumb :deep(svg) {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.mine__thumb--placeholder {
  padding: var(--space-3);
}

.mine__info {
  min-width: 0;
  flex: 1;
}

.mine__info h3,
.mine__sub-body h3 {
  margin: 0;
  font-size: var(--text-md);
  font-weight: 700;
  color: var(--ink-800);
  line-height: 1.4;
}

.mine__info p {
  margin: 4px 0 0;
  color: var(--ink-500);
  font-size: var(--text-sm);
  line-height: 1.6;
}

.mine__desc {
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

.mine__note {
  display: flex;
  align-items: flex-start;
  gap: 4px;
  padding: var(--space-2) var(--space-3);
  border-radius: var(--radius-sm);
  background: var(--info-50);
  color: var(--info-500);
}

.mine__card-foot {
  margin-top: var(--space-4);
  padding-top: var(--space-3);
  border-top: 1px solid var(--line);
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-3);
}

.mine__hint {
  color: var(--ink-400);
  font-size: var(--text-xs);
}

.mine__ops {
  display: flex;
  align-items: center;
  gap: var(--space-2);
}

.mine__sub-body h3 {
  font-weight: 600;
}

.mine__sub-body p {
  margin: 6px 0 0;
}

.claim-badge,
.sub-tag {
  display: inline-flex;
  align-items: center;
  padding: 2px 10px;
  border-radius: var(--radius-pill);
  font-size: var(--text-xs);
  font-weight: 700;
}

.sub-tag {
  background: var(--brand-50);
  color: var(--brand-600);
}

.sub-tag.is-off {
  background: var(--surface-sunken);
  color: var(--ink-400);
}

@media (max-width: 820px) {
  .mine__profile {
    flex-direction: column;
    align-items: flex-start;
    gap: var(--space-5);
    padding: var(--space-6);
  }

  .mine__stats {
    width: 100%;
  }

  .mine__stats div {
    flex: 1;
    min-width: 0;
    padding: 0 var(--space-2);
  }

  .mine__stats dd {
    font-size: 20px;
  }

  .mine__toolbar {
    align-items: flex-start;
    flex-direction: column;
    gap: var(--space-2);
  }

  .mine__tabs {
    width: 100%;
  }

  .mine__count {
    display: none;
  }
}

@media (max-width: 560px) {
  .mine__identity {
    align-items: flex-start;
  }

  .mine__avatar {
    width: 52px;
    height: 52px;
    border-radius: 16px;
    font-size: 20px;
  }

  .mine__profile h1 {
    font-size: 22px;
  }

  .mine__sub {
    font-size: var(--text-xs);
  }

  .mine__list {
    padding-left: 18px;
  }

  .mine__card::before {
    left: -18px;
  }
}
</style>
