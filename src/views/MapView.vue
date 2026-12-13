<script setup>
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import AppIcon from '@/components/map/AppIcon.vue'
import CampusMap from '@/components/map/CampusMap.vue'
import HelpModal from '@/components/map/HelpModal.vue'
import ItemDetailCard from '@/components/map/ItemDetailCard.vue'
import ItemFormDrawer from '@/components/map/ItemFormDrawer.vue'
import { CATEGORIES, CATEGORY_MAP, nearestLandmark } from '@/data/mapMeta'
import { useMapItems } from '@/features/map/useMapItems'
import { formatDate } from '@/utils/mapFormat'

const { items, loading, mode, load, create, claim } = useMapItems()

const mapRef = ref(null)
const mapSection = ref(null)
const listSection = ref(null)
const query = ref('')
const activeCategory = ref('all')
const selectedId = ref('')
const addMode = ref(false)
const draft = ref(null)
const formOpen = ref(false)
const helpOpen = ref(false)
const toast = ref('')
let toastTimer = null

const categoryCounts = computed(() => {
  const counts = { all: items.value.length }
  CATEGORIES.forEach((category) => {
    counts[category.id] = items.value.filter((item) => item.category === category.id).length
  })
  return counts
})

const filteredItems = computed(() => {
  const keyword = query.value.trim().toLowerCase()
  return items.value
    .filter((item) => {
      const categoryMatch = activeCategory.value === 'all' || item.category === activeCategory.value
      if (!categoryMatch) return false
      if (!keyword) return true
      return [item.title, item.locationName, item.spot, item.finder, item.note]
        .join(' ')
        .toLowerCase()
        .includes(keyword)
    })
    .sort((a, b) => new Date(b.foundAt) - new Date(a.foundAt))
})

const selectedItem = computed(() => items.value.find((item) => item.id === selectedId.value) || null)

const stats = computed(() => {
  const today = new Date()
  return {
    waiting: items.value.filter((item) => item.status === 'waiting').length,
    today: items.value.filter((item) => {
      const date = new Date(item.foundAt)
      return (
        date.getFullYear() === today.getFullYear() &&
        date.getMonth() === today.getMonth() &&
        date.getDate() === today.getDate()
      )
    }).length,
    claimed: items.value.filter((item) => item.status === 'claimed').length,
  }
})

function categoryFor(id) {
  return CATEGORY_MAP[id] || CATEGORY_MAP.other
}

function showToast(message) {
  toast.value = message
  window.clearTimeout(toastTimer)
  toastTimer = window.setTimeout(() => {
    toast.value = ''
  }, 2800)
}

function startAdd() {
  if (loading.value) {
    showToast('共享地图还在载入，请稍等')
    return
  }
  selectedId.value = ''
  draft.value = null
  addMode.value = true
  showToast('点击地图，把拾物标在商大地图上')
  if (window.innerWidth <= 1040) {
    nextTick(() => mapSection.value?.scrollIntoView({ behavior: 'smooth', block: 'start' }))
  }
}

function cancelAdd() {
  addMode.value = false
}

function onMapPick(point) {
  const landmark = nearestLandmark(point.x, point.y)
  draft.value = { ...point, landmark: landmark.name }
  addMode.value = false
  formOpen.value = true
  window.clearTimeout(toastTimer)
  toast.value = ''
}

function onRepick() {
  formOpen.value = false
  addMode.value = true
  draft.value = null
  showToast('再点一下地图，重新选择位置')
}

async function submitItem(payload) {
  if (!draft.value) return
  const landmark = draft.value.landmark
  try {
    const created = await create({
      ...payload,
      x: draft.value.x,
      y: draft.value.y,
    })
    activeCategory.value = 'all'
    query.value = ''
    selectedId.value = created.id
    formOpen.value = false
    draft.value = null
    showToast(`已标在「${landmark}」附近，等失主来认领`)
    nextTick(() => mapRef.value?.focusItem(created, 0.5))
  } catch (err) {
    showToast(err?.message || '发布失败，请稍后重试')
  }
}

function selectFromMap(item) {
  selectedId.value = item.id
}

function selectFromList(item) {
  selectedId.value = item.id
  if (window.innerWidth <= 1040) {
    mapSection.value?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }
  nextTick(() => mapRef.value?.focusItem(item, 0.45))
}

function closeDetail() {
  selectedId.value = ''
}

async function claimItem(item) {
  try {
    const updated = await claim(item)
    showToast(
      updated?.claimCount > 1
        ? `已向「${item.finder}」发送认领意向，已有 ${updated.claimCount} 人联系`
        : `已向「${item.finder}」发送认领意向`
    )
  } catch (err) {
    showToast(err?.message || '认领意向发送失败，请稍后重试')
  }
}

function resetFilters() {
  query.value = ''
  activeCategory.value = 'all'
}

async function refreshData() {
  selectedId.value = ''
  resetFilters()
  await load()
  mapRef.value?.reset()
  showToast(mode.value === 'shared' ? '已从共享后端刷新' : '后端未连接，已载入本机演示数据')
}

function zoomIn() {
  mapRef.value?.zoomIn()
}

function zoomOut() {
  mapRef.value?.zoomOut()
}

function resetMap() {
  mapRef.value?.reset()
}

watch(
  [formOpen, helpOpen],
  ([form, help]) => {
    document.body.classList.toggle('is-locked', form || help)
  },
  { immediate: true }
)

function onKeydown(event) {
  if (event.key === 'Escape' && addMode.value) cancelAdd()
}

onMounted(() => {
  document.body.classList.add('map-route')
  window.addEventListener('keydown', onKeydown)
  load()
})

onBeforeUnmount(() => {
  window.removeEventListener('keydown', onKeydown)
  window.clearTimeout(toastTimer)
  document.body.classList.remove('map-route')
  document.body.classList.remove('is-locked')
})
</script>

<template>
  <div class="map-page">
    <main class="layout">
      <section id="map" ref="mapSection" class="map-column" aria-label="校园拾物地图">
        <div class="map-card">
          <CampusMap
            ref="mapRef"
            :items="filteredItems"
            :selected-id="selectedId"
            :draft="draft"
            :add-mode="addMode"
            @select="selectFromMap"
            @pick="onMapPick"
          />

          <div class="map-topbar">
            <div class="map-topbar__title">
              <span class="map-topbar__compass"><AppIcon name="compass" :size="18" /></span>
              <div>
                <p>浙江工商大学 · 下沙校区</p>
                <strong>拾物分布地图</strong>
              </div>
            </div>
            <div class="map-zoom" aria-label="地图缩放">
              <button type="button" aria-label="放大地图" @click="zoomIn">
                <AppIcon name="zoomIn" :size="18" />
              </button>
              <button type="button" aria-label="缩小地图" @click="zoomOut">
                <AppIcon name="zoomOut" :size="18" />
              </button>
              <button type="button" aria-label="回到全图" @click="resetMap">
                <AppIcon name="reset" :size="17" />
              </button>
            </div>
          </div>

          <div class="map-legend">
            <span><i class="legend-dot legend-dot--waiting" />待认领</span>
            <span><i class="legend-dot legend-dot--claimed" />已归还</span>
            <span class="map-mode" :class="{ 'is-local': mode !== 'shared' }">
              <i />{{ mode === 'shared' ? '共享地图' : '本地演示' }}
            </span>
            <span class="map-credit">底图 · 浙商大校园建设处</span>
          </div>

          <div v-if="loading" class="map-loading">
            <span class="map-loading__dot" />
            正在连接共享地图…
          </div>

          <div v-if="addMode" class="map-pick-hint">
            <span class="map-pick-hint__pulse" />
            点击地图选择拾物位置
            <button type="button" @click="cancelAdd">取消</button>
          </div>

          <ItemDetailCard :item="selectedItem" @close="closeDetail" @claim="claimItem" />

          <button v-if="!addMode" class="map-fab" type="button" :disabled="loading" @click="startAdd">
            <AppIcon name="plus" :size="17" />
            标注拾物
          </button>
        </div>
      </section>

      <aside class="side-column">
        <section class="hero">
          <p class="eyebrow">
            <span class="eyebrow__seal">ZJSU</span>
            CAMPUS LOST &amp; FOUND
          </p>
          <h1>把捡到的东西，<br /><em>标在商大地图上。</em></h1>
          <p class="hero__lead">
            在图书馆、教学楼、操场或生活区，点一下地图，留下拾物位置和线索。 让失主沿着地图，把它找回去。
          </p>
          <p class="hero__note">
            <i />
            {{
              mode === 'shared'
                ? '共享数据 · 同学也能看到'
                : mode === 'loading'
                  ? '正在连接共享地图…'
                  : '本机演示数据 · 启动后端后共享'
            }}
          </p>
        </section>

        <section class="stats" aria-label="拾物数据">
          <div class="stat">
            <strong>{{ stats.waiting }}</strong>
            <span>件待认领</span>
          </div>
          <div class="stat">
            <strong>{{ stats.today }}</strong>
            <span>今日新增</span>
          </div>
          <div class="stat">
            <strong>{{ stats.claimed }}</strong>
            <span>已找到失主</span>
          </div>
        </section>

        <section ref="listSection" class="discover">
          <div class="discover__head">
            <div>
              <p class="discover__kicker">FOUND AROUND CAMPUS</p>
              <h2>地图上的拾物</h2>
            </div>
            <span class="discover__count">{{ filteredItems.length }} 件</span>
          </div>

          <label class="search-box">
            <AppIcon name="search" :size="17" />
            <input v-model="query" type="search" placeholder="搜物品、地点或拾得人" aria-label="搜索拾物" />
            <button v-if="query" type="button" aria-label="清空搜索" @click="query = ''">
              <AppIcon name="close" :size="14" />
            </button>
          </label>

          <div class="category-strip" role="tablist" aria-label="按分类筛选">
            <button
              type="button"
              class="category-chip"
              :class="{ 'is-active': activeCategory === 'all' }"
              @click="activeCategory = 'all'"
            >
              全部 <span>{{ categoryCounts.all }}</span>
            </button>
            <button
              v-for="category in CATEGORIES"
              :key="category.id"
              type="button"
              class="category-chip"
              :class="{ 'is-active': activeCategory === category.id }"
              :style="{ '--cat': category.color, '--cat-soft': category.soft }"
              @click="activeCategory = category.id"
            >
              <i />
              {{ category.name }}
              <span>{{ categoryCounts[category.id] }}</span>
            </button>
          </div>

          <div class="item-list" role="list">
            <button
              v-for="item in filteredItems"
              :key="item.id"
              type="button"
              class="item-row"
              :class="{ 'is-active': item.id === selectedId }"
              :style="{ '--cat': categoryFor(item.category).color, '--cat-soft': categoryFor(item.category).soft }"
              role="listitem"
              @click="selectFromList(item)"
            >
              <span class="item-row__badge">{{ categoryFor(item.category).short }}</span>
              <span class="item-row__body">
                <span class="item-row__title-line">
                  <strong>{{ item.title }}</strong>
                  <span class="item-row__status" :class="{ 'is-claimed': item.status === 'claimed' }">
                    {{ item.status === 'claimed' ? '已归还' : '待认领' }}
                  </span>
                </span>
                <span class="item-row__meta">
                  <AppIcon name="pin" :size="12" />
                  {{ item.locationName }} · {{ formatDate(item.foundAt) }}
                </span>
              </span>
              <AppIcon name="chevron" :size="15" />
            </button>

            <div v-if="!filteredItems.length" class="empty-state">
              <span class="empty-state__mark"><AppIcon name="search" :size="22" /></span>
              <strong>没有找到匹配的拾物</strong>
              <p>换个关键词，或者清空筛选再看看。</p>
              <button type="button" @click="resetFilters">清空筛选</button>
            </div>
          </div>

          <div class="discover__footer">
            <span>点击清单，地图会带你找到它</span>
            <button type="button" @click="helpOpen = true">使用说明 <AppIcon name="arrowUpRight" :size="12" /></button>
          </div>
        </section>

        <footer class="side-footer">
          <span>© 2026 拾光 · 浙江工商大学校园拾物地图</span>
          <button type="button" @click="refreshData">
            <AppIcon name="reset" :size="12" />
            刷新数据
          </button>
        </footer>
      </aside>
    </main>

    <ItemFormDrawer :open="formOpen" :draft="draft" @close="formOpen = false" @repick="onRepick" @submit="submitItem" />

    <HelpModal :open="helpOpen" @close="helpOpen = false" />

    <Transition name="toast">
      <div v-if="toast" class="toast" role="status">
        <span><AppIcon name="check" :size="14" /></span>
        {{ toast }}
      </div>
    </Transition>
  </div>
</template>

<style scoped>
.map-page {
  min-height: calc(100vh - var(--header-h));
  padding: 18px 0 24px;
  background: var(--paper);
}

.site-header {
  position: sticky;
  top: 0;
  z-index: 100;
  display: flex;
  align-items: center;
  gap: 28px;
  height: 72px;
  padding: 0 24px;
  border-bottom: 1px solid rgba(24, 63, 54, 0.1);
  background: rgba(247, 243, 232, 0.82);
  backdrop-filter: blur(18px);
}

.brand {
  display: inline-flex;
  align-items: center;
  gap: 10px;
  flex: none;
}

.brand__mark {
  position: relative;
  display: grid;
  place-items: center;
  width: 38px;
  height: 38px;
  border-radius: 13px;
  background: var(--green-dark);
  color: #fffdf7;
  box-shadow: 0 8px 18px rgba(24, 63, 54, 0.18);
}

.brand__mark i {
  position: absolute;
  top: 8px;
  right: 8px;
  width: 5px;
  height: 5px;
  border-radius: 50%;
  background: var(--amber);
}

.brand__text {
  display: flex;
  flex-direction: column;
  gap: 1px;
}

.brand__text strong {
  font-family: var(--font-serif);
  font-size: 18px;
  letter-spacing: 0.02em;
  line-height: 1.1;
}

.brand__text small {
  color: var(--muted);
  font-size: 9px;
  font-weight: 600;
  letter-spacing: 0.06em;
}

.site-nav {
  display: flex;
  align-items: center;
  gap: 3px;
}

.site-nav a,
.site-nav button {
  position: relative;
  padding: 8px 12px;
  border-radius: 999px;
  background: transparent;
  color: var(--muted);
  font-size: 12px;
  font-weight: 600;
  transition: 160ms ease;
}

.site-nav a:hover,
.site-nav button:hover {
  background: rgba(255, 253, 247, 0.7);
  color: var(--ink);
}

.site-nav a.is-active {
  color: var(--ink);
}

.site-nav a.is-active::after {
  content: '';
  position: absolute;
  right: 13px;
  bottom: 2px;
  left: 13px;
  height: 2px;
  border-radius: 999px;
  background: var(--amber);
}

.site-actions {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-left: auto;
}

.live-pill {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  padding: 8px 11px;
  border: 1px solid rgba(24, 63, 54, 0.1);
  border-radius: 999px;
  color: var(--muted);
  font-size: 10px;
  font-weight: 600;
}

.live-pill i {
  width: 5px;
  height: 5px;
  border-radius: 50%;
  background: var(--amber);
  box-shadow: 0 0 0 4px rgba(217, 154, 61, 0.14);
  animation: live-pulse 2s ease-in-out infinite;
}

.btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 7px;
  min-height: 38px;
  padding: 0 16px;
  border-radius: 999px;
  font-size: 12px;
  font-weight: 700;
  transition: 170ms ease;
}

.btn--amber {
  background: var(--amber);
  color: var(--green-dark);
  box-shadow: 0 9px 18px rgba(169, 104, 24, 0.16);
}

.btn--amber:hover {
  background: #e6aa53;
  transform: translateY(-1px);
}

.layout {
  display: grid;
  grid-template-columns: 350px minmax(0, 1fr);
  grid-template-areas: 'side map';
  gap: 18px;
  width: min(var(--container), calc(100% - 32px));
  height: calc(100vh - var(--header-h) - 70px);
  min-height: 620px;
  margin: 0 auto;
  padding: 0;
}

.map-column {
  grid-area: map;
  min-width: 0;
  height: 100%;
}

.map-card {
  position: relative;
  height: 100%;
  min-height: 560px;
  overflow: hidden;
  border: 1px solid rgba(24, 63, 54, 0.14);
  border-radius: var(--radius-xl);
  background: #efeddf;
  box-shadow: var(--shadow-md);
}

.map-topbar {
  position: absolute;
  top: 16px;
  right: 16px;
  left: 16px;
  z-index: 20;
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px;
  pointer-events: none;
}

.map-topbar > * {
  pointer-events: auto;
}

.map-topbar__title {
  display: flex;
  align-items: center;
  gap: 9px;
  padding: 9px 13px 9px 9px;
  border: 1px solid rgba(24, 63, 54, 0.12);
  border-radius: 14px;
  background: rgba(255, 253, 247, 0.88);
  box-shadow: var(--shadow-sm);
  backdrop-filter: blur(12px);
}

.map-topbar__compass {
  display: grid;
  place-items: center;
  width: 31px;
  height: 31px;
  border-radius: 9px;
  background: var(--green-dark);
  color: #fffdf7;
}

.map-topbar__title p {
  margin: 0 0 2px;
  color: var(--muted);
  font-size: 8px;
  font-weight: 700;
  letter-spacing: 0.1em;
  text-transform: uppercase;
}

.map-topbar__title strong {
  display: block;
  font-family: var(--font-serif);
  font-size: 14px;
  line-height: 1.1;
}

.map-zoom {
  display: flex;
  flex-direction: column;
  gap: 1px;
  overflow: hidden;
  border: 1px solid rgba(24, 63, 54, 0.12);
  border-radius: 12px;
  background: rgba(255, 253, 247, 0.9);
  box-shadow: var(--shadow-sm);
  backdrop-filter: blur(12px);
}

.map-zoom button {
  display: grid;
  place-items: center;
  width: 34px;
  height: 32px;
  background: transparent;
  color: var(--ink-soft);
  transition: 150ms ease;
}

.map-zoom button + button {
  border-top: 1px solid rgba(24, 63, 54, 0.1);
}

.map-zoom button:hover {
  background: var(--paper);
  color: var(--green);
}

.map-legend {
  position: absolute;
  bottom: 17px;
  left: 17px;
  z-index: 20;
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 9px 12px;
  border: 1px solid rgba(24, 63, 54, 0.12);
  border-radius: 11px;
  background: rgba(255, 253, 247, 0.88);
  box-shadow: var(--shadow-sm);
  color: var(--muted);
  font-size: 9px;
  font-weight: 600;
  backdrop-filter: blur(12px);
}

.map-legend span {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  white-space: nowrap;
}

.legend-dot {
  width: 7px;
  height: 7px;
  border-radius: 50%;
}

.legend-dot--waiting {
  background: var(--amber);
  box-shadow: 0 0 0 3px rgba(217, 154, 61, 0.16);
}

.legend-dot--claimed {
  background: #8b968d;
}

.map-mode {
  padding-left: 8px;
  border-left: 1px solid var(--line);
  color: var(--green);
  font-weight: 700;
}

.map-mode i {
  width: 5px;
  height: 5px;
  border-radius: 50%;
  background: var(--green);
  box-shadow: 0 0 0 3px rgba(37, 95, 76, 0.12);
}

.map-mode.is-local {
  color: var(--amber-dark);
}

.map-mode.is-local i {
  background: var(--amber);
  box-shadow: 0 0 0 3px rgba(217, 154, 61, 0.14);
}

.map-loading {
  position: absolute;
  top: 50%;
  left: 50%;
  z-index: 26;
  display: inline-flex;
  align-items: center;
  gap: 9px;
  padding: 11px 15px;
  border: 1px solid rgba(24, 63, 54, 0.12);
  border-radius: 999px;
  background: rgba(255, 253, 247, 0.94);
  box-shadow: var(--shadow-sm);
  color: var(--muted);
  font-size: 11px;
  font-weight: 600;
  transform: translate(-50%, -50%);
  backdrop-filter: blur(10px);
}

.map-loading__dot {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: var(--amber);
  box-shadow: 0 0 0 5px rgba(217, 154, 61, 0.16);
  animation: live-pulse 1.8s ease-in-out infinite;
}

.map-fab {
  position: absolute;
  right: 18px;
  bottom: 64px;
  z-index: 25;
  display: inline-flex;
  align-items: center;
  gap: 7px;
  height: 42px;
  padding: 0 16px;
  border: 0;
  border-radius: 999px;
  background: var(--amber);
  box-shadow: 0 12px 26px rgba(169, 104, 24, 0.26);
  color: var(--green-dark);
  font-size: 12px;
  font-weight: 800;
  letter-spacing: 0.02em;
  cursor: pointer;
  transition:
    transform 180ms ease,
    box-shadow 180ms ease;
}

.map-fab:hover {
  transform: translateY(-2px);
  box-shadow: 0 16px 32px rgba(169, 104, 24, 0.32);
}

.map-fab:disabled {
  cursor: wait;
  opacity: 0.55;
  transform: none;
}

.map-credit {
  padding-left: 8px;
  border-left: 1px solid var(--line);
  color: #979e96;
  font-weight: 500;
}

.map-pick-hint {
  position: absolute;
  top: 50%;
  left: 50%;
  z-index: 25;
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 11px 12px 11px 14px;
  border: 1px solid rgba(217, 154, 61, 0.5);
  border-radius: 999px;
  background: rgba(24, 63, 54, 0.93);
  color: #fffdf7;
  font-size: 11px;
  font-weight: 600;
  box-shadow: 0 16px 36px rgba(24, 63, 54, 0.24);
  transform: translate(-50%, -50%);
  backdrop-filter: blur(10px);
}

.map-pick-hint__pulse {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: var(--amber);
  box-shadow: 0 0 0 5px rgba(217, 154, 61, 0.18);
  animation: live-pulse 1.8s ease-in-out infinite;
}

.map-pick-hint button {
  margin-left: 5px;
  padding: 4px 8px;
  border-radius: 999px;
  background: rgba(255, 253, 247, 0.16);
  color: #fffdf7;
  font-size: 10px;
}

.map-pick-hint button:hover {
  background: rgba(255, 253, 247, 0.24);
}

.side-column {
  grid-area: side;
  display: flex;
  flex-direction: column;
  min-width: 0;
  min-height: 0;
  gap: 13px;
}

.hero {
  padding: 6px 4px 0;
}

.eyebrow {
  display: flex;
  align-items: center;
  gap: 8px;
  margin: 0 0 13px;
  color: var(--muted);
  font-size: 9px;
  font-weight: 800;
  letter-spacing: 0.11em;
}

.eyebrow__seal {
  display: inline-grid;
  place-items: center;
  width: 27px;
  height: 19px;
  border-radius: 4px;
  background: var(--green-dark);
  color: #fffdf7;
  font-size: 7px;
  letter-spacing: 0.08em;
}

.hero h1 {
  margin: 0;
  font-family: var(--font-serif);
  font-size: clamp(32px, 2.6vw, 42px);
  font-weight: 700;
  letter-spacing: -0.05em;
  line-height: 1.14;
}

.hero h1 em {
  color: var(--green);
  font-style: normal;
}

.hero__lead {
  max-width: 330px;
  margin: 14px 0 0;
  color: var(--muted);
  font-size: 12px;
  line-height: 1.8;
}

.hero__note {
  display: flex;
  align-items: center;
  gap: 7px;
  margin: 13px 0 0;
  color: #939a92;
  font-size: 9px;
}

.hero__note i {
  width: 5px;
  height: 5px;
  border-radius: 50%;
  background: var(--amber);
}

.stats {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 8px;
  margin-top: 2px;
}

.stat {
  padding: 10px 11px 9px;
  border: 1px solid var(--line);
  border-radius: 13px;
  background: rgba(255, 253, 247, 0.48);
}

.stat strong {
  display: block;
  color: var(--ink);
  font-family: var(--font-serif);
  font-size: 25px;
  line-height: 1;
}

.stat span {
  display: block;
  margin-top: 5px;
  color: var(--muted);
  font-size: 9px;
  font-weight: 600;
}

.discover {
  display: flex;
  flex: 1;
  flex-direction: column;
  min-width: 0;
  min-height: 0;
  padding: 17px 14px 12px;
  border: 1px solid var(--line);
  border-radius: var(--radius-lg);
  background: rgba(255, 253, 247, 0.62);
  box-shadow: var(--shadow-sm);
}

.discover__head {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 10px;
  padding: 0 3px 11px;
}

.discover__kicker {
  margin: 0 0 4px;
  color: var(--muted);
  font-size: 8px;
  font-weight: 800;
  letter-spacing: 0.12em;
}

.discover h2 {
  margin: 0;
  font-family: var(--font-serif);
  font-size: 22px;
  letter-spacing: -0.03em;
  line-height: 1.1;
}

.discover__count {
  color: var(--muted);
  font-size: 10px;
}

.search-box {
  display: flex;
  align-items: center;
  gap: 8px;
  height: 38px;
  padding: 0 11px;
  border: 1px solid var(--line);
  border-radius: 11px;
  background: rgba(251, 247, 236, 0.75);
  color: #929b93;
  transition: 160ms ease;
}

.search-box:focus-within {
  border-color: rgba(37, 95, 76, 0.4);
  background: #fffdf7;
  box-shadow: 0 0 0 3px rgba(37, 95, 76, 0.07);
}

.search-box input {
  min-width: 0;
  flex: 1;
  border: 0;
  outline: 0;
  background: transparent;
  color: var(--ink);
  font-size: 11px;
}

.search-box input::placeholder {
  color: #9ba29a;
}

.search-box button {
  display: grid;
  place-items: center;
  width: 20px;
  height: 20px;
  border-radius: 50%;
  background: rgba(24, 63, 54, 0.08);
  color: var(--muted);
}

.category-strip {
  display: flex;
  flex-wrap: wrap;
  gap: 5px;
  min-width: 0;
  margin: 10px 0 8px;
}

.category-chip {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  min-height: 25px;
  padding: 0 8px;
  border: 1px solid transparent;
  border-radius: 7px;
  background: rgba(24, 63, 54, 0.045);
  color: var(--muted);
  font-size: 9px;
  font-weight: 600;
  transition: 150ms ease;
}

.category-chip i {
  width: 5px;
  height: 5px;
  border-radius: 50%;
  background: var(--cat, var(--muted));
}

.category-chip span {
  color: #9ba29a;
  font-size: 8px;
}

.category-chip:hover,
.category-chip.is-active {
  border-color: rgba(37, 95, 76, 0.16);
  background: var(--green-soft);
  color: var(--green);
}

.category-chip.is-active span {
  color: var(--green);
}

.item-list {
  min-height: 0;
  flex: 1;
  overflow-y: auto;
  padding: 2px 2px 3px;
}

.item-row {
  display: flex;
  align-items: center;
  gap: 9px;
  width: 100%;
  padding: 10px 7px;
  border-bottom: 1px solid rgba(24, 63, 54, 0.08);
  border-radius: 9px;
  background: transparent;
  text-align: left;
  transition: 150ms ease;
}

.item-row:last-of-type {
  border-bottom: 0;
}

.item-row:hover,
.item-row.is-active {
  background: rgba(255, 253, 247, 0.9);
  box-shadow: 0 5px 14px rgba(35, 52, 42, 0.06);
}

.item-row__badge {
  display: grid;
  place-items: center;
  flex: none;
  width: 28px;
  height: 28px;
  border-radius: 9px;
  background: var(--cat-soft);
  color: var(--cat);
  font-size: 10px;
  font-weight: 800;
}

.item-row__body {
  display: flex;
  flex: 1;
  flex-direction: column;
  min-width: 0;
  gap: 4px;
}

.item-row__title-line {
  display: flex;
  align-items: center;
  gap: 7px;
  min-width: 0;
}

.item-row__title-line strong {
  overflow: hidden;
  color: var(--ink);
  font-size: 11px;
  font-weight: 700;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.item-row__status {
  flex: none;
  color: var(--amber-dark);
  font-size: 8px;
  font-weight: 700;
}

.item-row__status.is-claimed {
  color: #929b93;
}

.item-row__meta {
  display: flex;
  align-items: center;
  gap: 4px;
  overflow: hidden;
  color: var(--muted);
  font-size: 9px;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.item-row > .app-icon {
  flex: none;
  color: #aab0a8;
}

.empty-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  height: 100%;
  min-height: 150px;
  padding: 22px;
  text-align: center;
}

.empty-state__mark {
  display: grid;
  place-items: center;
  width: 44px;
  height: 44px;
  margin-bottom: 10px;
  border-radius: 14px;
  background: var(--green-soft);
  color: var(--green);
}

.empty-state strong {
  font-size: 12px;
}

.empty-state p {
  margin: 5px 0 10px;
  color: var(--muted);
  font-size: 10px;
}

.empty-state button {
  padding: 6px 11px;
  border-radius: 999px;
  background: var(--green-dark);
  color: #fffdf7;
  font-size: 10px;
  font-weight: 700;
}

.discover__footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 11px 3px 0;
  border-top: 1px solid var(--line);
  color: #969e96;
  font-size: 8px;
}

.discover__footer button {
  display: inline-flex;
  align-items: center;
  gap: 3px;
  padding: 0;
  background: transparent;
  color: var(--green);
  font-size: 9px;
  font-weight: 700;
}

.side-footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 0 3px;
  color: #9ca39b;
  font-size: 8px;
}

.side-footer button {
  display: inline-flex;
  align-items: center;
  gap: 3px;
  padding: 0;
  background: transparent;
  color: #9ca39b;
  font-size: 8px;
}

.side-footer button:hover {
  color: var(--red);
}

.toast {
  position: fixed;
  bottom: 24px;
  left: 50%;
  z-index: 1200;
  display: flex;
  align-items: center;
  gap: 9px;
  padding: 10px 15px 10px 10px;
  border: 1px solid rgba(24, 63, 54, 0.12);
  border-radius: 999px;
  background: rgba(255, 253, 247, 0.96);
  box-shadow: var(--shadow-md);
  color: var(--ink);
  font-size: 11px;
  font-weight: 600;
  transform: translateX(-50%);
  backdrop-filter: blur(12px);
}

.toast > span {
  display: grid;
  place-items: center;
  width: 23px;
  height: 23px;
  border-radius: 50%;
  background: var(--green-soft);
  color: var(--green);
}

.toast-enter-active,
.toast-leave-active {
  transition:
    opacity 200ms ease,
    transform 240ms ease;
}

.toast-enter-from,
.toast-leave-to {
  opacity: 0;
  transform: translate(-50%, 9px);
}

@keyframes live-pulse {
  0%,
  100% {
    opacity: 1;
    transform: scale(1);
  }
  50% {
    opacity: 0.55;
    transform: scale(0.8);
  }
}

@media (max-width: 1180px) {
  .layout {
    grid-template-columns: 340px minmax(0, 1fr);
  }

  .hero h1 {
    font-size: 34px;
  }
}

@media (max-width: 1040px) {
  .site-nav {
    display: none;
  }

  .layout {
    display: flex;
    flex-direction: column;
    height: auto;
    padding: 12px 16px 22px;
  }

  .map-column {
    order: -1;
    height: 64vh;
    min-height: 430px;
    max-height: 720px;
  }

  .side-column {
    display: grid;
    grid-template-columns: 1fr 1fr;
    align-items: start;
    gap: 14px;
  }

  .hero {
    grid-column: 1 / -1;
    padding: 12px 4px 0;
  }

  .hero h1 {
    font-size: clamp(34px, 6vw, 46px);
  }

  .stats {
    grid-column: 1 / -1;
    max-width: 460px;
  }

  .discover {
    grid-column: 1 / -1;
    min-height: 360px;
  }

  .item-list {
    max-height: 320px;
  }

  .side-footer {
    grid-column: 1 / -1;
  }
}

@media (max-width: 640px) {
  .site-header {
    height: 64px;
    padding: 0 14px;
  }

  .brand__mark {
    width: 34px;
    height: 34px;
    border-radius: 11px;
  }

  .brand__text strong {
    font-size: 16px;
  }

  .brand__text small {
    font-size: 8px;
  }

  .live-pill {
    display: none;
  }

  .btn {
    min-height: 35px;
    padding: 0 12px;
    font-size: 11px;
  }

  .layout {
    padding: 10px 10px 18px;
  }

  .map-column {
    height: 58vh;
    min-height: 380px;
  }

  .map-card {
    border-radius: 22px;
  }

  .map-topbar {
    top: 10px;
    right: 10px;
    left: 10px;
  }

  .map-topbar__title {
    padding: 7px 10px 7px 7px;
  }

  .map-topbar__title p {
    display: none;
  }

  .map-topbar__title strong {
    font-size: 12px;
  }

  .map-topbar__compass {
    width: 28px;
    height: 28px;
  }

  .map-zoom button {
    width: 30px;
    height: 29px;
  }

  .map-legend {
    right: 10px;
    bottom: 10px;
    left: 10px;
    justify-content: center;
    padding: 7px 9px;
    font-size: 8px;
  }

  .map-credit {
    display: none;
  }

  .map-pick-hint {
    max-width: calc(100% - 24px);
    padding: 9px 10px;
    font-size: 10px;
    white-space: nowrap;
  }

  .map-fab {
    right: 10px;
    bottom: 54px;
    height: 38px;
    padding: 0 13px;
    font-size: 11px;
  }

  .side-column {
    display: flex;
    gap: 12px;
  }

  .hero {
    padding-top: 11px;
  }

  .hero h1 {
    font-size: 34px;
  }

  .hero__lead {
    max-width: none;
  }

  .discover {
    min-height: 390px;
    padding: 14px 11px 10px;
  }

  .discover h2 {
    font-size: 21px;
  }

  .category-strip {
    flex-wrap: nowrap;
    overflow-x: auto;
    padding-bottom: 3px;
    scrollbar-width: none;
  }

  .category-strip::-webkit-scrollbar {
    display: none;
  }

  .category-chip {
    flex: none;
  }

  .item-list {
    max-height: 320px;
  }

  .side-footer {
    flex-direction: column;
    align-items: flex-start;
    gap: 6px;
    padding: 3px 3px 0;
  }
}
</style>
