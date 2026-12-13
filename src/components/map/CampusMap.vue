<script setup>
import { onBeforeUnmount, onMounted, ref, watch, nextTick } from 'vue'
import L from 'leaflet'
import { CATEGORY_MAP } from '@/data/mapMeta'
import { clamp, escapeHtml } from '@/utils/mapFormat'

const props = defineProps({
  items: { type: Array, default: () => [] },
  selectedId: { type: String, default: '' },
  draft: { type: Object, default: null },
  addMode: { type: Boolean, default: false },
  fullOverview: { type: Boolean, default: false },
})

const emit = defineEmits(['select', 'pick', 'ready'])

const MAP_W = 2018
const MAP_H = 1000
const mapEl = ref(null)
const mapUrl = `${import.meta.env.BASE_URL}map/campus-map.webp`

let map = null
let bounds = null
let markerLayer = null
let draftLayer = null
let resizeObserver = null
let resizeTimer = null

const toLatLng = (point) => [MAP_H * (1 - point.y / 100), MAP_W * (point.x / 100)]

function pinHtml(item) {
  const category = CATEGORY_MAP[item.category] || CATEGORY_MAP.other
  const active = item.id === props.selectedId
  const claimed = item.status === 'claimed'
  const label = `${escapeHtml(item.title)}，${escapeHtml(item.locationName)}`
  return `
    <button type="button" class="campus-pin${active ? ' is-active' : ''}${claimed ? ' is-claimed' : ''}"
      style="--pin:${category.color};--pin-soft:${category.soft}" aria-label="${label}">
      <span class="campus-pin__head"><span class="campus-pin__label">${category.short}</span></span>
      <span class="campus-pin__shadow"></span>
    </button>
  `
}

function renderMarkers() {
  if (!markerLayer) return
  markerLayer.clearLayers()

  props.items.forEach((item) => {
    const active = item.id === props.selectedId
    const icon = L.divIcon({
      className: 'campus-pin-shell',
      html: pinHtml(item),
      iconSize: [44, 52],
      iconAnchor: [22, 48],
    })

    const marker = L.marker(toLatLng(item), {
      icon,
      riseOnHover: true,
      keyboard: false,
    })
    marker.bindTooltip(`<strong>${escapeHtml(item.title)}</strong><span>${escapeHtml(item.locationName)}</span>`, {
      direction: 'top',
      offset: [0, -38],
      opacity: 1,
      className: 'campus-pin-tip',
    })
    marker.setZIndexOffset(active ? 1200 : 0)
    marker.on('click', (event) => {
      L.DomEvent.stopPropagation(event)
      emit('select', item)
    })
    marker.addTo(markerLayer)
  })
}

function renderDraft() {
  if (!map) return
  if (!draftLayer) draftLayer = L.layerGroup().addTo(map)
  draftLayer.clearLayers()
  if (!props.draft) return

  const icon = L.divIcon({
    className: 'draft-pin-shell',
    html: `
      <div class="draft-pin">
        <span class="draft-pin__halo"></span>
        <span class="draft-pin__dot"></span>
        <span class="draft-pin__tag">新位置</span>
      </div>
    `,
    iconSize: [100, 54],
    iconAnchor: [50, 30],
  })

  L.marker(toLatLng(props.draft), { icon, interactive: false, zIndexOffset: 2000 }).addTo(draftLayer)
}

function focusItem(item, zoom = 0.35) {
  if (!map || !item) return
  const targetZoom = Math.max(map.getZoom(), zoom)
  map.flyTo(toLatLng(item), Math.min(targetZoom, 1.2), {
    duration: 0.65,
    easeLinearity: 0.25,
  })
}

function zoomIn() {
  map?.zoomIn(0.5)
}

function zoomOut() {
  map?.zoomOut(0.5)
}

function reset() {
  if (!map || !bounds) return
  map.fitBounds(bounds, { padding: [12, 12], animate: true, duration: 0.5 })
}

function fitOverview() {
  if (!map || !bounds) return
  // 地图是 2:1 的横向长图。普通地图页先按容器完整适配，再按屏幕宽度推近一档：
  // 桌面保留图上的校名题头，手机则聚焦教学区与图书馆，避免校名被裁成半截。
  // 选点弹窗需要看到全图，传入 fullOverview 后只做完整适配。
  if (props.fullOverview) {
    map.fitBounds(bounds, { padding: [10, 10], animate: false })
    return
  }
  map.fitBounds(bounds, { padding: [8, 8], animate: false })
  const compact = (mapEl.value?.clientWidth || 1000) < 640
  const extraZoom = compact ? 1.2 : 0.75
  const center = compact ? L.latLng(MAP_H * (1 - 0.65), MAP_W * 0.52) : bounds.getCenter()
  map.setView(center, map.getZoom() + extraZoom, { animate: false })
}

defineExpose({ focusItem, zoomIn, zoomOut, reset })

onMounted(async () => {
  await nextTick()
  if (!mapEl.value) return

  map = L.map(mapEl.value, {
    crs: L.CRS.Simple,
    zoomControl: false,
    attributionControl: false,
    minZoom: -2,
    maxZoom: 1.5,
    zoomSnap: 0.25,
    zoomDelta: 0.5,
    wheelPxPerZoomLevel: 90,
    maxBoundsViscosity: 0.65,
    preferCanvas: true,
  })

  bounds = L.latLngBounds([
    [0, 0],
    [MAP_H, MAP_W],
  ])

  L.imageOverlay(mapUrl, bounds, {
    className: 'campus-map-image',
    alt: '浙江工商大学下沙校区示意图',
  }).addTo(map)

  map.setMaxBounds(bounds.pad(0.18))
  fitOverview()

  map.on('click', (event) => {
    if (!props.addMode) return
    const x = clamp((event.latlng.lng / MAP_W) * 100, 1.2, 98.8)
    const y = clamp((1 - event.latlng.lat / MAP_H) * 100, 1.2, 98.8)
    emit('pick', { x: Number(x.toFixed(2)), y: Number(y.toFixed(2)) })
  })

  markerLayer = L.layerGroup().addTo(map)
  renderMarkers()
  renderDraft()

  resizeObserver = new ResizeObserver(() => {
    if (!map) return
    map.invalidateSize({ animate: false })
    window.clearTimeout(resizeTimer)
    // 首次布局和窗口变化后都重新适配，避免地图图层按旧的容器宽度定位
    resizeTimer = window.setTimeout(() => fitOverview(), 120)
  })
  resizeObserver.observe(mapEl.value)

  emit('ready')
})

watch(
  () => props.items,
  () => renderMarkers(),
  { deep: true }
)

watch(
  () => props.selectedId,
  () => renderMarkers()
)

watch(
  () => props.draft,
  () => renderDraft(),
  { deep: true }
)

onBeforeUnmount(() => {
  resizeObserver?.disconnect()
  window.clearTimeout(resizeTimer)
  map?.remove()
  map = null
})
</script>

<template>
  <div class="campus-map" :class="{ 'is-picking': addMode }">
    <div ref="mapEl" class="campus-map__canvas" />
    <div class="campus-map__wash" aria-hidden="true" />
  </div>
</template>

<style>
.campus-map {
  position: absolute;
  inset: 0;
  overflow: hidden;
  background-color: #efeddf;
  background-image: radial-gradient(rgba(24, 63, 54, 0.045) 1px, transparent 1px);
  background-size: 18px 18px;
}

.campus-map__canvas {
  position: absolute;
  inset: 0;
  z-index: 1;
}

.campus-map__wash {
  position: absolute;
  inset: 0;
  z-index: 400;
  pointer-events: none;
  background:
    radial-gradient(90% 80% at 50% 48%, transparent 58%, rgba(23, 63, 54, 0.09) 100%),
    linear-gradient(180deg, rgba(255, 250, 238, 0.08), transparent 35%, rgba(23, 63, 54, 0.04));
  mix-blend-mode: multiply;
}

.campus-map .leaflet-container {
  background-color: #efeddf;
  background-image: radial-gradient(rgba(24, 63, 54, 0.045) 1px, transparent 1px);
  background-size: 18px 18px;
  font-family: var(--font-sans);
  cursor: grab;
}

.campus-map .leaflet-container:active {
  cursor: grabbing;
}

.campus-map.is-picking .leaflet-container,
.campus-map.is-picking .leaflet-container:active {
  cursor: crosshair;
}

.campus-map .leaflet-image-layer {
  max-width: none;
  filter: saturate(0.93) contrast(0.99) sepia(0.03);
}

.campus-map .leaflet-control-container {
  display: none;
}

.campus-map .leaflet-marker-icon {
  background: transparent;
  border: 0;
}

.campus-pin-shell {
  background: transparent;
  border: 0;
}

.campus-pin {
  position: relative;
  display: block;
  width: 44px;
  height: 52px;
  padding: 0;
  border: 0;
  background: transparent;
  color: #fff;
  cursor: pointer;
  transform-origin: 50% 92%;
  transition:
    transform 180ms ease,
    filter 180ms ease;
}

.campus-pin__head {
  position: absolute;
  top: 1px;
  left: 50%;
  display: grid;
  place-items: center;
  width: 34px;
  height: 34px;
  border: 3px solid #fffdf7;
  border-radius: 50% 50% 50% 0;
  background: var(--pin);
  box-shadow:
    0 8px 18px rgba(24, 63, 54, 0.26),
    inset 0 0 0 1px rgba(0, 0, 0, 0.05);
  transform: translateX(-50%) rotate(-45deg);
}

.campus-pin__label {
  display: block;
  transform: rotate(45deg);
  color: #fff;
  font-size: 11px;
  font-weight: 800;
  line-height: 1;
}

.campus-pin__shadow {
  position: absolute;
  bottom: 2px;
  left: 50%;
  width: 16px;
  height: 7px;
  border-radius: 50%;
  background: rgba(24, 63, 54, 0.2);
  filter: blur(1px);
  transform: translateX(-50%);
}

.campus-pin:hover,
.campus-pin.is-active {
  transform: translateY(-3px) scale(1.08);
  filter: drop-shadow(0 10px 12px rgba(24, 63, 54, 0.2));
}

.campus-pin.is-active .campus-pin__head {
  border-color: var(--amber);
  box-shadow:
    0 0 0 5px rgba(217, 154, 61, 0.22),
    0 10px 22px rgba(24, 63, 54, 0.28);
}

.campus-pin.is-active::after {
  content: '';
  position: absolute;
  top: -4px;
  left: 50%;
  width: 46px;
  height: 46px;
  border: 1px solid rgba(217, 154, 61, 0.75);
  border-radius: 50%;
  transform: translateX(-50%);
  animation: pin-ring 1.8s ease-out infinite;
}

.campus-pin.is-claimed {
  filter: grayscale(0.72) opacity(0.72);
}

.campus-pin.is-claimed:hover,
.campus-pin.is-claimed.is-active {
  filter: grayscale(0.2) opacity(0.92);
}

.campus-pin-tip {
  max-width: 220px;
  padding: 8px 10px;
  border: 1px solid rgba(24, 63, 54, 0.14);
  border-radius: 11px;
  background: var(--card);
  box-shadow: 0 10px 24px rgba(24, 63, 54, 0.16);
  color: var(--ink);
  font-family: var(--font-sans);
  line-height: 1.4;
}

.campus-pin-tip::before {
  border-top-color: var(--card);
}

.campus-pin-tip strong {
  display: block;
  overflow: hidden;
  font-size: 11px;
  font-weight: 700;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.campus-pin-tip span {
  display: block;
  margin-top: 2px;
  color: var(--muted);
  font-size: 9px;
}

.draft-pin-shell {
  background: transparent;
  border: 0;
}

.draft-pin {
  position: relative;
  width: 100px;
  height: 54px;
  pointer-events: none;
}

.draft-pin__halo {
  position: absolute;
  top: 16px;
  left: 50%;
  width: 38px;
  height: 38px;
  border: 2px solid rgba(217, 154, 61, 0.85);
  border-radius: 50%;
  background: rgba(217, 154, 61, 0.12);
  transform: translateX(-50%);
  animation: draft-pulse 1.6s ease-out infinite;
}

.draft-pin__dot {
  position: absolute;
  top: 28px;
  left: 50%;
  width: 14px;
  height: 14px;
  border: 3px solid #fffdf7;
  border-radius: 50%;
  background: var(--amber);
  box-shadow: 0 4px 12px rgba(24, 63, 54, 0.32);
  transform: translateX(-50%);
}

.draft-pin__tag {
  position: absolute;
  top: 0;
  left: 50%;
  padding: 4px 8px;
  border-radius: 999px;
  background: var(--green-dark);
  color: #fffdf7;
  font-size: 10px;
  font-style: normal;
  font-weight: 700;
  letter-spacing: 0.04em;
  white-space: nowrap;
  transform: translateX(-50%);
}

@keyframes pin-ring {
  0% {
    opacity: 0.8;
    transform: translateX(-50%) scale(0.72);
  }
  80%,
  100% {
    opacity: 0;
    transform: translateX(-50%) scale(1.45);
  }
}

@keyframes draft-pulse {
  0% {
    opacity: 0.9;
    transform: translateX(-50%) scale(0.7);
  }
  75%,
  100% {
    opacity: 0;
    transform: translateX(-50%) scale(1.8);
  }
}

@media (max-width: 640px) {
  .campus-pin__head {
    width: 32px;
    height: 32px;
  }

  .campus-pin {
    width: 42px;
    height: 48px;
  }
}
</style>
