<template>
  <div class="screen-layout" :style="themeStyle">
    <header class="screen-header">
      <div class="left">
        <span class="logo">豫</span>
        <div>
          <h1>{{ title }}</h1>
          <p>{{ theme.name }} · Vue3 + ECharts + SQLite</p>
        </div>
      </div>
      <nav class="tabs">
        <router-link
          v-for="t in tabs"
          :key="t.path"
          :to="t.path"
          class="tab"
          :class="{ active: isActive(t.path), [t.theme]: true }"
        >{{ t.label }}</router-link>
      </nav>
      <div class="right">
        <span class="clock">{{ now }}</span>
        <el-dropdown>
          <span class="user">
            {{ store.user?.real_name || store.user?.username }}
            <small>（{{ store.roleLabel }}）</small>
          </span>
          <template #dropdown>
            <el-dropdown-menu>
              <el-dropdown-item @click="$router.push('/admin')">管理后台</el-dropdown-item>
              <el-dropdown-item divided @click="onLogout">退出登录</el-dropdown-item>
            </el-dropdown-menu>
          </template>
        </el-dropdown>
      </div>
    </header>
    <main class="screen-main">
      <router-view />
    </main>
  </div>
</template>

<script setup>
import { computed, onMounted, onBeforeUnmount, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useUserStore } from '@/stores/user'
import { resolvePageTheme, themeToCssVars } from '@/utils/themes'

const store = useUserStore()
const route = useRoute()
const router = useRouter()
const now = ref('')
let timer = null

const tabs = [
  { path: '/screen/map', label: '地图总览', theme: 't-map' },
  { path: '/screen/charts-a', label: '趋势面积', theme: 't-a' },
  { path: '/screen/charts-b', label: '结构瀑布', theme: 't-b' },
  { path: '/screen/charts-c', label: '流式地理', theme: 't-c' }
]

const theme = computed(() => resolvePageTheme(route.path))
const themeStyle = computed(() => themeToCssVars(theme.value))
const title = computed(() => route.meta.title || '河南省数据可视化大屏')

function isActive(path) {
  return route.path === path || (path === '/screen/map' && route.path.startsWith('/screen/city'))
}

function tick() {
  now.value = new Date().toLocaleString('zh-CN', { hour12: false })
}

function onLogout() {
  store.logout()
  router.push('/login')
}

onMounted(() => {
  tick()
  timer = setInterval(tick, 1000)
})
onBeforeUnmount(() => clearInterval(timer))
</script>

<style scoped>
.screen-layout {
  min-height: 100%;
  display: flex;
  flex-direction: column;
  color: var(--theme-text, #e8f4ff);
  background:
    radial-gradient(ellipse at top, var(--theme-bg1), transparent 55%),
    linear-gradient(180deg, var(--theme-bg2) 0%, var(--theme-bg3) 100%);
  transition: background 0.45s ease;
}
.screen-header {
  height: 72px;
  display: grid;
  grid-template-columns: 1.2fr 1.6fr 1fr;
  align-items: center;
  padding: 0 20px;
  border-bottom: 1px solid var(--theme-panel-border);
  background: linear-gradient(90deg, color-mix(in srgb, var(--theme-bg2) 90%, #000), transparent, color-mix(in srgb, var(--theme-bg2) 90%, #000));
}
.left { display: flex; align-items: center; gap: 12px; }
.logo {
  width: 42px;
  height: 42px;
  border-radius: 10px;
  display: grid;
  place-items: center;
  font-weight: 700;
  background: linear-gradient(135deg, var(--theme-primary), var(--theme-secondary));
  box-shadow: 0 0 16px color-mix(in srgb, var(--theme-secondary) 45%, transparent);
}
.left h1 { font-size: 20px; letter-spacing: 1px; }
.left p { font-size: 11px; color: var(--theme-muted); }
.tabs { display: flex; justify-content: center; gap: 8px; }
.tab {
  padding: 8px 16px;
  border-radius: 999px;
  color: var(--theme-muted);
  text-decoration: none;
  border: 1px solid transparent;
  font-size: 14px;
  transition: 0.2s;
}
.tab:hover { color: #fff; border-color: var(--theme-panel-border); }
.tab.active {
  color: #fff;
  background: linear-gradient(90deg, var(--theme-primary), var(--theme-secondary));
  border-color: var(--theme-accent);
  box-shadow: 0 0 18px color-mix(in srgb, var(--theme-secondary) 35%, transparent);
}
.tab.t-map:not(.active) { color: #90caf9; }
.tab.t-a:not(.active) { color: #80cbc4; }
.tab.t-b:not(.active) { color: #ffcc80; }
.tab.t-c:not(.active) { color: #ce93d8; }
.right { display: flex; justify-content: flex-end; align-items: center; gap: 16px; }
.clock { font-variant-numeric: tabular-nums; color: var(--theme-muted); font-size: 13px; }
.user { cursor: pointer; color: var(--theme-text); font-size: 13px; }
.user small { color: var(--theme-muted); }
.screen-main { flex: 1; padding: 14px 16px 18px; min-height: 0; }
@media (max-width: 1100px) {
  .screen-header { grid-template-columns: 1fr; height: auto; gap: 10px; padding: 12px; }
  .tabs { flex-wrap: wrap; }
  .right { justify-content: space-between; }
}
</style>
