<template>
  <div class="home">
    <!-- Hero -->
    <section class="hero">
      <div class="container hero__inner">
        <div class="hero__copy">
          <p class="eyebrow">CAMPUS LOST &amp; FOUND · 第二教学楼服务点</p>
          <h1 class="hero__title">
            丢了的东西，<br />
            <em>也许正被人好好保管</em>
          </h1>
          <p class="hero__sub">
            把散落在群聊和公告栏里的失物信息收拢到一处。用一句话描述你丢失的经过，
            系统会帮你翻出最像的那几件。
          </p>

          <form class="search" role="search" @submit.prevent="onSearch">
            <el-icon class="search__icon" :size="19"><MagicStick /></el-icon>
            <input
              v-model="rawQuery"
              class="search__input"
              type="search"
              aria-label="用一句话描述你丢失的物品"
              placeholder="试试：昨天下午在二教丢了深色耳机"
              autocomplete="off"
            />
            <button class="search__btn" type="submit">帮我找</button>
          </form>

          <div class="search__hints">
            <span class="search__hints-label">换个说法</span>
            <button
              v-for="hint in hints"
              :key="hint"
              type="button"
              class="search__hint"
              @click="applyHint(hint)"
            >
              {{ hint }}
            </button>
          </div>

          <ul class="hero__stats">
            <li>
              <strong class="numeric">{{ meta.totalVisible }}</strong>
              <span>件正在招领</span>
            </li>
            <li>
              <strong class="numeric">{{ meta.returned }}</strong>
              <span>件已经归还</span>
            </li>
            <li>
              <strong class="numeric">{{ meta.locations.length || 6 }}</strong>
              <span>个线下服务点</span>
            </li>
          </ul>
        </div>

        <aside class="hero__panel" aria-hidden="true">
          <div class="preview">
            <div class="preview__head">
              <span class="preview__live"><i class="dot"></i> 实时匹配</span>
              <span class="preview__count">3 条候选</span>
            </div>
            <div v-for="p in previews" :key="p.title" class="preview__row">
              <div class="preview__thumb">
                <ItemIllustration :category="p.category" :color="p.color" />
              </div>
              <div class="preview__text">
                <strong>{{ p.title }}</strong>
                <span>{{ p.meta }}</span>
              </div>
              <StatusTag :status="p.status" size="sm" />
            </div>
            <div class="preview__foot">按地点、时间与特征排序，越像越靠前</div>
          </div>
          <div class="preview__glow"></div>
        </aside>
      </div>
    </section>

    <!-- A3 解析结果 -->
    <transition name="fade-slide">
      <section v-if="parseResult" class="container parse-wrap">
        <div class="parse card">
          <div class="parse__head">
            <div>
              <p class="parse__title">
                <el-icon><MagicStick /></el-icon>
                我把这句话理解成了这些条件
              </p>
              <p class="parse__raw">“{{ parseResult.rawText }}”</p>
            </div>
            <span class="parse__confidence">
              识别度 {{ Math.round(parseResult.confidence * 100) }}%
            </span>
          </div>

          <div class="parse__chips">
            <span v-for="chip in parseChips" :key="chip.key" class="chip chip--removable">
              {{ chip.label }}
              <button type="button" :aria-label="`移除条件 ${chip.label}`" @click="chip.clear()">
                <el-icon :size="11"><Close /></el-icon>
              </button>
            </span>
            <span v-if="!parseChips.length" class="parse__none">没有可用的结构化条件，已按关键词检索</span>
          </div>

          <p v-for="warn in parseResult.warnings" :key="warn" class="parse__warn">
            <el-icon :size="13"><InfoFilled /></el-icon>{{ warn }}
          </p>

          <div class="parse__actions">
            <el-button type="primary" round :loading="saving" @click="saveSubscription">
              保存这个查询，有新拾物提醒我
            </el-button>
            <el-button text round @click="clearParse">重新描述</el-button>
            <span class="parse__tip">条件可以逐项点掉，结果会实时更新</span>
          </div>
        </div>
      </section>
    </transition>

    <!-- 列表 -->
    <section class="container catalog">
      <div class="catalog__categories" role="tablist" aria-label="按分类筛选">
        <button
          type="button"
          class="cat-chip"
          :class="{ 'is-active': filters.category === 'all' }"
          @click="setCategory('all')"
        >
          全部
          <span class="cat-chip__count numeric">{{ meta.totalVisible }}</span>
        </button>
        <button
          v-for="cat in meta.categories"
          :key="cat.id"
          type="button"
          class="cat-chip"
          :class="{ 'is-active': filters.category === cat.id }"
          @click="setCategory(cat.id)"
        >
          {{ cat.name }}
          <span class="cat-chip__count numeric">{{ cat.count }}</span>
        </button>
      </div>

      <div class="catalog__toolbar">
        <div class="toolbar__left">
          <el-select v-model="filters.locationId" placeholder="拾获地点" class="tool" @change="resetPage">
            <el-option label="全部地点" value="all" />
            <el-option
              v-for="loc in meta.locations"
              :key="loc.id"
              :label="loc.name"
              :value="loc.id"
            />
          </el-select>

          <el-select v-model="filters.range" placeholder="时间范围" class="tool" @change="onRangeChange">
            <el-option v-for="opt in rangeOptions" :key="opt.value" :label="opt.label" :value="opt.value" />
          </el-select>

          <el-select v-model="filters.colors" multiple collapse-tags placeholder="颜色" class="tool tool--color" @change="resetPage">
            <el-option v-for="color in COLOR_OPTIONS" :key="color" :label="color" :value="color" />
          </el-select>
        </div>

        <div class="toolbar__right">
          <span class="toolbar__total" aria-live="polite">
            共 <strong class="numeric">{{ total }}</strong> 件
          </span>
          <el-select v-model="filters.sort" class="tool tool--sort" @change="resetPage">
            <el-option v-for="opt in SORT_OPTIONS" :key="opt.value" :label="opt.label" :value="opt.value" />
          </el-select>
        </div>
      </div>

      <div v-if="activeChips.length" class="active-filters">
        <span class="active-filters__label">当前条件</span>
        <span v-for="chip in activeChips" :key="chip.key" class="chip chip--removable">
          {{ chip.label }}
          <button type="button" :aria-label="`移除条件 ${chip.label}`" @click="chip.clear()">
            <el-icon :size="11"><Close /></el-icon>
          </button>
        </span>
        <button type="button" class="active-filters__reset" @click="resetAll">清空全部</button>
      </div>

      <!-- 加载 -->
      <div v-if="loading" class="grid" aria-busy="true" aria-label="正在加载">
        <div v-for="n in 6" :key="n" class="sk-card card">
          <div class="skeleton sk-card__media"></div>
          <div class="sk-card__body">
            <div class="skeleton sk-line sk-line--sm"></div>
            <div class="skeleton sk-line"></div>
            <div class="skeleton sk-line sk-line--md"></div>
          </div>
        </div>
      </div>

      <!-- 错误 -->
      <EmptyState
        v-else-if="error"
        title="列表加载失败"
        :description="error"
      >
        <template #action>
          <el-button type="primary" round @click="fetchItems">重新加载</el-button>
        </template>
      </EmptyState>

      <!-- 空 -->
      <EmptyState
        v-else-if="!items.length"
        title="没有找到匹配的失物"
        description="换一个地点或时间试试，或者先去登记你捡到的东西。"
      >
        <template #action>
          <el-button type="primary" round @click="resetAll">清空筛选条件</el-button>
          <el-button round @click="router.push('/publish')">发布一条招领</el-button>
        </template>
      </EmptyState>

      <!-- 结果 -->
      <div v-else class="grid">
        <ItemCard v-for="(item, index) in items" :key="item.id" :item="item" :index="index" />
      </div>

      <div v-if="total > PAGE_SIZE" class="pagination">
        <el-pagination
          background
          layout="prev, pager, next"
          :total="total"
          :page-size="PAGE_SIZE"
          :current-page="filters.page"
          hide-on-single-page
          @current-change="onPageChange"
        />
      </div>
    </section>
  </div>
</template>

<script setup>
import { computed, reactive, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import ItemCard from '@/components/ItemCard.vue'
import ItemIllustration from '@/components/ItemIllustration.vue'
import StatusTag from '@/components/StatusTag.vue'
import EmptyState from '@/components/EmptyState.vue'
import { itemApi, subscriptionApi } from '@/api'
import { useAuthStore } from '@/stores/auth'
import { useMetaStore } from '@/stores'
import { parseQuery } from '@/utils/queryParser'
import { PAGE_SIZE, SORT_OPTIONS, TIME_RANGES } from '@/constants'

const route = useRoute()
const router = useRouter()
const meta = useMetaStore()
const auth = useAuthStore()

const COLOR_OPTIONS = ['黑色', '白色', '灰色', '深蓝色', '银色', '棕色', '红色', '米色']

const hints = [
  '昨天下午在二教丢了深色耳机',
  '今天上午在图书馆丢了校园卡',
  '前天晚上在体育馆丢了钥匙',
]

const previews = [
  { title: '黑色无线耳机', meta: '第二教学楼 · 昨天 15:40', category: 'electronics', color: '#166b57', status: 'available' },
  { title: '深蓝色保温杯', meta: '第二教学楼 · 3 天前', category: 'umbrella', color: '#4a7dbf', status: 'available' },
  { title: '校园一卡通', meta: '第一食堂 · 已归还', category: 'card', color: '#3f6fa8', status: 'returned' },
]

const rawQuery = ref('')
const parseResult = ref(null)
const saving = ref(false)

const filters = reactive({
  keyword: '',
  category: 'all',
  locationId: 'all',
  range: 'all',
  dateFrom: '',
  dateTo: '',
  hourFrom: null,
  hourTo: null,
  colors: [],
  sort: 'latest',
  page: 1,
})

const items = ref([])
const total = ref(0)
const loading = ref(true)
const error = ref('')

const pad = (n) => String(n).padStart(2, '0')

const customLabel = computed(() => {
  if (!filters.dateFrom) return '自定义时间'
  const [, m, d] = filters.dateFrom.split('-')
  const period =
    filters.hourFrom != null
      ? filters.hourFrom >= 13
        ? ' 下午'
        : filters.hourFrom >= 11
          ? ' 中午'
          : ' 上午'
      : ''
  return `${Number(m)} 月 ${Number(d)} 日${period}`
})

const rangeOptions = computed(() => {
  if (filters.range === 'custom') {
    return [{ value: 'custom', label: customLabel.value }, ...TIME_RANGES]
  }
  return TIME_RANGES
})

const params = computed(() => {
  const p = { page: filters.page, pageSize: PAGE_SIZE, sort: filters.sort }
  if (filters.keyword) p.keyword = filters.keyword
  if (filters.category !== 'all') p.category = filters.category
  if (filters.locationId !== 'all') p.locationId = filters.locationId
  if (filters.colors.length) p.colors = filters.colors.join(',')

  if (filters.range === 'custom') {
    if (filters.dateFrom) p.dateFrom = filters.dateFrom
    if (filters.dateTo) p.dateTo = filters.dateTo
    if (filters.hourFrom != null) p.hourFrom = filters.hourFrom
    if (filters.hourTo != null) p.hourTo = filters.hourTo
  } else if (filters.range !== 'all') {
    const days = { today: 0, '3d': 3, '7d': 7, '30d': 30 }[filters.range] ?? 0
    const end = new Date()
    const start = new Date()
    start.setDate(start.getDate() - days)
    p.dateFrom = dayStr(start)
    p.dateTo = dayStr(end)
  }
  return p
})

function dayStr(d) {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}

const activeChips = computed(() => {
  const chips = []
  if (filters.range === 'custom' && filters.dateFrom) {
    chips.push({
      key: 'date',
      label: `${filters.dateFrom}${filters.hourFrom != null ? ` ${pad(filters.hourFrom)}:00–${pad(filters.hourTo)}:00` : ''}`,
      clear: () => {
        filters.range = 'all'
        filters.dateFrom = ''
        filters.dateTo = ''
        filters.hourFrom = null
        filters.hourTo = null
        resetPage()
      },
    })
  } else if (filters.range !== 'all') {
    chips.push({
      key: 'range',
      label: TIME_RANGES.find((t) => t.value === filters.range)?.label || filters.range,
      clear: () => {
        filters.range = 'all'
        resetPage()
      },
    })
  }
  if (filters.locationId !== 'all') {
    chips.push({
      key: 'location',
      label: meta.locationMap[filters.locationId]?.name || filters.locationId,
      clear: () => {
        filters.locationId = 'all'
        resetPage()
      },
    })
  }
  if (filters.category !== 'all') {
    chips.push({
      key: 'category',
      label: meta.categoryMap[filters.category]?.name || filters.category,
      clear: () => setCategory('all'),
    })
  }
  if (filters.keyword) {
    chips.push({
      key: 'keyword',
      label: `关键词：${filters.keyword}`,
      clear: () => {
        filters.keyword = ''
        resetPage()
      },
    })
  }
  filters.colors.forEach((color) => {
    chips.push({
      key: `color-${color}`,
      label: color,
      clear: () => {
        filters.colors = filters.colors.filter((c) => c !== color)
        resetPage()
      },
    })
  })
  return chips
})

const parseChips = computed(() => {
  const chips = activeChips.value.filter((c) => !c.key.startsWith('color-'))
  return chips
})

async function fetchItems() {
  loading.value = true
  error.value = ''
  try {
    const res = await itemApi.list(params.value)
    items.value = res.list
    total.value = res.total
  } catch (e) {
    error.value = e.message || '请检查网络后重试'
  } finally {
    loading.value = false
  }
}

let timer = null
watch(
  () => JSON.stringify(params.value),
  () => {
    clearTimeout(timer)
    timer = setTimeout(fetchItems, 160)
  },
  { immediate: true }
)

function resetPage() {
  filters.page = 1
}

function setCategory(id) {
  filters.category = id
  resetPage()
}

function onRangeChange(value) {
  if (value !== 'custom') {
    filters.dateFrom = ''
    filters.dateTo = ''
    filters.hourFrom = null
    filters.hourTo = null
  }
  resetPage()
}

function onPageChange(page) {
  filters.page = page
  window.scrollTo({ top: 320, behavior: 'smooth' })
}

function applyHint(hint) {
  rawQuery.value = hint
  onSearch()
}

function onSearch() {
  const text = rawQuery.value.trim()
  if (!text) {
    ElMessage.info('先说说你丢了什么，例如「昨天下午在二教丢了深色耳机」')
    return
  }
  const result = parseQuery(text, {
    locations: meta.locations,
    categories: meta.categories,
  })
  parseResult.value = result
  applyConditions(result.conditions, text)
}

function applyConditions(cond, fallbackText = '') {
  filters.category = cond.categories?.[0] || 'all'
  filters.locationId = cond.locationId || 'all'
  filters.colors = cond.colors || []
  filters.keyword = cond.keywords?.[0] || (Object.keys(cond).length ? '' : fallbackText)

  if (cond.dateFrom) {
    filters.range = 'custom'
    filters.dateFrom = cond.dateFrom
    filters.dateTo = cond.dateTo || cond.dateFrom
    filters.hourFrom = cond.hourFrom ?? null
    filters.hourTo = cond.hourTo ?? null
  } else {
    filters.range = 'all'
    filters.dateFrom = ''
    filters.dateTo = ''
    filters.hourFrom = null
    filters.hourTo = null
  }
  resetPage()
}

function resetAll() {
  filters.keyword = ''
  filters.category = 'all'
  filters.locationId = 'all'
  filters.range = 'all'
  filters.dateFrom = ''
  filters.dateTo = ''
  filters.hourFrom = null
  filters.hourTo = null
  filters.colors = []
  filters.page = 1
  rawQuery.value = ''
  parseResult.value = null
}

function clearParse() {
  parseResult.value = null
  rawQuery.value = ''
  resetAll()
}

function collectConditions() {
  const cond = {}
  if (filters.category !== 'all') cond.categories = [filters.category]
  if (filters.locationId !== 'all') cond.locationId = filters.locationId
  if (filters.dateFrom) {
    cond.dateFrom = filters.dateFrom
    cond.dateTo = filters.dateTo || filters.dateFrom
  }
  if (filters.hourFrom != null) {
    cond.hourFrom = filters.hourFrom
    cond.hourTo = filters.hourTo
  }
  if (filters.colors.length) cond.colors = filters.colors
  if (filters.keyword) cond.keywords = [filters.keyword]
  return cond
}

async function saveSubscription() {
  if (!auth.isLoggedIn) {
    ElMessage.info('登录后才能保存查询并接收提醒')
    router.push({ name: 'login', query: { redirect: route.fullPath } })
    return
  }
  const conditions = collectConditions()
  if (!Object.keys(conditions).length) {
    ElMessage.warning('当前没有可保存的条件，请先描述或选择筛选条件')
    return
  }
  saving.value = true
  try {
    await subscriptionApi.create({
      rawText: parseResult.value?.rawText || rawQuery.value || '自定义查询',
      conditions,
      title: rawQuery.value || '自定义查询',
    })
    ElMessage.success('已保存，新拾物入库时会在这里提醒你')
  } catch (e) {
    if (!/重复/.test(e.message)) ElMessage.error(e.message)
  } finally {
    saving.value = false
  }
}

/* 支持从外部链接带条件进入，例如订阅提醒跳转 */
const q = route.query
if (q.keyword) {
  filters.keyword = String(q.keyword)
  rawQuery.value = String(q.keyword)
}
if (q.category) filters.category = String(q.category)
if (q.locationId) filters.locationId = String(q.locationId)
if (q.range) filters.range = String(q.range)
if (q.colors) filters.colors = String(q.colors).split(',').filter(Boolean)
if (q.sort) filters.sort = String(q.sort)
if (q.dateFrom) {
  filters.range = 'custom'
  filters.dateFrom = String(q.dateFrom)
  filters.dateTo = q.dateTo ? String(q.dateTo) : String(q.dateFrom)
}
if (q.hourFrom != null) filters.hourFrom = Number(q.hourFrom)
if (q.hourTo != null) filters.hourTo = Number(q.hourTo)
if (q.page) filters.page = Number(q.page) || 1
</script>

<style scoped>
.home {
  padding-bottom: var(--space-10);
}

/* ---------- Hero ---------- */
.hero {
  position: relative;
  overflow: hidden;
  background:
    radial-gradient(1200px 520px at 12% -10%, rgba(22, 107, 87, 0.1), transparent 60%),
    radial-gradient(800px 400px at 92% 0%, rgba(232, 174, 82, 0.14), transparent 55%),
    linear-gradient(180deg, #fbfcfb 0%, var(--bg) 100%);
  border-bottom: 1px solid var(--line);
  padding: var(--space-16) 0 var(--space-12);
}

.hero__inner {
  display: grid;
  grid-template-columns: minmax(0, 1.15fr) minmax(0, 0.85fr);
  gap: var(--space-12);
  align-items: center;
}

.hero__title {
  margin-top: var(--space-4);
  font-size: clamp(34px, 4.4vw, 54px);
  line-height: 1.18;
  letter-spacing: -0.02em;
  font-weight: 800;
  color: var(--ink-900);
}

.hero__title em {
  font-style: normal;
  color: var(--brand-600);
  position: relative;
}

.hero__title em::after {
  content: "";
  position: absolute;
  left: 0;
  right: 0;
  bottom: 4px;
  height: 10px;
  background: linear-gradient(90deg, rgba(232, 174, 82, 0.35), rgba(232, 174, 82, 0));
  z-index: -1;
  border-radius: 4px;
}

.hero__sub {
  margin-top: var(--space-5);
  max-width: 520px;
  color: var(--ink-500);
  font-size: var(--text-md);
  line-height: 1.85;
}

.search {
  margin-top: var(--space-8);
  display: flex;
  align-items: center;
  gap: var(--space-3);
  padding: 8px 8px 8px 16px;
  background: var(--surface);
  border: 1px solid var(--line);
  border-radius: var(--radius-pill);
  box-shadow: var(--shadow-md);
  max-width: 620px;
  transition: border-color var(--duration-base) var(--ease-out), box-shadow var(--duration-base) var(--ease-out);
}

.search:focus-within {
  border-color: var(--brand-300);
  box-shadow: 0 0 0 4px rgba(22, 107, 87, 0.08), var(--shadow-md);
}

.search__icon {
  color: var(--accent-500);
  flex: none;
}

.search__input {
  flex: 1;
  min-width: 0;
  border: none;
  outline: none;
  background: transparent;
  font-size: var(--text-md);
  color: var(--ink-900);
  padding: 8px 0;
}

.search__input::placeholder {
  color: var(--ink-300);
}

.search__btn {
  flex: none;
  padding: 11px 24px;
  border: none;
  border-radius: var(--radius-pill);
  background: var(--brand-600);
  color: #fff;
  font-weight: 600;
  cursor: pointer;
  box-shadow: var(--shadow-brand);
  transition: background var(--duration-fast) var(--ease-out), transform var(--duration-fast) var(--ease-out);
}

.search__btn:hover {
  background: var(--brand-500);
  transform: translateY(-1px);
}

.search__hints {
  margin-top: var(--space-4);
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--space-2);
}

.search__hints-label {
  font-size: var(--text-xs);
  color: var(--ink-400);
}

.search__hint {
  border: 1px dashed var(--line-strong);
  background: transparent;
  color: var(--ink-500);
  font-size: var(--text-xs);
  padding: 4px 10px;
  border-radius: var(--radius-pill);
  cursor: pointer;
  transition: all var(--duration-fast) var(--ease-out);
}

.search__hint:hover {
  border-color: var(--brand-300);
  color: var(--brand-600);
  background: var(--brand-50);
}

.hero__stats {
  margin-top: var(--space-10);
  display: flex;
  gap: var(--space-10);
}

.hero__stats li {
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.hero__stats strong {
  font-size: var(--text-2xl);
  font-weight: 800;
  color: var(--ink-900);
  letter-spacing: -0.02em;
}

.hero__stats span {
  font-size: var(--text-xs);
  color: var(--ink-400);
  letter-spacing: 0.04em;
}

/* 右侧预览卡 */
.hero__panel {
  position: relative;
  display: flex;
  justify-content: center;
}

.preview {
  position: relative;
  width: 100%;
  max-width: 400px;
  padding: var(--space-5);
  background: rgba(255, 255, 255, 0.86);
  backdrop-filter: blur(12px);
  border: 1px solid var(--line);
  border-radius: var(--radius-xl);
  box-shadow: var(--shadow-lg);
  transform: rotate(1.4deg);
}

.preview__head {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding-bottom: var(--space-3);
  border-bottom: 1px dashed var(--line);
  font-size: var(--text-xs);
  color: var(--ink-400);
}

.preview__live {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  color: var(--brand-600);
  font-weight: 600;
}

.preview__live .dot {
  background: var(--brand-500);
  box-shadow: 0 0 0 3px rgba(22, 107, 87, 0.14);
  animation: pulse 2s infinite;
}

@keyframes pulse {
  50% {
    box-shadow: 0 0 0 6px rgba(22, 107, 87, 0.04);
  }
}

.preview__row {
  display: flex;
  align-items: center;
  gap: var(--space-3);
  padding: var(--space-3) 0;
  border-bottom: 1px solid var(--line);
}

.preview__thumb {
  width: 52px;
  border-radius: var(--radius-sm);
  overflow: hidden;
  flex: none;
}

.preview__text {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.preview__text strong {
  font-size: var(--text-sm);
  font-weight: 700;
  color: var(--ink-800);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.preview__text span {
  font-size: 11px;
  color: var(--ink-400);
}

.preview__foot {
  padding-top: var(--space-3);
  font-size: 11px;
  color: var(--ink-400);
  text-align: center;
}

.preview__glow {
  position: absolute;
  inset: 20px -30px -30px;
  background: radial-gradient(circle at 60% 60%, rgba(22, 107, 87, 0.16), transparent 65%);
  filter: blur(20px);
  z-index: -1;
}

/* ---------- 解析结果 ---------- */
.parse-wrap {
  margin-top: calc(var(--space-8) * -1);
  position: relative;
  z-index: 2;
}

.parse {
  padding: var(--space-5) var(--space-6);
  border-color: var(--brand-200);
  box-shadow: var(--shadow-md);
}

.parse__head {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: var(--space-4);
}

.parse__title {
  display: flex;
  align-items: center;
  gap: 6px;
  font-weight: 700;
  color: var(--brand-700);
}

.parse__raw {
  margin-top: 2px;
  font-size: var(--text-sm);
  color: var(--ink-500);
}

.parse__confidence {
  flex: none;
  font-size: var(--text-xs);
  color: var(--brand-600);
  background: var(--brand-50);
  border: 1px solid var(--brand-100);
  padding: 3px 10px;
  border-radius: var(--radius-pill);
  font-weight: 600;
}

.parse__chips {
  margin-top: var(--space-4);
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-2);
}

.parse__none {
  font-size: var(--text-sm);
  color: var(--ink-400);
}

.parse__warn {
  margin-top: var(--space-2);
  display: flex;
  align-items: center;
  gap: 5px;
  font-size: var(--text-xs);
  color: var(--accent-600);
}

.parse__actions {
  margin-top: var(--space-4);
  padding-top: var(--space-4);
  border-top: 1px dashed var(--line);
  display: flex;
  align-items: center;
  gap: var(--space-2);
  flex-wrap: wrap;
}

.parse__tip {
  font-size: var(--text-xs);
  color: var(--ink-300);
}

/* ---------- 通用 chip ---------- */
.chip {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 5px 12px;
  border-radius: var(--radius-pill);
  background: var(--brand-50);
  border: 1px solid var(--brand-100);
  color: var(--brand-700);
  font-size: var(--text-xs);
  font-weight: 600;
}

.chip--removable button {
  display: grid;
  place-items: center;
  width: 16px;
  height: 16px;
  border: none;
  border-radius: 50%;
  background: rgba(22, 107, 87, 0.12);
  color: inherit;
  cursor: pointer;
  padding: 0;
}

.chip--removable button:hover {
  background: rgba(22, 107, 87, 0.24);
}

/* ---------- 列表 ---------- */
.catalog {
  margin-top: var(--space-12);
}

.catalog__categories {
  display: flex;
  gap: var(--space-2);
  overflow-x: auto;
  padding-bottom: var(--space-2);
  scrollbar-width: none;
}

.catalog__categories::-webkit-scrollbar {
  display: none;
}

.cat-chip {
  flex: none;
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 9px 16px;
  border-radius: var(--radius-pill);
  border: 1px solid var(--line);
  background: var(--surface);
  color: var(--ink-600);
  font-size: var(--text-sm);
  font-weight: 500;
  cursor: pointer;
  transition: all var(--duration-fast) var(--ease-out);
}

.cat-chip:hover {
  border-color: var(--brand-300);
  color: var(--brand-600);
}

.cat-chip.is-active {
  background: var(--ink-900);
  border-color: var(--ink-900);
  color: #fff;
  font-weight: 600;
}

.cat-chip__count {
  font-size: 11px;
  opacity: 0.6;
}

.catalog__toolbar {
  margin-top: var(--space-5);
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: var(--space-4);
  flex-wrap: wrap;
}

.toolbar__left,
.toolbar__right {
  display: flex;
  align-items: center;
  gap: var(--space-2);
  flex-wrap: wrap;
}

.tool {
  width: 158px;
  min-width: 0;
}

.tool--color {
  width: 160px;
}

.tool--sort {
  width: 132px;
}

.toolbar__total {
  font-size: var(--text-sm);
  color: var(--ink-400);
}

.toolbar__total strong {
  color: var(--ink-900);
  font-weight: 700;
}

.active-filters {
  margin-top: var(--space-4);
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: var(--space-2);
}

.active-filters__label {
  font-size: var(--text-xs);
  color: var(--ink-400);
}

.active-filters__reset {
  border: none;
  background: none;
  color: var(--ink-400);
  font-size: var(--text-xs);
  cursor: pointer;
  text-decoration: underline;
  text-underline-offset: 3px;
}

.active-filters__reset:hover {
  color: var(--danger-500);
}

.grid {
  margin-top: var(--space-6);
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: var(--space-5);
}

.pagination {
  margin-top: var(--space-10);
  display: flex;
  justify-content: center;
}

/* 骨架 */
.sk-card {
  overflow: hidden;
}

.sk-card__media {
  aspect-ratio: 4 / 3;
  border-radius: 0;
}

.sk-card__body {
  padding: var(--space-4) var(--space-5) var(--space-5);
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.sk-line {
  height: 12px;
  width: 100%;
}

.sk-line--sm {
  width: 34%;
  height: 10px;
}

.sk-line--md {
  width: 62%;
}

@media (max-width: 1024px) {
  .hero__inner {
    grid-template-columns: 1fr;
    gap: var(--space-10);
  }

  .hero__panel {
    justify-content: flex-start;
  }

  .preview {
    transform: none;
    max-width: 520px;
  }

  .grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

@media (max-width: 768px) {
  .hero {
    padding: var(--space-10) 0 var(--space-10);
  }

  .hero__title {
    font-size: 32px;
  }

  .hero__sub {
    font-size: var(--text-base);
  }

  .hero__stats {
    gap: var(--space-6);
    margin-top: var(--space-8);
  }

  .hero__stats strong {
    font-size: var(--text-xl);
  }

  .search {
    padding: 6px 6px 6px 12px;
  }

  .search__btn {
    padding: 10px 18px;
  }

  .search__hints {
    display: none;
  }

  .parse-wrap {
    margin-top: var(--space-5);
  }

  .parse {
    padding: var(--space-4);
  }

  .parse__head {
    flex-direction: column;
    gap: var(--space-2);
  }

  .catalog {
    margin-top: var(--space-8);
  }

  .catalog__categories {
    mask-image: linear-gradient(to right, #000 calc(100% - 28px), transparent);
  }

  .toolbar__left {
    width: 100%;
  }

  .toolbar__right {
    width: 100%;
    justify-content: space-between;
  }

  .tool--sort {
    flex: 0 0 150px;
    width: 150px;
  }

  .tool {
    flex: 1 1 0;
    min-width: 0;
    width: auto;
  }

  .tool--color {
    width: 100%;
  }

  .grid {
    grid-template-columns: 1fr;
    gap: var(--space-4);
  }

  .pagination {
    margin-top: var(--space-8);
  }
}
</style>
