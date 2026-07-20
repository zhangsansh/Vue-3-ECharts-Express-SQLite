import http from './http'

export const login = (data) => http.post('/auth/login', data)
export const getProfile = () => http.get('/auth/profile')
export const getUsers = (params) => http.get('/auth/users', { params })
export const createUser = (data) => http.post('/auth/users', data)
export const updateUser = (id, data) => http.put(`/auth/users/${id}`, data)
export const deleteUser = (id) => http.delete(`/auth/users/${id}`)

export const getRegions = () => http.get('/regions')
export const getIndicators = (params) => http.get('/indicators', { params })
export const getIndicator = (id) => http.get(`/indicators/${id}`)
export const createIndicator = (data) => http.post('/indicators', data)
export const updateIndicator = (id, data) => http.put(`/indicators/${id}`, data)
export const deleteIndicator = (id) => http.delete(`/indicators/${id}`)

export const getOverview = (params) => http.get('/dashboard/overview', { params })
export const getSeries = (params) => http.get('/dashboard/series', { params })
export const getMapData = (params) => http.get('/dashboard/map', { params })

export const exportIndicators = (params) =>
  http.get('/export/indicators', { params, responseType: 'blob' })
export const importIndicators = (formData) =>
  http.post('/import/indicators', formData, {
    headers: { 'Content-Type': 'multipart/form-data' }
  })

export const getDbInfo = () => http.get('/db/info')
export const connectDb = (data) => http.post('/db/connect', data)
export const resetDb = () => http.post('/db/reset')
