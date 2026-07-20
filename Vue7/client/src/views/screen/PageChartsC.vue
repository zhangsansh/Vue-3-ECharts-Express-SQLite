<template>
  <div class="page">
    <RegionSelect @change="loadData" />
    <div class="grid">
      <Panel :title="`流式渲染与视觉映射（${regionName}）`">
        <div ref="streamRef" class="chart-box" />
      </Panel>

      <CenterMap
        effect="glowflow"
        theme-key="chartsC"
        :title="`中心地图 · 霓虹流光（${regionName}）`"
        :map-list="mapData"
        :focus-code="code"
        metric="tourism"
        @region-click="onRegionClick"
      />

      <Panel title="路网线图（分区流光）">
        <div ref="roadsRef" class="chart-box" />
      </Panel>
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
import { getSeries, getMapData } from '@/api'
import { useChart } from '@/composables/useChart'
import { ensureHenanMap, genStreamPoints, genRoadLines, CITY_CENTERS } from '@/utils/henanMap'
import { useRegionStore } from '@/stores/region'
import { PAGE_THEMES, getRegionColor } from '@/utils/themes'

const router = useRouter()
const regionStore = useRegionStore()
const theme = PAGE_THEMES.chartsC
const regionName = computed(() => regionStore.selectedName)
const code = computed(() => regionStore.selectedCode)

const streamRef = ref(null)
const roadsRef = ref(null)
const streamData = ref(genStreamPoints(48))
const mapData = ref([])
const roadLines = ref(genRoadLines(600))
const mapReady = ref(false)
let streamTimer = null

const { render: renderStream } = useChart(streamRef, () => {
  const groups = {}
  streamData.value.forEach((i) => {
    if (!groups[i.label]) groups[i.label] = []
    groups[i.label].push(Number(i.y_value) || 0)
  })
  const labels = Object.keys(groups)
  const len = Math.max(0, ...Object.values(groups).map((g) => g.length))
  const xs = Array.from({ length: len }, (_, i) => i + 1)
  const accent = regionStore.isProvince ? theme.primary : getRegionColor(code.value, theme.primary)
  return {
    backgroundColor: 'transparent',
    tooltip: { trigger: 'axis' },
    legend: { data: labels, textStyle: { color: theme.muted }, top: 4 },
    grid: { left: 44, right: 64, top: 36, bottom: 24 },
    visualMap: {
      show: true, top: 48, right: 6,
      pieces: [
        { gt: 0, lte: 30, color: theme.chart[0] },
        { gt: 30, lte: 55, color: theme.chart[1] },
        { gt: 55, color: theme.chart[2] }
      ],
      textStyle: { color: theme.muted }
    },
    xAxis: { type: 'category', data: xs, boundaryGap: false, axisLabel: { color: theme.muted } },
    yAxis: { type: 'value', min: 0, max: 100, axisLabel: { color: theme.muted }, splitLine: { lineStyle: { color: 'rgba(171,71,188,0.15)' } } },
    series: labels.map((name, idx) => ({
      name, type: 'line', showSymbol: false, smooth: true,
      data: groups[name],
      areaStyle: { opacity: 0.18 },
      lineStyle: { width: 2, color: [accent, theme.secondary, theme.accent][idx % 3] },
      itemStyle: { color: [accent, theme.secondary, theme.accent][idx % 3] }
    }))
  }
}, [streamData, code])

const { render: renderRoads } = useChart(roadsRef, () => {
  if (!mapReady.value) return null
  const focus = regionStore.isProvince
    ? null
    : (CITY_CENTERS.find((c) => c.code === code.value) || null)
  return {
    backgroundColor: 'transparent',
    animation: false,
    animationDurationUpdate: 500,
    geo: {
      map: 'henan',
      roam: true,
      zoom: focus ? 3.2 : 1.12,
      center: focus ? [focus.lng, focus.lat] : undefined,
      silent: true,
      itemStyle: {
        areaColor: '#180a2a',
        borderColor: theme.accent,
        borderWidth: 1.2,
        shadowColor: theme.primary,
        shadowBlur: 16
      },
      regions: CITY_CENTERS.map((c) => {
        const isFocus = focus && c.code === focus.code
        const color = getRegionColor(c.code, theme.primary)
        return {
          name: c.name,
          itemStyle: focus
            ? {
                areaColor: isFocus ? color : color + '30',
                borderColor: isFocus ? '#fff' : '#ffffff22',
                borderWidth: isFocus ? 2.5 : 0.5,
                opacity: isFocus ? 1 : 0.35
              }
            : { areaColor: color, borderColor: '#ffffff88', borderWidth: 1 }
        }
      })
    },
    series: [{
      type: 'lines',
      coordinateSystem: 'geo',
      data: roadLines.value,
      effect: {
        show: true,
        period: 6,
        trailLength: 0.5,
        symbol: 'circle',
        symbolSize: 3,
        color: '#fff'
      },
      lineStyle: {
        width: 0.9,
        opacity: 0.65,
        color: new echarts.graphic.LinearGradient(0, 0, 1, 0, [
          { offset: 0, color: theme.primary + '33' },
          { offset: 0.5, color: theme.secondary },
          { offset: 1, color: theme.accent + '44' }
        ])
      },
      progressive: 400,
      blendMode: 'lighter'
    }]
  }
}, [roadLines, mapReady, code])

function filterRoadsNearCity(allLines, cityCode) {
  const city = CITY_CENTERS.find((c) => c.code === cityCode)
  if (!city) return allLines.slice(0, 800)
  return allLines.filter((line) => {
    const [lng, lat] = line.coords?.[0] || []
    return lng != null && Math.abs(lng - city.lng) < 0.9 && Math.abs(lat - city.lat) < 0.8
  }).slice(0, 1200)
}

function onRegionClick({ code: c }) {
  if (!c || c === '410000') return
  regionStore.select(c)
  router.push(`/screen/city/${c}`)
}

async function loadData() {
  await regionStore.loadRegions()
  const regionCode = code.value
  try {
    const [streamRes, mapRes, roadRes] = await Promise.all([
      getSeries({ region_code: regionCode, series_type: 'stream' }),
      getMapData({}),
      getSeries({ region_code: '410000', series_type: 'road_line' })
    ])
    streamData.value = streamRes.data?.length ? streamRes.data : genStreamPoints(48)
    mapData.value = mapRes.data?.list || []
    let parsed = []
    if (roadRes.data?.length) {
      parsed = roadRes.data.map((r) => {
        try {
          const coords = JSON.parse(r.extra)
          if (Array.isArray(coords)) return { coords }
        } catch (_) {}
        return { coords: [[Number(r.y_value), Number(r.z_value)], [Number(r.y_value) + 0.1, Number(r.z_value) + 0.08]] }
      })
    } else parsed = genRoadLines(800)
    roadLines.value = regionStore.isProvince ? parsed.slice(0, 2500) : filterRoadsNearCity(parsed, regionCode)
  } catch (_) {
    streamData.value = genStreamPoints(48)
    roadLines.value = genRoadLines(600)
  }
  renderStream()
  renderRoads()
}

onMounted(async () => {
  await ensureHenanMap()
  mapReady.value = true
  await loadData()
  streamTimer = setInterval(() => {
    const next = streamData.value.slice(-100)
    const i = next.length
    streamData.value = [
      ...next,
      { label: '流式A', x_value: String(Date.now()), y_value: 35 + Math.sin(i / 5) * 18 + Math.random() * 12 },
      { label: '流式B', x_value: String(Date.now() + 1), y_value: 42 + Math.cos(i / 6) * 16 + Math.random() * 14 }
    ]
  }, 1000)
})
onBeforeUnmount(() => { if (streamTimer) clearInterval(streamTimer) })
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
.chart-box { width: 100%; height: 100%; min-height: 320px; }
@media (max-width: 1200px) {
  .page { height: auto; }
  .grid { grid-template-columns: 1fr; }
}
</style>
