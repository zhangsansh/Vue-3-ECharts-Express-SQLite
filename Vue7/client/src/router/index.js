import { createRouter, createWebHistory } from 'vue-router'
import { useUserStore } from '@/stores/user'

const routes = [
  {
    path: '/login',
    name: 'Login',
    component: () => import('@/views/Login.vue'),
    meta: { public: true }
  },
  {
    path: '/',
    redirect: '/screen/map'
  },
  {
    path: '/screen',
    component: () => import('@/layouts/ScreenLayout.vue'),
    meta: { requiresAuth: true },
    children: [
      {
        path: 'map',
        name: 'ScreenMap',
        component: () => import('@/views/screen/PageMap.vue'),
        meta: { title: '全省地图总览' }
      },
      {
        path: 'charts-a',
        name: 'ScreenChartsA',
        component: () => import('@/views/screen/PageChartsA.vue'),
        meta: { title: '趋势与面积分析' }
      },
      {
        path: 'charts-b',
        name: 'ScreenChartsB',
        component: () => import('@/views/screen/PageChartsB.vue'),
        meta: { title: '结构与瀑布分析' }
      },
      {
        path: 'charts-c',
        name: 'ScreenChartsC',
        component: () => import('@/views/screen/PageChartsC.vue'),
        meta: { title: '流式与地理专题' }
      },
      {
        path: 'city/:code',
        name: 'CityScreen',
        component: () => import('@/views/screen/CityScreen.vue'),
        meta: { title: '地市专题大屏' }
      }
    ]
  },
  {
    path: '/admin',
    component: () => import('@/layouts/AdminLayout.vue'),
    meta: { requiresAuth: true },
    children: [
      { path: '', redirect: '/admin/users' },
      {
        path: 'users',
        name: 'AdminUsers',
        component: () => import('@/views/admin/Users.vue'),
        meta: { title: '用户管理', perm: 'user' }
      },
      {
        path: 'data',
        name: 'AdminData',
        component: () => import('@/views/admin/DataManage.vue'),
        meta: { title: '数据管理' }
      },
      {
        path: 'import-export',
        name: 'AdminImportExport',
        component: () => import('@/views/admin/ImportExport.vue'),
        meta: { title: '导入导出' }
      },
      {
        path: 'db',
        name: 'AdminDb',
        component: () => import('@/views/admin/DbSettings.vue'),
        meta: { title: '数据库设置', perm: 'admin' }
      }
    ]
  }
]

const router = createRouter({
  history: createWebHistory(),
  routes
})

router.beforeEach((to, _from, next) => {
  const store = useUserStore()
  if (to.meta.public) return next()
  if (to.meta.requiresAuth && !store.isLogin) {
    return next({ path: '/login', query: { redirect: to.fullPath } })
  }
  if (to.meta.perm === 'admin' && !store.isAdmin) {
    return next('/admin/data')
  }
  if (to.meta.perm === 'user' && !store.canManageUser && !store.canWrite) {
    // editor can read users list via API; admin only for manage
  }
  next()
})

export default router
