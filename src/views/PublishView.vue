<template>
  <div class="publish container">
    <header class="publish__head">
      <p class="publish__kicker">浙商大 · 拾金不昧，让失物早点回家</p>
      <h1>发布招领信息</h1>
      <p class="publish__sub">
        浙江工商大学下沙校区。请如实填写拾获信息。公开特征用于失主辨认，核验特征仅值班人员可见。
      </p>
    </header>

    <nav class="publish__steps" aria-label="发布步骤">
      <button
        v-for="(s, i) in steps"
        :key="s.title"
        type="button"
        class="publish__step-tab"
        :class="{ 'is-active': step === i, 'is-done': step > i }"
        @click="goStep(i)"
      >
        <span class="publish__step-no numeric">{{ step > i ? '✓' : `0${i + 1}` }}</span>
        <span class="publish__step-text">
          <strong>{{ s.title }}</strong>
          <small>{{ s.desc }}</small>
        </span>
      </button>
    </nav>

    <div class="publish__body">
      <el-form
        ref="formRef"
        class="publish__form card"
        :model="form"
        :rules="rules"
        label-position="top"
        @submit.prevent
      >
        <div v-show="step === 0" class="publish__step">
          <el-form-item label="物品名称" prop="title">
            <el-input
              v-model="form.title"
              maxlength="30"
              show-word-limit
              placeholder="例如：黑色无线耳机（带灰色充电盒）"
            />
          </el-form-item>

          <div class="publish__grid">
            <el-form-item label="物品分类" prop="category">
              <el-select v-model="form.category" placeholder="选择分类" class="publish__full">
                <el-option v-for="c in meta.categories" :key="c.id" :label="c.name" :value="c.id" />
              </el-select>
            </el-form-item>

            <el-form-item label="物品颜色">
              <el-input v-model="form.color" maxlength="12" placeholder="例如：黑色（可不填）" />
            </el-form-item>
          </div>

          <div class="publish__grid">
            <el-form-item label="拾获地点" prop="locationId">
              <div class="publish-location">
                <el-select v-model="form.locationId" placeholder="选择地点" class="publish__full">
                  <el-option v-for="l in meta.locations" :key="l.id" :label="l.name" :value="l.id" />
                </el-select>
                <button class="publish-location__map" type="button" @click="openMapPicker">
                  <el-icon><Location /></el-icon>
                  地图选点
                </button>
              </div>
              <p v-if="form.mapPoint" class="publish-location__picked">
                <el-icon><LocationFilled /></el-icon>
                <span>地图位置：{{ form.mapLandmark }}</span>
                <button type="button" @click="openMapPicker">重新选点</button>
              </p>
            </el-form-item>

            <el-form-item label="拾获时间" prop="foundAt">
              <el-date-picker
                v-model="form.foundAt"
                type="datetime"
                placeholder="选择日期和时间"
                class="publish__full"
                :disabled-date="(d) => d.getTime() > Date.now() + 86400000"
              />
            </el-form-item>
          </div>

          <el-form-item label="物品图片">
            <ImageUploader v-model="form.images" />
          </el-form-item>
        </div>

        <div v-show="step === 1" class="publish__step">
          <el-form-item label="公开描述" prop="description">
            <el-input
              v-model="form.description"
              type="textarea"
              :rows="4"
              maxlength="300"
              show-word-limit
              placeholder="描述拾获地点、外观和当前保管位置，帮助失主快速判断。至少 10 个字。"
            />
          </el-form-item>

          <el-form-item label="公开特征">
            <el-select
              v-model="form.publicFeatures"
              multiple
              filterable
              allow-create
              default-first-option
              class="publish__full"
              placeholder="输入后回车添加，例如：黑色入耳式、灰色充电盒"
            >
              <el-option v-for="f in featureSuggestions" :key="f" :label="f" :value="f" />
            </el-select>
            <p class="publish__field-tip">可留空，最多 6 项。只写失主一眼能看出的特征，不要写需要核验的细节。</p>
          </el-form-item>

          <el-form-item label="不公开核验特征" prop="secretFeature">
            <el-input
              v-model="form.secretFeature"
              type="textarea"
              :rows="3"
              maxlength="200"
              show-word-limit
              placeholder="例如：充电盒背面贴了一只蓝色小鲸鱼贴纸。这部分不会在公开页面展示，仅用于认领时核验身份。"
            />
          </el-form-item>

          <el-form-item label="当前保管位置">
            <el-input v-model="form.storage" maxlength="60" placeholder="例如：第二教学楼一楼服务台（可不填）" />
          </el-form-item>
        </div>

        <div v-show="step === 2" class="publish__step publish__step--review">
          <div class="review-hero">
            <div class="review-hero__thumb">
              <img v-if="form.images[0]" :src="form.images[0]" :alt="form.title" />
              <div v-else class="review-hero__empty">
                <el-icon :size="26"><Picture /></el-icon>
                <span>未上传图片</span>
              </div>
            </div>
            <div class="review-hero__body">
              <p class="review-hero__kicker">FINAL CHECK · 提交前确认</p>
              <h2>{{ form.title || '未填写物品名称' }}</h2>
              <p class="review-hero__meta">{{ categoryName }} · {{ locationName }} · {{ foundAtText }}</p>
              <div class="review-hero__tags">
                <span v-for="f in form.publicFeatures" :key="f" class="review-tag">{{ f }}</span>
                <span v-if="!form.publicFeatures.length" class="review-tag is-muted">未填写公开特征</span>
              </div>
            </div>
          </div>

          <div class="review-grid">
            <section class="review-block">
              <h3>公开描述</h3>
              <p>{{ form.description || '未填写' }}</p>
            </section>
            <section class="review-block review-block--secret">
              <h3>核验特征 <span>仅值班人员可见</span></h3>
              <p>{{ form.secretFeature || '未填写' }}</p>
            </section>
            <section class="review-block">
              <h3>当前保管位置</h3>
              <p>{{ form.storage || '未填写' }}</p>
            </section>
            <section v-if="form.mapPoint" class="review-block">
              <h3>地图位置</h3>
              <p>
                {{ form.mapLandmark }}<br />
                <span class="review-coord"
                  >坐标 {{ form.mapPoint.x.toFixed(1) }}% · {{ form.mapPoint.y.toFixed(1) }}%</span
                >
              </p>
            </section>
            <section class="review-block">
              <h3>物品颜色</h3>
              <p>{{ form.color || '未填写' }}</p>
            </section>
          </div>

          <p class="publish__notice">
            <el-icon><CircleCheck /></el-icon>
            提交后进入「待审核」状态，值班人员核对通过后才会公开显示，并通过站内消息通知你。
          </p>
        </div>

        <div class="publish__actions">
          <el-button v-if="step > 0" size="large" round @click="prevStep">上一步</el-button>
          <el-button v-if="step < 2" type="primary" size="large" round @click="nextStep">下一步</el-button>
          <el-button v-else type="primary" size="large" round :loading="submitting" @click="submit">
            提交审核
          </el-button>
          <el-button v-if="step === 0" text @click="reset">清空重填</el-button>
        </div>
      </el-form>

      <aside class="publish__aside">
        <section class="aside-card">
          <h2>发布之后会发生什么</h2>
          <ol class="aside-steps">
            <li>
              <span class="aside-steps__no numeric">01</span>
              <div>
                <strong>值班人员先审核</strong>
                <p>核对分类、地点和描述，通常 1 个工作日内完成。</p>
              </div>
            </li>
            <li>
              <span class="aside-steps__no numeric">02</span>
              <div>
                <strong>通过后公开招领</strong>
                <p>信息会出现在失物列表，失主可以用 A3 一句话搜索找到它。</p>
              </div>
            </li>
            <li>
              <span class="aside-steps__no numeric">03</span>
              <div>
                <strong>核验后线下交还</strong>
                <p>认领人填写只有失主知道的特征，值班人员核对后通知领取。</p>
              </div>
            </li>
          </ol>
        </section>

        <section class="aside-card aside-card--tint">
          <h2>让描述更有用</h2>
          <ul class="aside-tips">
            <li>地点写到楼栋、楼层或房间，例如「二教 302 最后一排」。</li>
            <li>公开特征写颜色、材质、挂件，别写只有失主知道的细节。</li>
            <li>核验特征越具体，越能避免冒领，例如贴纸、刻字、划痕。</li>
          </ul>
        </section>

        <section class="aside-card aside-card--quiet">
          <h2>隐私边界</h2>
          <p>不要上传含身份证号、完整学号、人脸或门牌的照片；证件类物品请只拍封面并遮挡号码。</p>
        </section>
      </aside>
    </div>

    <MapPickerModal
      :open="mapPickerOpen"
      :initial-point="form.mapPoint"
      :initial-location-id="form.locationId"
      :locations="meta.locations"
      @close="mapPickerOpen = false"
      @confirm="applyMapPoint"
    />
  </div>
</template>

<script setup>
import { computed, nextTick, onMounted, reactive, ref } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import ImageUploader from '@/components/ImageUploader.vue'
import MapPickerModal from '@/components/map/MapPickerModal.vue'
import { itemApi } from '@/api'
import { useMetaStore } from '@/stores'

const router = useRouter()
const meta = useMetaStore()

const formRef = ref(null)
const submitting = ref(false)
const step = ref(0)
const mapPickerOpen = ref(false)

const steps = [
  { title: '基本信息', desc: '物品、地点与时间' },
  { title: '描述与特征', desc: '公开描述与核验细节' },
  { title: '确认提交', desc: '检查后送审' },
]

const stepFields = [['title', 'category', 'locationId', 'foundAt'], ['description', 'secretFeature'], []]

const emptyForm = () => ({
  title: '',
  category: '',
  color: '',
  locationId: '',
  mapPoint: null,
  mapLandmark: '',
  foundAt: '',
  images: [],
  description: '',
  publicFeatures: [],
  secretFeature: '',
  storage: '',
})

const form = reactive(emptyForm())

const featureSuggestions = ['黑色入耳式', '灰色充电盒', '盒盖有贴纸', '有挂绳', '带保护壳', '有钥匙扣']

const rules = {
  title: [
    { required: true, message: '请填写物品名称', trigger: 'blur' },
    { min: 4, message: '物品名称至少 4 个字', trigger: 'blur' },
  ],
  category: [{ required: true, message: '请选择物品分类', trigger: 'change' }],
  locationId: [{ required: true, message: '请选择拾获地点', trigger: 'change' }],
  foundAt: [{ required: true, message: '请选择拾获时间', trigger: 'change' }],
  description: [
    { required: true, message: '请填写公开描述', trigger: 'blur' },
    { min: 10, message: '公开描述至少 10 个字', trigger: 'blur' },
  ],
  secretFeature: [
    { required: true, message: '请填写不公开核验特征', trigger: 'blur' },
    { min: 4, message: '核验特征至少 4 个字', trigger: 'blur' },
  ],
}

const categoryName = computed(() => meta.categories.find((c) => c.id === form.category)?.name || '未选择分类')

const locationName = computed(() => meta.locations.find((l) => l.id === form.locationId)?.name || '未选择地点')

const foundAtText = computed(() => {
  if (!form.foundAt) return '未选择时间'
  const date = new Date(form.foundAt)
  if (Number.isNaN(date.getTime())) return '未选择时间'
  return date.toLocaleString('zh-CN', {
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  })
})

async function validateStep(index) {
  const fields = stepFields[index]
  if (!fields?.length) return true
  try {
    await formRef.value.validateField(fields)
    return true
  } catch {
    ElMessage.warning('请先完善本步骤的必填项')
    return false
  }
}

async function nextStep() {
  if (await validateStep(step.value)) step.value += 1
}

function prevStep() {
  if (step.value > 0) step.value -= 1
}

async function goStep(target) {
  if (target <= step.value) {
    step.value = target
    return
  }
  for (let i = step.value; i < target; i += 1) {
    if (!(await validateStep(i))) return
    step.value = i + 1
  }
}

async function submit() {
  try {
    await formRef.value.validate()
  } catch {
    ElMessage.warning('请先完善必填项')
    return
  }

  submitting.value = true
  try {
    await itemApi.create({
      ...form,
      publicFeatures: form.publicFeatures.slice(0, 6),
      foundAt: new Date(form.foundAt).toISOString(),
    })
    ElMessage.success('提交成功，等待值班人员审核')
    router.push('/mine?tab=published')
  } catch (e) {
    ElMessage.error(e.message || '提交失败，请稍后重试')
  } finally {
    submitting.value = false
  }
}

function reset() {
  Object.assign(form, emptyForm())
  mapPickerOpen.value = false
  step.value = 0
  formRef.value?.clearValidate()
}

function openMapPicker() {
  mapPickerOpen.value = true
}

function applyMapPoint(selection) {
  form.mapPoint = { ...selection.point }
  form.mapLandmark = selection.landmark
  form.locationId = selection.locationId
  mapPickerOpen.value = false
  nextTick(() => {
    formRef.value?.validateField('locationId').catch(() => {})
  })
  ElMessage.success(`已回填「${selection.landmark}」附近`)
}

onMounted(() => {
  meta.load()
})
</script>

<style scoped>
.publish {
  max-width: 1120px;
  padding-top: var(--space-8);
  padding-bottom: var(--space-16);
}

.publish__body {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 320px;
  gap: var(--space-6);
  align-items: start;
}

.publish__aside {
  position: sticky;
  top: calc(var(--header-h) + var(--space-5));
  display: grid;
  gap: var(--space-4);
}

.publish__head {
  margin-bottom: var(--space-6);
}

.publish__kicker {
  margin: 0 0 var(--space-2);
  color: var(--brand-600);
  font-size: var(--text-sm);
  font-weight: 700;
  letter-spacing: 0.04em;
}

.publish__head h1 {
  margin: 0;
  font-size: var(--text-2xl);
  font-weight: 800;
  letter-spacing: -0.01em;
}

.publish__sub {
  margin: var(--space-2) 0 0;
  max-width: 620px;
  color: var(--ink-500);
  line-height: 1.8;
}

.publish__steps {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: var(--space-3);
  margin-bottom: var(--space-6);
}

.publish__step-tab {
  display: flex;
  align-items: center;
  gap: var(--space-3);
  padding: 14px 16px;
  border: 1px solid var(--line);
  border-radius: var(--radius-lg);
  background: var(--surface);
  color: var(--ink-600);
  text-align: left;
  cursor: pointer;
  transition:
    border-color var(--duration-fast) var(--ease-out),
    background var(--duration-fast) var(--ease-out),
    transform var(--duration-fast) var(--ease-out);
}

.publish__step-tab:hover {
  border-color: var(--brand-200);
  transform: translateY(-1px);
}

.publish__step-tab.is-active {
  border-color: var(--brand-300);
  background: var(--brand-50);
}

.publish__step-tab.is-done {
  border-color: var(--brand-100);
}

.publish__step-no {
  flex: none;
  display: grid;
  place-items: center;
  width: 34px;
  height: 34px;
  border-radius: 50%;
  background: var(--surface-sunken);
  color: var(--ink-400);
  font-size: 12px;
  font-weight: 800;
  transition:
    background var(--duration-fast) var(--ease-out),
    color var(--duration-fast) var(--ease-out);
}

.publish__step-tab.is-active .publish__step-no,
.publish__step-tab.is-done .publish__step-no {
  background: var(--brand-600);
  color: #fff;
}

.publish__step-text {
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
}

.publish__step-text strong {
  font-size: var(--text-sm);
  font-weight: 700;
}

.publish__step-tab.is-active .publish__step-text strong {
  color: var(--brand-700);
}

.publish__step-text small {
  color: var(--ink-400);
  font-size: 11px;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.publish__form {
  padding: var(--space-8);
}

.publish__grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: var(--space-4);
}

.publish__full {
  width: 100%;
}

.publish-location {
  display: flex;
  align-items: center;
  gap: 8px;
  width: 100%;
}

.publish-location .el-select {
  flex: 1;
  min-width: 0;
}

.publish-location__map {
  flex: none;
  display: inline-flex;
  align-items: center;
  gap: 5px;
  height: 34px;
  padding: 0 12px;
  border: 1px solid var(--brand-200);
  border-radius: var(--radius-md);
  background: var(--brand-50);
  color: var(--brand-700);
  font-size: 12px;
  font-weight: 700;
  white-space: nowrap;
  cursor: pointer;
  transition:
    background 160ms ease,
    border-color 160ms ease,
    transform 160ms ease;
}

.publish-location__map:hover {
  border-color: var(--brand-300);
  background: var(--brand-100);
  transform: translateY(-1px);
}

.publish-location__map .el-icon {
  font-size: 15px;
}

.publish-location__picked {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 5px;
  width: 100%;
  margin: 7px 0 0;
  color: var(--brand-700);
  font-size: 11px;
  line-height: 1.6;
}

.publish-location__picked .el-icon {
  font-size: 13px;
}

.publish-location__picked button {
  padding: 0;
  border: 0;
  background: transparent;
  color: var(--brand-600);
  font-size: 11px;
  font-weight: 700;
  text-decoration: underline;
  cursor: pointer;
}

.review-coord {
  color: var(--ink-400);
  font-size: 11px;
}

.publish__field-tip {
  width: 100%;
  margin: var(--space-2) 0 0;
  color: var(--ink-400);
  font-size: var(--text-xs);
  line-height: 1.6;
}

.publish__step--review {
  display: grid;
  gap: var(--space-4);
}

.review-hero {
  display: flex;
  gap: var(--space-5);
  padding: var(--space-5);
  border: 1px solid var(--brand-100);
  border-radius: var(--radius-lg);
  background: linear-gradient(135deg, #fff 0%, var(--brand-50) 100%);
}

.review-hero__thumb {
  flex: none;
  width: 118px;
  height: 118px;
  overflow: hidden;
  border: 1px solid var(--line);
  border-radius: var(--radius-md);
  background: var(--surface-sunken);
}

.review-hero__thumb img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.review-hero__empty {
  display: grid;
  place-items: center;
  gap: 6px;
  width: 100%;
  height: 100%;
  color: var(--ink-400);
  font-size: 11px;
}

.review-hero__body {
  min-width: 0;
}

.review-hero__kicker {
  margin: 0 0 4px;
  color: var(--brand-600);
  font-size: 10px;
  font-weight: 800;
  letter-spacing: 0.1em;
}

.review-hero__body h2 {
  margin: 0;
  font-size: 22px;
  font-weight: 800;
  line-height: 1.3;
}

.review-hero__meta {
  margin: 6px 0 0;
  color: var(--ink-500);
  font-size: var(--text-sm);
}

.review-hero__tags {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin-top: var(--space-3);
}

.review-tag {
  display: inline-flex;
  align-items: center;
  padding: 2px 9px;
  border: 1px solid var(--brand-100);
  border-radius: var(--radius-pill);
  background: #fff;
  color: var(--brand-700);
  font-size: 11px;
}

.review-tag.is-muted {
  border-color: var(--line);
  color: var(--ink-400);
}

.review-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: var(--space-3);
}

.review-block {
  padding: var(--space-4);
  border: 1px solid transparent;
  border-radius: var(--radius-md);
  background: var(--surface-sunken);
}

.review-block h3 {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  margin: 0 0 6px;
  color: var(--ink-500);
  font-size: var(--text-xs);
  font-weight: 700;
}

.review-block h3 span {
  color: #a86a12;
  font-size: 10px;
  font-weight: 600;
}

.review-block p {
  margin: 0;
  color: var(--ink-700);
  font-size: var(--text-sm);
  line-height: 1.75;
  white-space: pre-wrap;
  overflow-wrap: anywhere;
}

.review-block--secret {
  border-color: #f2dfc4;
  background: #fff8ec;
}

.publish__actions {
  display: flex;
  gap: var(--space-3);
  flex-wrap: wrap;
  justify-content: flex-end;
  margin-top: var(--space-6);
  padding-top: var(--space-4);
  border-top: 1px solid var(--line);
}

.publish__notice {
  margin-top: var(--space-4);
  display: flex;
  align-items: center;
  gap: 6px;
  padding: var(--space-3) var(--space-4);
  border-radius: var(--radius-md);
  background: var(--brand-50);
  color: var(--brand-700);
  font-size: var(--text-xs);
  line-height: 1.7;
}

.aside-card {
  padding: var(--space-5);
  border: 1px solid var(--line);
  border-radius: var(--radius-lg);
  background: var(--surface);
  box-shadow: var(--shadow-xs);
}

.aside-card h2 {
  margin: 0 0 var(--space-4);
  font-size: var(--text-base);
  font-weight: 800;
  letter-spacing: -0.01em;
}

.aside-steps {
  margin: 0;
  padding: 0;
  list-style: none;
}

.aside-steps li {
  display: flex;
  gap: var(--space-3);
  padding: var(--space-3) 0;
  border-top: 1px dashed var(--line);
}

.aside-steps li:first-child {
  padding-top: 0;
  border-top: none;
}

.aside-steps li:last-child {
  padding-bottom: 0;
}

.aside-steps__no {
  flex: none;
  width: 28px;
  height: 28px;
  display: grid;
  place-items: center;
  border-radius: 50%;
  background: var(--brand-50);
  color: var(--brand-700);
  font-size: 11px;
  font-weight: 800;
  letter-spacing: 0.02em;
}

.aside-steps strong {
  display: block;
  margin-bottom: 2px;
  font-size: var(--text-sm);
}

.aside-steps p {
  margin: 0;
  color: var(--ink-500);
  font-size: var(--text-xs);
  line-height: 1.7;
}

.aside-card--tint {
  background: var(--brand-50);
  border-color: var(--brand-100);
}

.aside-tips {
  margin: 0;
  padding-left: 18px;
  color: var(--ink-600);
  font-size: var(--text-xs);
  line-height: 1.9;
}

.aside-card--quiet {
  color: var(--ink-500);
  background: var(--surface-sunken);
  border-color: transparent;
  box-shadow: none;
}

.aside-card--quiet h2 {
  color: var(--ink-700);
  font-size: var(--text-sm);
}

.aside-card--quiet p {
  margin: 0;
  font-size: var(--text-xs);
  line-height: 1.8;
}

@media (max-width: 960px) {
  .publish__body {
    grid-template-columns: 1fr;
  }

  .publish__aside {
    position: static;
    grid-template-columns: repeat(auto-fit, minmax(240px, 1fr));
  }
}

@media (max-width: 720px) {
  .publish__grid {
    grid-template-columns: 1fr;
    gap: 0;
  }

  .publish-location {
    flex-direction: column;
    align-items: stretch;
  }

  .publish-location__map {
    width: 100%;
    justify-content: center;
  }

  .publish__steps {
    grid-template-columns: 1fr;
    gap: var(--space-2);
  }

  .publish__step-tab {
    padding: 10px 12px;
  }

  .publish__step-text small {
    display: none;
  }

  .review-hero {
    flex-direction: column;
  }

  .review-hero__thumb {
    width: 100%;
    height: 168px;
  }

  .review-grid {
    grid-template-columns: 1fr;
  }

  .publish__form {
    padding: var(--space-5);
  }

  .publish__aside {
    grid-template-columns: 1fr;
  }
}
</style>
