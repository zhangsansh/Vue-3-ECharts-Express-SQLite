<template>
  <div>
    <el-card shadow="never">
      <div class="toolbar">
        <el-select v-model="query.region_code" clearable placeholder="地区" style="width: 160px" @change="load">
          <el-option v-for="r in regions" :key="r.code" :label="r.name" :value="r.code" />
        </el-select>
        <el-input-number v-model="query.year" :min="2010" :max="2030" controls-position="right" placeholder="年份" />
        <el-button type="primary" @click="load">查询</el-button>
        <el-button type="success" v-if="store.canWrite" @click="openCreate">新增</el-button>
      </div>

      <el-table :data="list" v-loading="loading" stripe border style="margin-top: 12px" max-height="620">
        <el-table-column prop="id" label="ID" width="70" />
        <el-table-column prop="region_name" label="地区" width="110" />
        <el-table-column prop="year" label="年" width="70" />
        <el-table-column prop="month" label="月" width="60" />
        <el-table-column prop="gdp" label="GDP" width="100" />
        <el-table-column prop="population" label="人口" width="90" />
        <el-table-column prop="industry" label="工业" width="90" />
        <el-table-column prop="agriculture" label="农业" width="90" />
        <el-table-column prop="service" label="服务业" width="90" />
        <el-table-column prop="investment" label="投资" width="90" />
        <el-table-column prop="consumption" label="消费" width="90" />
        <el-table-column prop="tourism" label="旅游" width="90" />
        <el-table-column prop="category" label="类别" width="90" />
        <el-table-column label="操作" width="150" fixed="right" v-if="store.canWrite">
          <template #default="{ row }">
            <el-button link type="primary" @click="openEdit(row)">编辑</el-button>
            <el-button link type="danger" @click="onDelete(row)">删除</el-button>
          </template>
        </el-table-column>
      </el-table>

      <div class="pager">
        <el-pagination
          v-model:current-page="page"
          v-model:page-size="pageSize"
          :total="total"
          layout="total, sizes, prev, pager, next"
          :page-sizes="[10, 20, 50, 100]"
          @current-change="load"
          @size-change="load"
        />
      </div>
    </el-card>

    <el-dialog v-model="visible" :title="editing ? '编辑指标' : '新增指标'" width="720px">
      <el-form :model="form" label-width="90px" class="grid-form">
        <el-form-item label="地区">
          <el-select v-model="form.region_code" style="width: 100%">
            <el-option v-for="r in regions" :key="r.code" :label="r.name" :value="r.code" />
          </el-select>
        </el-form-item>
        <el-form-item label="年份"><el-input-number v-model="form.year" :min="2010" :max="2030" style="width:100%" /></el-form-item>
        <el-form-item label="月份"><el-input-number v-model="form.month" :min="1" :max="12" style="width:100%" /></el-form-item>
        <el-form-item label="类别">
          <el-select v-model="form.category" style="width:100%">
            <el-option label="overview" value="overview" />
            <el-option label="monthly" value="monthly" />
          </el-select>
        </el-form-item>
        <el-form-item label="GDP"><el-input-number v-model="form.gdp" :controls="false" style="width:100%" /></el-form-item>
        <el-form-item label="人口"><el-input-number v-model="form.population" :controls="false" style="width:100%" /></el-form-item>
        <el-form-item label="工业"><el-input-number v-model="form.industry" :controls="false" style="width:100%" /></el-form-item>
        <el-form-item label="农业"><el-input-number v-model="form.agriculture" :controls="false" style="width:100%" /></el-form-item>
        <el-form-item label="服务业"><el-input-number v-model="form.service" :controls="false" style="width:100%" /></el-form-item>
        <el-form-item label="投资"><el-input-number v-model="form.investment" :controls="false" style="width:100%" /></el-form-item>
        <el-form-item label="消费"><el-input-number v-model="form.consumption" :controls="false" style="width:100%" /></el-form-item>
        <el-form-item label="旅游"><el-input-number v-model="form.tourism" :controls="false" style="width:100%" /></el-form-item>
        <el-form-item label="备注" class="full"><el-input v-model="form.remark" /></el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="visible = false">取消</el-button>
        <el-button type="primary" :loading="saving" @click="onSave">保存</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { onMounted, reactive, ref } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { getIndicators, createIndicator, updateIndicator, deleteIndicator, getRegions } from '@/api'
import { useUserStore } from '@/stores/user'

const store = useUserStore()
const list = ref([])
const regions = ref([])
const loading = ref(false)
const saving = ref(false)
const page = ref(1)
const pageSize = ref(20)
const total = ref(0)
const visible = ref(false)
const editing = ref(null)
const query = reactive({ region_code: '', year: null })
const emptyForm = () => ({
  region_code: '410000', year: 2025, month: null, category: 'overview',
  gdp: null, population: null, industry: null, agriculture: null,
  service: null, investment: null, consumption: null, tourism: null, remark: ''
})
const form = reactive(emptyForm())

async function load() {
  loading.value = true
  try {
    const params = { page: page.value, pageSize: pageSize.value }
    if (query.region_code) params.region_code = query.region_code
    if (query.year) params.year = query.year
    const res = await getIndicators(params)
    list.value = res.data.list
    total.value = res.data.total
  } finally {
    loading.value = false
  }
}

function openCreate() {
  editing.value = null
  Object.assign(form, emptyForm())
  visible.value = true
}

function openEdit(row) {
  editing.value = row
  Object.assign(form, {
    region_code: row.region_code,
    year: row.year,
    month: row.month,
    category: row.category,
    gdp: row.gdp,
    population: row.population,
    industry: row.industry,
    agriculture: row.agriculture,
    service: row.service,
    investment: row.investment,
    consumption: row.consumption,
    tourism: row.tourism,
    remark: row.remark || ''
  })
  visible.value = true
}

async function onSave() {
  saving.value = true
  try {
    if (editing.value) {
      await updateIndicator(editing.value.id, { ...form })
      ElMessage.success('更新成功')
    } else {
      await createIndicator({ ...form })
      ElMessage.success('新增成功')
    }
    visible.value = false
    load()
  } finally {
    saving.value = false
  }
}

async function onDelete(row) {
  await ElMessageBox.confirm('确认删除该条记录？', '提示', { type: 'warning' })
  await deleteIndicator(row.id)
  ElMessage.success('已删除')
  load()
}

onMounted(async () => {
  const res = await getRegions()
  regions.value = res.data
  load()
})
</script>

<style scoped>
.toolbar { display: flex; gap: 8px; flex-wrap: wrap; align-items: center; }
.pager { margin-top: 14px; display: flex; justify-content: flex-end; }
.grid-form {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 0 12px;
}
.grid-form .full { grid-column: 1 / -1; }
</style>
