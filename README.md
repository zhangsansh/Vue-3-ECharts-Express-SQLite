# 河南省数据可视化大屏

> 基于 **Vue 3 + ECharts + Express + SQLite** 的河南省情数据可视化与管理系统。

---

## 项目总结

本项目是一套面向「河南省数据可视化大屏」场景的全栈演示系统，前端以大屏展示与管理操作为主，后端以本地 SQLite 持久化业务数据，并通过 JWT 实现多角色权限控制。

### 解决了什么问题

- 将河南省及 18 个地市的指标数据、图表序列统一入库管理  
- 提供登录鉴权、用户管理、数据 CRUD、Excel 导入导出、数据库连接配置  
- 以四页主题化大屏 + 地市专题页，完成从「全省总览 → 地市下钻 → 区县二级地图」的可视化闭环  

### 核心亮点

| 亮点 | 说明 |
|------|------|
| 四页主题大屏 | 每页独立配色与中心地图特效（涟漪 / 飞线 / 热力 / 霓虹流光） |
| 地区联动 | 下拉选择或点击地图，图表与地图同步聚焦对应地市 |
| 二级区县地图 | 进入地市专题页后，中心展示该市完整区县 GeoJSON 地图 |
| 分区配色 | 18 个地市固定配色，地图区块、柱图、散点一致着色 |
| 权限分层 | admin / editor / viewer，覆盖查看、编辑、导入导出、库管理 |
| 本地可离线 | 河南与各地市地图 JSON 已落盘，不依赖外网也能出图 |

---

## 功能总览

### 1. 用户与权限

- 账号密码登录、手机号登录  
- JWT Token 鉴权，登录态本地持久化  
- 三角色：管理员、编辑员、查看员  
- 管理后台可添加 / 编辑 / 删除用户  

### 2. 数据管理

- 指标数据增删改查（GDP、人口、产业、投资、消费、旅游等）  
- 支持按地区、年份筛选  
- Excel 导入 / 导出  
- SQLite 路径查看、切换连接、重置并重新初始化  

### 3. 可视化大屏（4 页 + 专题页）

| 页面 | 路由 | 主题色 | 中心地图特效 | 主要内容 |
|------|------|--------|--------------|----------|
| 地图总览 | `/screen/map` | 深蓝科技 | 涟漪散点 | KPI、GDP 排名、产业结构；点击地市进专题 |
| 趋势面积 | `/screen/charts-a` | 青绿增长 | 城市飞线 | 大数据量面积图、渐变堆叠、缓动曲线 |
| 结构瀑布 | `/screen/charts-b` | 琥珀结构 | 热力脉冲 | 矩阵热力、堆叠归一化/绝对值、阶梯瀑布图 |
| 流式地理 | `/screen/charts-c` | 紫霓流光 | 霓虹流光 | 流式渲染、视觉映射、路网线图 |
| 地市专题 | `/screen/city/:code` | 跟随地市色 | **完整二级区县地图** | 单市 KPI + 趋势/结构图表 + 区县地图 |

**交互说明：**

1. 四页均支持顶部「选择地区」（河南省 / 各地市）  
2. 在任意大屏页**点击地图地市**，进入该市专题页  
3. 专题页中心展示该市**完整二级区县地图**（如郑州：金水区、中原区、二七区等）  
4. 地区选择状态由 Pinia 全局共享，跨页保持一致  

---

## 技术架构

```
浏览器 (Vue3 + ECharts + Element Plus)
    │  /api 代理
    ▼
Express 后端 (JWT 鉴权)
    │
    ▼
SQLite (henan.db)  ← 用户 / 地区 / 指标 / 图表序列
```

| 层级 | 技术 |
|------|------|
| 前端 | Vue 3、Vite 5、Vue Router 4、Pinia、Element Plus、ECharts 5、Axios |
| 后端 | Node.js、Express、better-sqlite3、JWT、bcryptjs、multer、xlsx |
| 地图 | 本地 `henan.json` + `public/maps/{地市编码}.json`（DataV 区县边界） |

---

## 快速启动

### 环境

- Node.js 18+（推荐 20.x）  
- npm 9+  

### 安装

```bash
cd server && npm install
cd ../client && npm install
```

### 启动

```bash
# 终端 1：后端 http://localhost:3001
cd server
npm run dev

# 终端 2：前端 http://localhost:5173
cd client
npm run dev
```

浏览器打开：http://localhost:5173  

### 可选：补充演示数据

```bash
cd server
npm run seed              # 空库初始化
npm run enrich            # 补充流式 / 路网等
npm run enrich:cities     # 补充各地市图表序列
```

---

## 演示账号

| 用户名 | 密码 | 手机号 | 角色 |
|--------|------|--------|------|
| admin | admin123 | 13800000001 | 管理员（全部权限） |
| editor | editor123 | 13800000002 | 编辑员（读写 + 导入导出） |
| viewer | viewer123 | 13800000003 | 查看员（只读 + 导出） |

手机号登录示例：`13800000001` / `admin123`

---

## 权限矩阵

| 能力 | admin | editor | viewer |
|------|:-----:|:------:|:------:|
| 查看大屏 / 读数据 | ✓ | ✓ | ✓ |
| 指标增删改 | ✓ | ✓ | |
| 导入 | ✓ | ✓ | |
| 导出 | ✓ | ✓ | ✓ |
| 用户管理 | ✓ | 可看列表 | |
| 数据库设置 | ✓ | | |

---

## 管理后台

路径：`/admin`（需登录）

| 菜单 | 说明 |
|------|------|
| 用户管理 | 添加用户、角色、手机号、启停状态 |
| 数据管理 | 指标表 CRUD、地区/年份筛选 |
| 导入导出 | Excel 导出与拖拽导入 |
| 数据库设置 | 查看库信息、切换路径、重置初始化 |

---

## 数据与地图

### SQLite 主要表（`server/data/henan.db`）

| 表名 | 用途 |
|------|------|
| users | 用户账号、密码哈希、手机号、角色 |
| regions | 河南省 + 18 地市（编码、名称、经纬度） |
| indicators | 年度 / 月度经济与社会指标 |
| chart_series | 图表序列（面积、堆叠、瀑布、流式、路网等） |
| operation_logs | 操作日志 |

### 地区编码示例

| 编码 | 名称 |
|------|------|
| 410000 | 河南省 |
| 410100 | 郑州市 |
| 410300 | 洛阳市 |
| 411300 | 南阳市 |
| … | 其余见 `regions` 表 |

### 地图资源

| 路径 | 说明 |
|------|------|
| `client/public/henan.json` | 河南省地市边界 |
| `client/public/maps/410100.json` 等 | 各地市完整二级（区县）边界 |
| 失败回退 | DataV CDN → 内置近似多边形 |

---

## 主要 API

基础前缀：`/api`（除登录外需 `Authorization: Bearer <token>`）

| 分组 | 接口 |
|------|------|
| 认证 | `POST /auth/login`、`GET /auth/profile`、用户 CRUD |
| 业务 | `/regions`、`/indicators`、`/dashboard/overview`、`/dashboard/series`、`/dashboard/map` |
| 文件 | `/export/indicators`、`/import/indicators` |
| 数据库 | `/db/info`、`/db/connect`、`/db/reset` |

---

## 目录结构（摘要）

```
Vue7/
├── README.md
├── client/                          # 前端
│   ├── public/
│   │   ├── henan.json               # 省级地图
│   │   └── maps/*.json              # 18 地市区县地图
│   └── src/
│       ├── components/
│       │   ├── CenterMap.vue        # 四页中心地图（多种特效）
│       │   ├── DistrictMap.vue      # 地市二级区县地图
│       │   ├── RegionSelect.vue     # 地区选择器
│       │   └── Panel.vue
│       ├── utils/
│       │   ├── themes.js            # 四页主题 + 地市配色
│       │   └── henanMap.js          # 省/市地图注册与兜底
│       ├── stores/                  # user / region
│       └── views/
│           ├── screen/              # 四页大屏 + CityScreen
│           └── admin/               # 用户/数据/导入导出/DB
└── server/                          # 后端
    ├── data/henan.db
    └── src/
        ├── db/                      # seed / enrich
        ├── routes/                  # auth / data
        └── middleware/auth.js
```

---

## 使用指引（推荐路径）

1. 使用 `admin / admin123` 登录  
2. 进入「地图总览」，查看全省 KPI 与涟漪地图  
3. 点击某个地市（如郑州）→ 进入专题页，中心为该市**区县二级地图**  
4. 切换「趋势面积 / 结构瀑布 / 流式地理」，体验不同主题色与地图特效  
5. 用顶部地区选择器切换地市，或再次点击地图进入专题页  
6. 右上角进入管理后台，试用用户管理、数据 CRUD、导入导出  

---

## 常见问题

1. **Vite 启动报原生绑定错误**  
   本项目锁定 Vite 5；删除 `client/node_modules` 与 lock 后重装即可。  

2. **地图空白**  
   确认 `public/henan.json`、`public/maps/{code}.json` 存在。  

3. **某地市图表无数据**  
   执行 `npm run enrich` 与 `npm run enrich:cities`，或在后台重置数据库。  

4. **接口 401**  
   Token 过期，重新登录。  

---

## 设计说明（简要）

- **主题**：四页通过 CSS 变量切换主色、面板边框与背景，导航栏随路由变色  
- **地图**：省级用地市面；专题页用 `ensureCityMap(code)` 注册 `city-{code}` 区县面  
- **图表**：统一经 `useChart` 管理初始化、resize、销毁，避免高度为 0 导致空白  
- **权限**：路由守卫 + 接口侧 `requirePerm` 双层控制  

---

## 许可证

仅供学习与演示使用。


<img width="2539" height="1399" alt="屏幕截图 2026-07-20 221937" src="https://github.com/user-attachments/assets/bb50f7b1-398e-49d6-8811-f8bfda229a15" />
<img width="2547" height="1404" alt="屏幕截图 2026-07-20 221941" src="https://github.com/user-attachments/assets/f9875e9b-362a-4711-8158-f6ded2c916b9" />

<img width="2525" height="1405" alt="屏幕截图 2026-07-20 221947" src="https://github.com/user-attachments/assets/5c8f001c-4ce5-40ab-9a9c-8190fddcd499" />

<img width="2528" height="1404" alt="屏幕截图 2026-07-20 221952" src="https://github.com/user-attachments/assets/0a60d66c-1d01-48fd-be7b-b71be5302f9b" />

<img width="2526" height="1318" alt="屏幕截图 2026-07-20 221959" src="https://github.com/user-attachments/assets/d5e5b1c0-50a6-4fef-9319-b85767b70abb" />


<img width="2528" height="1399" alt="屏幕截图 2026-07-20 222003" src="https://github.com/user-attachments/assets/ab814508-3a4f-427b-96fd-651600cea2fa" />

<img width="2554" height="1405" alt="屏幕截图 2026-07-20 222007" src="https://github.com/user-attachments/assets/cc493fd5-1665-4361-b71e-a2d94563531c" />

<img width="2540" height="1396" alt="屏幕截图 2026-07-20 222018" src="https://github.com/user-attachments/assets/4d4016ff-e6ff-4264-9b7f-d04d168efffa" />


<img width="2530" height="1415" alt="屏幕截图 2026-07-20 222026" src="https://github.com/user-attachments/assets/94500a78-1e9b-4108-8a1d-779b9762d84a" />

<img width="2550" height="1471" alt="屏幕截图 2026-07-20 222047" src="https://github.com/user-attachments/assets/1473beee-8779-4d12-af9b-65ba8899f0d4" />


<img width="2552" height="1478" alt="屏幕截图 2026-07-20 222041" src="https://github.com/user-attachments/assets/0b166dfa-80eb-41f0-b0cb-6d4feb477374" />

<img width="2540" height="1467" alt="屏幕截图 2026-07-20 222035" src="https://github.com/user-attachments/assets/0fd3f7cd-7d83-411e-8571-d20a197fc915" />
