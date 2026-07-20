<template>
  <div class="page" v-loading="loading">
    <div class="head">
      <el-button text type="primary" @click="backToMap">← 返回全省地图</el-button>
      <h2>{{ cityName }} 数据可视化专题大屏</h2>
      <span class="year">数据年份：{{ year }}</span>
    </div>

    <div class="kpis">
      <div
        class="kpi"
        v-for="(k, idx) in kpis"
        :key="k.label"
        :style="{ borderColor: kpiColors[idx], '--kpi': kpiColors[idx] }"
      >
        <div class="val">{{ k.value }}<small>{{ k.unit }}</small></div>
        <div class="lab">{{ k.label }}</div>
      </div>
    </div>

    <div class="grid">
      <div class="side">
        <Panel title="年度 GDP / 投资 / 消费趋势">
          <div ref="trendRef" class="chart-box" />
        </Panel>
        <Panel title="产业结构">
          <div ref="pieRef" class="chart-box" />
        </Panel>
      </div>

      <DistrictMap
        :city-code="code"
        :city-name="cityName"
        :title="`${cityName} · 完整二级区县地图`"
      />

      <div class="side">
        <Panel title="月度 GDP 走势">
          <div ref="monthRef" class="chart-box" />
        </Panel>
        <Panel title="堆叠柱：工业 / 农业 / 服务业">
          <div ref="stackRef" class="chart-box" />
        </Panel>
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed, onMounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import * as echarts from 'echarts'
import Panel from '@/components/Panel.vue'
import DistrictMap from '@/components/DistrictMap.vue'
import { getOverview, getSeries, getRegions, getMapData } from '@/api'
import { useChart } from '@/composables/useChart'
import { useRegionStore } from '@/stores/region'
import { getRegionColor } from '@/utils/themes'

const route = useRoute()
const router = useRouter()
const regionStore = useRegionStore()

const loading = ref(false)
const overview = ref(null)
const stackBars = ref([])
const mapData = ref([])
const cityName = ref('')
const year = ref('')

const code = computed(() => String(route.params.code || ''))
const accent = computed(() => getRegionColor(code.value, '#42a5f5'))
const kpiColors = computed(() => [
  accent.value,
  '#26c6da',
  '#66bb6a',
  '#ab47bc',
  '#ffca28',
  '#ff7043'
])

const kpis = computed(() => {
  const c = overview.value?.current || {}
  return [
    { label: 'GDP', value: fmt(c.gdp), unit: '亿元' },
    { label: '人口', value: fmt(c.population), unit: '万人' },
    { label: '工业', value: fmt(c.industry), unit: '亿元' },
    { label: '服务业', value: fmt(c.service), unit: '亿元' },
    { label: '投资', value: fmt(c.investment), unit: '亿元' },
    { label: '旅游', value: fmt(c.tourism), unit: '亿元' }
  ]
})

function fmt(n) {
  if (n == null) return '--'
  return Number(n).toLocaleString('zh-CN', { maximumFractionDigits: 1 })
}

const trendRef = ref(null)
const pieRef = ref(null)
const monthRef = ref(null)
const stackRef = ref(null)

useChart(trendRef, () => {
  const y = overview.value?.yearly || []
  return {
    tooltip: { trigger: 'axis' },
    legend: { data: ['GDP', '投资', '消费'], textStyle: { color: '#9ec3e6' } },
    grid: { left: 48, right: 20, top: 40, bottom: 28 },
    xAxis: { type: 'category', data: y.map((i) => i.year), axisLabel: { color: '#8eb6d8' } },
    yAxis: { type: 'value', axisLabel: { color: '#8eb6d8' }, splitLine: { lineStyle: { color: 'rgba(64,158,255,0.12)' } } },
    series: [
      { name: 'GDP', type: 'line', smooth: true, data: y.map((i) => i.gdp), areaStyle: { opacity: 0.18 }, itemStyle: { color: accent.value } },
      { name: '投资', type: 'line', smooth: true, data: y.map((i) => i.investment), itemStyle: { color: '#26c6da' } },
      { name: '消费', type: 'line', smooth: true, data: y.map((i) => i.consumption), itemStyle: { color: '#ffca28' } }
    ]
  }
}, [overview, accent])

useChart(pieRef, () => {
  const c = overview.value?.current || {}
  return {
    tooltip: { trigger: 'item' },
    series: [{
      type: 'pie',
      radius: ['35%', '65%'],
      roseType: 'radius',
      label: { color: '#cfe8ff' },
      data: [
        { name: '农业', value: c.agriculture || 0, itemStyle: { color: '#66bb6a' } },
        { name: '工业', value: c.industry || 0, itemStyle: { color: accent.value } },
        { name: '服务业', value: c.service || 0, itemStyle: { color: '#26c6da' } }
      ]
    }]
  }
}, [overview, accent])

useChart(monthRef, () => {
  const m = overview.value?.monthly || []
  return {
    tooltip: { trigger: 'axis' },
    grid: { left: 48, right: 16, top: 24, bottom: 28 },
    xAxis: {
      type: 'category',
      data: m.map((i) => `${i.year}-${String(i.month).padStart(2, '0')}`),
      axisLabel: { color: '#8eb6d8', rotate: 30 }
    },
    yAxis: { type: 'value', axisLabel: { color: '#8eb6d8' }, splitLine: { lineStyle: { color: 'rgba(64,158,255,0.12)' } } },
    series: [{
      type: 'bar',
      data: m.map((i) => i.gdp),
      itemStyle: {
        color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
          { offset: 0, color: accent.value },
          { offset: 1, color: '#0d47a1' }
        ])
      }
    }]
  }
}, [overview, accent])

useChart(stackRef, () => {
  const years = [...new Set(stackBars.value.map((i) => i.x_value))].sort()
  const cats = ['工业', '农业', '服务业']
  const colors = [accent.value, '#66bb6a', '#26c6da']
  return {
    tooltip: { trigger: 'axis' },
    legend: { textStyle: { color: '#9ec3e6' } },
    grid: { left: 48, right: 16, top: 40, bottom: 28 },
    xAxis: { type: 'category', data: years, axisLabel: { color: '#8eb6d8' } },
    yAxis: { type: 'value', axisLabel: { color: '#8eb6d8' }, splitLine: { lineStyle: { color: 'rgba(64,158,255,0.12)' } } },
    series: cats.map((name, idx) => ({
      name,
      type: 'bar',
      stack: 't',
      itemStyle: { color: colors[idx] },
      data: years.map((y) => stackBars.value.find((i) => i.label === name && i.x_value === y)?.y_value || 0)
    }))
  }
}, [stackBars, accent])

function backToMap() {
  regionStore.select('410000')
  router.push('/screen/map')
}

async function load() {
  if (!code.value) return
  loading.value = true
  // 同步全局地区选择，保证地图与其它页一致
  regionStore.select(code.value)
  try {
    const [ov, regions, stack, mapRes] = await Promise.all([
      getOverview({ region_code: code.value }),
      getRegions(),
      getSeries({ region_code: code.value, series_type: 'stack_bar' }),
      getMapData({})
    ])
    overview.value = ov.data
    year.value = ov.data.year
    cityName.value = regions.data.find((r) => r.code === code.value)?.name
      || ov.data.current?.region_name
      || code.value
    stackBars.value = stack.data || []
    mapData.value = mapRes.data?.list || []
  } finally {
    loading.value = false
  }
}

onMounted(async () => {
  await regionStore.loadRegions()
  await load()
})
watch(code, load)
</script>

<style scoped>
.page {
  display: flex;
  flex-direction: column;
  gap: 12px;
  height: calc(100vh - 100px);
  min-height: 720px;
}
.head {
  display: flex;
  align-items: center;
  gap: 12px;
}
.head h2 { font-size: 20px; flex: 1; }
.year { color: #8eb6d8; font-size: 13px; }
.kpis {
  display: grid;
  grid-template-columns: repeat(6, 1fr);
  gap: 10px;
}
.kpi {
  background: linear-gradient(180deg, rgba(18,48,88,0.9), rgba(10,28,54,0.9));
  border: 1px solid;
  border-radius: 10px;
  padding: 12px 14px;
}
.kpi .val {
  font-size: 22px;
  font-weight: 700;
  color: var(--kpi, #5ce1ff);
}
.kpi .val small { font-size: 12px; margin-left: 4px; color: #8eb6d8; }
.kpi .lab { margin-top: 4px; color: #9ec3e6; font-size: 13px; }
.grid {
  flex: 1;
  min-height: 0;
  display: grid;
  grid-template-columns: 1fr 1.4fr 1fr;
  gap: 12px;
}
.side {
  display: grid;
  grid-template-rows: 1fr 1fr;
  gap: 12px;
  min-height: 0;
}
.chart-box { width: 100%; height: 100%; min-height: 200px; }
@media (max-width: 1200px) {
  .page { height: auto; }
  .kpis { grid-template-columns: repeat(2, 1fr); }
  .grid { grid-template-columns: 1fr; }
  .chart-box { min-height: 280px; }
}
</style>
