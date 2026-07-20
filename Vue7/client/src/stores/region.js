import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import { getRegions } from '@/api'

export const useRegionStore = defineStore('region', () => {
  const regions = ref([])
  const selectedCode = ref('410000')
  const loaded = ref(false)

  const selectedName = computed(() => {
    return regions.value.find((r) => r.code === selectedCode.value)?.name || '河南省'
  })

  const province = computed(() => regions.value.find((r) => r.code === '410000'))
  const cities = computed(() => regions.value.filter((r) => r.level === 2 || (r.parent_code === '410000')))
  const isProvince = computed(() => selectedCode.value === '410000')

  const options = computed(() => {
    const list = []
    if (province.value) list.push(province.value)
    else list.push({ code: '410000', name: '河南省', level: 1 })
    list.push(...cities.value)
    return list
  })

  async function loadRegions() {
    if (loaded.value && regions.value.length) return regions.value
    try {
      const res = await getRegions()
      regions.value = res.data || []
      loaded.value = true
    } catch (_) {
      regions.value = [
        { code: '410000', name: '河南省', level: 1 },
        { code: '410100', name: '郑州市', level: 2, parent_code: '410000' },
        { code: '410300', name: '洛阳市', level: 2, parent_code: '410000' },
        { code: '411300', name: '南阳市', level: 2, parent_code: '410000' }
      ]
    }
    return regions.value
  }

  function select(code) {
    selectedCode.value = code || '410000'
  }

  return {
    regions, selectedCode, selectedName, province, cities, isProvince, options,
    loadRegions, select
  }
})
