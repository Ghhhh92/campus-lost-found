<script setup>
import { nextTick, onBeforeUnmount, onMounted, reactive, ref, watch } from 'vue'
import AppIcon from './AppIcon.vue'
import { CATEGORIES } from '@/data/mapMeta'
import { toDateTimeLocal } from '@/utils/mapFormat'

const props = defineProps({
  open: { type: Boolean, default: false },
  draft: { type: Object, default: null },
})

const emit = defineEmits(['close', 'submit', 'repick'])

const form = reactive({
  title: '',
  category: 'electronics',
  locationName: '',
  spot: '',
  note: '',
  finder: '',
  foundAt: toDateTimeLocal(),
})

const error = ref('')
const titleInput = ref(null)

watch(
  () => props.open,
  (open) => {
    if (!open) return
    error.value = ''
    form.title = ''
    form.category = 'electronics'
    form.locationName = props.draft?.landmark || '校园内'
    form.spot = ''
    form.note = ''
    form.finder = ''
    form.foundAt = toDateTimeLocal()
    nextTick(() => titleInput.value?.focus())
  }
)

function submit() {
  const title = form.title.trim()
  const locationName = form.locationName.trim()
  if (!title) {
    error.value = '先写一下捡到的是什么'
    titleInput.value?.focus()
    return
  }
  if (!locationName) {
    error.value = '请补充拾到地点'
    return
  }

  error.value = ''
  emit('submit', {
    title,
    category: form.category,
    locationName,
    spot: form.spot.trim(),
    note: form.note.trim(),
    finder: form.finder.trim() || '匿名拾得者',
    foundAt: form.foundAt ? new Date(form.foundAt).toISOString() : new Date().toISOString(),
  })
}

function onKeydown(event) {
  if (props.open && event.key === 'Escape') emit('close')
}

onMounted(() => window.addEventListener('keydown', onKeydown))
onBeforeUnmount(() => window.removeEventListener('keydown', onKeydown))
</script>

<template>
  <Teleport to="body">
    <Transition name="sheet">
      <div v-if="open" class="sheet-layer" @click.self="emit('close')">
        <aside class="report-sheet" role="dialog" aria-modal="true" aria-labelledby="report-title">
          <header class="report-sheet__head">
            <div>
              <p class="eyebrow">NEW FIND · 新拾物</p>
              <h2 id="report-title">标注一件拾物</h2>
              <p>位置已经记在地图上，补齐物品信息就能发布。</p>
            </div>
            <button class="icon-btn" type="button" aria-label="关闭" @click="emit('close')">
              <AppIcon name="close" :size="20" />
            </button>
          </header>

          <div v-if="draft" class="report-location">
            <span class="report-location__pin">
              <AppIcon name="pin" :size="18" />
            </span>
            <div>
              <strong>{{ draft.landmark || '地图选点' }}</strong>
              <small>位置已记录，可继续微调</small>
            </div>
            <button class="text-btn" type="button" @click="emit('repick')">
              重新选点
              <AppIcon name="locate" :size="15" />
            </button>
          </div>

          <form class="report-form" @submit.prevent="submit">
            <label class="field">
              <span>物品名称 <em>*</em></span>
              <input
                ref="titleInput"
                v-model="form.title"
                type="text"
                maxlength="30"
                placeholder="例如：黑色无线耳机（充电盒有贴纸）"
              />
            </label>

            <fieldset class="field category-field">
              <legend>物品分类</legend>
              <div class="category-picker">
                <button
                  v-for="category in CATEGORIES"
                  :key="category.id"
                  type="button"
                  class="category-option"
                  :class="{ 'is-active': form.category === category.id }"
                  :style="{ '--cat': category.color, '--cat-soft': category.soft }"
                  @click="form.category = category.id"
                >
                  <span>{{ category.short }}</span>
                  {{ category.name }}
                </button>
              </div>
            </fieldset>

            <div class="form-row">
              <label class="field">
                <span>拾到地点 <em>*</em></span>
                <input v-model="form.locationName" type="text" maxlength="30" placeholder="例如：图书馆一楼大厅" />
              </label>
              <label class="field">
                <span>拾到时间</span>
                <input v-model="form.foundAt" type="datetime-local" />
              </label>
            </div>

            <label class="field">
              <span>更具体的位置</span>
              <input v-model="form.spot" type="text" maxlength="40" placeholder="例如：自助借还机旁边 / 三楼靠窗座位" />
            </label>

            <label class="field">
              <span>补充描述</span>
              <textarea
                v-model="form.note"
                rows="3"
                maxlength="180"
                placeholder="颜色、材质、挂件、贴纸等只有失主能说清的细节"
              />
              <small class="field__count">{{ form.note.length }} / 180</small>
            </label>

            <label class="field">
              <span>拾得人</span>
              <input v-model="form.finder" type="text" maxlength="16" placeholder="怎么称呼你？不填则显示匿名" />
            </label>

            <p v-if="error" class="form-error">{{ error }}</p>
            <p class="form-privacy">请勿填写完整学号、身份证号、手机号等敏感信息。</p>

            <div class="form-actions">
              <button class="btn btn--ghost" type="button" @click="emit('close')">取消</button>
              <button class="btn btn--primary" type="submit">
                提交并上图
                <AppIcon name="arrow" :size="18" />
              </button>
            </div>
          </form>
        </aside>
      </div>
    </Transition>
  </Teleport>
</template>

<style scoped>
.sheet-layer {
  position: fixed;
  inset: 0;
  z-index: 1000;
  display: flex;
  justify-content: flex-end;
  padding: 18px;
  background: rgba(15, 35, 29, 0.32);
  backdrop-filter: blur(7px);
}

.report-sheet {
  width: 100%;
  max-width: 520px;
  min-width: 0;
  max-height: calc(100vh - 36px);
  overflow-y: auto;
  padding: 28px 30px 24px;
  border: 1px solid rgba(24, 63, 54, 0.12);
  border-radius: 26px;
  background: radial-gradient(500px 240px at 100% 0%, rgba(217, 154, 61, 0.08), transparent 70%), var(--card);
  box-shadow: var(--shadow-lg);
}

.report-sheet__head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 18px;
  margin-bottom: 20px;
}

.report-sheet__head h2 {
  margin: 6px 0 6px;
  font-family: var(--font-serif);
  font-size: 30px;
  font-weight: 700;
  letter-spacing: -0.02em;
  line-height: 1.12;
}

.report-sheet__head p {
  max-width: 350px;
  margin: 0;
  color: var(--muted);
  font-size: 12px;
  line-height: 1.7;
}

.icon-btn {
  display: grid;
  place-items: center;
  width: 34px;
  height: 34px;
  border: 1px solid var(--line);
  border-radius: 50%;
  background: rgba(255, 253, 247, 0.8);
  color: var(--ink-soft);
  transition: 160ms ease;
}

.icon-btn:hover {
  border-color: var(--line-strong);
  background: var(--paper);
  transform: rotate(6deg);
}

.report-location {
  display: flex;
  align-items: center;
  gap: 11px;
  margin-bottom: 20px;
  padding: 12px 14px;
  border: 1px solid rgba(217, 154, 61, 0.28);
  border-radius: 15px;
  background: linear-gradient(135deg, rgba(248, 233, 204, 0.72), rgba(255, 253, 247, 0.8));
}

.report-location__pin {
  display: grid;
  place-items: center;
  flex: none;
  width: 34px;
  height: 34px;
  border-radius: 11px;
  background: var(--amber);
  color: #fffdf7;
  box-shadow: 0 6px 12px rgba(169, 104, 24, 0.18);
}

.report-location div {
  min-width: 0;
}

.report-location strong {
  display: block;
  overflow: hidden;
  color: var(--ink);
  font-size: 13px;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.report-location small {
  display: block;
  margin-top: 2px;
  color: var(--muted);
  font-size: 10px;
}

.text-btn {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  margin-left: auto;
  padding: 0;
  background: transparent;
  color: var(--green);
  font-size: 11px;
  font-weight: 700;
  white-space: nowrap;
}

.text-btn:hover {
  color: var(--amber-dark);
}

.report-form {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.field {
  position: relative;
  display: flex;
  flex-direction: column;
  gap: 7px;
  margin: 0;
  padding: 0;
  border: 0;
}

.field > span,
.field legend {
  padding: 0;
  color: var(--ink-soft);
  font-size: 12px;
  font-weight: 700;
}

.field em {
  color: var(--red);
  font-style: normal;
}

.field input,
.field textarea {
  width: 100%;
  border: 1px solid var(--line);
  border-radius: 11px;
  outline: none;
  background: rgba(251, 247, 236, 0.6);
  color: var(--ink);
  font-size: 13px;
  transition: 160ms ease;
}

.field input {
  height: 42px;
  padding: 0 12px;
}

.field textarea {
  min-height: 86px;
  padding: 11px 12px;
  line-height: 1.6;
  resize: vertical;
}

.field input::placeholder,
.field textarea::placeholder {
  color: #9aa199;
}

.field input:focus,
.field textarea:focus {
  border-color: rgba(37, 95, 76, 0.55);
  background: #fffdf7;
  box-shadow: 0 0 0 3px rgba(37, 95, 76, 0.08);
}

.field__count {
  position: absolute;
  right: 10px;
  bottom: 8px;
  color: #a3a79f;
  font-size: 9px;
}

.form-row {
  display: grid;
  grid-template-columns: 1.2fr 0.8fr;
  gap: 12px;
}

.category-field {
  gap: 9px;
}

.category-picker {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 7px;
}

.category-option {
  display: flex;
  align-items: center;
  gap: 5px;
  min-height: 35px;
  padding: 6px 7px;
  border: 1px solid var(--line);
  border-radius: 9px;
  background: rgba(251, 247, 236, 0.45);
  color: var(--ink-soft);
  font-size: 11px;
  font-weight: 600;
  white-space: nowrap;
  transition: 150ms ease;
}

.category-option span {
  display: grid;
  place-items: center;
  width: 18px;
  height: 18px;
  border-radius: 6px;
  background: var(--cat-soft);
  color: var(--cat);
  font-size: 10px;
  font-weight: 800;
}

.category-option:hover,
.category-option.is-active {
  border-color: var(--cat);
  background: var(--cat-soft);
  color: var(--cat);
  transform: translateY(-1px);
}

.form-error {
  margin: -4px 0 0;
  padding: 8px 10px;
  border-radius: 8px;
  background: #f9e7e1;
  color: #9d4329;
  font-size: 11px;
}

.form-privacy {
  margin: -4px 0 0;
  color: #969c94;
  font-size: 10px;
  line-height: 1.6;
}

.form-actions {
  display: flex;
  justify-content: flex-end;
  gap: 9px;
  margin-top: 2px;
  padding-top: 16px;
  border-top: 1px solid var(--line);
}

.btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 7px;
  min-height: 40px;
  padding: 0 17px;
  border-radius: 999px;
  font-size: 12px;
  font-weight: 700;
  transition: 170ms ease;
}

.btn--ghost {
  border: 1px solid var(--line);
  background: transparent;
  color: var(--ink-soft);
}

.btn--ghost:hover {
  border-color: var(--line-strong);
  background: var(--paper);
}

.btn--primary {
  background: var(--green-dark);
  color: #fffdf7;
  box-shadow: 0 10px 20px rgba(24, 63, 54, 0.18);
}

.btn--primary:hover {
  background: var(--green);
  transform: translateY(-1px);
}

.sheet-enter-active,
.sheet-leave-active {
  transition: opacity 240ms ease;
}

.sheet-enter-active .report-sheet,
.sheet-leave-active .report-sheet {
  transition: transform 300ms cubic-bezier(0.22, 1, 0.36, 1);
}

.sheet-enter-from,
.sheet-leave-to {
  opacity: 0;
}

.sheet-enter-from .report-sheet,
.sheet-leave-to .report-sheet {
  transform: translateX(32px);
}

@media (max-width: 640px) {
  .sheet-layer {
    align-items: flex-end;
    padding: 0;
  }

  .report-sheet {
    width: 100%;
    max-height: 92vh;
    padding: 23px 20px 18px;
    border-radius: 24px 24px 0 0;
  }

  .report-sheet__head h2 {
    font-size: 26px;
  }

  .report-sheet__head p {
    max-width: 280px;
  }

  .form-row {
    grid-template-columns: 1fr;
  }

  .category-picker {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}
</style>
