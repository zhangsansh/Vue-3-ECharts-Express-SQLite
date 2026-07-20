import { nextTick, onMounted, onBeforeUnmount, shallowRef, watch } from 'vue'
import * as echarts from 'echarts'

export function useChart(elRef, optionGetter, deps = []) {
  const chart = shallowRef(null)
  let ro = null

  function render() {
    if (!elRef.value) return
    if (!chart.value) {
      chart.value = echarts.init(elRef.value, null, { renderer: 'canvas' })
    }
    const option = typeof optionGetter === 'function' ? optionGetter() : optionGetter
    if (option) {
      chart.value.setOption(option, true)
      requestAnimationFrame(() => chart.value?.resize())
    }
  }

  function resize() {
    chart.value?.resize()
  }

  onMounted(() => {
    nextTick(() => {
      render()
      resize()
      if (typeof ResizeObserver !== 'undefined' && elRef.value) {
        ro = new ResizeObserver(() => resize())
        ro.observe(elRef.value)
      }
    })
    window.addEventListener('resize', resize)
  })

  onBeforeUnmount(() => {
    window.removeEventListener('resize', resize)
    ro?.disconnect()
    chart.value?.dispose()
    chart.value = null
  })

  if (deps.length) {
    watch(deps, () => nextTick(render), { deep: true })
  }

  return { chart, render, resize }
}

export { echarts }
