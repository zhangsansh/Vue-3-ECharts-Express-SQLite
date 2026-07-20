const jwt = require('jsonwebtoken')

const JWT_SECRET = process.env.JWT_SECRET || 'henan-dashboard-secret-2024'

const ROLE_PERMS = {
  admin: ['*'],
  editor: ['read', 'write', 'import', 'export', 'user:read'],
  viewer: ['read', 'export']
}

function signToken(user) {
  return jwt.sign(
    { id: user.id, username: user.username, role: user.role },
    JWT_SECRET,
    { expiresIn: '24h' }
  )
}

function authRequired(req, res, next) {
  const header = req.headers.authorization || ''
  const token = header.startsWith('Bearer ') ? header.slice(7) : null
  if (!token) return res.status(401).json({ code: 401, message: '未登录' })
  try {
    req.user = jwt.verify(token, JWT_SECRET)
    next()
  } catch {
    return res.status(401).json({ code: 401, message: '登录已过期' })
  }
}

function requirePerm(...perms) {
  return (req, res, next) => {
    const role = req.user?.role || 'viewer'
    const allowed = ROLE_PERMS[role] || []
    if (allowed.includes('*') || perms.every((p) => allowed.includes(p))) {
      return next()
    }
    return res.status(403).json({ code: 403, message: '权限不足' })
  }
}

module.exports = { signToken, authRequired, requirePerm, ROLE_PERMS, JWT_SECRET }
