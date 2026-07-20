<template>
  <div class="region-select">
    <span class="label">选择地区</span>
    <el-select
      :model-value="regionStore.selectedCode"
      filterable
      placeholder="河南省 / 各地市"
      class="select"
      @change="onChange"
    >
      <el-option
        v-for="r in regionStore.options"
        :key="r.code"
        :label="r.name"
        :value="r.code"
      />
    </el-select>
    <el-button v-if="!regionStore.isProvince" text type="primary" @click="onChange('410000')">
      回到全省
    </el-button>
    <el-button
      v-if="!regionStore.isProvince"
      type="primary"
      plain
      size="small"
      @click="goCityScreen"
    >
      进入专题大屏
    </el-button>
  </div>
</template>

<script setup>
import { onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { useRegionStore } from '@/stores/region'

const emit = defineEmits(['change'])
const regionStore = useRegionStore()
const router = useRouter()

function onChange(code) {
  regionStore.select(code)
  emit('change', code)
}

function goCityScreen() {
  router.push(`/screen/city/${regionStore.selectedCode}`)
}

onMounted(() => {
  regionStore.loadRegions()
})
</script>

<style scoped>
.region-select {
  display: flex;
  align-items: center;
  gap: 10px;
  flex-wrap: wrap;
  padding: 8px 12px;
  margin-bottom: 0;
  border-radius: 10px;
  background: var(--theme-panel-bg, rgba(12, 36, 68, 0.75));
  border: 1px solid var(--theme-panel-border, rgba(64, 158, 255, 0.28));
}
.label {
  color: var(--theme-muted, #9ec3e6);
  font-size: 13px;
  white-space: nowrap;
}
.select {
  width: 200px;
}
:deep(.el-select__wrapper) {
  background: rgba(255, 255, 255, 0.06);
  box-shadow: 0 0 0 1px color-mix(in srgb, var(--theme-primary, #409eff) 40%, transparent) inset;
}
:deep(.el-select__placeholder),
:deep(.el-select__selected-item) {
  color: var(--theme-text, #d7ecff);
}
</style>
