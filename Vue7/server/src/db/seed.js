const bcrypt = require('bcryptjs')
const { getDb } = require('./index')

const CITIES = [
  { code: '410100', name: '郑州市', lng: 113.65, lat: 34.76 },
  { code: '410200', name: '开封市', lng: 114.35, lat: 34.79 },
  { code: '410300', name: '洛阳市', lng: 112.45, lat: 34.62 },
  { code: '410400', name: '平顶山市', lng: 113.19, lat: 33.77 },
  { code: '410500', name: '安阳市', lng: 114.35, lat: 36.10 },
  { code: '410600', name: '鹤壁市', lng: 114.30, lat: 35.75 },
  { code: '410700', name: '新乡市', lng: 113.88, lat: 35.30 },
  { code: '410800', name: '焦作市', lng: 113.24, lat: 35.24 },
  { code: '410900', name: '濮阳市', lng: 115.03, lat: 35.76 },
  { code: '411000', name: '许昌市', lng: 113.85, lat: 34.04 },
  { code: '411100', name: '漯河市', lng: 114.02, lat: 33.58 },
  { code: '411200', name: '三门峡市', lng: 111.19, lat: 34.78 },
  { code: '411300', name: '南阳市', lng: 112.54, lat: 33.00 },
  { code: '411400', name: '商丘市', lng: 115.65, lat: 34.44 },
  { code: '411500', name: '信阳市', lng: 114.07, lat: 32.15 },
  { code: '411600', name: '周口市', lng: 114.65, lat: 33.62 },
  { code: '411700', name: '驻马店市', lng: 114.02, lat: 32.98 },
  { code: '419001', name: '济源市', lng: 112.60, lat: 35.07 }
]

function rand(min, max) {
  return Math.round((Math.random() * (max - min) + min) * 100) / 100
}

function seed() {
  const db = getDb()

  const userCount = db.prepare('SELECT COUNT(*) as c FROM users').get().c
  if (userCount === 0) {
    const hash = bcrypt.hashSync('admin123', 10)
    const viewerHash = bcrypt.hashSync('viewer123', 10)
    const editorHash = bcrypt.hashSync('editor123', 10)
    const insertUser = db.prepare(`
      INSERT INTO users (username, password, phone, role, real_name, status)
      VALUES (?, ?, ?, ?, ?, 1)
    `)
    insertUser.run('admin', hash, '13800000001', 'admin', '系统管理员')
    insertUser.run('editor', editorHash, '13800000002', 'editor', '数据编辑员')
    insertUser.run('viewer', viewerHash, '13800000003', 'viewer', '数据查看员')
    console.log('✓ 默认用户已创建: admin/admin123, editor/editor123, viewer/viewer123')
  }

  const regionCount = db.prepare('SELECT COUNT(*) as c FROM regions').get().c
  if (regionCount === 0) {
    const insertRegion = db.prepare(`
      INSERT INTO regions (code, name, parent_code, level, lng, lat)
      VALUES (?, ?, ?, ?, ?, ?)
    `)
    insertRegion.run('410000', '河南省', null, 1, 113.65, 34.76)
    for (const c of CITIES) {
      insertRegion.run(c.code, c.name, '410000', 2, c.lng, c.lat)
    }
    console.log('✓ 地区数据已写入')
  }

  const indCount = db.prepare('SELECT COUNT(*) as c FROM indicators').get().c
  if (indCount === 0) {
    const insertInd = db.prepare(`
      INSERT INTO indicators (
        region_code, year, month, gdp, population, industry, agriculture,
        service, investment, consumption, export_val, income, employment,
        energy, tourism, education, medical, category
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `)

    const tx = db.transaction(() => {
      // 省级年度
      for (let year = 2018; year <= 2025; year++) {
        const base = (year - 2017) * 1200
        insertInd.run(
          '410000', year, null,
          48000 + base + rand(0, 800),
          9800 + rand(-50, 50),
          18000 + base * 0.35 + rand(0, 200),
          4500 + base * 0.08 + rand(0, 50),
          25500 + base * 0.45 + rand(0, 300),
          32000 + base * 0.5 + rand(0, 400),
          22000 + base * 0.4 + rand(0, 200),
          3500 + base * 0.1 + rand(0, 100),
          28000 + (year - 2017) * 1500 + rand(0, 200),
          95 + rand(0, 3),
          12000 + base * 0.2 + rand(0, 100),
          8000 + base * 0.15 + rand(0, 150),
          85 + rand(0, 10),
          78 + rand(0, 12),
          'overview'
        )
      }

      // 各地市年度
      for (const city of CITIES) {
        const factor = city.code === '410100' ? 2.2 : city.code === '410300' ? 1.5 : 0.6 + Math.random() * 0.8
        for (let year = 2020; year <= 2025; year++) {
          const growth = (year - 2019) * 80 * factor
          insertInd.run(
            city.code, year, null,
            800 * factor + growth + rand(0, 50),
            200 * factor + rand(-10, 20),
            300 * factor + growth * 0.3 + rand(0, 20),
            80 * factor + rand(0, 10),
            420 * factor + growth * 0.4 + rand(0, 30),
            500 * factor + growth * 0.5 + rand(0, 40),
            350 * factor + growth * 0.35 + rand(0, 25),
            50 * factor + rand(0, 15),
            25000 + (year - 2019) * 1200 * factor + rand(0, 300),
            94 + rand(0, 5),
            200 * factor + rand(0, 30),
            150 * factor + rand(0, 40),
            70 + rand(0, 20),
            65 + rand(0, 25),
            'overview'
          )
        }

        // 月度数据（近两年）
        for (let year of [2024, 2025]) {
          for (let month = 1; month <= 12; month++) {
            if (year === 2025 && month > 6) break
            insertInd.run(
              city.code, year, month,
              (60 + month * 3) * factor + rand(0, 10),
              null,
              (20 + month) * factor + rand(0, 5),
              (5 + month * 0.3) * factor + rand(0, 2),
              (30 + month * 1.5) * factor + rand(0, 8),
              (40 + month * 2) * factor + rand(0, 10),
              (25 + month * 1.2) * factor + rand(0, 6),
              (3 + month * 0.2) * factor + rand(0, 2),
              null, null,
              (15 + month) * factor + rand(0, 5),
              (10 + month * 0.8) * factor + rand(0, 8),
              null, null,
              'monthly'
            )
          }
        }
      }
    })
    tx()
    console.log('✓ 指标数据已写入')
  }

  const seriesCount = db.prepare('SELECT COUNT(*) as c FROM chart_series').get().c
  if (seriesCount === 0) {
    const insertSeries = db.prepare(`
      INSERT INTO chart_series (region_code, series_type, label, x_value, y_value, z_value, extra)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `)
    const tx = db.transaction(() => {
      // 大数据量面积图数据
      for (let i = 0; i < 500; i++) {
        insertSeries.run('410000', 'area_large', '趋势A', String(i), Math.sin(i / 20) * 40 + 50 + Math.random() * 10, null, null)
        insertSeries.run('410000', 'area_large', '趋势B', String(i), Math.cos(i / 25) * 30 + 45 + Math.random() * 8, null, null)
      }

      // 渐变堆叠
      for (let i = 0; i < 24; i++) {
        insertSeries.run('410000', 'stack_area', '第一产业', `2024-${String(i % 12 + 1).padStart(2, '0')}`, rand(20, 60), null, null)
        insertSeries.run('410000', 'stack_area', '第二产业', `2024-${String(i % 12 + 1).padStart(2, '0')}`, rand(80, 180), null, null)
        insertSeries.run('410000', 'stack_area', '第三产业', `2024-${String(i % 12 + 1).padStart(2, '0')}`, rand(100, 220), null, null)
      }

      // 瀑布图
      const waterfall = [
        ['期初', 500], ['工业增长', 120], ['服务业增长', 180], ['农业增长', 40],
        ['投资拉动', 90], ['消费拉动', 70], ['出口贡献', 35], ['成本抵消', -60], ['期末', 0]
      ]
      waterfall.forEach(([label, val], idx) => {
        insertSeries.run('410000', 'waterfall', label, String(idx), val, null, null)
      })

      // 各地市系列
      for (const city of CITIES) {
        for (let i = 0; i < 12; i++) {
          insertSeries.run(city.code, 'mini_line', '月度GDP', String(i + 1), rand(40, 120), null, null)
          insertSeries.run(city.code, 'stream', '流式A', String(i), rand(10, 80), null, null)
          insertSeries.run(city.code, 'stream', '流式B', String(i), rand(15, 90), null, null)
        }
        for (let i = 0; i < 6; i++) {
          insertSeries.run(city.code, 'stack_bar', '工业', String(2020 + i), rand(20, 100), null, null)
          insertSeries.run(city.code, 'stack_bar', '农业', String(2020 + i), rand(10, 50), null, null)
          insertSeries.run(city.code, 'stack_bar', '服务业', String(2020 + i), rand(30, 120), null, null)
        }
      }

      // 省级更长流式序列（供流式专题页使用）
      for (let i = 0; i < 80; i++) {
        insertSeries.run('410000', 'stream', '流式A', String(i), 35 + Math.sin(i / 5) * 20 + rand(0, 10), null, null)
        insertSeries.run('410000', 'stream', '流式B', String(i), 42 + Math.cos(i / 6) * 18 + rand(0, 10), null, null)
        insertSeries.run('410000', 'stream', '流式C', String(i), 28 + Math.sin(i / 4) * 15 + rand(0, 8), null, null)
      }

      // 路网模拟（简化线图）
      for (let i = 0; i < 5000; i++) {
        const lng1 = 110.5 + Math.random() * 5
        const lat1 = 31.5 + Math.random() * 5
        const lng2 = lng1 + (Math.random() - 0.5) * 0.3
        const lat2 = lat1 + (Math.random() - 0.5) * 0.3
        insertSeries.run('410000', 'road_line', 'road', String(i), lng1, lat1, JSON.stringify([[lng1, lat1], [lng2, lat2]]))
      }
    })
    tx()
    console.log('✓ 图表系列数据已写入')
  }

  console.log('数据库初始化完成')
}

if (require.main === module) {
  seed()
}

module.exports = { seed, CITIES }
