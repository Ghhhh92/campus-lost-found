<template>
  <div class="detail">
    <div class="container">
      <nav class="crumbs" aria-label="面包屑">
        <router-link to="/">失物招领</router-link>
        <el-icon :size="12"><ArrowRight /></el-icon>
        <span>{{ item?.categoryName || '物品详情' }}</span>
      </nav>

      <!-- 加载 -->
      <div v-if="loading" class="detail__grid">
        <div class="skeleton detail__media"></div>
        <div class="detail__info">
          <div class="skeleton sk-line sk-line--sm"></div>
          <div class="skeleton sk-line sk-line--title"></div>
          <div class="skeleton sk-line"></div>
          <div class="skeleton sk-line"></div>
          <div class="skeleton sk-line sk-line--md"></div>
        </div>
      </div>

      <EmptyState v-else-if="error" title="无法查看这件物品" :description="error">
        <template #action>
          <el-button type="primary" round @click="router.push('/')">返回列表</el-button>
        </template>
      </EmptyState>

      <template v-else-if="item">
        <div class="detail__grid">
          <!-- 左：图片 -->
          <div class="detail__media-wrap">
            <div class="detail__media card">
              <img v-if="activeImage" :src="activeImage" :alt="item.title" class="detail__img" />
              <ItemIllustration v-else :category="item.category" :color="item.categoryColor" />
              <StatusTag :status="item.status" class="detail__status" />
            </div>

            <div v-if="item.images?.length > 1" class="detail__thumbs">
              <button
                v-for="(img, idx) in item.images"
                :key="idx"
                type="button"
                class="detail__thumb"
                :class="{ 'is-active': idx === activeIndex }"
                @click="activeIndex = idx"
              >
                <img :src="img" :alt="`${item.title} 第 ${idx + 1} 张`" />
              </button>
            </div>

            <div class="notice card">
              <p class="notice__title">
                <el-icon><CircleCheck /></el-icon> 认领须知
              </p>
              <ul>
                <li>认领时需填写只有失主知道的特征，公开描述里已有的不算。</li>
                <li>审核通过后，携带学生证到服务点领取，逾期 7 天视为放弃。</li>
                <li>冒领他人财物将移交学院处理，并记入诚信记录。</li>
              </ul>
            </div>
          </div>

          <!-- 右：信息 -->
          <div class="detail__info">
            <div class="detail__head">
              <p class="detail__cat" :style="{ color: item.categoryColor }">{{ item.categoryName }}</p>
              <h1 class="detail__title">{{ item.title }}</h1>
              <p class="detail__sub">
                由 {{ item.publisher?.name || '匿名同学' }} 于 {{ relativeTime(item.foundAt) }} 在
                {{ item.locationName }} 拾获
              </p>
            </div>

            <dl class="facts">
              <div class="fact">
                <dt>
                  <el-icon><LocationInformation /></el-icon>拾获地点
                </dt>
                <dd>{{ item.locationName }}</dd>
              </div>
              <div class="fact">
                <dt>
                  <el-icon><Clock /></el-icon>拾获时间
                </dt>
                <dd>{{ formatDateTime(item.foundAt) }}</dd>
              </div>
              <div class="fact">
                <dt>
                  <el-icon><Box /></el-icon>保管位置
                </dt>
                <dd>{{ canSeeStorage ? item.storage || '服务点待领区' : '登录后查看' }}</dd>
              </div>
              <div class="fact">
                <dt>
                  <el-icon><View /></el-icon>浏览次数
                </dt>
                <dd class="numeric">{{ item.views }}</dd>
              </div>
            </dl>

            <section class="block">
              <h2>物品描述</h2>
              <p class="block__text">{{ item.description }}</p>
            </section>

            <section v-if="item.publicFeatures?.length" class="block">
              <h2>公开特征</h2>
              <div class="features">
                <span v-for="f in item.publicFeatures" :key="f" class="feature">{{ f }}</span>
              </div>
            </section>

            <div v-if="item.status === 'available'" class="secret-note">
              <el-icon><Lock /></el-icon>
              <div>
                <strong>还有未公开的核验特征</strong>
                <p>提交认领时需要你描述这些细节，用于确认你确实是失主。</p>
              </div>
            </div>

            <div v-if="item.status === 'removed'" class="banner banner--danger">
              <el-icon><WarningFilled /></el-icon>
              该信息已下架，不再对外展示。如有疑问请联系失物招领点。
            </div>

            <div v-if="item.isOwner" class="banner banner--brand">
              <el-icon><UserFilled /></el-icon>
              这是你发布的拾物，审核进度可在个人中心查看。
            </div>

            <div class="actions">
              <template v-if="item.status === 'available'">
                <el-button type="primary" size="large" round class="actions__main" @click="openClaim">
                  <el-icon><Pointer /></el-icon>
                  我要认领
                </el-button>
                <el-button size="large" round @click="copyLink">复制链接</el-button>
              </template>

              <template v-else-if="item.status === 'claiming'">
                <el-button size="large" round disabled>已有认领申请，审核中</el-button>
                <el-button size="large" round @click="copyLink">复制链接</el-button>
              </template>

              <template v-else-if="item.status === 'returned'">
                <el-button size="large" round disabled>该物品已归还</el-button>
                <el-button size="large" round @click="router.push('/')">看看其他失物</el-button>
              </template>

              <template v-else-if="item.status === 'pending_review'">
                <el-button size="large" round disabled>信息审核中，暂不可认领</el-button>
              </template>

              <template v-else>
                <el-button size="large" round @click="router.push('/')">返回列表</el-button>
              </template>
            </div>

            <p class="actions__tip">
              <el-icon :size="13"><InfoFilled /></el-icon>
              认领申请提交后，值班人员会在 1 个工作日内核验并发送站内消息。
            </p>
          </div>
        </div>

        <!-- 流程 -->
        <section class="timeline card">
          <div class="timeline__head">
            <h2>处理流程</h2>
            <StatusTag :status="item.status" />
          </div>
          <ol class="timeline__list">
            <li
              v-for="(step, idx) in steps"
              :key="step.label"
              class="timeline__item"
              :class="{ 'is-done': step.done, 'is-current': step.current }"
            >
              <span class="timeline__dot">{{ idx + 1 }}</span>
              <div class="timeline__body">
                <strong>{{ step.label }}</strong>
                <span>{{ step.desc }}</span>
              </div>
              <time v-if="step.time" class="timeline__time">{{ formatDateTime(step.time) }}</time>
            </li>
          </ol>
        </section>

        <!-- 相关 -->
        <section v-if="item.related?.length" class="related">
          <div class="section-head">
            <div>
              <h2>同类拾物</h2>
              <p>同在{{ item.categoryName }}分类下，也许其中一件才是你的</p>
            </div>
          </div>
          <div class="related__grid">
            <ItemCard v-for="(rel, i) in item.related" :key="rel.id" :item="rel" :index="i" />
          </div>
        </section>

        <ClaimDrawer v-model="claimOpen" :item="item" @submitted="fetchDetail" />
      </template>
    </div>
  </div>
</template>

<script setup>
import { computed, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import ItemIllustration from '@/components/ItemIllustration.vue'
import StatusTag from '@/components/StatusTag.vue'
import ItemCard from '@/components/ItemCard.vue'
import EmptyState from '@/components/EmptyState.vue'
import ClaimDrawer from '@/components/ClaimDrawer.vue'
import { itemApi } from '@/api'
import { useAuthStore } from '@/stores/auth'
import { formatDateTime, relativeTime } from '@/utils/format'

const route = useRoute()
const router = useRouter()
const auth = useAuthStore()

const item = ref(null)
const loading = ref(true)
const error = ref('')
const activeIndex = ref(0)
const claimOpen = ref(false)

const activeImage = computed(() => item.value?.images?.[activeIndex.value] || '')
const canSeeStorage = computed(() => auth.isLoggedIn)

const steps = computed(() => {
  const status = item.value?.status
  const stage = {
    pending_review: { done: 1, current: 1 },
    available: { done: 3, current: 2 },
    claiming: { done: 4, current: 3 },
    returned: { done: 5, current: 4 },
    removed: { done: 1, current: 1 },
  }[status] || { done: 0, current: 0 }

  const list = [
    { label: '拾获登记', desc: '拾得者提交物品信息与保管位置', time: item.value?.createdAt || item.value?.foundAt },
    {
      label: '信息核验',
      desc: status === 'pending_review' ? '值班人员正在核对信息' : '信息已通过核对',
      time: item.value?.reviewedAt,
    },
    {
      label: '公开招领',
      desc: status === 'available' ? '正在招领中，等待失主检索' : '失主可以按地点、时间与特征检索',
      time: item.value?.publishedAt,
    },
    {
      label: '认领审核',
      desc: status === 'claiming' ? '正在核对失主提供的特征' : '核对失主提供的未公开特征',
      time: null,
    },
    { label: '交还失主', desc: '凭学生证到服务点领取', time: null },
  ]
  return list.map((step, idx) => ({
    ...step,
    done: idx < stage.done,
    current: idx === stage.current,
  }))
})

async function fetchDetail() {
  loading.value = true
  error.value = ''
  try {
    item.value = await itemApi.detail(route.params.id)
    activeIndex.value = 0
  } catch (e) {
    error.value = e.message
  } finally {
    loading.value = false
  }
}

watch(() => route.params.id, fetchDetail, { immediate: true })

function openClaim() {
  if (!auth.isLoggedIn) {
    ElMessage.info('登录后才能提交认领申请')
    router.push({ name: 'login', query: { redirect: route.fullPath } })
    return
  }
  claimOpen.value = true
}

async function copyLink() {
  try {
    await navigator.clipboard.writeText(window.location.href)
    ElMessage.success('链接已复制，可以发给同学帮忙留意')
  } catch {
    ElMessage.warning('浏览器不允许自动复制，请手动复制地址栏链接')
  }
}
</script>

<style scoped>
.detail {
  padding: var(--space-6) 0 var(--space-12);
}

.crumbs {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: var(--text-xs);
  color: var(--ink-400);
  margin-bottom: var(--space-5);
}

.crumbs a:hover {
  color: var(--brand-600);
}

.detail__grid {
  display: grid;
  grid-template-columns: minmax(0, 0.92fr) minmax(0, 1.08fr);
  gap: var(--space-10);
  align-items: start;
}

.detail__media {
  position: relative;
  overflow: hidden;
  aspect-ratio: 4 / 3;
}

.detail__media :deep(.illus) {
  height: 100%;
}

.detail__img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.detail__status {
  position: absolute;
  top: var(--space-4);
  left: var(--space-4);
}

.detail__thumbs {
  display: flex;
  gap: var(--space-2);
  margin-top: var(--space-3);
}

.detail__thumb {
  width: 72px;
  height: 56px;
  border-radius: var(--radius-sm);
  overflow: hidden;
  border: 2px solid transparent;
  padding: 0;
  cursor: pointer;
  background: none;
}

.detail__thumb.is-active {
  border-color: var(--brand-500);
}

.detail__thumb img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.notice {
  margin-top: var(--space-5);
  padding: var(--space-5);
}

.notice__title {
  display: flex;
  align-items: center;
  gap: 6px;
  font-weight: 700;
  color: var(--ink-800);
  margin-bottom: var(--space-2);
}

.notice ul {
  display: grid;
  gap: 6px;
}

.notice li {
  position: relative;
  padding-left: 14px;
  font-size: var(--text-sm);
  color: var(--ink-500);
  line-height: 1.7;
}

.notice li::before {
  content: '';
  position: absolute;
  left: 0;
  top: 9px;
  width: 5px;
  height: 5px;
  border-radius: 50%;
  background: var(--brand-300);
}

.detail__cat {
  font-size: var(--text-sm);
  font-weight: 700;
  letter-spacing: 0.04em;
}

.detail__title {
  margin-top: 6px;
  font-size: clamp(24px, 3vw, 32px);
  font-weight: 800;
  line-height: 1.3;
  letter-spacing: -0.02em;
}

.detail__sub {
  margin-top: var(--space-3);
  color: var(--ink-500);
  font-size: var(--text-sm);
}

.facts {
  margin-top: var(--space-6);
  padding: var(--space-5);
  background: var(--surface);
  border: 1px solid var(--line);
  border-radius: var(--radius-lg);
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: var(--space-4);
}

.fact dt {
  display: flex;
  align-items: center;
  gap: 5px;
  font-size: var(--text-xs);
  color: var(--ink-400);
}

.fact dd {
  margin: 4px 0 0;
  font-size: var(--text-sm);
  font-weight: 600;
  color: var(--ink-800);
}

.block {
  margin-top: var(--space-6);
}

.block h2 {
  font-size: var(--text-base);
  font-weight: 700;
  margin-bottom: var(--space-2);
}

.block__text {
  color: var(--ink-600);
  line-height: 1.9;
}

.features {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-2);
}

.feature {
  padding: 4px 12px;
  border-radius: var(--radius-pill);
  background: var(--surface-sunken);
  border: 1px solid var(--line);
  font-size: var(--text-xs);
  color: var(--ink-600);
}

.secret-note {
  margin-top: var(--space-5);
  display: flex;
  gap: var(--space-3);
  padding: var(--space-4);
  border-radius: var(--radius-md);
  background: var(--accent-50);
  border: 1px solid var(--accent-100);
  color: var(--accent-600);
}

.secret-note strong {
  color: #8a5a12;
  font-size: var(--text-sm);
}

.secret-note p {
  margin-top: 2px;
  font-size: var(--text-xs);
  color: #9a6c26;
  line-height: 1.7;
}

.banner {
  margin-top: var(--space-4);
  display: flex;
  align-items: center;
  gap: 8px;
  padding: var(--space-3) var(--space-4);
  border-radius: var(--radius-md);
  font-size: var(--text-sm);
}

.banner--danger {
  background: var(--danger-50);
  color: var(--danger-500);
  border: 1px solid #f2cfcc;
}

.banner--brand {
  background: var(--brand-50);
  color: var(--brand-700);
  border: 1px solid var(--brand-100);
}

.actions {
  margin-top: var(--space-6);
  display: flex;
  gap: var(--space-3);
  flex-wrap: wrap;
}

.actions__main {
  flex: 1;
  min-width: 200px;
}

.actions__tip {
  margin-top: var(--space-3);
  display: flex;
  align-items: center;
  gap: 5px;
  font-size: var(--text-xs);
  color: var(--ink-400);
}

.timeline {
  margin-top: var(--space-12);
  padding: var(--space-6);
}

.timeline__head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-4);
  margin-bottom: var(--space-5);
}

.timeline__head h2 {
  font-size: var(--text-lg);
  font-weight: 700;
}

.timeline__list {
  display: grid;
  grid-template-columns: repeat(5, minmax(0, 1fr));
  gap: var(--space-4);
}

.timeline__item {
  position: relative;
  padding-top: var(--space-6);
  color: var(--ink-400);
}

.timeline__item::before {
  content: '';
  position: absolute;
  top: 12px;
  left: 0;
  right: 0;
  height: 2px;
  background: var(--line);
}

.timeline__item:first-child::before {
  left: 12px;
}

.timeline__item:last-child::before {
  right: calc(100% - 12px);
}

.timeline__dot {
  position: absolute;
  top: 3px;
  left: 0;
  width: 20px;
  height: 20px;
  border-radius: 50%;
  display: grid;
  place-items: center;
  font-size: 11px;
  font-weight: 700;
  background: var(--surface-sunken);
  color: var(--ink-400);
  border: 1px solid var(--line);
}

.timeline__item.is-done .timeline__dot {
  background: var(--brand-600);
  border-color: var(--brand-600);
  color: #fff;
}

.timeline__item.is-done::before {
  background: var(--brand-300);
}

.timeline__item.is-current .timeline__dot {
  box-shadow: 0 0 0 4px rgba(22, 107, 87, 0.14);
}

.timeline__body {
  display: flex;
  flex-direction: column;
  gap: 3px;
}

.timeline__body strong {
  font-size: var(--text-sm);
  color: var(--ink-700);
}

.timeline__item.is-done .timeline__body strong {
  color: var(--ink-900);
}

.timeline__body span {
  font-size: var(--text-xs);
  line-height: 1.6;
}

.timeline__time {
  display: block;
  margin-top: 6px;
  font-size: 11px;
  color: var(--ink-300);
}

.related {
  margin-top: var(--space-12);
}

.related__grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: var(--space-5);
}

.sk-line {
  height: 12px;
  margin-bottom: 12px;
}

.sk-line--sm {
  width: 30%;
}

.sk-line--title {
  width: 78%;
  height: 26px;
}

.sk-line--md {
  width: 56%;
}

.detail__media.skeleton {
  aspect-ratio: 4 / 3;
}

@media (max-width: 960px) {
  .detail__grid {
    grid-template-columns: 1fr;
    gap: var(--space-6);
  }

  .timeline__list {
    grid-template-columns: 1fr;
    gap: var(--space-3);
  }

  .timeline__item {
    padding-top: 0;
    padding-left: var(--space-8);
  }

  .timeline__item::before {
    top: 0;
    bottom: -12px;
    left: 10px;
    right: auto;
    width: 2px;
    height: auto;
  }

  .timeline__item:first-child::before,
  .timeline__item:last-child::before {
    left: 10px;
    right: auto;
  }

  .timeline__dot {
    top: 0;
  }

  .related__grid {
    grid-template-columns: 1fr;
  }

  .facts {
    grid-template-columns: 1fr;
  }
}
</style>
