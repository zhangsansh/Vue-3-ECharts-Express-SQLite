import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import { login as loginApi, getProfile } from '@/api'

const ROLE_LABEL = {
  admin: '管理员',
  editor: '编辑员',
  viewer: '查看员'
}

export const useUserStore = defineStore('user', () => {
  const token = ref(localStorage.getItem('token') || '')
  const user = ref(JSON.parse(localStorage.getItem('user') || 'null'))

  const isLogin = computed(() => !!token.value)
  const role = computed(() => user.value?.role || 'viewer')
  const roleLabel = computed(() => ROLE_LABEL[role.value] || role.value)
  const isAdmin = computed(() => role.value === 'admin')
  const canWrite = computed(() => ['admin', 'editor'].includes(role.value))
  const canManageUser = computed(() => role.value === 'admin')
  const canImport = computed(() => ['admin', 'editor'].includes(role.value))
  const canExport = computed(() => ['admin', 'editor', 'viewer'].includes(role.value))
  const canDbSetting = computed(() => role.value === 'admin')

  async function login(payload) {
    const res = await loginApi(payload)
    token.value = res.data.token
    user.value = res.data.user
    localStorage.setItem('token', token.value)
    localStorage.setItem('user', JSON.stringify(user.value))
    return res.data
  }

  async function fetchProfile() {
    if (!token.value) return null
    const res = await getProfile()
    user.value = res.data
    localStorage.setItem('user', JSON.stringify(user.value))
    return res.data
  }

  function logout() {
    token.value = ''
    user.value = null
    localStorage.removeItem('token')
    localStorage.removeItem('user')
  }

  return {
    token, user, isLogin, role, roleLabel, isAdmin, canWrite,
    canManageUser, canImport, canExport, canDbSetting,
    login, fetchProfile, logout
  }
})
