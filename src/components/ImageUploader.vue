<template>
  <div class="image-uploader">
    <div v-for="(img, idx) in modelValue" :key="idx" class="image-uploader__item">
      <img :src="img" :alt="`第 ${idx + 1} 张图片`" />
      <div class="image-uploader__mask">
        <button type="button" class="image-uploader__remove" aria-label="删除图片" @click="removeAt(idx)">
          <el-icon :size="14"><Delete /></el-icon>
        </button>
      </div>
    </div>

    <button
      v-if="modelValue.length < max"
      type="button"
      class="image-uploader__add"
      :disabled="busy"
      @click="pick"
    >
      <el-icon :size="20"><Plus /></el-icon>
      <span>{{ busy ? '处理中…' : '添加图片' }}</span>
    </button>

    <input
      ref="inputRef"
      type="file"
      accept="image/*"
      multiple
      class="image-uploader__input"
      @change="onChange"
    />

    <p class="image-uploader__hint">
      最多 {{ max }} 张，自动压缩至长边 {{ maxEdge }}px 内、体积 {{ maxSize }}KB 左右
    </p>
  </div>
</template>

<script setup>
import { ref } from 'vue'
import { ElMessage } from 'element-plus'

const props = defineProps({
  modelValue: { type: Array, default: () => [] },
  max: { type: Number, default: 2 },
  maxEdge: { type: Number, default: 1200 },
  maxSize: { type: Number, default: 180 },
})

const emit = defineEmits(['update:modelValue'])

const inputRef = ref(null)
const busy = ref(false)

function pick() {
  inputRef.value?.click()
}

function removeAt(idx) {
  const next = props.modelValue.slice()
  next.splice(idx, 1)
  emit('update:modelValue', next)
}

async function onChange(event) {
  const files = Array.from(event.target.files || [])
  event.target.value = ''
  if (!files.length) return

  const remain = props.max - props.modelValue.length
  if (files.length > remain) {
    ElMessage.warning(`最多还能上传 ${remain} 张图片`)
  }

  busy.value = true
  const next = props.modelValue.slice()
  try {
    for (const file of files.slice(0, remain)) {
      const dataUrl = await compress(file)
      next.push(dataUrl)
    }
    emit('update:modelValue', next.slice(0, props.max))
  } catch {
    ElMessage.error('图片处理失败，请换一张重试')
  } finally {
    busy.value = false
  }
}

function readFile(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(reader.result)
    reader.onerror = reject
    reader.readAsDataURL(file)
  })
}

function loadImage(src) {
  return new Promise((resolve, reject) => {
    const img = new Image()
    img.onload = () => resolve(img)
    img.onerror = reject
    img.src = src
  })
}

/** base64 字符串换算成实际字节数，避免拿字符长度当体积比较 */
function dataUrlBytes(dataUrl) {
  const base64 = String(dataUrl).split(',')[1] || ''
  const padding = base64.endsWith('==') ? 2 : base64.endsWith('=') ? 1 : 0
  return Math.floor((base64.length * 3) / 4) - padding
}

async function compress(file) {
  const src = await readFile(file)
  const img = await loadImage(src)

  const scale = Math.min(1, props.maxEdge / Math.max(img.naturalWidth, img.naturalHeight))
  const width = Math.max(1, Math.round(img.naturalWidth * scale))
  const height = Math.max(1, Math.round(img.naturalHeight * scale))

  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d')
  ctx.fillStyle = '#fff'
  ctx.fillRect(0, 0, width, height)
  ctx.drawImage(img, 0, 0, width, height)

  const targetBytes = props.maxSize * 1024
  let quality = 0.88
  let out = canvas.toDataURL('image/jpeg', quality)

  while (dataUrlBytes(out) > targetBytes && quality > 0.35) {
    quality -= 0.12
    out = canvas.toDataURL('image/jpeg', quality)
  }

  if (dataUrlBytes(out) > targetBytes * 1.4) {
    throw new Error('图片压缩后仍过大')
  }
  return out
}
</script>

<style scoped>
.image-uploader {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: var(--space-3);
}

.image-uploader__item,
.image-uploader__add {
  position: relative;
  aspect-ratio: 4 / 3;
  border-radius: var(--radius-md);
  overflow: hidden;
}

.image-uploader__item img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
}

.image-uploader__mask {
  position: absolute;
  inset: 0;
  display: grid;
  place-items: end start;
  padding: var(--space-2);
  background: linear-gradient(180deg, rgba(20, 32, 28, 0.06), rgba(20, 32, 28, 0.42));
  opacity: 0;
  transition: opacity var(--duration-fast) var(--ease-out);
}

.image-uploader__item:hover .image-uploader__mask {
  opacity: 1;
}

.image-uploader__remove {
  width: 30px;
  height: 30px;
  display: grid;
  place-items: center;
  border: 0;
  border-radius: 50%;
  background: rgba(255, 255, 255, 0.94);
  color: var(--danger-500);
  cursor: pointer;
}

.image-uploader__add {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: var(--space-2);
  border: 1px dashed var(--brand-300);
  background: var(--brand-50);
  color: var(--brand-600);
  font-size: var(--text-xs);
  cursor: pointer;
  transition: background var(--duration-fast) var(--ease-out), border-color var(--duration-fast) var(--ease-out);
}

.image-uploader__add:hover {
  background: var(--brand-100);
  border-color: var(--brand-500);
}

.image-uploader__add:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

.image-uploader__input {
  display: none;
}

.image-uploader__hint {
  grid-column: 1 / -1;
  margin: 2px 0 0;
  font-size: var(--text-xs);
  color: var(--ink-400);
}

@media (max-width: 520px) {
  .image-uploader {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}
</style>
