<template>
  <div class="wrap">
    <el-row :gutter="16">
      <el-col :xs="24" :md="12">
        <el-card shadow="never">
          <template #header>数据导出</template>
          <el-form label-width="80px">
            <el-form-item label="地区">
              <el-select v-model="exportForm.region_code" clearable placeholder="全部" style="width: 100%">
                <el-option v-for="r in regions" :key="r.code" :label="r.name" :value="r.code" />
              </el-select>
            </el-form-item>
            <el-form-item label="年份">
              <el-input-number v-model="exportForm.year" :min="2010" :max="2030" controls-position="right" style="width:100%" />
            </el-form-item>
            <el-button type="primary" :disabled="!store.canExport" :loading="exporting" @click="onExport">
              导出 Excel
            </el-button>
          </el-form>
          <p class="hint">导出 indicators 指标表，可用于备份或二次分析。</p>
        </el-card>
      </el-col>
      <el-col :xs="24" :md="12">
        <el-card shadow="never">
          <template #header>数据导入</template>
          <el-upload
            drag
            :auto-upload="false"
            :limit="1"
            accept=".xlsx,.xls,.csv"
            :on-change="onFileChange"
            :disabled="!store.canImport"
          >
            <el-icon class="el-icon--upload"><UploadFilled /></el-icon>
            <div class="el-upload__text">将 Excel 拖到此处，或<em>点击上传</em></div>
          </el-upload>
          <el-button type="success" style="margin-top: 12px" :disabled="!store.canImport || !file" :loading="importing" @click="onImport">
            开始导入
          </el-button>
          <p class="hint">Excel 需包含 region_code、year 等字段；编辑员及以上可导入。</p>
        </el-card>
      </el-col>
    </el-row>
  </div>
</template>

<script setup>
import { onMounted, reactive, ref } from 'vue'
import { ElMessage } from 'element-plus'
import { saveAs } from 'file-saver'
import { importIndicators, getRegions } from '@/api'
import { useUserStore } from '@/stores/user'
import http from '@/api/http'

const store = useUserStore()
const regions = ref([])
const file = ref(null)
const exporting = ref(false)
const importing = ref(false)
const exportForm = reactive({ region_code: '', year: null })

function onFileChange(f) {
  file.value = f.raw
}

async function onExport() {
  exporting.value = true
  try {
    const params = {}
    if (exportForm.region_code) params.region_code = exportForm.region_code
    if (exportForm.year) params.year = exportForm.year
    const res = await http.get('/export/indicators', { params, responseType: 'blob' })
    saveAs(new Blob([res]), `henan-indicators-${Date.now()}.xlsx`)
    ElMessage.success('导出成功')
  } finally {
    exporting.value = false
  }
}

async function onImport() {
  if (!file.value) return
  importing.value = true
  try {
    const fd = new FormData()
    fd.append('file', file.value)
    const res = await importIndicators(fd)
    ElMessage.success(`成功导入 ${res.data.imported} 条`)
    file.value = null
  } finally {
    importing.value = false
  }
}

onMounted(async () => {
  const res = await getRegions()
  regions.value = res.data
})
</script>

<style scoped>
.wrap :deep(.el-card) { margin-bottom: 16px; min-height: 280px; }
.hint { margin-top: 12px; color: #8090a0; font-size: 13px; line-height: 1.6; }
</style>
