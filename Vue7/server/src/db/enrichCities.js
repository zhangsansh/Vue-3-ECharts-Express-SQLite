const { getDb } = require('./index')
const { CITIES } = require('./seed')

function rand(min, max) {
  return Math.round((Math.random() * (max - min) + min) * 100) / 100
}

function enrichCities() {
  const db = getDb()
  const insert = db.prepare(`
    INSERT INTO chart_series (region_code, series_type, label, x_value, y_value, z_value, extra)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `)

  const tx = db.transaction(() => {
    for (const city of CITIES) {
      const areaCount = db.prepare(
        "SELECT COUNT(*) as c FROM chart_series WHERE region_code=? AND series_type='area_large'"
      ).get(city.code).c
      if (areaCount < 100) {
        for (let i = 0; i < 200; i++) {
          insert.run(city.code, 'area_large', '趋势A', String(i), Math.sin(i / 20) * 30 + 40 + Math.random() * 8, null, null)
          insert.run(city.code, 'area_large', '趋势B', String(i), Math.cos(i / 25) * 22 + 35 + Math.random() * 6, null, null)
        }
      }

      const stackCount = db.prepare(
        "SELECT COUNT(*) as c FROM chart_series WHERE region_code=? AND series_type='stack_area'"
      ).get(city.code).c
      if (stackCount < 12) {
        for (let i = 0; i < 12; i++) {
          const m = `2024-${String(i + 1).padStart(2, '0')}`
          insert.run(city.code, 'stack_area', '第一产业', m, rand(10, 40), null, null)
          insert.run(city.code, 'stack_area', '第二产业', m, rand(40, 120), null, null)
          insert.run(city.code, 'stack_area', '第三产业', m, rand(50, 150), null, null)
        }
      }

      const waterCount = db.prepare(
        "SELECT COUNT(*) as c FROM chart_series WHERE region_code=? AND series_type='waterfall'"
      ).get(city.code).c
      if (waterCount === 0) {
        const base = city.code === '410100' ? 320 : city.code === '410300' ? 220 : 120 + Math.random() * 80
        const waterfall = [
          ['期初', base],
          ['工业增长', base * 0.18],
          ['服务业增长', base * 0.25],
          ['农业增长', base * 0.06],
          ['投资拉动', base * 0.12],
          ['消费拉动', base * 0.1],
          ['出口贡献', base * 0.05],
          ['成本抵消', -base * 0.08],
          ['期末', 0]
        ]
        waterfall.forEach(([label, val], idx) => {
          insert.run(city.code, 'waterfall', label, String(idx), Math.round(val * 100) / 100, null, null)
        })
      }
    }
  })
  tx()

  console.log('✓ 各地市 area_large / stack_area / waterfall 已补充')
  console.log(
    db.prepare(`
      SELECT series_type, COUNT(DISTINCT region_code) as regions, COUNT(*) as c
      FROM chart_series GROUP BY series_type ORDER BY series_type
    `).all()
  )
}

enrichCities()
