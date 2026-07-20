import * as echarts from 'echarts'

const CITY_CENTERS = [
  { name: '郑州市', code: '410100', lng: 113.65, lat: 34.76 },
  { name: '开封市', code: '410200', lng: 114.35, lat: 34.79 },
  { name: '洛阳市', code: '410300', lng: 112.45, lat: 34.62 },
  { name: '平顶山市', code: '410400', lng: 113.19, lat: 33.77 },
  { name: '安阳市', code: '410500', lng: 114.35, lat: 36.10 },
  { name: '鹤壁市', code: '410600', lng: 114.30, lat: 35.75 },
  { name: '新乡市', code: '410700', lng: 113.88, lat: 35.30 },
  { name: '焦作市', code: '410800', lng: 113.24, lat: 35.24 },
  { name: '濮阳市', code: '410900', lng: 115.03, lat: 35.76 },
  { name: '许昌市', code: '411000', lng: 113.85, lat: 34.04 },
  { name: '漯河市', code: '411100', lng: 114.02, lat: 33.58 },
  { name: '三门峡市', code: '411200', lng: 111.19, lat: 34.78 },
  { name: '南阳市', code: '411300', lng: 112.54, lat: 33.00 },
  { name: '商丘市', code: '411400', lng: 115.65, lat: 34.44 },
  { name: '信阳市', code: '411500', lng: 114.07, lat: 32.15 },
  { name: '周口市', code: '411600', lng: 114.65, lat: 33.62 },
  { name: '驻马店市', code: '411700', lng: 114.02, lat: 32.98 },
  { name: '济源市', code: '419001', lng: 112.60, lat: 35.07 }
]

/** 生成近似多边形（圆心扩散），CDN 失败时兜底 */
function buildFallbackGeo() {
  const features = CITY_CENTERS.map((c) => {
    const r = 0.35
    const ring = []
    for (let i = 0; i <= 24; i++) {
      const a = (Math.PI * 2 * i) / 24
      ring.push([c.lng + Math.cos(a) * r * 1.2, c.lat + Math.sin(a) * r])
    }
    return {
      type: 'Feature',
      properties: { name: c.name, adcode: Number(c.code) },
      geometry: { type: 'Polygon', coordinates: [ring] }
    }
  })
  return { type: 'FeatureCollection', features }
}

let loading = null

export async function ensureHenanMap() {
  if (echarts.getMap('henan')) return true

  if (loading) return loading

  loading = (async () => {
    const sources = [
      '/henan.json',
      'https://geo.datav.aliyun.com/areas_v3/bound/410000_full.json',
      'https://geo.datav.aliyun.com/areas_v3/bound/410000.json'
    ]
    for (const url of sources) {
      try {
        const res = await fetch(url)
        if (!res.ok) continue
        const geo = await res.json()
        if (geo?.features?.length) {
          echarts.registerMap('henan', geo)
          return true
        }
      } catch (_) {}
    }
    echarts.registerMap('henan', buildFallbackGeo())
    return true
  })()

  try {
    return await loading
  } finally {
    loading = null
  }
}

const cityLoading = {}

/**
 * 加载并注册地市二级（区县）地图
 * @returns {{ mapName: string, districts: Array<{name, adcode, lng?, lat?}> } | null}
 */
export async function ensureCityMap(cityCode) {
  if (!cityCode || cityCode === '410000') return null
  const mapName = `city-${cityCode}`

  if (echarts.getMap(mapName)) {
    const registered = echarts.getMap(mapName)
    const geo = registered?.geoJSON || registered?.geoJson || registered
    return { mapName, districts: extractDistricts(geo) }
  }

  if (!cityLoading[cityCode]) {
    cityLoading[cityCode] = (async () => {
      const sources = [
        `/maps/${cityCode}.json`,
        `https://geo.datav.aliyun.com/areas_v3/bound/${cityCode}_full.json`,
        `https://geo.datav.aliyun.com/areas_v3/bound/${cityCode}.json`
      ]
      for (const url of sources) {
        try {
          const res = await fetch(url)
          if (!res.ok) continue
          const geo = await res.json()
          if (geo?.features?.length) {
            echarts.registerMap(mapName, geo)
            return { mapName, districts: extractDistricts(geo) }
          }
        } catch (_) {}
      }
      // 兜底：用城市中心生成伪区县
      const city = CITY_CENTERS.find((c) => c.code === cityCode)
      if (!city) return null
      const fallback = buildCityFallback(city)
      echarts.registerMap(mapName, fallback)
      return { mapName, districts: extractDistricts(fallback) }
    })()
  }

  try {
    return await cityLoading[cityCode]
  } finally {
    delete cityLoading[cityCode]
  }
}

function extractDistricts(geo) {
  if (!geo?.features?.length) return []
  return geo.features.map((f, idx) => {
    const name = f.properties?.name || `区域${idx + 1}`
    const adcode = String(f.properties?.adcode || f.properties?.code || '')
    const center = f.properties?.center || f.properties?.centroid
    let lng = center?.[0]
    let lat = center?.[1]
    // 无中心点时用包围盒估算
    if (lng == null || lat == null) {
      const c = approxFeatureCenter(f)
      lng = c?.[0]
      lat = c?.[1]
    }
    return { name, adcode, code: adcode, lng, lat }
  })
}

function approxFeatureCenter(feature) {
  try {
    const coords = feature.geometry?.coordinates
    if (!coords) return null
    const flat = []
    const walk = (arr) => {
      if (typeof arr[0] === 'number') {
        flat.push(arr)
        return
      }
      arr.forEach(walk)
    }
    walk(coords)
    if (!flat.length) return null
    const sum = flat.reduce((a, p) => [a[0] + p[0], a[1] + p[1]], [0, 0])
    return [sum[0] / flat.length, sum[1] / flat.length]
  } catch (_) {
    return null
  }
}

function buildCityFallback(city) {
  const names = ['东区', '西区', '南区', '北区', '中心区', '开发区']
  const features = names.map((name, i) => {
    const ang = (Math.PI * 2 * i) / names.length
    const cx = city.lng + Math.cos(ang) * 0.18
    const cy = city.lat + Math.sin(ang) * 0.15
    const r = 0.12
    const ring = []
    for (let k = 0; k <= 20; k++) {
      const a = (Math.PI * 2 * k) / 20
      ring.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r * 0.85])
    }
    return {
      type: 'Feature',
      properties: { name, adcode: Number(city.code) * 100 + i + 1, center: [cx, cy] },
      geometry: { type: 'Polygon', coordinates: [ring] }
    }
  })
  return { type: 'FeatureCollection', features }
}

export function genStreamPoints(count = 40) {
  const list = []
  for (let i = 0; i < count; i++) {
    list.push({ label: '流式A', x_value: String(i), y_value: 30 + Math.sin(i / 3) * 20 + Math.random() * 15 })
    list.push({ label: '流式B', x_value: String(i), y_value: 40 + Math.cos(i / 4) * 18 + Math.random() * 12 })
  }
  return list
}

export function genRoadLines(count = 800) {
  const hubs = CITY_CENTERS
  const lines = []
  for (let i = 0; i < count; i++) {
    const a = hubs[i % hubs.length]
    const b = hubs[(i + 3) % hubs.length]
    const t = Math.random()
    const lng1 = a.lng + (b.lng - a.lng) * t + (Math.random() - 0.5) * 0.4
    const lat1 = a.lat + (b.lat - a.lat) * t + (Math.random() - 0.5) * 0.35
    const lng2 = lng1 + (Math.random() - 0.5) * 0.25
    const lat2 = lat1 + (Math.random() - 0.5) * 0.25
    lines.push({
      coords: [
        [lng1, lat1],
        [lng2, lat2]
      ]
    })
  }
  return lines
}

export { CITY_CENTERS }
