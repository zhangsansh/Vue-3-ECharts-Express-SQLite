<template>
  <div class="district-map" :style="wrapStyle">
    <div class="map-head">
      <span class="dot" :style="{ background: accent }" />
      <strong>{{ title || `${cityName}区县地图` }}</strong>
      <em>二级区划 · {{ districts.length }} 个区县</em>
    </div>
    <div ref="elRef" class="map-canvas" v-loading="!ready" />
  </div>
</template>

<script setup>
import { computed, onMounted, ref, watch } from 'vue'
import * as echarts from 'echarts'
import { useChart } from '@/composables/useChart'
import { ensureCityMap, CITY_CENTERS } from '@/utils/henanMap'
import { getRegionColor } from '@/utils/themes'

const props = defineProps({
  cityCode: { type: String, required: true },
  cityName: { type: String, default: '' },
  title: { type: String, default: '' }
})

const elRef = ref(null)
const ready = ref(false)
const mapName = ref('')
const districts = ref([])

const accent = computed(() => getRegionColor(props.cityCode, '#42a5f5'))
const wrapStyle = computed(() => ({
  borderColor: accent.value + '88',
  boxShadow: `inset 0 0 40px ${accent.value}22, 0 0 20px ${accent.value}18`
}))

const DISTRICT_PALETTE = [
  '#ef5350', '#ab47bc', '#5c6bc0', '#42a5f5', '#26c6da', '#26a69a',
  '#66bb6a', '#9ccc65', '#d4e157', '#ffee58', '#ffca28', '#ffa726',
  '#ff7043', '#8d6e63', '#78909c', '#ec407a', '#7e57c2', '#29b6f6',
  '#80cbc4', '#aed581', '#ff8a65', '#b39ddb'
]

function districtColor(idx) {
  return DISTRICT_PALETTE[idx % DISTRICT_PALETTE.length]
}

const { chart, render } = useChart(elRef, () => {
  if (!ready.value || !mapName.value) return null
  const list = districts.value
  const values = list.map((_, i) => 45 + ((i * 17 + i * i * 3) % 50))

  return {
    backgroundColor: 'transparent',
    animationDurationUpdate: 500,
    tooltip: {
      trigger: 'item',
      formatter: (p) => {
        if (Array.isArray(p.value)) {
          return `${p.name}<br/>区位指数: ${p.value[2] ?? '-'}`
        }
        return `${p.name}<br/>区位指数: ${p.value ?? '-'}`
      }
    },
    geo: {
      map: mapName.value,
      roam: true,
      zoom: 1.15,
      label: {
        show: true,
        color: '#e8f4ff',
        fontSize: 11,
        textBorderColor: 'rgba(0,0,0,0.55)',
        textBorderWidth: 2
      },
      itemStyle: {
        areaColor: '#0a1c33',
        borderColor: accent.value,
        borderWidth: 1.2,
        shadowColor: accent.value,
        shadowBlur: 10
      },
      emphasis: {
        label: { color: '#fff', fontWeight: 700, fontSize: 13 },
        itemStyle: {
          areaColor: accent.value,
          borderColor: '#fff',
          borderWidth: 2,
          shadowBlur: 20
        }
      }
    },
    series: [
      {
        name: '区县',
        type: 'map',
        geoIndex: 0,
        data: list.map((d, i) => ({
          name: d.name,
          value: values[i],
          adcode: d.adcode,
          itemStyle: {
            areaColor: districtColor(i),
            borderColor: '#ffffffcc',
            borderWidth: 1.2,
            shadowBlur: 8,
            shadowColor: districtColor(i)
          },
          label: {
            show: true,
            color: '#fff',
            fontSize: 11,
            textBorderColor: 'rgba(0,0,0,0.45)',
            textBorderWidth: 2
          }
        }))
      },
      {
        name: '区县中心',
        type: 'effectScatter',
        coordinateSystem: 'geo',
        zlevel: 2,
        rippleEffect: { brushType: 'stroke', scale: 3.5, period: 3 },
        symbolSize: 10,
        itemStyle: {
          color: '#fff',
          borderColor: accent.value,
          borderWidth: 2,
          shadowBlur: 12,
          shadowColor: accent.value
        },
        data: list
          .filter((d) => d.lng && d.lat)
          .map((d, i) => ({
            name: d.name,
            value: [d.lng, d.lat, values[i] || 50]
          }))
      }
    ]
  }
}, [ready, mapName, districts, accent])

async function loadMap() {
  ready.value = false
  mapName.value = ''
  districts.value = []
  if (!props.cityCode) return

  const result = await ensureCityMap(props.cityCode)
  if (!result) {
    // 最后兜底：仍尝试注册
    const city = CITY_CENTERS.find((c) => c.code === props.cityCode)
    if (!city) return
  }
  mapName.value = result.mapName
  districts.value = result.districts || []
  ready.value = true
  render()
  // 布局完成后强制 resize
  requestAnimationFrame(() => chart.value?.resize())
}

onMounted(loadMap)
watch(() => props.cityCode, loadMap)
</script>

<style scoped>
.district-map {
  height: 100%;
  min-height: 360px;
  border-radius: 12px;
  border: 1px solid;
  overflow: hidden;
  display: flex;
  flex-direction: column;
  background: linear-gradient(180deg, rgba(8, 28, 58, 0.92), rgba(0, 0, 0, 0.25));
}
.map-head {
  height: 40px;
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 0 14px;
  border-bottom: 1px solid rgba(255,255,255,0.08);
  color: #e8f4ff;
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
.map-head em {
  margin-left: auto;
  font-style: normal;
  font-size: 12px;
  color: #8eb6d8;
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
