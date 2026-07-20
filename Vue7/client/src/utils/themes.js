/** 四页主题色 */
export const PAGE_THEMES = {
  map: {
    id: 'map',
    name: '深蓝科技',
    primary: '#1e88e5',
    secondary: '#00e5ff',
    accent: '#4fc3f7',
    danger: '#ff7043',
    text: '#cfe8ff',
    muted: '#7ea8cc',
    panelBg: 'rgba(8, 28, 58, 0.92)',
    panelBorder: 'rgba(64, 158, 255, 0.35)',
    bg1: 'rgba(30, 100, 220, 0.22)',
    bg2: '#020b1c',
    bg3: '#061933',
    chart: ['#42a5f5', '#26c6da', '#66bb6a', '#ffca28', '#ff7043'],
    visualMap: ['#061a33', '#1565c0', '#00e5ff'],
    mapEffect: 'ripple'
  },
  chartsA: {
    id: 'chartsA',
    name: '青绿增长',
    primary: '#00897b',
    secondary: '#26a69a',
    accent: '#80cbc4',
    danger: '#ff8a65',
    text: '#e0f2f1',
    muted: '#80cbc4',
    panelBg: 'rgba(6, 40, 36, 0.92)',
    panelBorder: 'rgba(38, 166, 154, 0.4)',
    bg1: 'rgba(0, 150, 136, 0.2)',
    bg2: '#021410',
    bg3: '#062822',
    chart: ['#26a69a', '#66bb6a', '#9ccc65', '#ffd54f', '#4db6ac'],
    visualMap: ['#05332c', '#00897b', '#a7ffeb'],
    mapEffect: 'flyline'
  },
  chartsB: {
    id: 'chartsB',
    name: '琥珀结构',
    primary: '#f9a825',
    secondary: '#ff8f00',
    accent: '#ffe082',
    danger: '#ef5350',
    text: '#fff8e1',
    muted: '#ffcc80',
    panelBg: 'rgba(42, 28, 8, 0.92)',
    panelBorder: 'rgba(255, 167, 38, 0.4)',
    bg1: 'rgba(255, 152, 0, 0.18)',
    bg2: '#1a0f02',
    bg3: '#2a1806',
    chart: ['#ffb300', '#ff8f00', '#ff6f00', '#ffd54f', '#ff7043'],
    visualMap: ['#3e2723', '#ef6c00', '#ffecb3'],
    mapEffect: 'heatmap'
  },
  chartsC: {
    id: 'chartsC',
    name: '紫霓流光',
    primary: '#7e57c2',
    secondary: '#ab47bc',
    accent: '#ce93d8',
    danger: '#ec407a',
    text: '#f3e5f5',
    muted: '#ce93d8',
    panelBg: 'rgba(28, 12, 48, 0.92)',
    panelBorder: 'rgba(171, 71, 188, 0.4)',
    bg1: 'rgba(126, 87, 194, 0.22)',
    bg2: '#12081c',
    bg3: '#1e1033',
    chart: ['#9575cd', '#ba68c8', '#f06292', '#4fc3f7', '#80deea'],
    visualMap: ['#1a0033', '#7e57c2', '#ea80fc'],
    mapEffect: 'glowflow'
  }
}

/** 各地市固定配色（不同区域不同颜色） */
export const REGION_COLORS = {
  410100: '#ef5350', // 郑州 红
  410200: '#ab47bc', // 开封 紫
  410300: '#5c6bc0', // 洛阳 靛
  410400: '#42a5f5', // 平顶山 蓝
  410500: '#26c6da', // 安阳 青
  410600: '#26a69a', // 鹤壁 绿青
  410700: '#66bb6a', // 新乡 绿
  410800: '#9ccc65', // 焦作 浅绿
  410900: '#d4e157', // 濮阳 黄绿
  411000: '#ffee58', // 许昌 黄
  411100: '#ffca28', // 漯河 琥珀
  411200: '#ffa726', // 三门峡 橙
  411300: '#ff7043', // 南阳 深橙
  411400: '#8d6e63', // 商丘 棕
  411500: '#78909c', // 信阳 灰蓝
  411600: '#ec407a', // 周口 粉
  411700: '#7e57c2', // 驻马店 紫
  419001: '#29b6f6'  // 济源 天蓝
}

export function getRegionColor(code, fallback = '#4fc3f7') {
  return REGION_COLORS[code] || fallback
}

export function themeToCssVars(theme) {
  return {
    '--theme-primary': theme.primary,
    '--theme-secondary': theme.secondary,
    '--theme-accent': theme.accent,
    '--theme-danger': theme.danger,
    '--theme-text': theme.text,
    '--theme-muted': theme.muted,
    '--theme-panel-bg': theme.panelBg,
    '--theme-panel-border': theme.panelBorder,
    '--theme-bg1': theme.bg1,
    '--theme-bg2': theme.bg2,
    '--theme-bg3': theme.bg3
  }
}

export function resolvePageTheme(path) {
  if (path.includes('charts-a')) return PAGE_THEMES.chartsA
  if (path.includes('charts-b')) return PAGE_THEMES.chartsB
  if (path.includes('charts-c')) return PAGE_THEMES.chartsC
  return PAGE_THEMES.map
}
