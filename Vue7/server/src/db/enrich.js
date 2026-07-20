/**
 * 补充缺失的图表系列数据（不清空已有业务数据）
 */
const { getDb } = require('./index')
const { CITIES } = require('./seed')

function rand(min, max) {
  return Math.round((Math.random() * (max - min) + min) * 100) / 100
}

function enrich() {
  const db = getDb()
  const insert = db.prepare(`
    INSERT INTO chart_series (region_code, series_type, label, x_value, y_value, z_value, extra)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `)

  const streamProv = db.prepare("SELECT COUNT(*) as c FROM chart_series WHERE region_code='410000' AND series_type='stream'").get().c
  if (streamProv < 50) {
    db.prepare("DELETE FROM chart_series WHERE region_code='410000' AND series_type='stream'").run()
    const tx = db.transaction(() => {
      for (let i = 0; i < 80; i++) {
        insert.run('410000', 'stream', '流式A', String(i), 35 + Math.sin(i / 5) * 20 + rand(0, 10), null, null)
        insert.run('410000', 'stream', '流式B', String(i), 42 + Math.cos(i / 6) * 18 + rand(0, 10), null, null)
        insert.run('410000', 'stream', '流式C', String(i), 28 + Math.sin(i / 4) * 15 + rand(0, 8), null, null)
      }
    })
    tx()
    console.log('✓ 已补充省级流式数据')
  }

  const roads = db.prepare("SELECT COUNT(*) as c FROM chart_series WHERE series_type='road_line'").get().c
  if (roads < 3000) {
    const need = 5000 - roads
    const tx = db.transaction(() => {
      for (let i = 0; i < need; i++) {
        const lng1 = 110.5 + Math.random() * 5
        const lat1 = 31.5 + Math.random() * 5
        const lng2 = lng1 + (Math.random() - 0.5) * 0.3
        const lat2 = lat1 + (Math.random() - 0.5) * 0.3
        insert.run('410000', 'road_line', 'road', String(roads + i), lng1, lat1, JSON.stringify([[lng1, lat1], [lng2, lat2]]))
      }
    })
    tx()
    console.log(`✓ 已补充路网线段 ${need} 条`)
  }

  // 确保各地市都有 mini_line / stream / stack_bar
  for (const city of CITIES) {
    const mini = db.prepare('SELECT COUNT(*) as c FROM chart_series WHERE region_code=? AND series_type=?').get(city.code, 'mini_line').c
    if (mini < 12) {
      for (let i = 0; i < 12; i++) {
        insert.run(city.code, 'mini_line', '月度GDP', String(i + 1), rand(40, 120), null, null)
      }
    }
    const stream = db.prepare('SELECT COUNT(*) as c FROM chart_series WHERE region_code=? AND series_type=?').get(city.code, 'stream').c
    if (stream < 20) {
      for (let i = 0; i < 24; i++) {
        insert.run(city.code, 'stream', '流式A', String(i), rand(10, 80), null, null)
        insert.run(city.code, 'stream', '流式B', String(i), rand(15, 90), null, null)
      }
    }
    const stack = db.prepare('SELECT COUNT(*) as c FROM chart_series WHERE region_code=? AND series_type=?').get(city.code, 'stack_bar').c
    if (stack < 18) {
      for (let i = 0; i < 6; i++) {
        insert.run(city.code, 'stack_bar', '工业', String(2020 + i), rand(20, 100), null, null)
        insert.run(city.code, 'stack_bar', '农业', String(2020 + i), rand(10, 50), null, null)
        insert.run(city.code, 'stack_bar', '服务业', String(2020 + i), rand(30, 120), null, null)
      }
    }
  }
  console.log('✓ 地市系列数据检查完成')

  const water = db.prepare("SELECT COUNT(*) as c FROM chart_series WHERE series_type='waterfall'").get().c
  if (water === 0) {
    const waterfall = [
      ['期初', 500], ['工业增长', 120], ['服务业增长', 180], ['农业增长', 40],
      ['投资拉动', 90], ['消费拉动', 70], ['出口贡献', 35], ['成本抵消', -60], ['期末', 0]
    ]
    waterfall.forEach(([label, val], idx) => {
      insert.run('410000', 'waterfall', label, String(idx), val, null, null)
    })
    console.log('✓ 已补充瀑布图数据')
  }

  const counts = db.prepare(`
    SELECT series_type, COUNT(*) as c FROM chart_series GROUP BY series_type ORDER BY series_type
  `).all()
  console.log('当前系列统计:', counts)
}

enrich()
