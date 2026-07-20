const express = require('express')
const multer = require('multer')
const XLSX = require('xlsx')
const path = require('path')
const fs = require('fs')
const { getDb, reconnect, getDbInfo, DEFAULT_DB } = require('../db')
const { authRequired, requirePerm } = require('../middleware/auth')

const router = express.Router()
const upload = multer({ dest: path.join(__dirname, '../../data/uploads') })

router.use(authRequired)

// ---------- 地区 ----------
router.get('/regions', requirePerm('read'), (req, res) => {
  const db = getDb()
  const list = db.prepare('SELECT * FROM regions ORDER BY code').all()
  res.json({ code: 0, data: list })
})

// ---------- 指标 CRUD ----------
router.get('/indicators', requirePerm('read'), (req, res) => {
  const db = getDb()
  const {
    page = 1, pageSize = 20, region_code, year, month, category, keyword
  } = req.query
  const offset = (Number(page) - 1) * Number(pageSize)
  let where = '1=1'
  const params = []
  if (region_code) { where += ' AND region_code = ?'; params.push(region_code) }
  if (year) { where += ' AND year = ?'; params.push(Number(year)) }
  if (month !== undefined && month !== '') { where += ' AND month = ?'; params.push(Number(month)) }
  if (category) { where += ' AND category = ?'; params.push(category) }
  if (keyword) {
    where += ' AND (region_code LIKE ? OR remark LIKE ?)'
    params.push(`%${keyword}%`, `%${keyword}%`)
  }
  const total = db.prepare(`SELECT COUNT(*) as c FROM indicators WHERE ${where}`).get(...params).c
  const list = db.prepare(`
    SELECT i.*, r.name as region_name FROM indicators i
    LEFT JOIN regions r ON i.region_code = r.code
    WHERE ${where}
    ORDER BY i.year DESC, i.month DESC, i.id DESC
    LIMIT ? OFFSET ?
  `).all(...params, Number(pageSize), offset)
  res.json({ code: 0, data: { list, total, page: Number(page), pageSize: Number(pageSize) } })
})

router.get('/indicators/:id', requirePerm('read'), (req, res) => {
  const db = getDb()
  const row = db.prepare(`
    SELECT i.*, r.name as region_name FROM indicators i
    LEFT JOIN regions r ON i.region_code = r.code WHERE i.id = ?
  `).get(Number(req.params.id))
  if (!row) return res.status(404).json({ code: 404, message: '记录不存在' })
  res.json({ code: 0, data: row })
})

router.post('/indicators', requirePerm('write'), (req, res) => {
  const b = req.body || {}
  if (!b.region_code || !b.year) {
    return res.status(400).json({ code: 400, message: '地区编码和年份必填' })
  }
  const db = getDb()
  const info = db.prepare(`
    INSERT INTO indicators (
      region_code, year, month, gdp, population, industry, agriculture,
      service, investment, consumption, export_val, income, employment,
      energy, tourism, education, medical, category, remark
    ) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)
  `).run(
    b.region_code, b.year, b.month ?? null, b.gdp ?? null, b.population ?? null,
    b.industry ?? null, b.agriculture ?? null, b.service ?? null, b.investment ?? null,
    b.consumption ?? null, b.export_val ?? null, b.income ?? null, b.employment ?? null,
    b.energy ?? null, b.tourism ?? null, b.education ?? null, b.medical ?? null,
    b.category || 'overview', b.remark || null
  )
  res.json({ code: 0, data: { id: info.lastInsertRowid } })
})

router.put('/indicators/:id', requirePerm('write'), (req, res) => {
  const id = Number(req.params.id)
  const b = req.body || {}
  const db = getDb()
  const row = db.prepare('SELECT * FROM indicators WHERE id = ?').get(id)
  if (!row) return res.status(404).json({ code: 404, message: '记录不存在' })
  const fields = [
    'region_code', 'year', 'month', 'gdp', 'population', 'industry', 'agriculture',
    'service', 'investment', 'consumption', 'export_val', 'income', 'employment',
    'energy', 'tourism', 'education', 'medical', 'category', 'remark'
  ]
  const vals = fields.map((f) => (b[f] !== undefined ? b[f] : row[f]))
  db.prepare(`
    UPDATE indicators SET
      region_code=?, year=?, month=?, gdp=?, population=?, industry=?, agriculture=?,
      service=?, investment=?, consumption=?, export_val=?, income=?, employment=?,
      energy=?, tourism=?, education=?, medical=?, category=?, remark=?,
      updated_at=datetime('now','localtime')
    WHERE id=?
  `).run(...vals, id)
  res.json({ code: 0, message: '更新成功' })
})

router.delete('/indicators/:id', requirePerm('write'), (req, res) => {
  const db = getDb()
  db.prepare('DELETE FROM indicators WHERE id = ?').run(Number(req.params.id))
  res.json({ code: 0, message: '删除成功' })
})

// ---------- 可视化聚合数据 ----------
router.get('/dashboard/overview', requirePerm('read'), (req, res) => {
  const db = getDb()
  const { region_code = '410000', year } = req.query
  const y = year ? Number(year) : db.prepare(
    'SELECT MAX(year) as y FROM indicators WHERE region_code = ? AND month IS NULL'
  ).get(region_code).y

  const current = db.prepare(`
    SELECT i.*, r.name as region_name FROM indicators i
    LEFT JOIN regions r ON i.region_code = r.code
    WHERE i.region_code = ? AND i.year = ? AND i.month IS NULL
  `).get(region_code, y)

  const cities = db.prepare(`
    SELECT i.*, r.name as region_name, r.lng, r.lat FROM indicators i
    JOIN regions r ON i.region_code = r.code
    WHERE r.parent_code = '410000' AND i.year = ? AND i.month IS NULL
    ORDER BY i.gdp DESC
  `).all(y || 2025)

  const yearly = db.prepare(`
    SELECT year, gdp, industry, agriculture, service, investment, consumption, tourism
    FROM indicators WHERE region_code = ? AND month IS NULL ORDER BY year
  `).all(region_code)

  const monthly = db.prepare(`
    SELECT year, month, gdp, industry, service, consumption, tourism
    FROM indicators WHERE region_code = ? AND month IS NOT NULL
    ORDER BY year, month
  `).all(region_code)

  res.json({ code: 0, data: { current, cities, yearly, monthly, year: y } })
})

router.get('/dashboard/series', requirePerm('read'), (req, res) => {
  const db = getDb()
  const { region_code, series_type } = req.query
  let where = '1=1'
  const params = []
  if (region_code) { where += ' AND region_code = ?'; params.push(region_code) }
  if (series_type) { where += ' AND series_type = ?'; params.push(series_type) }
  const list = db.prepare(`SELECT * FROM chart_series WHERE ${where} ORDER BY id`).all(...params)
  res.json({ code: 0, data: list })
})

router.get('/dashboard/map', requirePerm('read'), (req, res) => {
  const db = getDb()
  const year = Number(req.query.year) || db.prepare(
    "SELECT MAX(year) as y FROM indicators WHERE region_code != '410000' AND month IS NULL"
  ).get().y
  const list = db.prepare(`
    SELECT r.code, r.name, r.lng, r.lat, i.gdp, i.population, i.industry, i.service, i.tourism, i.income
    FROM regions r
    LEFT JOIN indicators i ON r.code = i.region_code AND i.year = ? AND i.month IS NULL
    WHERE r.level = 2
    ORDER BY i.gdp DESC
  `).all(year)
  res.json({ code: 0, data: { year, list } })
})

// ---------- 导入导出 ----------
router.get('/export/indicators', requirePerm('export'), (req, res) => {
  const db = getDb()
  const { region_code, year } = req.query
  let where = '1=1'
  const params = []
  if (region_code) { where += ' AND i.region_code = ?'; params.push(region_code) }
  if (year) { where += ' AND i.year = ?'; params.push(Number(year)) }
  const rows = db.prepare(`
    SELECT i.*, r.name as region_name FROM indicators i
    LEFT JOIN regions r ON i.region_code = r.code WHERE ${where} ORDER BY i.id
  `).all(...params)

  const ws = XLSX.utils.json_to_sheet(rows)
  const wb = XLSX.utils.book_new()
  XLSX.utils.book_append_sheet(wb, ws, 'indicators')
  const buf = XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' })
  res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet')
  res.setHeader('Content-Disposition', 'attachment; filename=indicators.xlsx')
  res.send(buf)
})

router.post('/import/indicators', requirePerm('import'), upload.single('file'), (req, res) => {
  if (!req.file) return res.status(400).json({ code: 400, message: '请上传文件' })
  try {
    const wb = XLSX.readFile(req.file.path)
    const sheet = wb.Sheets[wb.SheetNames[0]]
    const rows = XLSX.utils.sheet_to_json(sheet)
    const db = getDb()
    const insert = db.prepare(`
      INSERT INTO indicators (
        region_code, year, month, gdp, population, industry, agriculture,
        service, investment, consumption, export_val, income, employment,
        energy, tourism, education, medical, category, remark
      ) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)
    `)
    let count = 0
    const tx = db.transaction(() => {
      for (const r of rows) {
        if (!r.region_code || !r.year) continue
        insert.run(
          String(r.region_code), Number(r.year), r.month ?? null,
          r.gdp ?? null, r.population ?? null, r.industry ?? null, r.agriculture ?? null,
          r.service ?? null, r.investment ?? null, r.consumption ?? null, r.export_val ?? null,
          r.income ?? null, r.employment ?? null, r.energy ?? null, r.tourism ?? null,
          r.education ?? null, r.medical ?? null, r.category || 'overview', r.remark || null
        )
        count++
      }
    })
    tx()
    fs.unlinkSync(req.file.path)
    res.json({ code: 0, data: { imported: count } })
  } catch (e) {
    res.status(400).json({ code: 400, message: '导入失败: ' + e.message })
  }
})

// ---------- 数据库连接设置 ----------
router.get('/db/info', requirePerm('read'), (req, res) => {
  res.json({ code: 0, data: { ...getDbInfo(), defaultPath: DEFAULT_DB } })
})

router.post('/db/connect', requirePerm('*'), (req, res) => {
  const { dbPath } = req.body || {}
  if (!dbPath) return res.status(400).json({ code: 400, message: '请提供数据库路径' })
  try {
    const result = reconnect(dbPath)
    const { seed } = require('../db/seed')
    seed()
    res.json({ code: 0, data: result, message: '数据库连接成功' })
  } catch (e) {
    res.status(400).json({ code: 400, message: '连接失败: ' + e.message })
  }
})

router.post('/db/reset', requirePerm('*'), (req, res) => {
  try {
    reconnect(DEFAULT_DB)
    const { seed } = require('../db/seed')
    // 强制重新 seed：清空后重建
    const db = getDb()
    db.exec(`
      DELETE FROM chart_series;
      DELETE FROM indicators;
      DELETE FROM regions;
      DELETE FROM operation_logs;
      DELETE FROM users;
    `)
    seed()
    res.json({ code: 0, message: '数据库已重置并重新初始化' })
  } catch (e) {
    res.status(400).json({ code: 400, message: e.message })
  }
})

module.exports = router
