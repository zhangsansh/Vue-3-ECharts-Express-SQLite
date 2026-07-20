const express = require('express')
const bcrypt = require('bcryptjs')
const { getDb } = require('../db')
const { signToken, authRequired, requirePerm } = require('../middleware/auth')

const router = express.Router()

router.post('/login', (req, res) => {
  const { username, password, phone, loginType } = req.body || {}
  const db = getDb()
  let user = null

  if (loginType === 'phone' || phone) {
    if (!phone || !password) {
      return res.status(400).json({ code: 400, message: '请输入手机号和密码' })
    }
    user = db.prepare('SELECT * FROM users WHERE phone = ? AND status = 1').get(phone)
  } else {
    if (!username || !password) {
      return res.status(400).json({ code: 400, message: '请输入用户名和密码' })
    }
    user = db.prepare('SELECT * FROM users WHERE username = ? AND status = 1').get(username)
  }

  if (!user || !bcrypt.compareSync(password, user.password)) {
    return res.status(401).json({ code: 401, message: '账号或密码错误' })
  }

  const token = signToken(user)
  db.prepare('INSERT INTO operation_logs (user_id, action, detail) VALUES (?, ?, ?)').run(
    user.id, 'login', `用户 ${user.username} 登录`
  )

  res.json({
    code: 0,
    data: {
      token,
      user: {
        id: user.id,
        username: user.username,
        phone: user.phone,
        role: user.role,
        real_name: user.real_name
      }
    }
  })
})

router.get('/profile', authRequired, (req, res) => {
  const db = getDb()
  const user = db.prepare('SELECT id, username, phone, role, real_name, status, created_at FROM users WHERE id = ?').get(req.user.id)
  if (!user) return res.status(404).json({ code: 404, message: '用户不存在' })
  res.json({ code: 0, data: user })
})

router.get('/users', authRequired, (req, res) => {
  // 管理员可完整管理；编辑员可查看列表
  if (!['admin', 'editor'].includes(req.user.role)) {
    return res.status(403).json({ code: 403, message: '权限不足' })
  }
  const db = getDb()
  const { page = 1, pageSize = 10, keyword = '' } = req.query
  const offset = (Number(page) - 1) * Number(pageSize)
  let where = '1=1'
  const params = []
  if (keyword) {
    where += ' AND (username LIKE ? OR phone LIKE ? OR real_name LIKE ?)'
    params.push(`%${keyword}%`, `%${keyword}%`, `%${keyword}%`)
  }
  const total = db.prepare(`SELECT COUNT(*) as c FROM users WHERE ${where}`).get(...params).c
  const list = db.prepare(`
    SELECT id, username, phone, role, real_name, status, created_at, updated_at
    FROM users WHERE ${where}
    ORDER BY id DESC LIMIT ? OFFSET ?
  `).all(...params, Number(pageSize), offset)
  res.json({ code: 0, data: { list, total, page: Number(page), pageSize: Number(pageSize) } })
})

router.post('/users', authRequired, requirePerm('*'), (req, res) => {
  const { username, password, phone, role = 'viewer', real_name, status = 1 } = req.body || {}
  if (!username || !password) {
    return res.status(400).json({ code: 400, message: '用户名和密码必填' })
  }
  if (!['admin', 'editor', 'viewer'].includes(role)) {
    return res.status(400).json({ code: 400, message: '角色无效' })
  }
  const db = getDb()
  try {
    const hash = bcrypt.hashSync(password, 10)
    const info = db.prepare(`
      INSERT INTO users (username, password, phone, role, real_name, status)
      VALUES (?, ?, ?, ?, ?, ?)
    `).run(username, hash, phone || null, role, real_name || null, status)
    db.prepare('INSERT INTO operation_logs (user_id, action, detail) VALUES (?, ?, ?)').run(
      req.user.id, 'create_user', `创建用户 ${username}`
    )
    res.json({ code: 0, data: { id: info.lastInsertRowid } })
  } catch (e) {
    res.status(400).json({ code: 400, message: e.message.includes('UNIQUE') ? '用户名或手机号已存在' : e.message })
  }
})

router.put('/users/:id', authRequired, requirePerm('*'), (req, res) => {
  const id = Number(req.params.id)
  const { phone, role, real_name, status, password } = req.body || {}
  const db = getDb()
  const user = db.prepare('SELECT * FROM users WHERE id = ?').get(id)
  if (!user) return res.status(404).json({ code: 404, message: '用户不存在' })

  const newPhone = phone !== undefined ? phone : user.phone
  const newRole = role || user.role
  const newName = real_name !== undefined ? real_name : user.real_name
  const newStatus = status !== undefined ? status : user.status
  const newPwd = password ? bcrypt.hashSync(password, 10) : user.password

  try {
    db.prepare(`
      UPDATE users SET phone=?, role=?, real_name=?, status=?, password=?,
      updated_at=datetime('now','localtime') WHERE id=?
    `).run(newPhone, newRole, newName, newStatus, newPwd, id)
    res.json({ code: 0, message: '更新成功' })
  } catch (e) {
    res.status(400).json({ code: 400, message: e.message.includes('UNIQUE') ? '手机号已存在' : e.message })
  }
})

router.delete('/users/:id', authRequired, requirePerm('*'), (req, res) => {
  const id = Number(req.params.id)
  if (id === req.user.id) {
    return res.status(400).json({ code: 400, message: '不能删除当前登录用户' })
  }
  const db = getDb()
  db.prepare('DELETE FROM users WHERE id = ?').run(id)
  res.json({ code: 0, message: '删除成功' })
})

module.exports = router
