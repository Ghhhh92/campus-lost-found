<template>
  <div class="admin-page">
    <header class="admin-page__head">
      <div>
        <h1>字典维护</h1>
        <p>维护物品分类与拾获地点，改动会同步到首页筛选和发布表单。</p>
      </div>
      <el-button type="warning" round @click="resetData">重置演示数据</el-button>
    </header>

    <el-tabs v-model="activeTab" class="dict-tabs">
      <el-tab-pane label="物品分类" name="categories">
        <div class="dict-toolbar">
          <p>共 {{ categories.length }} 个分类</p>
          <el-button type="primary" round @click="openCategory()">新增分类</el-button>
        </div>

        <div class="card dict-table">
          <el-table :data="categories" stripe>
            <el-table-column label="名称" min-width="140">
              <template #default="{ row }">
                <div class="dict-name">
                  <span class="dict-color" :style="{ background: row.color }"></span>
                  {{ row.name }}
                </div>
              </template>
            </el-table-column>
            <el-table-column prop="en" label="英文名" width="130">
              <template #default="{ row }">{{ row.en || '—' }}</template>
            </el-table-column>
            <el-table-column prop="itemCount" label="关联物品" width="100" />
            <el-table-column label="操作" width="150">
              <template #default="{ row }">
                <div class="dict-actions">
                  <el-button text type="primary" @click="openCategory(row)">编辑</el-button>
                  <el-button text type="danger" @click="removeCategory(row)">删除</el-button>
                </div>
              </template>
            </el-table-column>
          </el-table>
        </div>
      </el-tab-pane>

      <el-tab-pane label="拾获地点" name="locations">
        <div class="dict-toolbar">
          <p>共 {{ locations.length }} 个地点</p>
          <el-button type="primary" round @click="openLocation()">新增地点</el-button>
        </div>

        <div class="card dict-table">
          <el-table :data="locations" stripe>
            <el-table-column prop="name" label="名称" min-width="140" />
            <el-table-column prop="short" label="简称" width="110" />
            <el-table-column label="别名（供一句话寻物解析）" min-width="220">
              <template #default="{ row }">
                <div class="dict-aliases">
                  <span v-for="a in row.aliases" :key="a">{{ a }}</span>
                </div>
              </template>
            </el-table-column>
            <el-table-column prop="itemCount" label="关联物品" width="100" />
            <el-table-column label="操作" width="150">
              <template #default="{ row }">
                <div class="dict-actions">
                  <el-button text type="primary" @click="openLocation(row)">编辑</el-button>
                  <el-button text type="danger" @click="removeLocation(row)">删除</el-button>
                </div>
              </template>
            </el-table-column>
          </el-table>
        </div>
      </el-tab-pane>
    </el-tabs>

    <el-dialog
      v-model="categoryDialog"
      :title="categoryForm.id ? '编辑分类' : '新增分类'"
      width="420px"
      destroy-on-close
    >
      <el-form :model="categoryForm" label-position="top">
        <el-form-item label="分类名称" required>
          <el-input v-model="categoryForm.name" maxlength="12" placeholder="例如：数码配件" />
        </el-form-item>
        <el-form-item label="标识颜色">
          <el-color-picker v-model="categoryForm.color" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button round @click="categoryDialog = false">取消</el-button>
        <el-button type="primary" round @click="saveCategory">保存</el-button>
      </template>
    </el-dialog>

    <el-dialog
      v-model="locationDialog"
      :title="locationForm.id ? '编辑地点' : '新增地点'"
      width="440px"
      destroy-on-close
    >
      <el-form :model="locationForm" label-position="top">
        <el-form-item label="地点名称" required>
          <el-input v-model="locationForm.name" maxlength="20" placeholder="例如：西区图书馆" />
        </el-form-item>
        <el-form-item label="简称">
          <el-input v-model="locationForm.short" maxlength="8" placeholder="例如：西图" />
        </el-form-item>
        <el-form-item label="别名">
          <el-select
            v-model="locationForm.aliases"
            multiple
            filterable
            allow-create
            default-first-option
            class="dict-full"
            placeholder="输入后回车添加别名"
          />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button round @click="locationDialog = false">取消</el-button>
        <el-button type="primary" round @click="saveLocation">保存</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { onMounted, reactive, ref } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { dictionaryApi, adminApi } from '@/api'
import { useMetaStore } from '@/stores'

const meta = useMetaStore()
const activeTab = ref('categories')
const categories = ref([])
const locations = ref([])

const categoryDialog = ref(false)
const locationDialog = ref(false)

const categoryForm = reactive({ id: '', name: '', color: '#6b7a75' })
const locationForm = reactive({ id: '', name: '', short: '', aliases: [] })

async function load() {
  const [c, l] = await Promise.all([dictionaryApi.categories(), dictionaryApi.locations()])
  categories.value = c.list || []
  locations.value = l.list || []
}

function openCategory(row) {
  categoryForm.id = row?.id || ''
  categoryForm.name = row?.name || ''
  categoryForm.color = row?.color || '#6b7a75'
  categoryDialog.value = true
}

async function saveCategory() {
  if (!categoryForm.name.trim()) {
    ElMessage.warning('请填写分类名称')
    return
  }
  const payload = { name: categoryForm.name.trim(), color: categoryForm.color }
  try {
    if (categoryForm.id) await dictionaryApi.updateCategory(categoryForm.id, payload)
    else await dictionaryApi.createCategory(payload)
    ElMessage.success('已保存分类')
    categoryDialog.value = false
    await refreshDict()
  } catch (e) {
    ElMessage.error(e.message || '保存失败')
  }
}

async function removeCategory(row) {
  try {
    await ElMessageBox.confirm(`确定删除分类「${row.name}」吗？`, '删除分类', {
      confirmButtonText: '删除',
      cancelButtonText: '取消',
      type: 'warning',
    })
    await dictionaryApi.removeCategory(row.id)
    ElMessage.success('已删除分类')
    refreshDict()
  } catch (e) {
    if (e !== 'cancel' && e !== 'close') ElMessage.error(e.message || '删除失败')
  }
}

function openLocation(row) {
  locationForm.id = row?.id || ''
  locationForm.name = row?.name || ''
  locationForm.short = row?.short || ''
  locationForm.aliases = row?.aliases ? row.aliases.slice() : []
  locationDialog.value = true
}

async function saveLocation() {
  if (!locationForm.name.trim()) {
    ElMessage.warning('请填写地点名称')
    return
  }
  const payload = {
    name: locationForm.name.trim(),
    short: locationForm.short.trim() || locationForm.name.trim(),
    aliases: locationForm.aliases.slice(),
  }
  try {
    if (locationForm.id) await dictionaryApi.updateLocation(locationForm.id, payload)
    else await dictionaryApi.createLocation(payload)
    ElMessage.success('已保存地点')
    locationDialog.value = false
    await refreshDict()
  } catch (e) {
    ElMessage.error(e.message || '保存失败')
  }
}

async function removeLocation(row) {
  try {
    await ElMessageBox.confirm(`确定删除地点「${row.name}」吗？`, '删除地点', {
      confirmButtonText: '删除',
      cancelButtonText: '取消',
      type: 'warning',
    })
    await dictionaryApi.removeLocation(row.id)
    ElMessage.success('已删除地点')
    refreshDict()
  } catch (e) {
    if (e !== 'cancel' && e !== 'close') ElMessage.error(e.message || '删除失败')
  }
}

async function refreshDict() {
  await load()
  await meta.load(true)
}

async function resetData() {
  try {
    await ElMessageBox.confirm('重置后所有演示期间产生的修改都会丢失，恢复为初始数据。确定继续？', '重置演示数据', {
      confirmButtonText: '确认重置',
      cancelButtonText: '取消',
      type: 'warning',
    })
    await adminApi.reset()
    ElMessage.success('演示数据已恢复')
    await refreshDict()
  } catch (e) {
    if (e !== 'cancel' && e !== 'close') ElMessage.error(e.message || '重置失败')
  }
}

onMounted(async () => {
  await meta.load()
  await load()
})
</script>

<style scoped>
.admin-page__head {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: var(--space-4);
}

.admin-page__head h1 {
  margin: 0;
  font-size: var(--text-xl);
  font-weight: 800;
}

.admin-page__head p {
  margin: 4px 0 0;
  color: var(--ink-500);
}

.dict-tabs {
  margin-top: var(--space-4);
}

.dict-toolbar {
  margin: var(--space-3) 0 var(--space-4);
  display: flex;
  align-items: center;
  justify-content: space-between;
  color: var(--ink-500);
  font-size: var(--text-sm);
}

.dict-table {
  padding: var(--space-4);
}

.dict-name {
  display: flex;
  align-items: center;
  gap: var(--space-2);
}

.dict-color {
  width: 12px;
  height: 12px;
  border-radius: 4px;
}

.dict-actions {
  display: flex;
  align-items: center;
  gap: 4px;
}

.dict-actions :deep(.el-button) {
  margin-left: 0;
}

.dict-actions :deep(.el-button + .el-button) {
  margin-left: 0;
}

.dict-aliases {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.dict-aliases span {
  padding: 2px 8px;
  border-radius: var(--radius-pill);
  background: var(--surface-sunken);
  border: 1px solid var(--line);
  font-size: var(--text-xs);
  color: var(--ink-600);
}

.dict-full {
  width: 100%;
}
</style>
