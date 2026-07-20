<template>
  <div>
    <el-card shadow="never">
      <template #header>SQLite 数据库连接设置</template>
      <el-descriptions :column="1" border v-loading="loading">
        <el-descriptions-item label="当前路径">{{ info.path }}</el-descriptions-item>
        <el-descriptions-item label="默认路径">{{ info.defaultPath }}</el-descriptions-item>
        <el-descriptions-item label="文件存在">{{ info.exists ? '是' : '否' }}</el-descriptions-item>
        <el-descriptions-item label="文件大小">{{ formatSize(info.size) }}</el-descriptions-item>
        <el-descriptions-item label="数据表">
          <el-tag v-for="t in info.tables || []" :key="t" style="margin: 2px" size="small">{{ t }}</el-tag>
        </el-descriptions-item>
      </el-descriptions>

      <el-divider />

      <el-form label-width="110px" style="max-width: 640px">
        <el-form-item label="数据库路径">
          <el-input v-model="dbPath" placeholder="例如: C:/data/henan.db 或相对路径" />
        </el-form-item>
        <el-form-item>
          <el-button type="primary" :loading="connecting" @click="onConnect">连接 / 切换</el-button>
          <el-button @click="dbPath = info.defaultPath">填入默认路径</el-button>
          <el-button type="danger" plain :loading="resetting" @click="onReset">重置并重新初始化</el-button>
        </el-form-item>
      </el-form>
      <el-alert
        type="info"
        :closable="false"
        title="说明"
        description="仅管理员可修改数据库连接。切换路径后会自动建表并写入演示数据（若为空）。重置会清空当前库中的业务数据。"
      />
    </el-card>
  </div>
</template>

<script setup>
import { onMounted, ref } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { getDbInfo, connectDb, resetDb } from '@/api'

const info = ref({})
const dbPath = ref('')
const loading = ref(false)
const connecting = ref(false)
const resetting = ref(false)

function formatSize(n) {
  if (!n && n !== 0) return '-'
  if (n < 1024) return n + ' B'
  if (n < 1024 * 1024) return (n / 1024).toFixed(1) + ' KB'
  return (n / 1024 / 1024).toFixed(2) + ' MB'
}

async function load() {
  loading.value = true
  try {
    const res = await getDbInfo()
    info.value = res.data
    dbPath.value = res.data.path
  } finally {
    loading.value = false
  }
}

async function onConnect() {
  connecting.value = true
  try {
    await connectDb({ dbPath: dbPath.value })
    ElMessage.success('数据库连接成功')
    await load()
  } finally {
    connecting.value = false
  }
}

async function onReset() {
  await ElMessageBox.confirm('将清空当前数据库并重新写入演示数据，确认继续？', '危险操作', { type: 'warning' })
  resetting.value = true
  try {
    await resetDb()
    ElMessage.success('已重置')
    await load()
  } finally {
    resetting.value = false
  }
}

onMounted(load)
</script>
