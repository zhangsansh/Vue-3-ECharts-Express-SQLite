<template>
  <div class="page theme-map">
    <RegionSelect @change="onRegionChange" />
    <div class="kpis">
      <div class="kpi" v-for="(k, idx) in kpis" :key="k.label" :style="{ borderColor: kpiColors[idx] }">
        <div class="val" :style="{ color: kpiColors[idx] }">{{ k.value }}<small>{{ k.unit }}</small></div>
        <div class="lab">{{ k.label }}</div>
      </div>
    </div>

    <div class="grid">
      <Panel title="地市 GDP 排名（分区配色）">
        <div ref="rankRef" class="chart-box" />
      </Panel>

      <CenterMap
        effect="ripple"
        theme-key="map"
        title="中心地图 · 涟漪散点"
        :map-list="mapData"
        :focus-code="regionStore.selectedCode"
        metric="gdp"
        @region-click="onRegionClick"
      />

      <Panel title="产业结构占比">
        <div ref="pieRef" class="chart-box" />
      </Panel>
    </div>
  </div>
</template>

<script setup>
import { computed, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import * as echarts from 'echarts'
import Panel from '@/components/Panel.vue'
import RegionSelect from '@/components/RegionSelect.vue'
import CenterMap from '@/components/CenterMap.vue'
import { getMapData, getOverview } from '@/api'
import { useChart } from '@/composables/useChart'
import { useRegionStore } from '@/stores/region'
import { getRegionColor, PAGE_THEMES } from '@/utils/themes'

const router = useRouter()
const regionStore = useRegionStore()
const theme = PAGE_THEMES.map
const rankRef = ref(null)
const pieRef = ref(null)
const mapData = ref([])
const overview = ref(null)
const year = ref(2025)

const kpiColors = ['#42a5f5', '#26c6da', '#66bb6a', '#ffca28', '#ff7043', '#ab47bc']

const kpis = computed(() => {
  const c = overview.value?.current || {}
  return [
    { label: '地区生产总值', value: fmt(c.gdp), unit: '亿元' },
    { label: '常住人口', value: fmt(c.population), unit: '万人' },
    { label: '固定资产投资', value: fmt(c.investment), unit: '亿元' },
    { label: '社会消费品零售', value: fmt(c.consumption), unit: '亿元' },
    { label: '旅游收入', value: fmt(c.tourism), unit: '亿元' },
    { label: '居民人均收入', value: fmt(c.income), unit: '元' }
  ]
})

function fmt(n) {
  if (n == null) return '--'
  return Number(n).toLocaleString('zh-CN', { maximumFractionDigits: 1 })
}

useChart(rankRef, () => {
  const list = [...(mapData.value || [])].sort((a, b) => (b.gdp || 0) - (a.gdp || 0)).slice(0, 10)
  return {
    grid: { left: 88, right: 24, top: 16, bottom: 24 },
    tooltip: { trigger: 'axis' },
    xAxis: { type: 'value', axisLabel: { color: theme.muted }, splitLine: { lineStyle: { color: 'rgba(64,158,255,0.12)' } } },
    yAxis: { type: 'category', data: list.map((i) => i.name).reverse(), axisLabel: { color: theme.text } },
    series: [{
      type: 'bar',
      data: list.map((i) => ({
        value: i.gdp || 0,
        itemStyle: {
          borderRadius: [0, 6, 6, 0],
          color: new echarts.graphic.LinearGradient(0, 0, 1, 0, [
            { offset: 0, color: getRegionColor(i.code, theme.primary) + '88' },
            { offset: 1, color: getRegionColor(i.code, theme.secondary) }
          ])
        }
      })).reverse(),
      barWidth: 12
    }]
  }
}, [mapData])

useChart(pieRef, () => {
  const c = overview.value?.current || {}
  return {
    tooltip: { trigger: 'item' },
    legend: { bottom: 0, textStyle: { color: theme.muted } },
    series: [{
      type: 'pie',
      radius: ['42%', '68%'],
      center: ['50%', '45%'],
      label: { color: theme.text },
      data: [
        { name: '第一产业', value: c.agriculture || 0, itemStyle: { color: '#66bb6a' } },
        { name: '第二产业', value: c.industry || 0, itemStyle: { color: '#42a5f5' } },
        { name: '第三产业', value: c.service || 0, itemStyle: { color: '#26c6da' } }
      ],
      itemStyle: { borderRadius: 4, borderColor: '#071628', borderWidth: 2 }
    }]
  }
}, [overview])

async function loadOverview() {
  const code = regionStore.selectedCode
  const [mapRes, ovRes] = await Promise.all([
    getMapData({ year: year.value }),
    getOverview({ region_code: code, year: year.value })
  ])
  year.value = mapRes.data.year
  mapData.value = mapRes.data.list
  overview.value = ovRes.data
}

function onRegionChange() {
  loadOverview()
}

function onRegionClick({ code }) {
  if (!code || code === '410000') return
  regionStore.select(code)
  // 进入对应地市专题页（中心会展示该地区地图）
  router.push(`/screen/city/${code}`)
}

onMounted(async () => {
  await regionStore.loadRegions()
  await loadOverview()
})
</script>

<style scoped>
.page { display: flex; flex-direction: column; gap: 12px; height: calc(100vh - 100px); min-height: 720px; }
.kpis { display: grid; grid-template-columns: repeat(6, 1fr); gap: 10px; }
.kpi {
  background: linear-gradient(180deg, rgba(18,48,88,0.9), rgba(10,28,54,0.9));
  border: 1px solid;
  border-radius: 10px;
  padding: 12px 14px;
}
.kpi .val { font-size: 22px; font-weight: 700; }
.kpi .val small { font-size: 12px; margin-left: 4px; color: #8eb6d8; }
.kpi .lab { margin-top: 4px; color: #9ec3e6; font-size: 13px; }
.grid {
  flex: 1;
  min-height: 0;
  display: grid;
  grid-template-columns: 1fr 1.5fr 1fr;
  gap: 12px;
}
.chart-box { width: 100%; height: 100%; min-height: 280px; }
@media (max-width: 1200px) {
  .page { height: auto; }
  .kpis { grid-template-columns: repeat(2, 1fr); }
  .grid { grid-template-columns: 1fr; }
}
</style>
