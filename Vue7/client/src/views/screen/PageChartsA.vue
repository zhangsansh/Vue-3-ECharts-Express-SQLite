<template>
  <div class="page">
    <RegionSelect @change="loadData" />
    <div class="grid">
      <Panel :title="`大数据量面积图（${regionName}）`">
        <div ref="largeAreaRef" class="chart-box" />
      </Panel>

      <CenterMap
        effect="flyline"
        theme-key="chartsA"
        :title="`中心地图 · 城市飞线（${regionName}）`"
        :map-list="mapData"
        :focus-code="code"
        metric="gdp"
        @region-click="onRegionClick"
      />

      <div class="side">
        <Panel :title="`渐变堆叠（${regionName}）`">
          <div ref="stackAreaRef" class="chart-box" />
        </Panel>
        <Panel :title="`缓动增长（${regionName}）`">
          <div ref="easingRef" class="chart-box" />
        </Panel>
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed, onMounted, onBeforeUnmount, ref } from 'vue'
import { useRouter } from 'vue-router'
import * as echarts from 'echarts'
import Panel from '@/components/Panel.vue'
import RegionSelect from '@/components/RegionSelect.vue'
import CenterMap from '@/components/CenterMap.vue'
import { getSeries, getOverview, getMapData } from '@/api'
import { useChart } from '@/composables/useChart'
import { useRegionStore } from '@/stores/region'
import { PAGE_THEMES, getRegionColor } from '@/utils/themes'

const router = useRouter()
const regionStore = useRegionStore()
const theme = PAGE_THEMES.chartsA
const regionName = computed(() => regionStore.selectedName)
const code = computed(() => regionStore.selectedCode)

const largeAreaRef = ref(null)
const stackAreaRef = ref(null)
const easingRef = ref(null)
const largeSeries = ref([])
const stackSeries = ref([])
const yearly = ref([])
const mapData = ref([])
let easingTimer = null

useChart(largeAreaRef, () => {
  const a = largeSeries.value.filter((i) => i.label === '趋势A')
  const b = largeSeries.value.filter((i) => i.label === '趋势B')
  const tint = regionStore.isProvince ? theme.primary : getRegionColor(code.value, theme.primary)
  return {
    animation: false,
    tooltip: { trigger: 'axis' },
    legend: { data: ['趋势A', '趋势B'], textStyle: { color: theme.muted } },
    grid: { left: 44, right: 16, top: 36, bottom: 36 },
    dataZoom: [{ type: 'inside' }, { type: 'slider', height: 16, bottom: 6 }],
    xAxis: { type: 'category', data: a.map((i) => i.x_value), boundaryGap: false, axisLabel: { color: theme.muted } },
    yAxis: { type: 'value', axisLabel: { color: theme.muted }, splitLine: { lineStyle: { color: 'rgba(38,166,154,0.15)' } } },
    series: [
      {
        name: '趋势A', type: 'line', showSymbol: false, sampling: 'lttb',
        areaStyle: { color: tint + '55' }, lineStyle: { width: 1.5, color: tint },
        data: a.map((i) => i.y_value)
      },
      {
        name: '趋势B', type: 'line', showSymbol: false, sampling: 'lttb',
        areaStyle: { color: theme.secondary + '44' }, lineStyle: { width: 1.5, color: theme.secondary },
        data: b.map((i) => i.y_value)
      }
    ]
  }
}, [largeSeries, code])

useChart(stackAreaRef, () => {
  const labels = ['第一产业', '第二产业', '第三产业']
  const xs = [...new Set(stackSeries.value.map((i) => i.x_value))]
  const colors = theme.chart
  return {
    tooltip: { trigger: 'axis' },
    legend: { data: labels, textStyle: { color: theme.muted } },
    grid: { left: 44, right: 12, top: 36, bottom: 24 },
    xAxis: { type: 'category', data: xs, boundaryGap: false, axisLabel: { color: theme.muted } },
    yAxis: { type: 'value', axisLabel: { color: theme.muted }, splitLine: { lineStyle: { color: 'rgba(38,166,154,0.12)' } } },
    series: labels.map((name, idx) => ({
      name, type: 'line', stack: 'Total', smooth: true, showSymbol: false,
      areaStyle: {
        color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
          { offset: 0, color: colors[idx] + '99' },
          { offset: 1, color: 'rgba(0,0,0,0)' }
        ])
      },
      lineStyle: { width: 2, color: colors[idx] },
      data: xs.map((x) => stackSeries.value.find((i) => i.label === name && i.x_value === x)?.y_value || 0)
    }))
  }
}, [stackSeries])

const { chart: easingChart, render: renderEasing } = useChart(easingRef, () => ({
  tooltip: { trigger: 'axis' },
  grid: { left: 44, right: 12, top: 24, bottom: 24 },
  xAxis: { type: 'category', data: yearly.value.map((i) => i.year), axisLabel: { color: theme.muted } },
  yAxis: { type: 'value', axisLabel: { color: theme.muted }, splitLine: { lineStyle: { color: 'rgba(38,166,154,0.12)' } } },
  series: [{
    type: 'line',
    data: yearly.value.map((i) => i.gdp),
    smooth: true,
    symbol: 'circle',
    symbolSize: 9,
    lineStyle: { width: 3, color: theme.accent },
    itemStyle: { color: theme.accent },
    areaStyle: {
      color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
        { offset: 0, color: theme.accent + '66' },
        { offset: 1, color: 'rgba(0,0,0,0)' }
      ])
    },
    animationDuration: 2200,
    animationEasing: 'elasticOut'
  }]
}), [yearly])

function onRegionClick({ code: c }) {
  if (!c || c === '410000') return
  regionStore.select(c)
  // 进入地市专题页，中心展示完整二级区县地图
  router.push(`/screen/city/${c}`)
}

async function loadData() {
  const regionCode = code.value
  try {
    const [largeRes, stackRes, ovRes, mapRes] = await Promise.all([
      getSeries({ region_code: regionCode, series_type: 'area_large' }),
      getSeries({ region_code: regionCode, series_type: 'stack_area' }),
      getOverview({ region_code: regionCode }),
      getMapData({})
    ])
    largeSeries.value = largeRes.data || []
    stackSeries.value = stackRes.data || []
    yearly.value = ovRes.data?.yearly || []
    mapData.value = mapRes.data?.list || []
  } catch (_) {}
  renderEasing()
}

onMounted(async () => {
  await regionStore.loadRegions()
  await loadData()
  const easings = ['quadraticOut', 'cubicOut', 'elasticOut', 'bounceOut']
  let idx = 0
  easingTimer = setInterval(() => {
    idx = (idx + 1) % easings.length
    easingChart.value?.setOption({
      series: [{ animationEasing: easings[idx], data: [...yearly.value.map((i) => i.gdp)] }]
    })
  }, 3500)
})
onBeforeUnmount(() => clearInterval(easingTimer))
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
.chart-box { width: 100%; height: 100%; min-height: 220px; }
@media (max-width: 1200px) {
  .page { height: auto; }
  .grid { grid-template-columns: 1fr; }
}
</style>
