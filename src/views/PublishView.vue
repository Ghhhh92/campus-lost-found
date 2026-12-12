<template>
  <div class="publish container">
    <header class="publish__head">
      <p class="publish__kicker">拾金不昧 · 让失物早点回家</p>
      <h1>发布招领信息</h1>
      <p class="publish__sub">请如实填写拾获信息。公开特征用于失主辨认，核验特征仅值班人员可见。</p>
    </header>

    <el-form ref="formRef" class="publish__form card" :model="form" :rules="rules" label-position="top" @submit.prevent>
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
          <el-select v-model="form.locationId" placeholder="选择地点" class="publish__full">
            <el-option v-for="l in meta.locations" :key="l.id" :label="l.name" :value="l.id" />
          </el-select>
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

      <div class="publish__actions">
        <el-button type="primary" size="large" round :loading="submitting" @click="submit">提交审核</el-button>
        <el-button size="large" round @click="reset">清空重填</el-button>
      </div>

      <p class="publish__notice">
        <el-icon><CircleCheck /></el-icon>
        提交后进入「待审核」状态，值班人员核对通过后才会公开显示，并通过站内消息通知你。
      </p>
    </el-form>
  </div>
</template>

<script setup>
import { onMounted, reactive, ref } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import ImageUploader from '@/components/ImageUploader.vue'
import { itemApi } from '@/api'
import { useMetaStore } from '@/stores'

const router = useRouter()
const meta = useMetaStore()

const formRef = ref(null)
const submitting = ref(false)

const emptyForm = () => ({
  title: '',
  category: '',
  color: '',
  locationId: '',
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
  formRef.value?.clearValidate()
}

onMounted(() => {
  meta.load()
})
</script>

<style scoped>
.publish {
  max-width: 860px;
  padding-top: var(--space-8);
  padding-bottom: var(--space-16);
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

.publish__field-tip {
  width: 100%;
  margin: var(--space-2) 0 0;
  font-size: var(--text-xs);
  color: var(--ink-400);
  line-height: 1.6;
}

.publish__actions {
  display: flex;
  gap: var(--space-3);
  flex-wrap: wrap;
  margin-top: var(--space-2);
}

.publish__notice {
  margin-top: var(--space-5);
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

@media (max-width: 720px) {
  .publish__grid {
    grid-template-columns: 1fr;
    gap: 0;
  }

  .publish__form {
    padding: var(--space-5);
  }
}
</style>
