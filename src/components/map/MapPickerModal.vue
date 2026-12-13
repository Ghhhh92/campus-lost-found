<script setup>
import { computed, onBeforeUnmount, ref, watch } from 'vue'
import AppIcon from './AppIcon.vue'
import CampusMap from './CampusMap.vue'
import { locationIdForLandmark, nearestLandmark } from '@/data/mapMeta'

const props = defineProps({
  open: { type: Boolean, default: false },
  initialPoint: { type: Object, default: null },
  initialLocationId: { type: String, default: '' },
  locations: { type: Array, default: () => [] },
})

const emit = defineEmits(['close', 'confirm'])

const mapRef = ref(null)
const draft = ref(null)
const landmark = ref(null)
const locationId = ref('')
const canConfirm = computed(() => Boolean(draft.value && locationId.value))

const matchedLocationName = computed(
  () => props.locations.find((location) => location.id === locationId.value)?.name || ''
)

const hint = computed(() => {
  if (!draft.value) return '点击地图，选择拾获位置'
  if (!landmark.value) return '位置已记录，请选择对应地点'
  const suggested = locationIdForLandmark(landmark.value.name)
  if (suggested && matchedLocationName.value) {
    return `已自动匹配「${matchedLocationName.value}」，可手动调整`
  }
  return '附近地标没有直接对应的地点，请在右侧手动选择'
})

function syncFromProps() {
  draft.value = props.initialPoint ? { ...props.initialPoint } : null
  landmark.value = draft.value ? nearestLandmark(draft.value.x, draft.value.y) : null
  locationId.value = props.initialLocationId || (landmark.value ? locationIdForLandmark(landmark.value.name) : '')
}

watch(
  () => props.open,
  (open) => {
    document.body.classList.toggle('is-locked', open)
    if (open) syncFromProps()
  },
  { immediate: true }
)

function onPick(point) {
  draft.value = point
  landmark.value = nearestLandmark(point.x, point.y)
  const suggested = locationIdForLandmark(landmark.value.name)
  if (suggested) locationId.value = suggested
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

function confirm() {
  if (!canConfirm.value) return
  emit('confirm', {
    point: { ...draft.value },
    landmark: landmark.value?.name || '地图选点',
    locationId: locationId.value,
  })
}

function close() {
  emit('close')
}

function onKeydown(event) {
  if (event.key === 'Escape' && props.open) close()
}

window.addEventListener('keydown', onKeydown)

onBeforeUnmount(() => {
  window.removeEventListener('keydown', onKeydown)
  document.body.classList.remove('is-locked')
})
</script>

<template>
  <Teleport to="body">
    <Transition name="map-picker-fade">
      <div v-if="open" class="map-picker-layer" @click.self="close">
        <section class="map-picker" role="dialog" aria-modal="true" aria-labelledby="map-picker-title">
          <header class="map-picker__head">
            <div>
              <p class="map-picker__eyebrow">CAMPUS MAP · 地图选点</p>
              <h2 id="map-picker-title">把拾获位置标在地图上</h2>
              <p class="map-picker__intro">点一下地图，自动匹配最近地标；确认后回填到发布表单。</p>
            </div>
            <button class="map-picker__close" type="button" aria-label="关闭地图选点" @click="close">
              <AppIcon name="close" :size="19" />
            </button>
          </header>

          <div class="map-picker__body">
            <div class="map-picker__canvas">
              <CampusMap
                ref="mapRef"
                :items="[]"
                :draft="draft"
                :add-mode="true"
                :full-overview="true"
                @pick="onPick"
              />

              <div class="map-picker__canvas-head">
                <span class="map-picker__canvas-dot" />
                浙江工商大学 · 下沙校区
              </div>

              <div class="map-picker__zoom" aria-label="地图缩放">
                <button type="button" aria-label="放大地图" @click="zoomIn">
                  <AppIcon name="zoomIn" :size="17" />
                </button>
                <button type="button" aria-label="缩小地图" @click="zoomOut">
                  <AppIcon name="zoomOut" :size="17" />
                </button>
                <button type="button" aria-label="回到全图" @click="resetMap">
                  <AppIcon name="reset" :size="16" />
                </button>
              </div>

              <div class="map-picker__hint" :class="{ 'is-picked': draft }">
                <span class="map-picker__hint-pulse" />
                {{ hint }}
              </div>
            </div>

            <aside class="map-picker__panel">
              <div class="map-picker__status" :class="{ 'is-empty': !draft }">
                <span class="map-picker__status-icon"><AppIcon name="pin" :size="19" /></span>
                <div>
                  <small>地图位置</small>
                  <strong>{{ landmark?.name || '还没有选点' }}</strong>
                  <p v-if="draft">坐标 {{ draft.x.toFixed(1) }}% · {{ draft.y.toFixed(1) }}%</p>
                  <p v-else>在左侧地图上点一下</p>
                </div>
              </div>

              <label class="map-picker__label" for="map-picker-location"> 回填到哪个地点 <em>*</em> </label>
              <el-select
                id="map-picker-location"
                v-model="locationId"
                class="map-picker__select"
                placeholder="请选择地点"
                :disabled="!draft"
              >
                <el-option
                  v-for="location in locations"
                  :key="location.id"
                  :label="location.name"
                  :value="location.id"
                />
              </el-select>
              <p class="map-picker__tip">
                {{ draft ? '会同时保存精确坐标，方便后续核对拾获位置。' : '先点地图，再选择它属于哪个校园地点。' }}
              </p>

              <div class="map-picker__legend">
                <span><i class="map-picker__legend-dot" /> 新位置</span>
                <span>底图 · 浙商大校园建设处</span>
              </div>
            </aside>
          </div>

          <footer class="map-picker__footer">
            <button class="map-picker__btn map-picker__btn--ghost" type="button" @click="close">取消</button>
            <button
              class="map-picker__btn map-picker__btn--primary"
              type="button"
              :disabled="!canConfirm"
              @click="confirm"
            >
              回填到发布表单
              <AppIcon name="arrow" :size="16" />
            </button>
          </footer>
        </section>
      </div>
    </Transition>
  </Teleport>
</template>

<style scoped>
.map-picker-layer {
  position: fixed;
  inset: 0;
  z-index: 1200;
  display: grid;
  place-items: center;
  padding: 24px;
  background: rgba(11, 30, 26, 0.52);
  backdrop-filter: blur(9px);
}

.map-picker {
  --card: #fffdf7;
  --ink: #183f36;
  --muted: #768078;
  --green-dark: #173f36;
  --amber: #d99a3d;
  display: flex;
  flex-direction: column;
  width: min(1040px, 100%);
  max-height: min(92vh, 780px);
  overflow: hidden;
  border: 1px solid rgba(24, 63, 54, 0.14);
  border-radius: 26px;
  background: var(--surface);
  box-shadow: 0 40px 90px rgba(11, 32, 26, 0.3);
}

.map-picker__head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 18px;
  padding: 24px 28px 19px;
  border-bottom: 1px solid var(--line);
  background:
    radial-gradient(520px 160px at 100% 0%, rgba(217, 154, 61, 0.12), transparent 70%),
    linear-gradient(180deg, #fffdf8, #fff);
}

.map-picker__eyebrow {
  margin: 0 0 5px;
  color: var(--brand-600);
  font-size: 10px;
  font-weight: 800;
  letter-spacing: 0.12em;
}

.map-picker__head h2 {
  margin: 0;
  color: var(--ink-900);
  font-family: var(--font-serif);
  font-size: clamp(24px, 2.6vw, 32px);
  letter-spacing: -0.03em;
  line-height: 1.15;
}

.map-picker__intro {
  margin: 8px 0 0;
  color: var(--ink-500);
  font-size: 12px;
  line-height: 1.7;
}

.map-picker__close {
  flex: none;
  display: grid;
  place-items: center;
  width: 34px;
  height: 34px;
  border: 1px solid var(--line);
  border-radius: 50%;
  background: rgba(255, 253, 247, 0.8);
  color: var(--ink-500);
  cursor: pointer;
  transition: 160ms ease;
}

.map-picker__close:hover {
  border-color: var(--brand-200);
  color: var(--brand-700);
}

.map-picker__body {
  display: grid;
  grid-template-columns: minmax(0, 1.55fr) minmax(280px, 0.8fr);
  min-height: 0;
  flex: 1;
}

.map-picker__canvas {
  position: relative;
  min-height: 430px;
  overflow: hidden;
  background: #efeddf;
}

.map-picker__canvas-head {
  position: absolute;
  top: 14px;
  left: 14px;
  z-index: 900;
  display: inline-flex;
  align-items: center;
  gap: 7px;
  padding: 7px 10px;
  border: 1px solid rgba(24, 63, 54, 0.12);
  border-radius: 999px;
  background: rgba(255, 253, 247, 0.88);
  color: var(--ink-700);
  font-size: 10px;
  font-weight: 700;
  letter-spacing: 0.02em;
  backdrop-filter: blur(10px);
  pointer-events: none;
}

.map-picker__canvas-dot {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: var(--brand-500);
  box-shadow: 0 0 0 4px rgba(42, 132, 108, 0.12);
}

.map-picker__zoom {
  position: absolute;
  top: 14px;
  right: 14px;
  z-index: 900;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  border: 1px solid rgba(24, 63, 54, 0.12);
  border-radius: 12px;
  background: rgba(255, 253, 247, 0.9);
  backdrop-filter: blur(10px);
  box-shadow: 0 8px 20px rgba(19, 49, 39, 0.1);
}

.map-picker__zoom button {
  display: grid;
  place-items: center;
  width: 34px;
  height: 33px;
  color: var(--ink-600);
  cursor: pointer;
  transition: 150ms ease;
}

.map-picker__zoom button + button {
  border-top: 1px solid rgba(24, 63, 54, 0.1);
}

.map-picker__zoom button:hover {
  background: var(--brand-50);
  color: var(--brand-700);
}

.map-picker__hint {
  position: absolute;
  left: 50%;
  bottom: 16px;
  z-index: 900;
  display: inline-flex;
  align-items: center;
  gap: 7px;
  max-width: calc(100% - 32px);
  padding: 8px 12px;
  transform: translateX(-50%);
  border: 1px solid rgba(24, 63, 54, 0.12);
  border-radius: 999px;
  background: rgba(24, 63, 54, 0.9);
  color: #fffdf7;
  box-shadow: 0 10px 24px rgba(19, 49, 39, 0.2);
  font-size: 11px;
  line-height: 1.4;
  white-space: nowrap;
  pointer-events: none;
}

.map-picker__hint.is-picked {
  background: rgba(169, 104, 24, 0.94);
}

.map-picker__hint-pulse {
  width: 6px;
  height: 6px;
  flex: none;
  border-radius: 50%;
  background: #f8d79d;
  box-shadow: 0 0 0 4px rgba(248, 215, 157, 0.18);
}

.map-picker__panel {
  display: flex;
  flex-direction: column;
  gap: 12px;
  padding: 24px 22px;
  border-left: 1px solid var(--line);
  background: linear-gradient(180deg, #fffdf8 0%, #f7faf8 100%);
}

.map-picker__status {
  display: flex;
  align-items: flex-start;
  gap: 11px;
  padding: 14px;
  border: 1px solid var(--brand-100);
  border-radius: 16px;
  background: var(--brand-50);
}

.map-picker__status.is-empty {
  border-color: var(--line);
  background: var(--surface-sunken);
}

.map-picker__status-icon {
  flex: none;
  display: grid;
  place-items: center;
  width: 34px;
  height: 34px;
  border-radius: 50%;
  background: var(--brand-600);
  color: #fff;
}

.map-picker__status.is-empty .map-picker__status-icon {
  background: var(--ink-300);
}

.map-picker__status small {
  display: block;
  margin-bottom: 3px;
  color: var(--ink-500);
  font-size: 10px;
  font-weight: 700;
  letter-spacing: 0.04em;
}

.map-picker__status strong {
  display: block;
  color: var(--ink-800);
  font-size: 16px;
  line-height: 1.35;
}

.map-picker__status p {
  margin: 5px 0 0;
  color: var(--ink-500);
  font-size: 10px;
  line-height: 1.5;
}

.map-picker__label {
  margin-top: 4px;
  color: var(--ink-700);
  font-size: 12px;
  font-weight: 700;
}

.map-picker__label em {
  color: #b65c3a;
  font-style: normal;
}

.map-picker__select {
  width: 100%;
}

.map-picker__tip {
  margin: 0;
  color: var(--ink-400);
  font-size: 11px;
  line-height: 1.7;
}

.map-picker__legend {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  gap: 8px;
  margin-top: auto;
  padding-top: 14px;
  border-top: 1px dashed var(--line);
  color: var(--ink-400);
  font-size: 9px;
  line-height: 1.6;
}

.map-picker__legend span {
  display: inline-flex;
  align-items: center;
  gap: 5px;
}

.map-picker__legend-dot {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: var(--amber);
  box-shadow: 0 0 0 3px rgba(217, 154, 61, 0.18);
}

.map-picker__footer {
  display: flex;
  justify-content: flex-end;
  gap: 9px;
  padding: 15px 24px;
  border-top: 1px solid var(--line);
  background: #fffdf8;
}

.map-picker__btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 7px;
  min-height: 40px;
  padding: 0 19px;
  border-radius: 999px;
  font-size: 12px;
  font-weight: 700;
  cursor: pointer;
  transition:
    transform 160ms ease,
    box-shadow 160ms ease,
    opacity 160ms ease;
}

.map-picker__btn:hover:not(:disabled) {
  transform: translateY(-1px);
}

.map-picker__btn:disabled {
  cursor: not-allowed;
  opacity: 0.45;
  transform: none;
}

.map-picker__btn--ghost {
  border: 1px solid var(--line-strong);
  background: var(--surface);
  color: var(--ink-600);
}

.map-picker__btn--primary {
  border: 1px solid var(--brand-700);
  background: var(--brand-700);
  color: #fff;
  box-shadow: 0 10px 22px rgba(15, 86, 70, 0.22);
}

.map-picker-fade-enter-active,
.map-picker-fade-leave-active {
  transition: opacity 180ms ease;
}

.map-picker-fade-enter-active .map-picker,
.map-picker-fade-leave-active .map-picker {
  transition: transform 180ms ease;
}

.map-picker-fade-enter-from,
.map-picker-fade-leave-to {
  opacity: 0;
}

.map-picker-fade-enter-from .map-picker,
.map-picker-fade-leave-to .map-picker {
  transform: translateY(10px) scale(0.985);
}

@media (max-width: 760px) {
  .map-picker-layer {
    padding: 10px;
  }

  .map-picker {
    max-height: 94vh;
    border-radius: 20px;
  }

  .map-picker__head {
    padding: 18px 18px 14px;
  }

  .map-picker__head h2 {
    font-size: 23px;
  }

  .map-picker__intro {
    font-size: 11px;
  }

  .map-picker__body {
    grid-template-columns: 1fr;
    overflow-y: auto;
  }

  .map-picker__canvas {
    min-height: 300px;
    height: 300px;
  }

  .map-picker__panel {
    border-top: 1px solid var(--line);
    border-left: 0;
    padding: 18px;
  }

  .map-picker__footer {
    padding: 12px 18px;
  }
}
</style>
