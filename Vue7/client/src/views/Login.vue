<template>
  <div class="login-page">
    <div class="login-bg" />
    <div class="login-card">
      <div class="brand">
        <div class="brand-mark">豫</div>
        <h1>河南省数据可视化大屏</h1>
        <p>Henan Province Data Visualization Platform</p>
      </div>

      <el-tabs v-model="loginType" stretch>
        <el-tab-pane label="账号登录" name="account" />
        <el-tab-pane label="手机号登录" name="phone" />
      </el-tabs>

      <el-form :model="form" @keyup.enter="onSubmit">
        <el-form-item v-if="loginType === 'account'">
          <el-input v-model="form.username" placeholder="用户名" prefix-icon="User" size="large" />
        </el-form-item>
        <el-form-item v-else>
          <el-input v-model="form.phone" placeholder="手机号" prefix-icon="Iphone" size="large" />
        </el-form-item>
        <el-form-item>
          <el-input v-model="form.password" type="password" show-password placeholder="密码" prefix-icon="Lock" size="large" />
        </el-form-item>
        <el-button type="primary" size="large" class="submit-btn" :loading="loading" @click="onSubmit">
          登 录
        </el-button>
      </el-form>

      <div class="tips">
        <p>演示账号：admin / admin123（管理员）</p>
        <p>editor / editor123（编辑） · viewer / viewer123（查看）</p>
        <p>手机号：13800000001 / admin123</p>
      </div>
    </div>
  </div>
</template>

<script setup>
import { reactive, ref } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { ElMessage } from 'element-plus'
import { useUserStore } from '@/stores/user'

const store = useUserStore()
const router = useRouter()
const route = useRoute()
const loginType = ref('account')
const loading = ref(false)
const form = reactive({
  username: 'admin',
  phone: '13800000001',
  password: 'admin123'
})

async function onSubmit() {
  loading.value = true
  try {
    await store.login({
      loginType: loginType.value,
      username: form.username,
      phone: form.phone,
      password: form.password
    })
    ElMessage.success('登录成功')
    router.replace(route.query.redirect || '/screen/map')
  } catch (_) {
    // handled by interceptor
  } finally {
    loading.value = false
  }
}
</script>

<style scoped>
.login-page {
  min-height: 100%;
  display: grid;
  place-items: center;
  position: relative;
  overflow: hidden;
}
.login-bg {
  position: absolute;
  inset: 0;
  background:
    radial-gradient(ellipse at 20% 20%, rgba(0, 120, 255, 0.25), transparent 50%),
    radial-gradient(ellipse at 80% 70%, rgba(0, 200, 180, 0.18), transparent 45%),
    linear-gradient(160deg, #031428 0%, #071a33 45%, #0a2448 100%);
}
.login-bg::after {
  content: "";
  position: absolute;
  inset: 0;
  background-image:
    linear-gradient(rgba(64,158,255,0.06) 1px, transparent 1px),
    linear-gradient(90deg, rgba(64,158,255,0.06) 1px, transparent 1px);
  background-size: 48px 48px;
  mask-image: radial-gradient(circle at center, black, transparent 75%);
}
.login-card {
  position: relative;
  width: min(420px, 92vw);
  padding: 36px 32px 28px;
  border-radius: 16px;
  background: rgba(8, 24, 48, 0.88);
  border: 1px solid rgba(64, 158, 255, 0.35);
  box-shadow: 0 20px 60px rgba(0, 0, 0, 0.45);
  backdrop-filter: blur(12px);
}
.brand {
  text-align: center;
  margin-bottom: 18px;
}
.brand-mark {
  width: 56px;
  height: 56px;
  margin: 0 auto 12px;
  border-radius: 14px;
  display: grid;
  place-items: center;
  font-size: 28px;
  font-weight: 700;
  color: #fff;
  background: linear-gradient(135deg, #1e88e5, #00bcd4);
}
.brand h1 {
  font-size: 22px;
  font-weight: 700;
  letter-spacing: 1px;
}
.brand p {
  margin-top: 6px;
  font-size: 12px;
  color: #8eb6d8;
}
.submit-btn {
  width: 100%;
  margin-top: 4px;
}
.tips {
  margin-top: 18px;
  font-size: 12px;
  line-height: 1.7;
  color: #7fa3c4;
  text-align: center;
}
:deep(.el-tabs__item) { color: #9ec3e6; }
:deep(.el-tabs__item.is-active) { color: #40a9ff; }
:deep(.el-input__wrapper) {
  background: rgba(255,255,255,0.06);
  box-shadow: 0 0 0 1px rgba(64,158,255,0.25) inset;
}
</style>
