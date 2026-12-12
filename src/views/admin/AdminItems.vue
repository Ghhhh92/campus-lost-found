<template>
  <div class="admin-page">
    <header class="admin-page__head">
      <div>
        <h1>信息审核</h1>
        <p>核对拾物信息，通过后才会在首页公开显示。</p>
      </div>
    </header>

    <div class="admin-page__tabs">
      <button
        v-for="tab in statusTabs"
        :key="tab.value"
        type="button"
        class="admin-page__tab"
        :class="{ 'is-active': filters.status === tab.value }"
        @click="setStatus(tab.value)"
      >
        {{ tab.label }}
      </button>
    </div>

    <div class="admin-page__filters card">
      <el-input
        v-model="filters.keyword"
        placeholder="搜索物品名称 / 特征"
        clearable
        class="admin-page__search"
        @keyup.enter="reload"
        @clear="reload"
      />
      <el-select
        v-model="filters.locationId"
        placeholder="全部地点"
        clearable
        class="admin-page__location"
        @change="reload"
      >
        <el-option v-for="l in meta.locations" :key="l.id" :label="l.name" :value="l.id" />
      </el-select>
      <el-button type="primary" @click="reload">查询</el-button>
    </div>

    <div class="card admin-page__table">
      <el-table v-loading="loading" :data="list" stripe>
        <el-table-column label="物品" min-width="220">
          <template #default="{ row }">
            <div class="item-cell">
              <img v-if="itemPhoto(row)" :src="itemPhoto(row)" :alt="row.title" />
              <ItemIllustration v-else class="item-cell__art" :category="row.category" :color="row.categoryColor" />
              <div>
                <strong>{{ row.title }}</strong>
                <span>{{ row.categoryName }} · {{ row.locationName }}</span>
              </div>
            </div>
          </template>
        </el-table-column>
        <el-table-column label="拾获时间" width="150">
          <template #default="{ row }">{{ formatDateTime(row.foundAt) }}</template>
        </el-table-column>
        <el-table-column label="发布人" width="110">
          <template #default="{ row }">{{ row.publisher?.name || '—' }}</template>
        </el-table-column>
        <el-table-column label="状态" width="120">
          <template #default="{ row }"><StatusTag :status="row.status" size="sm" /></template>
        </el-table-column>
        <el-table-column label="操作" width="110" fixed="right">
          <template #default="{ row }">
            <el-button text type="primary" @click="open(row)">审核 / 查看</el-button>
          </template>
        </el-table-column>
      </el-table>

      <div class="admin-page__pager">
        <el-pagination
          v-model:current-page="filters.page"
          :page-size="filters.pageSize"
          :total="total"
          layout="prev, pager, next"
          background
          @current-change="reload"
        />
      </div>
    </div>

    <el-drawer v-model="drawer" :size="drawerSize" title="物品信息" destroy-on-close>
      <div v-if="current" class="review">
        <div class="review__media">
          <img v-if="itemPhoto(current)" :src="itemPhoto(current)" :alt="current.title" />
          <ItemIllustration v-else :category="current.category" :color="current.categoryColor" />
        </div>

        <div class="review__summary">
          <div>
            <p class="review__kicker">REVIEW RECORD · {{ current.id }}</p>
            <h2 class="review__title">{{ current.title }}</h2>
            <p class="review__sub">
              {{ current.categoryName }} · {{ current.locationName }} · {{ formatDateTime(current.foundAt) }}
            </p>
          </div>
          <StatusTag :status="current.status" />
        </div>

        <p v-if="current.status === 'pending_review'" class="review__alert">
          <el-icon><Warning /></el-icon>
          请重点核对公开描述与核验特征是否一致，通过后信息会立即公开。
        </p>

        <dl class="review__facts">
          <div>
            <dt>颜色</dt>
            <dd>{{ current.color || '未填写' }}</dd>
          </div>
          <div>
            <dt>保管位置</dt>
            <dd>{{ current.storage || '未填写' }}</dd>
          </div>
          <div>
            <dt>发布人</dt>
            <dd>{{ current.publisher?.name || '—' }}</dd>
          </div>
          <div>
            <dt>浏览次数</dt>
            <dd>{{ current.views || 0 }}</dd>
          </div>
        </dl>

        <section class="review__block">
          <h3>公开描述</h3>
          <p>{{ current.description }}</p>
        </section>

        <section v-if="current.publicFeatures?.length" class="review__block">
          <h3>公开特征</h3>
          <div class="review__chips">
            <span v-for="f in current.publicFeatures" :key="f">{{ f }}</span>
          </div>
        </section>

        <section class="review__block review__block--secret">
          <h3>
            <el-icon><Lock /></el-icon>不公开核验特征
          </h3>
          <p>{{ current.secretFeature || '未填写' }}</p>
        </section>

        <section v-if="current.reviewNote" class="review__block">
          <h3>处理记录</h3>
          <p>{{ current.reviewNote }}</p>
        </section>

        <div class="review__actions">
          <template v-if="current.status === 'pending_review'">
            <el-button type="success" round @click="act('approve')">通过并上架</el-button>
            <el-button type="danger" round @click="act('reject', true)">驳回</el-button>
          </template>
          <template v-else-if="current.status === 'available'">
            <el-button type="warning" round @click="act('remove', true)">下架</el-button>
            <el-button type="success" round @click="act('return')">标记已归还</el-button>
          </template>
          <template v-else-if="current.status === 'claiming'">
            <el-button type="warning" round @click="act('remove', true)">下架</el-button>
          </template>
          <template v-else-if="current.status === 'removed'">
            <el-button type="primary" round @click="act('restore')">恢复上架</el-button>
          </template>
        </div>
      </div>
    </el-drawer>
  </div>
</template>

<script setup>
import { onMounted, reactive, ref } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import StatusTag from '@/components/StatusTag.vue'
import ItemIllustration from '@/components/ItemIllustration.vue'
import { itemApi } from '@/api'
import { useMetaStore } from '@/stores'
import { formatDateTime } from '@/utils/format'
import { itemPhoto } from '@/utils/itemImage'

const meta = useMetaStore()

const statusTabs = [
  { value: 'pending_review', label: '待审核' },
  { value: 'available', label: '招领中' },
  { value: 'claiming', label: '认领审核中' },
  { value: 'returned', label: '已归还' },
  { value: 'removed', label: '已下架' },
  { value: 'all', label: '全部' },
]

const filters = reactive({
  status: 'pending_review',
  keyword: '',
  locationId: '',
  page: 1,
  pageSize: 10,
})

const list = ref([])
const total = ref(0)
const loading = ref(false)
const drawer = ref(false)
const current = ref(null)

const drawerSize = window.innerWidth < 560 ? '100%' : '520px'

function setStatus(status) {
  filters.status = status
  filters.page = 1
  reload()
}

async function reload() {
  loading.value = true
  try {
    const res = await itemApi.list({
      scope: 'admin',
      status: filters.status,
      keyword: filters.keyword || undefined,
      locationId: filters.locationId || undefined,
      page: filters.page,
      pageSize: filters.pageSize,
    })
    list.value = res.list || []
    total.value = res.total || 0
  } catch (e) {
    ElMessage.error(e.message || '加载失败')
  } finally {
    loading.value = false
  }
}

async function open(row) {
  const detail = await itemApi.detail(row.id)
  current.value = detail
  drawer.value = true
}

async function act(action, needNote = false) {
  let note = ''
  if (needNote) {
    try {
      const res = await ElMessageBox.prompt(
        action === 'reject' ? '请填写驳回原因，将发送给发布人' : '请填写操作说明，将发送给发布人',
        action === 'reject' ? '驳回信息' : '下架信息',
        {
          confirmButtonText: '确认',
          cancelButtonText: '取消',
          inputType: 'textarea',
          inputPlaceholder: '简要说明原因',
        }
      )
      note = res.value || ''
    } catch {
      return
    }
  } else {
    try {
      await ElMessageBox.confirm('确认执行该操作吗？', '操作确认', {
        confirmButtonText: '确认',
        cancelButtonText: '取消',
        type: 'warning',
      })
    } catch {
      return
    }
  }

  try {
    await itemApi.review(current.value.id, action, note)
    ElMessage.success('操作成功')
    drawer.value = false
    reload()
  } catch (e) {
    ElMessage.error(e.message || '操作失败')
  }
}

onMounted(async () => {
  await meta.load()
  reload()
})
</script>

<style scoped>
.admin-page__head h1 {
  margin: 0;
  font-size: var(--text-xl);
  font-weight: 800;
}

.admin-page__head p {
  margin: 4px 0 0;
  color: var(--ink-500);
}

.admin-page__tabs {
  margin-top: var(--space-5);
  display: flex;
  gap: var(--space-2);
  flex-wrap: wrap;
}

.admin-page__tab {
  padding: 7px 14px;
  border: 1px solid var(--line);
  border-radius: var(--radius-pill);
  background: var(--surface);
  color: var(--ink-500);
  font-size: var(--text-sm);
  cursor: pointer;
  transition: all var(--duration-fast) var(--ease-out);
}

.admin-page__tab:hover {
  border-color: var(--brand-300);
  color: var(--brand-600);
}

.admin-page__tab.is-active {
  background: var(--brand-600);
  border-color: var(--brand-600);
  color: #fff;
  font-weight: 700;
}

.admin-page__filters {
  margin-top: var(--space-4);
  display: flex;
  gap: var(--space-3);
  padding: var(--space-4);
}

.admin-page__search {
  max-width: 300px;
}

.admin-page__location {
  width: 180px;
}

.admin-page__table {
  margin-top: var(--space-4);
  padding: var(--space-4);
}

.admin-page__pager {
  margin-top: var(--space-4);
  display: flex;
  justify-content: flex-end;
}

.item-cell {
  display: flex;
  align-items: center;
  gap: var(--space-3);
}

.item-cell img,
.item-cell__art {
  flex: none;
  width: 48px;
  height: 48px;
  border-radius: var(--radius-sm);
  object-fit: cover;
}

.item-cell strong {
  display: block;
  color: var(--ink-800);
  line-height: 1.4;
}

.item-cell span {
  display: block;
  margin-top: 3px;
  font-size: var(--text-xs);
  color: var(--ink-400);
}

.review__media {
  position: relative;
  height: 220px;
  border-radius: var(--radius-lg);
  overflow: hidden;
  background: var(--surface-sunken);
}

.review__media img,
.review__media :deep(svg) {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.review__status {
  position: absolute;
  top: var(--space-3);
  left: var(--space-3);
}

.review__summary {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: var(--space-3);
  margin-top: var(--space-4);
}

.review__kicker {
  margin: 0 0 4px;
  color: var(--brand-600);
  font-size: 10px;
  font-weight: 800;
  letter-spacing: 0.08em;
}

.review__title {
  margin: 0;
  font-size: var(--text-lg);
  font-weight: 800;
}

.review__alert {
  display: flex;
  align-items: flex-start;
  gap: 6px;
  margin: var(--space-4) 0 0;
  padding: var(--space-3) var(--space-4);
  border: 1px solid var(--accent-100);
  border-radius: var(--radius-md);
  background: var(--accent-50);
  color: #8a5a12;
  font-size: var(--text-xs);
  line-height: 1.7;
}

.review__sub {
  margin: 6px 0 0;
  color: var(--ink-500);
  font-size: var(--text-sm);
}

.review__facts {
  margin-top: var(--space-4);
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: var(--space-3);
}

.review__facts div {
  padding: var(--space-3);
  background: var(--surface-sunken);
  border-radius: var(--radius-sm);
}

.review__facts dt {
  font-size: var(--text-xs);
  color: var(--ink-400);
}

.review__facts dd {
  margin: 4px 0 0;
  font-size: var(--text-sm);
  font-weight: 600;
  color: var(--ink-800);
}

.review__block {
  margin-top: var(--space-5);
}

.review__block h3 {
  display: flex;
  align-items: center;
  gap: 5px;
  margin: 0 0 var(--space-2);
  font-size: var(--text-base);
  font-weight: 700;
}

.review__block p {
  color: var(--ink-600);
  line-height: 1.8;
}

.review__block--secret {
  padding: var(--space-4);
  background: var(--accent-50);
  border: 1px solid var(--accent-100);
  border-radius: var(--radius-md);
}

.review__chips {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-2);
}

.review__chips span {
  padding: 3px 10px;
  border-radius: var(--radius-pill);
  background: var(--surface-sunken);
  border: 1px solid var(--line);
  font-size: var(--text-xs);
  color: var(--ink-600);
}

.review__actions {
  position: sticky;
  bottom: 0;
  z-index: 2;
  display: flex;
  gap: var(--space-3);
  flex-wrap: wrap;
  margin-top: var(--space-6);
  padding: var(--space-4) 0;
  border-top: 1px solid var(--line);
  background: var(--surface);
}

@media (max-width: 700px) {
  .admin-page__filters {
    flex-direction: column;
  }

  .admin-page__search,
  .admin-page__location {
    width: 100%;
    max-width: none;
  }
}
</style>
