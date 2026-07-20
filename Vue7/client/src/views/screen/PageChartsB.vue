<template>
  <div class="page">
    <RegionSelect @change="loadData" />
    <div class="grid">
      <div class="side">
        <Panel :title="matrixTitle">
          <div ref="matrixRef" class="chart-box" />
        </Panel>
        <Panel :title="`堆叠归一化（${regionName}）`">
          <div ref="stackNormRef" class="chart-box" />
        </Panel>
      </div>

      <CenterMap
        effect="heatmap"
        theme-key="chartsB"
        :title="`中心地图 · 热力脉冲（${regionName}）`"
        :map-list="mapData"
        :focus-code="code"
        metric="gdp"
        @region-click="onRegionClick"
      />

      <div class="side">
        <Panel :title="`堆叠绝对值（${regionName}）`">
          <div ref="stackAbsRef" class="chart-box" />
        </Panel>
        <Panel :title="`阶梯瀑布（${regionName}）`">
          <div ref="waterfallRef" class="chart-box" />
        </Panel>
      </div>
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
import { getSeries, getMapData } from '@/api'
import { useChart } from '@/composables/useChart'
import { useRegionStore } from '@/stores/region'
import { PAGE_THEMES, getRegionColor } from '@/utils/themes'

const router = useRouter()
const regionStore = useRegionStore()
const theme = PAGE_THEMES.chartsB
const regionName = computed(() => regionStore.selectedName)
const code = computed(() => regionStore.selectedCode)
const matrixTitle = computed(() =>
  regionStore.isProvince ? '矩阵微型趋势（各地市）' : `矩阵微型趋势（${regionName.value}）`
)

const matrixRef = ref(null)
const stackNormRef = ref(null)
const stackAbsRef = ref(null)
const waterfallRef = ref(null)

const cities = ref([])
const miniLines = ref([])
const stackBars = ref([])
const waterfall = ref([])
const mapData = ref([])

useChart(matrixRef, () => {
  const hours = Array.from({ length: 12 }, (_, i) => String(i + 1))
  let names = []
  let rows = []
  if (regionStore.isProvince) {
    names = cities.value.slice(0, 12).map((c) => c.name)
    rows = cities.value.slice(0, 12)
  } else {
    names = ['GDP', '工业', '服务业', '消费', '投资', '旅游']
    rows = names.map((n) => ({ code: code.value, name: n }))
  }
  const data = []
  names.forEach((_, yi) => {
    const row = rows[yi]
    hours.forEach((h, xi) => {
      let val = 0
      if (regionStore.isProvince) {
        val = miniLines.value.find((i) => i.region_code === row?.code && i.x_value === h)?.y_value || 0
      } else {
        const base = miniLines.value.find((i) => i.region_code === code.value && i.x_value === h)?.y_value || 50
        val = base * (0.7 + (yi % 5) * 0.12) + Math.sin(xi + yi) * 5
      }
      data.push([xi, yi, Math.round(val)])
    })
  })
  return {
    tooltip: { position: 'top' },
    grid: { left: 72, right: 12, top: 12, bottom: 36 },
    xAxis: { type: 'category', data: hours, splitArea: { show: true }, axisLabel: { color: theme.muted } },
    yAxis: { type: 'category', data: names, axisLabel: { color: theme.text, fontSize: 11 } },
    visualMap: {
      min: 0, max: 120, calculable: true, orient: 'horizontal', left: 'center', bottom: 0,
      textStyle: { color: theme.muted },
      inRange: { color: theme.visualMap }
    },
    series: [{ type: 'heatmap', data, label: { show: false } }]
  }
}, [cities, miniLines, code])

function buildStackOption(percent = false) {
  const years = [...new Set(stackBars.value.map((i) => i.x_value))].sort()
  const cats = ['工业', '农业', '服务业']
  const colors = theme.chart
  const series = cats.map((name, idx) => ({
    name,
    type: 'bar',
    stack: 'total',
    itemStyle: { color: colors[idx] },
    data: years.map((y) => {
      const rows = stackBars.value.filter((i) => i.label === name && i.x_value === y)
      const sum = rows.reduce((a, b) => a + (b.y_value || 0), 0) / Math.max(rows.length, 1)
      return Number(sum.toFixed(1))
    })
  }))
  if (percent) {
    years.forEach((_, yi) => {
      const total = series.reduce((a, s) => a + s.data[yi], 0) || 1
      series.forEach((s) => { s.data[yi] = Number(((s.data[yi] / total) * 100).toFixed(1)) })
    })
  }
  return {
    tooltip: { trigger: 'axis' },
    legend: { textStyle: { color: theme.muted } },
    grid: { left: 44, right: 10, top: 36, bottom: 24 },
    xAxis: { type: 'category', data: years, axisLabel: { color: theme.muted } },
    yAxis: {
      type: 'value',
      max: percent ? 100 : undefined,
      axisLabel: { color: theme.muted, formatter: percent ? '{value}%' : '{value}' },
      splitLine: { lineStyle: { color: 'rgba(255,167,38,0.12)' } }
    },
    series
  }
}

useChart(stackNormRef, () => buildStackOption(true), [stackBars])
useChart(stackAbsRef, () => buildStackOption(false), [stackBars])

useChart(waterfallRef, () => {
  const items = waterfall.value.length ? waterfall.value : [
    { label: '期初', y_value: 500 }, { label: '工业', y_value: 120 }, { label: '服务', y_value: 180 },
    { label: '农业', y_value: 40 }, { label: '投资', y_value: 90 }, { label: '消费', y_value: 70 },
    { label: '出口', y_value: 35 }, { label: '成本', y_value: -60 }, { label: '期末', y_value: 0 }
  ]
  const labels = items.map((i) => i.label)
  const values = items.map((i) => i.y_value)
  const assist = []; const pos = []; const neg = []
  let acc = 0
  values.forEach((v, i) => {
    if (i === 0) { assist.push(0); pos.push(v); neg.push('-'); acc = v }
    else if (i === values.length - 1) { assist.push(0); pos.push(acc); neg.push('-') }
    else if (v >= 0) { assist.push(acc); pos.push(v); neg.push('-'); acc += v }
    else { assist.push(acc + v); pos.push('-'); neg.push(-v); acc += v }
  })
  const accent = regionStore.isProvince ? theme.primary : getRegionColor(code.value, theme.primary)
  return {
    tooltip: { trigger: 'axis' },
    legend: { data: ['增加', '减少'], textStyle: { color: theme.muted } },
    grid: { left: 44, right: 12, top: 36, bottom: 28 },
    xAxis: { type: 'category', data: labels, axisLabel: { color: theme.muted, rotate: 20 } },
    yAxis: { type: 'value', axisLabel: { color: theme.muted }, splitLine: { lineStyle: { color: 'rgba(255,167,38,0.12)' } } },
    series: [
      { name: '辅助', type: 'bar', stack: 'all', itemStyle: { color: 'transparent', borderColor: 'transparent' }, data: assist },
      {
        name: '增加', type: 'bar', stack: 'all',
        itemStyle: { color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [{ offset: 0, color: accent }, { offset: 1, color: theme.secondary }]) },
        data: pos, label: { show: true, position: 'top', color: theme.text, fontSize: 10 }
      },
      { name: '减少', type: 'bar', stack: 'all', itemStyle: { color: theme.danger }, data: neg }
    ]
  }
}, [waterfall, code])

function onRegionClick({ code: c }) {
  if (!c || c === '410000') return
  regionStore.select(c)
  router.push(`/screen/city/${c}`)
}

async function loadData() {
  await regionStore.loadRegions()
  cities.value = regionStore.cities
  const regionCode = code.value
  try {
    const [mapRes, miniRes, stackRes, waterRes] = await Promise.all([
      getMapData({}),
      regionStore.isProvince ? getSeries({ series_type: 'mini_line' }) : getSeries({ region_code: regionCode, series_type: 'mini_line' }),
      regionStore.isProvince ? getSeries({ series_type: 'stack_bar' }) : getSeries({ region_code: regionCode, series_type: 'stack_bar' }),
      getSeries({ region_code: regionCode, series_type: 'waterfall' })
    ])
    mapData.value = mapRes.data?.list || []
    if (!cities.value.length) cities.value = mapData.value
    miniLines.value = miniRes.data || []
    stackBars.value = stackRes.data || []
    waterfall.value = waterRes.data || []
  } catch (_) {}
}

onMounted(loadData)
</script>

<style scoped>
.page { display: flex; flex-direction: column; gap: 10px; height: calc(100vh - 100px); min-height: 720px; }
.grid {
  flex: 1;
  min-height: 0;
  display: grid;
  grid-template-columns: 1fr 1.35fr 1fr;
  gap: 12px;
}
.side { display: grid; grid-template-rows: 1fr 1fr; gap: 12px; min-height: 0; }
.chart-box { width: 100%; height: 100%; min-height: 200px; }
@media (max-width: 1200px) {
  .page { height: auto; }
  .grid { grid-template-columns: 1fr; }
}
</style>
