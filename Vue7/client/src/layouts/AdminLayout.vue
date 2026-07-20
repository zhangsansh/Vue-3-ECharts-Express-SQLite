<template>
  <div class="admin-layout">
    <aside class="sider">
      <div class="brand" @click="$router.push('/screen/map')">
        <span>豫</span>
        <div>
          <strong>管理后台</strong>
          <small>数据与权限中心</small>
        </div>
      </div>
      <el-menu :default-active="route.path" router background-color="#071628" text-color="#b8d4ef" active-text-color="#40a9ff">
        <el-menu-item index="/admin/users" v-if="store.canManageUser || store.canWrite">
          <el-icon><User /></el-icon><span>用户管理</span>
        </el-menu-item>
        <el-menu-item index="/admin/data">
          <el-icon><DataBoard /></el-icon><span>数据管理</span>
        </el-menu-item>
        <el-menu-item index="/admin/import-export">
          <el-icon><Upload /></el-icon><span>导入导出</span>
        </el-menu-item>
        <el-menu-item index="/admin/db" v-if="store.canDbSetting">
          <el-icon><Setting /></el-icon><span>数据库设置</span>
        </el-menu-item>
        <el-menu-item index="/screen/map">
          <el-icon><Monitor /></el-icon><span>返回大屏</span>
        </el-menu-item>
      </el-menu>
    </aside>
    <section class="content">
      <header class="top">
        <h2>{{ route.meta.title || '管理后台' }}</h2>
        <div class="actions">
          <span>{{ store.user?.real_name || store.user?.username }}（{{ store.roleLabel }}）</span>
          <el-button text type="danger" @click="onLogout">退出</el-button>
        </div>
      </header>
      <div class="body">
        <router-view />
      </div>
    </section>
  </div>
</template>

<script setup>
import { useRoute, useRouter } from 'vue-router'
import { useUserStore } from '@/stores/user'

const route = useRoute()
const router = useRouter()
const store = useUserStore()

function onLogout() {
  store.logout()
  router.push('/login')
}
</script>

<style scoped>
.admin-layout {
  display: flex;
  min-height: 100%;
  background: #f3f6fb;
  color: #1f2d3d;
}
.sider {
  width: 220px;
  background: #071628;
  color: #fff;
}
.brand {
  display: flex;
  gap: 10px;
  align-items: center;
  padding: 18px 16px;
  cursor: pointer;
  border-bottom: 1px solid rgba(255,255,255,0.08);
}
.brand span {
  width: 36px;
  height: 36px;
  border-radius: 8px;
  display: grid;
  place-items: center;
  background: linear-gradient(135deg, #1976d2, #00acc1);
  font-weight: 700;
}
.brand strong { display: block; color: #fff; font-size: 15px; }
.brand small { color: #8eb6d8; font-size: 12px; }
.content { flex: 1; display: flex; flex-direction: column; min-width: 0; }
.top {
  height: 56px;
  background: #fff;
  border-bottom: 1px solid #e6ebf2;
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0 20px;
}
.top h2 { font-size: 18px; color: #1f2d3d; }
.actions { display: flex; align-items: center; gap: 8px; color: #607080; font-size: 13px; }
.body { padding: 16px; flex: 1; }
@media (max-width: 900px) {
  .admin-layout { flex-direction: column; }
  .sider { width: 100%; }
}
</style>
