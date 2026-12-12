<template>
  <el-drawer
    :model-value="modelValue"
    :size="drawerSize"
    class="claim-drawer"
    title="提交认领申请"
    destroy-on-close
    @close="close"
  >
    <div v-if="item" class="claim-drawer__body">
      <div class="claim-drawer__item">
        <p class="claim-drawer__item-label">认领物品</p>
        <div class="claim-drawer__item-card">
          <img v-if="item.images?.[0]" :src="item.images[0]" :alt="item.title" />
          <ItemIllustration v-else :category="item.category" :color="item.categoryColor" />
          <div>
            <strong>{{ item.title }}</strong>
            <span>{{ item.categoryName }} · {{ item.locationName }} · {{ formatDateTime(item.foundAt) }}</span>
          </div>
        </div>
      </div>

      <div v-if="item.publicFeatures?.length" class="claim-drawer__public">
        <p>已公开特征（不要重复填写）：</p>
        <div class="claim-drawer__chips">
          <span v-for="f in item.publicFeatures" :key="f">{{ f }}</span>
        </div>
      </div>

      <el-alert
        class="claim-drawer__alert"
        type="warning"
        :closable="false"
        show-icon
        title="请只填写失主才知道的特征"
        description="公开描述和公开特征里已有的信息不能作为核验依据。冒领他人财物将被移交学院处理。"
      />

      <el-form ref="formRef" :model="form" :rules="rules" label-position="top">
        <el-form-item label="遗失经过" prop="reason">
          <el-input
            v-model="form.reason"
            type="textarea"
            :rows="4"
            maxlength="300"
            show-word-limit
            placeholder="尽量写清何时、在哪里、怎样遗失的，至少 10 个字。"
          />
        </el-form-item>

        <el-form-item label="核验特征" prop="evidence">
          <el-input
            v-model="form.evidence"
            type="textarea"
            :rows="3"
            maxlength="200"
            show-word-limit
            placeholder="例如：充电盒背面有一只蓝色小鲸鱼贴纸。至少 6 个字。"
          />
        </el-form-item>

        <el-form-item label="联系方式" prop="contact">
          <el-input v-model="form.contact" maxlength="30" placeholder="手机号或常用联系方式" />
        </el-form-item>
      </el-form>
    </div>

    <template #footer>
      <div class="claim-drawer__footer">
        <el-button round @click="close">取消</el-button>
        <el-button type="primary" round :loading="submitting" @click="submit">提交申请</el-button>
      </div>
    </template>
  </el-drawer>
</template>

<script setup>
import { computed, onMounted, onUnmounted, reactive, ref, watch } from 'vue'
import { ElMessage } from 'element-plus'
import ItemIllustration from '@/components/ItemIllustration.vue'
import { claimApi } from '@/api'
import { useAuthStore } from '@/stores/auth'
import { formatDateTime } from '@/utils/format'

const props = defineProps({
  modelValue: { type: Boolean, default: false },
  item: { type: Object, default: null },
})

const emit = defineEmits(['update:modelValue', 'submitted'])

const auth = useAuthStore()
const formRef = ref(null)
const submitting = ref(false)

const viewportWidth = ref(window.innerWidth)
const syncViewport = () => {
  viewportWidth.value = window.innerWidth
}
onMounted(() => window.addEventListener('resize', syncViewport))
onUnmounted(() => window.removeEventListener('resize', syncViewport))

const drawerSize = computed(() => (viewportWidth.value < 560 ? '100%' : '480px'))

const form = reactive({
  reason: '',
  evidence: '',
  contact: '',
})

const rules = {
  reason: [
    { required: true, message: '请描述遗失经过', trigger: 'blur' },
    { min: 10, message: '遗失经过至少 10 个字', trigger: 'blur' },
  ],
  evidence: [
    { required: true, message: '请填写核验特征', trigger: 'blur' },
    { min: 6, message: '核验特征至少 6 个字', trigger: 'blur' },
  ],
  contact: [{ required: true, message: '请填写联系方式', trigger: 'blur' }],
}

watch(
  () => props.modelValue,
  (open) => {
    if (open) {
      form.reason = ''
      form.evidence = ''
      form.contact = ''
      formRef.value?.clearValidate()
    }
  }
)

function close() {
  emit('update:modelValue', false)
}

async function submit() {
  try {
    await formRef.value.validate()
  } catch {
    ElMessage.warning('请先完善认领信息')
    return
  }

  submitting.value = true
  try {
    await claimApi.create(props.item.id, { ...form })
    ElMessage.success('认领申请已提交，请留意站内消息')
    emit('submitted')
    close()
  } catch (e) {
    ElMessage.error(e.message || '提交失败，请稍后重试')
  } finally {
    submitting.value = false
  }
}
</script>

<style scoped>
.claim-drawer__body {
  display: flex;
  flex-direction: column;
  gap: var(--space-5);
}

.claim-drawer__item-label,
.claim-drawer__public > p {
  margin: 0 0 var(--space-2);
  font-size: var(--text-xs);
  color: var(--ink-400);
  font-weight: 600;
}

.claim-drawer__item-card {
  display: flex;
  align-items: center;
  gap: var(--space-3);
  padding: var(--space-3);
  background: var(--surface-sunken);
  border: 1px solid var(--line);
  border-radius: var(--radius-md);
}

.claim-drawer__item-card img,
.claim-drawer__item-card :deep(svg) {
  width: 64px;
  height: 64px;
  flex: none;
  border-radius: var(--radius-sm);
  object-fit: cover;
}

.claim-drawer__item-card strong {
  display: block;
  font-size: var(--text-base);
  color: var(--ink-800);
  line-height: 1.4;
}

.claim-drawer__item-card span {
  display: block;
  margin-top: 4px;
  font-size: var(--text-xs);
  color: var(--ink-500);
}

.claim-drawer__chips {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-2);
}

.claim-drawer__chips span {
  padding: 3px 10px;
  border-radius: var(--radius-pill);
  background: var(--brand-50);
  color: var(--brand-700);
  border: 1px solid var(--brand-100);
  font-size: var(--text-xs);
}

.claim-drawer__footer {
  display: flex;
  justify-content: flex-end;
  gap: var(--space-3);
}
</style>
