require('dotenv').config()
const express = require('express')
const cors = require('cors')
const path = require('path')
const fs = require('fs')
const { seed } = require('./db/seed')
const authRoutes = require('./routes/auth')
const dataRoutes = require('./routes/data')

const uploadDir = path.join(__dirname, '../data/uploads')
if (!fs.existsSync(uploadDir)) fs.mkdirSync(uploadDir, { recursive: true })

// 初始化数据库与种子数据
seed()

const app = express()
const PORT = process.env.PORT || 3001

app.use(cors())
app.use(express.json({ limit: '20mb' }))
app.use(express.urlencoded({ extended: true }))

app.get('/api/health', (_req, res) => {
  res.json({ code: 0, message: 'ok', time: new Date().toISOString() })
})

app.use('/api/auth', authRoutes)
app.use('/api', dataRoutes)

app.use((err, _req, res, _next) => {
  console.error(err)
  res.status(500).json({ code: 500, message: err.message || '服务器错误' })
})

app.listen(PORT, () => {
  console.log(`河南省可视化大屏后端已启动: http://localhost:${PORT}`)
})
