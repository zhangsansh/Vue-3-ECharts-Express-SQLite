<template>
  <div class="center-map" :style="wrapStyle">
    <div class="map-head">
      <span class="dot" :style="{ background: focusColor }" />
      <strong>{{ title }}</strong>
      <span v-if="focusCity" class="focus-tag" :style="{ borderColor: focusColor, color: focusColor }">
        当前：{{ focusCity.name }}
      </span>
      <em>{{ effectLabel }}</em>
    </div>
    <div ref="elRef" class="map-canvas" />
  </div>
</template>

<script setup>
import { computed, onMounted, ref, watch } from 'vue'
import * as echarts from 'echarts'
import { useChart } from '@/composables/useChart'
import { ensureHenanMap, CITY_CENTERS } from '@/utils/henanMap'
import { getRegionColor, PAGE_THEMES } from '@/utils/themes'
import { useRegionStore } from '@/stores/region'

const props = defineProps({
  /** ripple | flyline | heatmap | glowflow */
  effect: { type: String, default: 'ripple' },
  title: { type: String, default: '中心地图' },
  themeKey: { type: String, default: 'map' },
  mapList: { type: Array, default: () => [] },
  /** 外部传入地区编码；为空则跟随全局 regionStore */
  focusCode: { type: String, default: '' },
  focusName: { type: String, default: '' },
  metric: { type: String, default: 'gdp' },
  /** 是否自动同步 Pinia 地区选择 */
  syncRegion: { type: Boolean, default: true }
})

const emit = defineEmits(['region-click'])
const regionStore = useRegionStore()

const elRef = ref(null)
const mapReady = ref(false)
const theme = computed(() => PAGE_THEMES[props.themeKey] || PAGE_THEMES.map)

const activeCode = computed(() => {
  if (props.focusCode) return props.focusCode
  if (props.syncRegion) return regionStore.selectedCode
  return '410000'
})

const focusCity = computed(() => {
  if (!activeCode.value || activeCode.value === '410000') return null
  const fromList = listData().find((i) => i.code === activeCode.value)
  if (fromList) return fromList
  return CITY_CENTERS.find((c) => c.code === activeCode.value) || null
})

const focusColor = computed(() =>
  focusCity.value ? getRegionColor(focusCity.value.code, theme.value.secondary) : theme.value.secondary
)

const effectLabel = computed(() => ({
  ripple: '涟漪散点特效',
  flyline: '城市飞线特效',
  heatmap: '热力脉冲特效',
  glowflow: '霓虹流光特效'
}[props.effect] || '地图特效'))

const wrapStyle = computed(() => ({
  borderColor: theme.value.panelBorder,
  background: `linear-gradient(180deg, ${theme.value.panelBg}, rgba(0,0,0,0.25))`,
  boxShadow: `inset 0 0 40px ${theme.value.primary}22, 0 0 24px ${focusColor.value}22`
}))

function listData() {
  if (props.mapList?.length) {
    return props.mapList.map((i) => {
      const fallback = CITY_CENTERS.find((c) => c.code === i.code || c.name === i.name)
      return {
        ...i,
        lng: i.lng ?? fallback?.lng,
        lat: i.lat ?? fallback?.lat,
        code: i.code || fallback?.code
      }
    })
  }
  return CITY_CENTERS.map((c, i) => ({
    ...c,
    gdp: 300 + i * 40,
    tourism: 50 + i * 8,
    population: 200 + i * 20
  }))
}

function geoBase(t, list) {
  const focus = focusCity.value
  return {
    map: 'henan',
    roam: true,
    zoom: focus ? 3.2 : 1.12,
    center: focus ? [focus.lng, focus.lat] : undefined,
    label: {
      show: true,
      color: t.text,
      fontSize: focus ? 12 : 10,
      formatter: (p) => {
        if (!focus) return p.name
        return p.name === focus.name ? `{a|${p.name}}` : p.name
      },
      rich: {
        a: { color: '#fff', fontWeight: 700, fontSize: 13, textBorderColor: '#000', textBorderWidth: 2 }
      }
    },
    itemStyle: {
      areaColor: t.id === 'chartsB' ? '#2a1806' : t.id === 'chartsA' ? '#06241f' : t.id === 'chartsC' ? '#180a2a' : '#0a1c33',
      borderColor: t.accent,
      borderWidth: 1
    },
    emphasis: {
      label: { color: '#fff', fontWeight: 700 },
      itemStyle: { areaColor: t.secondary, borderColor: '#fff', borderWidth: 2 }
    },
    regions: buildGeoRegions(list, focus, t)
  }
}

function buildGeoRegions(list, focus, t) {
  return list.map((i) => {
    const isFocus = focus && (i.code === focus.code || i.name === focus.name)
    const color = getRegionColor(i.code, t.primary)
    if (!focus) {
      return {
        name: i.name,
        itemStyle: {
          areaColor: color,
          borderColor: '#ffffffaa',
          borderWidth: 1,
          shadowBlur: 4,
          shadowColor: color
        }
      }
    }
    // 选中地市：高亮；其它：压暗半透明
    if (isFocus) {
      return {
        name: i.name,
        itemStyle: {
          areaColor: color,
          borderColor: '#fff',
          borderWidth: 3,
          shadowBlur: 28,
          shadowColor: color
        },
        label: { show: true, color: '#fff', fontWeight: 700, fontSize: 14 }
      }
    }
    return {
      name: i.name,
      itemStyle: {
        areaColor: color + '33',
        borderColor: '#ffffff22',
        borderWidth: 0.6,
        opacity: 0.35
      },
      label: { show: false }
    }
  })
}

function mapSeriesData(list, focus, t) {
  return list.map((i) => {
    const isFocus = focus && (i.code === focus.code || i.name === focus.name)
    const color = getRegionColor(i.code, t.primary)
    return {
      name: i.name,
      value: Number(i[props.metric] ?? i.gdp ?? 0),
      code: i.code,
      selected: !!isFocus,
      itemStyle: focus
        ? {
            areaColor: isFocus ? color : color + '28',
            borderColor: isFocus ? '#fff' : '#ffffff22',
            borderWidth: isFocus ? 3 : 0.5,
            shadowBlur: isFocus ? 24 : 0,
            shadowColor: color,
            opacity: isFocus ? 1 : 0.3
          }
        : {
            areaColor: color,
            borderColor: '#ffffffaa',
            borderWidth: 1
          }
    }
  })
}

function buildRipple(list) {
  const t = theme.value
  const focus = focusCity.value
  const scatterSource = focus
    ? list.filter((i) => i.code === focus.code || i.name === focus.name)
    : list
  return {
    backgroundColor: 'transparent',
    animationDurationUpdate: 600,
    tooltip: {
      trigger: 'item',
      formatter: (p) => `${p.name}<br/>${props.metric.toUpperCase()}: ${p.value?.value ?? p.value?.[2] ?? p.value ?? '-'}`
    },
    geo: geoBase(t, list),
    series: [
      {
        type: 'map',
        geoIndex: 0,
        selectedMode: 'single',
        data: mapSeriesData(list, focus, t)
      },
      {
        type: 'effectScatter',
        coordinateSystem: 'geo',
        zlevel: 2,
        rippleEffect: { brushType: 'stroke', scale: focus ? 6 : 4, period: 2.5 },
        symbolSize: focus ? 22 : (v) => Math.max(10, Math.min(28, (v[2] || 0) / 45)),
        itemStyle: {
          color: focus ? focusColor.value : ((p) => getRegionColor(p.data.code, t.secondary)),
          shadowBlur: 16,
          shadowColor: focusColor.value
        },
        data: scatterSource.filter((i) => i.lng).map((i) => ({
          name: i.name,
          code: i.code,
          value: [i.lng, i.lat, Number(i.gdp) || 0]
        }))
      }
    ]
  }
}

function buildFlyline(list) {
  const t = theme.value
  const focus = focusCity.value
  const hub = focus || list.find((i) => i.code === '410100') || list[0] || CITY_CENTERS[0]
  const targets = focus
    ? list.filter((i) => i.code !== hub.code && i.lng).slice(0, 6)
    : list.filter((i) => i.code !== hub.code && i.lng)

  const lines = targets.map((i) => ({
    coords: [[hub.lng, hub.lat], [i.lng, i.lat]],
    lineStyle: {
      color: getRegionColor(i.code, t.accent),
      width: focus ? 2 : 1.4,
      opacity: 0.8,
      curveness: 0.25
    }
  }))

  return {
    backgroundColor: 'transparent',
    animationDurationUpdate: 600,
    tooltip: { trigger: 'item' },
    geo: geoBase(t, list),
    series: [
      { type: 'map', geoIndex: 0, selectedMode: 'single', data: mapSeriesData(list, focus, t) },
      {
        type: 'lines',
        coordinateSystem: 'geo',
        zlevel: 2,
        effect: {
          show: true,
          period: 3.5,
          trailLength: 0.5,
          symbol: 'arrow',
          symbolSize: 6,
          color: '#fff'
        },
        lineStyle: { width: 1, curveness: 0.25, opacity: 0.65 },
        data: lines
      },
      {
        type: 'effectScatter',
        coordinateSystem: 'geo',
        zlevel: 3,
        rippleEffect: { scale: 3.5, brushType: 'fill' },
        symbolSize: focus ? 20 : 12,
        itemStyle: { color: '#fff', borderColor: getRegionColor(hub.code, t.primary), borderWidth: 2 },
        data: [{ name: hub.name, code: hub.code, value: [hub.lng, hub.lat, hub.gdp || 100] }]
      }
    ]
  }
}

function buildHeatmap(list) {
  const t = theme.value
  const focus = focusCity.value
  const scatterSource = focus
    ? list.filter((i) => i.code === focus.code || i.name === focus.name)
    : list
  return {
    backgroundColor: 'transparent',
    animationDurationUpdate: 600,
    tooltip: { trigger: 'item' },
    visualMap: {
      show: !focus,
      min: 0,
      max: Math.max(...list.map((i) => Number(i[props.metric] || i.gdp || 0)), 50),
      left: 8,
      bottom: 12,
      text: ['高', '低'],
      textStyle: { color: t.muted },
      inRange: { color: t.visualMap }
    },
    geo: geoBase(t, list),
    series: [
      {
        type: 'map',
        geoIndex: 0,
        selectedMode: 'single',
        data: mapSeriesData(list, focus, t)
      },
      {
        type: 'scatter',
        coordinateSystem: 'geo',
        symbol: 'circle',
        symbolSize: focus ? 56 : (v) => Math.max(18, Math.min(48, (v[2] || 0) / 25)),
        itemStyle: {
          color: (p) => {
            const c = getRegionColor(p.data.code, t.primary)
            return new echarts.graphic.RadialGradient(0.5, 0.5, 0.7, [
              { offset: 0, color: '#ffffffdd' },
              { offset: 0.35, color: c },
              { offset: 1, color: c + '00' }
            ])
          }
        },
        data: scatterSource.filter((i) => i.lng).map((i) => ({
          name: i.name,
          code: i.code,
          value: [i.lng, i.lat, Number(i.gdp) || 0]
        }))
      }
    ]
  }
}

function buildGlowflow(list) {
  const t = theme.value
  const focus = focusCity.value
  const routes = []
  if (focus) {
    // 选中地市：向周边发射流光线
    list.filter((i) => i.lng && i.code !== focus.code).slice(0, 8).forEach((i) => {
      routes.push({
        coords: [[focus.lng, focus.lat], [i.lng, i.lat]],
        lineStyle: { color: getRegionColor(focus.code, t.accent), width: 1.6, opacity: 0.7, curveness: 0.28 }
      })
    })
  } else {
    for (let i = 0; i < list.length; i++) {
      const a = list[i]
      const b = list[(i + 4) % list.length]
      if (!a.lng || !b.lng) continue
      routes.push({
        coords: [[a.lng, a.lat], [b.lng, b.lat]],
        lineStyle: { color: getRegionColor(a.code, t.accent), width: 1.1, opacity: 0.55, curveness: 0.3 }
      })
    }
  }

  const scatterSource = focus
    ? list.filter((i) => i.code === focus.code || i.name === focus.name)
    : list

  return {
    backgroundColor: 'transparent',
    animationDurationUpdate: 600,
    tooltip: { trigger: 'item' },
    geo: geoBase(t, list),
    series: [
      {
        type: 'map',
        geoIndex: 0,
        selectedMode: 'single',
        data: mapSeriesData(list, focus, t)
      },
      {
        type: 'lines',
        coordinateSystem: 'geo',
        zlevel: 2,
        effect: {
          show: true,
          period: 4,
          trailLength: 0.6,
          symbol: 'circle',
          symbolSize: 4,
          color: '#fff'
        },
        lineStyle: { width: 1, opacity: 0.5, curveness: 0.3 },
        data: routes
      },
      {
        type: 'effectScatter',
        coordinateSystem: 'geo',
        zlevel: 3,
        rippleEffect: { brushType: 'stroke', scale: focus ? 7 : 5, period: 2.2 },
        symbolSize: focus ? 18 : 11,
        itemStyle: { color: focusColor.value, shadowBlur: 18, shadowColor: focusColor.value },
        data: scatterSource.filter((i) => i.lng).map((i) => ({
          name: i.name,
          code: i.code,
          value: [i.lng, i.lat, Number(i.gdp) || 0]
        }))
      }
    ]
  }
}

const { chart, render } = useChart(elRef, () => {
  if (!mapReady.value) return null
  const list = listData()
  if (props.effect === 'flyline') return buildFlyline(list)
  if (props.effect === 'heatmap') return buildHeatmap(list)
  if (props.effect === 'glowflow') return buildGlowflow(list)
  return buildRipple(list)
}, [() => props.mapList, () => props.effect, activeCode, mapReady])

onMounted(async () => {
  await regionStore.loadRegions()
  await ensureHenanMap()
  mapReady.value = true
  render()
  chart.value?.on('click', (params) => {
    const clickedCode = params.data?.code
    const name = params.name || params.data?.name
    // 点击地图时同步全局地区
    if (clickedCode) {
      regionStore.select(clickedCode)
    } else if (name) {
      const hit = listData().find((i) => i.name === name) || CITY_CENTERS.find((c) => c.name === name)
      if (hit?.code) regionStore.select(hit.code)
    }
    emit('region-click', { code: clickedCode || regionStore.selectedCode, name, data: params.data })
  })
})

watch(activeCode, () => render())
watch(() => props.mapList, () => render(), { deep: true })
</script>

<style scoped>
.center-map {
  height: 100%;
  min-height: 360px;
  border-radius: 12px;
  border: 1px solid;
  overflow: hidden;
  display: flex;
  flex-direction: column;
  transition: box-shadow 0.35s ease;
}
.map-head {
  height: 40px;
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 0 14px;
  border-bottom: 1px solid rgba(255,255,255,0.08);
  color: var(--theme-text, #e8f4ff);
  flex-shrink: 0;
}
.map-head .dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  box-shadow: 0 0 10px currentColor;
  animation: pulse 1.6s ease-in-out infinite;
}
.map-head strong { font-size: 14px; }
.focus-tag {
  padding: 2px 10px;
  border-radius: 999px;
  border: 1px solid;
  font-size: 12px;
  background: rgba(255,255,255,0.06);
}
.map-head em {
  margin-left: auto;
  font-style: normal;
  font-size: 12px;
  color: var(--theme-muted, #8eb6d8);
}
.map-canvas {
  flex: 1;
  min-height: 320px;
}
@keyframes pulse {
  0%, 100% { transform: scale(1); opacity: 1; }
  50% { transform: scale(1.5); opacity: 0.55; }
}
</style>
