# 深圳观鸟记小程序 — 全链路优化与本地优先架构收敛设计

> 日期：2026-12-08
> 状态：已批准（2026-12-08，方案 B）
> 评审记录：已完成一轮独立「实现者视角」评审。评审提出的 2 个需作者决定的问题（主 AppID、真机验收是否纳入）已由作者确认，结论写入 §5 与 §6.2；评审替作者核实的代码事实已并入正文。
> 关联既有决议：
> - `docs/decisions/image-display.md`（地图默认标记 + 本地 JPG/PNG 详图 + `default-bird.jpg` 兜底）
> - `openspec/specs/repo-hygiene/spec.md`（源码与测试分离、文档目录规范）
> - `docs/superpowers/specs/2026-06-01-points-avatar-system-design.md`（积分与头像核心不变量、13 个头像的鸟种对应表）

---

## 1. 意图与背景（Intent & Why）

「深圳观鸟记」已经具备地图分布、推荐观鸟点、观鸟学堂、识别挑战、知识问答、每日签到、成就与头像商店等完整原型，但在多轮迭代（图片 WebP 迁移与回退、积分/头像接入、观鸟点改版、目录整理）后，积累了四类会直接影响上线质量与后续迭代的根因问题：

1. **已验证的线上功能 Bug**：识别挑战残留 `.webp` 假数据导致裂图与重复选项；UTC 日期导致清晨（北京时间 00:00–08:00）打卡与完赛记成前一天；观鸟点改名/新增后与地图和鸟类数据脱节；地图页图片后缀校验失效、`wx.previewImage` 传包内路径在真机上不可靠、`onLoad`/`onShow` 重复加载；答题缺防连点与定时器清理；成就页 WXML 调用方法 `{{getTitleIcon()}}` 失效、积分口径打架且首次进入即白送 50 积分；画眉简介误贴为公园介绍且图片与白头鹎雷同。
2. **核心体验未闭环**：导航首页无头像、积分和成就入口；13 个头像全部指向同一张默认图；每次进地图盲调占位云环境 `'release-env'` 再静默报错回退；成就海报使用已废弃的旧版 Canvas API。
3. **代码与配置债**：根目录残留与 `miniprogram/` 分叉的旧版 `pages/`、`components/`、`utils/`、`images/`；`miniprogram/` 内存在多套平行未接入的旧活动组件与死模块、嵌套的 `miniprogram/.git`（占 896KB）以及内容不一致的双份 `project.config.json`。
4. **缺少有效回归保障**：`npm test` 当前 10 个测试套件失败 8 个，无法在改动后自动发现回归。

本次设计的目标是一次性把上述四类问题收口，将项目打磨成**「本地优先、云端可插拔增强、数据单源、体验闭环、测试全绿、真机可用」**的可发布基线。

---

## 2. 目标、非目标与反目标

### 2.1 目标（Goals）
- **清零已确认功能 Bug**：地图、观鸟点、识别挑战、知识问答、每日签到、观鸟学堂、成就页、头像商店全部无已知功能缺陷。
- **建立数据单一事实源**：观鸟点、鸟类观察记录、本地日期计算、云开关配置各自收敛为单一权威模块。
- **打通核心用户闭环**：导航首页可直达头像商店与成就页；13 个头像各具清晰视觉区分度；成就页积分口径统一且海报可稳定保存。
- **确立本地优先架构**：未配置真实云环境时纯本地零报错运行；配置真实云环境 ID 后无缝启用云端查询，同时修正云函数中的过期数据与失效外链。
- **清理冗余与规范仓库**：移除过时副本、死组件/死模块与嵌套 `.git`，统一根级 `project.config.json`。
- **重建测试保护网**：建立统一微信运行时测试桩，`npm test` 100% 通过并覆盖关键业务逻辑。
- **通过鸿蒙微信真机验收**：新增的头像、海报、大图预览在鸿蒙微信真机上渲染与交互正常。

### 2.2 非目标（Non-Goals）
- 不接入真实云端用户登录、跨设备积分/打卡同步或社区发帖（属于下一阶段方案 C）。
- 不新增拍照识鸟、地图筛选器、排行榜或限时活动等新业务功能。
- 不做整体视觉重设计、不引入第三方 UI 组件库、不做 TypeScript/打包构建迁移。
- 不处理提审材料、隐私协议与类目资质等发布合规事项。

### 2.3 反目标（Anti-Goals — 满足即视为失败）
- **违反既有图片/地图决议**：不得恢复自定义地图 marker 图标，不得使用 WebP（鸿蒙微信兼容问题），不得删除 `miniprogram/images/default-bird.jpg`。
- **主包超限**：`miniprogram/` 打包总体积必须稳定控制在 **1.3MB 以内**（留足相对微信 2MB 主包上限的安全余量）。
- **破坏老用户本地数据**：既有 Storage key（`points-system`、`avatar-system`、`birding-school-progress`、`checkInData`、`selectedSpot`、`previous-title`）的名称与结构必须向前兼容，不得清零或扣减在 AppID `wx4032eb130c121514` 下已积累的积分、已购头像、已通关关卡或签到历史。
- **违反仓库卫生规范**：`miniprogram/` 内不得出现任何 `*.test.js` 或离线生成脚本（遵守 `openspec/specs/repo-hygiene/spec.md`）。
- **只以开发者工具通过收尾**：开发者工具通过不等于真机通过（本项目已因「鸿蒙微信 WebP 不渲染」返工过两次），真机验收清单未全部通过不算完成。

---

## 3. 备选方案与选型（Approaches）

| 方案 | 范围 | 优点 | 缺点 / 取舍 |
|------|------|------|-------------|
| **方案 A：最小止血** | 仅修已知功能 Bug + 合并观鸟点数据 + 修通现有测试 | 改动面最窄、风险最低、最快完成 | 根目录与 `miniprogram/` 的大量死代码、13 个同图头像、盲调 `'release-env'`、嵌套 `.git` 均保留，后续迭代仍易踩坑 |
| **方案 B：全链路整理 + 本地优先架构收敛（已采纳）** | 方案 A 全部内容 + 体验闭环（首页状态条、13 个差异化头像、Canvas 2D 海报）+ 云开关显式化 + 死代码与配置收口 + 测试体系重建 + 鸿蒙真机验收 | 一次性清零功能、体验、结构、测试四类根因，不引入外部云环境阻塞，产出可长期演进的干净底座 | 改动跨模块较多，需按 4 个有依赖顺序的阶段推进并逐阶段验收 |
| **方案 C：云端驱动 + 社区化扩展** | 方案 B + 云数据库主存储 + 用户上传观鸟记录 + 跨设备同步 + 地图筛选 | 产品形态最完整 | 强依赖已开通的真实微信云环境、内容安全审核与隐私协议，超出当前整理基线的边界，适合作为下一期独立规划 |

**采纳结论**：作者确认采用 **方案 B**。默认前提：云开发以本地模式为默认并预留开关；主 `appid` 为 `wx4032eb130c121514`（`libVersion: "3.16.0"`）并收口到根目录配置、移除嵌套 `miniprogram/.git`；13 个头像在主包体积可控前提下以轻量本地资源实现清晰区分。评审阶段作者进一步确认：**主 `appid` 即 `wx4032eb130c121514`**；**鸿蒙微信真机验收纳入本次完成标准**（见 §6.2）。

---

## 4. 详细设计

### 4.1 模块一：统一数据层与基础工具

#### 4.1.1 云开发显式配置 `miniprogram/utils/config.js`（新增）
```js
const CONFIG = {
  // 设为 true 并填入真实云开发环境 ID 后启用云端增强；默认纯本地模式
  cloudEnabled: false,
  cloudEnvId: ''
};
```
- 导出 `isCloudEnabled()`（返回 `Boolean(CONFIG.cloudEnabled && CONFIG.cloudEnvId)`）与 `getCloudEnvId()`。
- `miniprogram/app.js`：仅在 `isCloudEnabled()` 为 `true` 且 `wx.cloud` 存在时调用 `wx.cloud.init({ env: getCloudEnvId(), traceUser: true })`；否则不初始化云开发，仅记录一条普通日志。
- `miniprogram/pages/index/index.js`：`loadBirdData()` 先检查 `isCloudEnabled()`，未开启时直接同步走 `loadLocalBirdData()`，零报错、零等待。

#### 4.1.2 本地时区日期工具 `miniprogram/utils/date-utils.js`（新增）
统一替代全项目所有 `new Date().toISOString().split('T')[0]`：
- `formatLocalDate(date = new Date())`：基于 `date.getFullYear()`、`date.getMonth() + 1`、`date.getDate()` 返回本地时区 `YYYY-MM-DD`。
- `getRelativeLocalDate(offsetDays, baseDate = new Date())`：克隆 `baseDate`，通过 `setDate(getDate() + offsetDays)` 计算昨天/指定偏移日（自动处理大小月与跨年），返回 `YYYY-MM-DD` 字符串。
- `getEffectiveStreak(lastCheckInDate, consecutiveDays, today = new Date())`：
  - 若 `!lastCheckInDate` 或 `consecutiveDays <= 0`，返回 `0`；
  - 若 `lastCheckInDate === formatLocalDate(today)` 或 `lastCheckInDate === getRelativeLocalDate(-1, today)`，返回 `consecutiveDays`；
  - 否则（已断签超过 1 天），返回 `0`。
- 全项目消费方：`pages/activities/check-in.js`、`pages/activities/identification-game.js`、`pages/activities/knowledge-quiz.js`。

#### 4.1.3 统一观鸟点事实源 `miniprogram/utils/birdingSpots.js`（升级）
合并当前分散在 5 处的观鸟点定义，统一维护 **6 个**深圳代表性观鸟点。它们是「规范 5 点」（`utils/birdingSpots.js`、页面 `data` 默认值、两个云函数所用）与「页面上线 5 点」（`birding-spots.js` 的 `onLoad` 列表，用户当前实际看到的）的并集：

| id | 规范名称 `name` | 兼容别名 `aliases` | 对应鸟类观察记录覆盖 |
|----|-----------------|--------------------|----------------------|
| 1 | 深圳湾公园 | `[]` | 大白鹭、反嘴鹬 |
| 2 | 福田红树林生态公园 | `[]` | 黑脸琵鹭、黄胸鹀 |
| 3 | 华侨城国家湿地公园 | `['华侨城湿地公园']` | 苍鹭 |
| 4 | 内伶仃福田国家级自然保护区 | `['福田红树林自然保护区', '内伶仃福田自然保护区']` | 赤腹鹰 |
| 5 | 仙湖植物园 | `[]` | 夜鹭 |
| 6 | 东湖公园 | `['深圳东湖公园']` | 新增 1 条示例记录（见 4.1.4） |

说明：
- **别名归属**：页面上线列表里的「福田红树林自然保护区」是「内伶仃福田国家级自然保护区」的通俗简称（其描述与定位讲的就是国家级保护区），与规范列表里的「福田红树林生态公园」（相邻的免费市政公园）是两个不同地点，因此别名归到 id 4 而非 id 2。
- **内容来源**：id 1/3/4/5/6 的公园详情取自 `birding-spots.js` `onLoad` 列表里的对应条目（id 4 取的是该列表现 id 3「福田红树林自然保护区」那一项）；id 2「福田红树林生态公园」在该列表里没有富内容条目，沿用页面 `data` 默认列表里的描述/最佳时间/交通字段整理，不新写未经核实的事实。
- **坐标**：各点沿用规范列表现值，不新造坐标。
- 每个观鸟点对象字段规范化：`id`、`name`、`aliases`、`location`、`coordinates: { latitude, longitude }`、`radius`、`area`、`openingHours`、`transportation`、`habitat`、`features`、`bestBirdingTime`、`hotspots`、`observationTips`、`rating`、`special_species`、`ecology: { habitat, vegetation, seasonalFeatures, conservationStatus }`。
- 导出接口：
  - `SHENZHEN_BIRDING_SPOTS`（数组，顺序即列表展示顺序）
  - `getAllSpots()`（返回浅拷贝列表）
  - `findSpotByName(spotName)`（先精确匹配 `name`，再匹配 `aliases`，最后做双向子串匹配）
  - `matchesSpot(locationName, spotOrName)`（检查某条鸟类观察记录的 `locationName` 是否归属指定观鸟点，自动覆盖 `aliases`）

#### 4.1.4 统一鸟类观察事实源 `miniprogram/utils/birdData.js`（升级并废除 `completeBirdData.js`）
- **删除 `miniprogram/utils/completeBirdData.js`**，彻底消除 `.webp` 假记录与同名重复物种问题。
- **修复现有数据缺陷**：
  1. `id: 9`（画眉，凤凰山森林公园）：将误贴的凤凰山公园简介替换为准确的画眉物种形态与习性简介；鉴于当前 `miniprogram/images/Hua_Mei.jpeg` 与 `Chinese_Bubul.jpeg`（白头鹎）MD5 完全一致（同一张白头鹎照片），删除误导性的重复文件 `Hua_Mei.jpeg`，将画眉记录的 `imageUrl` 设为 `/images/default-bird.jpg` 并标记 `hasDistinctPhoto: false`（避免在识别挑战里拿白头鹎照片考"画眉"）。由于兜底图本身是大白鹭照片，地图详情弹窗对 `hasDistinctPhoto === false` 的记录在图片下方显示一行「暂无该鸟种实拍图」，避免把兜底图误认成该鸟种。
  2. 为**东湖公园**新增 1 条**示例观察记录**（`id: 10`，苍鹭——与该园详情里「湖区沿岸观察鹭类、黑水鸡等水鸟」的现有文案一致；复用苍鹭的真实物种照片 `/images/Ardea_cinerea.jpg`，坐标 `(22.539000, 114.103000)`，写法与文件内其余示例记录保持一致），保证 6 个推荐观鸟点全部有匹配的鸟类记录可查看与地图定位。
- **导出辅助方法**（统一放在 `birdData.js` 或独立 `miniprogram/utils/image-utils.js`）：
  - `DEFAULT_BIRD_IMAGE = '/images/default-bird.jpg'`
  - `normalizeBirdImageUrl(imageUrl)`：允许 `http://`、`https://` 或以 `/images/` 开头且后缀为 `.jpg` / `.jpeg` / `.png` / `.gif` 的路径（显式拒绝 `.webp` 与非法路径，不满足时回退 `DEFAULT_BIRD_IMAGE`）。
  - `getIdentifiableBirds()`：从 `realBirdObservations` 中筛选 `hasDistinctPhoto !== false` 且按 `species` 去重后的鸟种列表（当前为 8 种各具独立实拍图的鸟类），专供识别挑战使用。

---

### 4.2 模块二：核心页面 Bug 修复与交互闭环

#### 4.2.1 观鸟地图页 `miniprogram/pages/index/index.{js,wxml,wxss,json}`
- **修复重复加载**：
  - `onLoad` 完成首次加载后记录当前已加载点名 `loadedSpotName`（无选点时为 `''`），`loadLocalBirdData()` 同步将 `selectedSpot` 写入 `this.data.selectedSpot`；
  - `onShow` 仅当 storage 中的 `selectedSpot?.name || ''` 与 `this._loadedSpotName` 不一致时才重新定位与加载（并正确处理从选点回到全深圳的场景）。
- **观鸟点筛选对齐**：`loadLocalBirdData()` 改用 `birdingSpots.matchesSpot(bird.locationName, selectedSpot)` 筛选；若筛选后无记录，提示「该观鸟点暂无详细记录，已展示周边/全部记录」并保持地图聚焦在该观鸟点坐标，不静默错乱。
- **修复图片校验与真机大图预览**：
  - 用 `normalizeBirdImageUrl()` 替换已损坏的 `isValidImagePath()`（原 `validExtensions = ['', '', ...]`）；
  - `onImageError()` 真正执行兜底：若 `currentBird.imageUrl !== DEFAULT_BIRD_IMAGE`，`setData({ 'currentBird.imageUrl': DEFAULT_BIRD_IMAGE })`；
  - `previewBirdImage()`：若 `imageUrl` 为 `http(s)://`，走 `wx.previewImage`；若为本地 `/images/...` 路径，打开页面内置的**全屏大图预览弹层**（黑底 `mode="aspectFit"` 大图 + 物种名 + 点击关闭），不依赖 `wx.previewImage` 对包内路径的支持。
- **清理死引用与样式微调**：
  - `index.json` 仅保留实际使用的 `activity-panel` 和 `avatar-display`，移除 `bird-identification-game`、`bird-knowledge-quiz`、`checkin-activity`；
  - 删除 `index.js` 中未绑定 WXML 的遗留方法（`selectActivity`、`setGameDifficulty`、`startIdentificationGame`、`startKnowledgeQuiz`、`startCheckInActivity`、`goToSchool` 及对应死 `data` 字段）；
  - `index.wxss` 修复 `.avatar-entry` 在 `<= 375px` 小屏与 `.activity-entry-button` 的垂直对齐和 `z-index`（统一 `z-index: 999`）。

#### 4.2.2 导航首页 `miniprogram/pages/navigation/navigation.{js,wxml,wxss,json}`
- **新增顶部用户状态条**：在首页头部上方（或标题卡片内）增加紧凑的一行「用户状态栏」：
  - 左侧：`<avatar-display size="small" show-border="{{true}}" bind:tap="goToAvatarShop" />` + 当前装备头像名 + 当前称号；
  - 右侧：当前可用积分胶囊（点击直达 `/pages/achievements/achievements`）+ 「换头像」轻量入口（直达 `/pages/avatar-shop/avatar-shop`）。
- 生命周期同步：`onLoad` 订阅 `pointsSystem.onChange` 与 `avatarSystem.onChange`，`onShow` 刷新数据，`onUnload` 取消订阅。
- **称号计算抽取为共用函数**：把 `achievements.js` 内联的称号阈值逻辑（≥4 关「观鸟学者」、≥8 关「观鸟专家」、≥12 关「观鸟大师」、否则「观鸟学徒」）抽到 `utils/school-data.js` 的 `getRankTitle(completedCount)`（返回 `{ title, level, icon }`），成就页与导航首页共用，消除两处重复且避免口径再次分叉。
- **活动中心补成就入口**：`pages/activities/activity-center` 增加「我的成就」列表项（直达 `/pages/achievements/achievements`）——目前成就页只能从签到页和学堂通关页进入，而 `USAGE_GUIDE.md` 描述的入口正是「活动中心 → 成就」。
- 文案同步：「推荐观鸟点」副标题改为「6大代表性观鸟地点」；底部科普统计「重点区域」同步为 `6`。

```text
导航首页顶部示意（文字草图）
┌──────────────────────────────────────┐
│ [头像] 小麻雀 · 观鸟学徒   [🪙 120 成就›] │  ← 点击头像进商店，点击积分进成就
├──────────────────────────────────────┤
│           ( 黑脸琵鹭 Logo )           │
│              深圳观鸟记               │
│        发现深圳丰富的鸟类多样性        │
├──────────────────────────────────────┤
│  🗺️ 观鸟地图                          │
│  🔍 推荐观鸟点（6大代表性观鸟地点）     │
│  📚 观鸟学堂                          │
│  🎯 活动中心                          │
└──────────────────────────────────────┘
```

#### 4.2.3 推荐观鸟点页 `miniprogram/pages/birding-spots/birding-spots.{js,wxml}`
- 删除 `data.birdingSpots` 和 `onLoad` 中重复的两份硬编码列表，统一在 `onLoad` 从 `birdingSpots.getAllSpots()` 加载。
- `buildParkDetails(spot)` 使用 `birdingSpots.matchesSpot()` 匹配该观鸟点鸟种。
- 删除已废弃的旧详情模态框（`showDetailModal` / `currentSpotDetail` / `closeDetailModal` 及对应 WXML）。
- 修正 `birding-spots.wxml` 中全部 `'未 provide'` / `'未 provided'` 错字为 `'未提供'`。

#### 4.2.4 活动模块与观鸟学堂防错加固
- **防连点与定时器清理（统一模式）**：
  - `pages/activities/identification-game.js`、`pages/activities/knowledge-quiz.js`、`pages/birding-school/level-detail/level-detail.js` 均引入实例字段 `this._answering = false` 与 `this._nextTimer = null`；
  - 答题回调入口检查 `if (this._answering || this.data.showResult) return; this._answering = true;`；
  - 切题成功后重置 `this._answering = false`；
  - `restart*()` 与 `onUnload()` 均执行 `if (this._nextTimer) { clearTimeout(this._nextTimer); this._nextTimer = null; }`。
- **识别挑战 `pages/activities/identification-game.js`**：
  - 直接从 `birdData.getIdentifiableBirds()` 取题（不再引用 `completeBirdData`）；
  - `restartGame()` 重新随机抽取 4 只鸟（而不是重复上一轮相同的 4 只）；
  - `onImageError()` 将 `currentBird.imageUrl` 回退为 `DEFAULT_BIRD_IMAGE`（防死循环）；
  - 完赛去重 key 改用 `date-utils.formatLocalDate()`。
- **知识问答 `pages/activities/knowledge-quiz.{js,wxml}`**：
  - 修复进度文案：`{{quizCompleted ? questions.length : currentQuestion + 1}} / {{questions.length}}`；
  - 完赛去重 key 改用 `date-utils.formatLocalDate()`。
- **每日签到 `pages/activities/check-in.{js,wxml}`**：
  - 全面使用 `date-utils.formatLocalDate()`、`getRelativeLocalDate(-1)`、`getEffectiveStreak()`；
  - 新增 `onShow()` 重新加载状态（解决跨零点停留页面状态过期）；
  - 移除未使用的 `schoolData` 引用；
  - 修正提示文案，准确反映现有激励（每日签到 +10 积分，积分可在头像商店兑换专属鸟类头像）。
- **观鸟学堂 `pages/birding-school/`**：
  - `school-home.wxml:16` 修正为「完成全部 12 关可解锁「观鸟大师」称号」（学堂共 4 主题 × 3 关），并在页面底部增加「查看我的成就」按钮；
  - `school-home.js` 的 `loadTopics()` 只保留在 `onShow()`（现在 `onLoad` 与 `onShow` 各调一次）；
  - `level-detail.js` 补齐 `onImageError()` 与无效 `levelId` 兜底（提示并返回）。

#### 4.2.5 头像系统与头像商店
- **13 个差异化头像素材方案**：
  - 在仓库根目录新增离线生成脚本 `scripts/generate-avatars.js`（复用 `package.json` 已有 `devDependency` `sharp`，脚本本身位于 `scripts/`，不进 `miniprogram/`）；
  - 脚本为 13 种鸟生成风格统一的 **200×200 PNG 插画徽章头像**，输出至 `miniprogram/images/avatars/<id>.png`（每张以物种标志性配色 + 剪影特征区分，例如黑脸琵鹭的匙状黑嘴与白羽、蓝翠鸟的钴蓝与橘腹、戴胜的扇形羽冠、朱鹮的朱红面颊等；鸟种对应关系见既有设计 `2026-06-01-points-avatar-system-design.md` §3.2）；
  - 画面规格：透明背景 + 居中圆形徽章（在头像展示组件里裁圆、在商店网格里方形 `aspectFit` 显示时都呈圆形）；
  - 13 个头像统一使用生成的插画风，不与现成实拍图混搭，保证网格内风格一致；日后有实拍/手绘素材时直接覆盖同名 PNG 即可升级，零改代码；
  - 单张体积控制在 3–8KB，13 张合计 < 100KB，兼容鸿蒙/iOS/Android 微信小程序；
  - 生成后先由实现者自查渲染结果（拼成一张总览图逐个检查可辨识度），再进入真机验收。
- **`miniprogram/utils/avatar-system.js`**：
  - 13 条 `AVATARS` 记录的 `image` 更新为 `/images/avatars/<id>.png`；
  - `getEquippedAvatar()` 补充返回 `tierColor: TIERS[meta.tier].color`，供 `avatar-display` 动态渲染档位边框色；
  - `load()` 保持对老用户 `avatar-system` 存储结构 100% 兼容。
- **`miniprogram/components/avatar-display/avatar-display.{js,wxml,wxss}`**：
  - 分离圆形头像裁切框 `.avatar-frame`（`border-radius: 50%; overflow: hidden` + 动态 `border-color: {{tierColor}}`）与外部名称文字 `.avatar-name`，修复 `showName="{{true}}"` 被裁切不可见的 Bug；
  - 去掉组件内部「`bindtap` → `triggerEvent('tap')`」的二次派发：原生 `tap` 本身会冒泡到组件标签，外层 `bind:tap` 回调目前可能被触发两次（连续两次 `navigateTo` 会压入两层页面）；改为外层直接用 `bind:tap` 接收原生冒泡事件；
  - `onError()` 回退至 `/images/default-bird.jpg`（且已是默认图时不再重复 `setData`）。
- **`miniprogram/pages/avatar-shop/avatar-shop.{js,wxml}`**：
  - 移除 `avatar-shop.wxml` 中与 `avatar-display show-name` 重复的 `<text class="equipped-name">`（只保留一份名称展示）；
  - 积分不足提示精确展示差额：「积分不足，还差 X 积分」。

#### 4.2.6 成就页 `miniprogram/pages/achievements/achievements.{js,wxml}`
- **修复称号图标渲染**：在 `loadAchievements()` 中计算 `titleIcon` 并 `setData`，WXML 改用 `{{titleIcon}}`（替代无效的 `{{getTitleIcon()}}`）。
- **去掉重复加载**：`loadAchievements()` 只在 `onShow()` 调用（现在 `onLoad` 与 `onShow` 各调一次）。
- **统一积分口径**：
  - 顶部账户区显示 `currentPoints`（可用积分）和 `totalEarned`（总获得积分）；
  - 称号卡与学习进度卡不再把 `schoolData` 的答对题数标为「积分 / 累计积分」，改为「学堂答对 `{{schoolCorrectTotal}}` 题」，消除同屏两套冲突"积分"数字；
  - 海报上展示统一的 `总获得积分: {{totalEarned}}`。
- **`points-system.js` 的 `load()` 加一道防御**：读出存储后令 `totalEarned = Math.max(totalEarned, currentPoints)`（只增不减）。否则若历史数据缺 `totalEarned` 字段，会出现「当前积分 120 / 总获得 0」这种自相矛盾的展示，也会错误锁住稀有/史诗档位。
- **修复称号升级奖励与高亮逻辑**：
  - 初始默认称号 `观鸟学徒` 不发放 50 积分升级奖励；仅当计算出的称号属于 `['观鸟学者', '观鸟专家', '观鸟大师']` 且与 `previous-title` 不同时调用 `pointsSystem.addPoints('title:' + title, 50)`（已领过奖励的老用户保留其已有积分不扣回）；
  - `rank-list` 中 `观鸟学徒` 默认即点亮（与 `level >= 1` 保持一致）。
- **成就海报升级 Canvas 2D + 相册授权引导**：
  - WXML 改为 `<canvas type="2d" id="poster-canvas" class="poster-canvas"></canvas>`；
  - JS 通过 `wx.createSelectorQuery().select('#poster-canvas').fields({ node: true, size: true })` 获取 2D Canvas 实例，按 `windowInfo.pixelRatio` 缩放绘制，绘制完成后直接调用 `wx.canvasToTempFilePath({ canvas })`（不再依赖脆弱的 `setTimeout(..., 500)`）；
  - 调用 `wx.saveImageToPhotosAlbum` 失败时，若 `errMsg` 包含 `auth deny` / `authorize`，弹窗引导用户点击确认调用 `wx.openSetting()` 开启相册权限。

---

### 4.3 模块三：云函数同步与工程配置收口

#### 4.3.1 云函数清理与对齐
- `cloudfunctions/getBirdDataBySpot/index.js` & `cloudfunctions/getFeaturedBirdingSpots/index.js`：
  - 更新 `SHENZHEN_BIRDING_SPOTS` 为统一 6 点（含东湖公园及各点 `aliases`），使前后端观鸟点名称与别名匹配规则保持一致；
  - 云函数各自独立部署、无法 `require` 小程序侧模块，因此这 2 份副本只能保留；改由一个「同步守护测试」守住它们与 `utils/birdingSpots.js` 的一致（见 4.4.2 第 11 项）。
- `cloudfunctions/initBirdDatabase/index.js` & `cloudfunctions/getRealBirdData/index.js`：
  - 移除失效的第三方外链 URL（`img.xiangha.com`、`ss0.bdstatic.com`、`tse1.mm.bing.net`），统一改为与本地 `birdData.js` 一致的包内路径 `/images/...`，避免云端返回无法加载或被域名白名单拦截的图片。

#### 4.3.2 微信开发者工具配置与仓库边界统一
- **根级 `project.config.json` 成为唯一权威配置**（AppID 已由作者确认）：
  - 补齐 `"miniprogramRoot": "miniprogram/"` 与 `"cloudfunctionRoot": "cloudfunctions/"`；
  - 统一 `"appid": "wx4032eb130c121514"`、`"libVersion": "3.16.0"`。
- **清理重复配置与嵌套 Git**：
  - 删除 `miniprogram/project.config.json`、`miniprogram/project.private.config.json`、`miniprogram/.gitignore`；
  - 删除嵌套的 `miniprogram/.git/`（评审已核实：仅一个「Initial Commit」，与主仓库的差异只有 `project.config.json` 的 appid 行，无独有代码、无远程）；
  - 从 git 跟踪中移除已被 `.gitignore` 命中的根目录 `.DS_Store`。
- **移除未使用的后台能力声明**：`miniprogram/app.json` 里的 `"requiredBackgroundModes": ["audio"]`（全项目没有任何音频接口调用，多余的声明只会在提审时被质疑）。
- **打开方式的变化（需要作者知晓）**：目前开发者工具实际是从 `miniprogram/` 子目录打开项目的（`miniprogram/project.private.config.json` 的 `projectname` 为 `miniprogram` 即由此生成）。收口后必须改为**从仓库根目录导入**（`USAGE_GUIDE.md` 第二节本来就是这样写的），旧的项目入口请从开发者工具里移除，避免工具在 `miniprogram/` 下重新生成一份配置再次分叉。

---

### 4.4 模块四：死代码清理与测试体系重建

#### 4.4.1 死代码与重复文件清理清单
所有待删路径均已做全仓引用核查，确认不在主页面路由或 `usingComponents` 实际渲染链路中：
1. **根目录过期副本**：
   - `pages/`（仅含旧版 `birding-school`）
   - `components/`（仅含旧版 `level-card`、`progress-map`、`topic-card`）
   - `utils/school-data.js`
   - `images/`（含 56KB 旧 `alba.png` 与 0 字节 `bird-marker.png`）
2. **`miniprogram/` 内重复及未接入文件**：
   - `miniprogram/components/bird-quiz/`（整个目录，含与 `components/quiz-*` 重复的 3 个组件及未渲染的 `bird-knowledge-quiz`）
   - `miniprogram/components/bird-game/`（仅被演示页 `bird-game-demo` 使用）
   - `miniprogram/components/checkin-activity/`（与 `pages/activities/check-in` 平行且未在 WXML 渲染）
   - `miniprogram/components/topic-card/`（未被任何页面引入）
   - `miniprogram/pages/bird-game-demo/`（同步从 `miniprogram/app.json` 的 `pages` 中移除）
   - `miniprogram/utils/completeBirdData.js`、`miniprogram/utils/activity-utils.js`、`miniprogram/utils/badge-data.js`
   - `miniprogram/images/Hua_Mei.jpeg`（与 `Chinese_Bubul.jpeg` 字节完全相同）
3. **测试目录过期脚本清理**：
   - 删除与上述已删死模块绑定的过时测试与自执行脚本：`tests/bird-knowledge-quiz.test.js`、`tests/components/checkin-activity/`、`tests/utils/activity-utils.test.js`、`tests/utils/badge-data*.test.js`、`tests/utils/activity-panel-component-test.js`、`tests/utils/comprehensive-badge-test.js`、`tests/utils/final-verification.js`、`tests/utils/integration-test.js`、`tests/utils/test-runner.js`、`tests/utils/validate-activity-utils.js`。

#### 4.4.2 Jest 测试基线重建
- 新增 `tests/helpers/wx-mock.js`：提供可 `reset()` 的 `wx` mock（含内存 `StorageSync`、`showToast`、`showModal`、`navigateTo`、`redirectTo`、`navigateBack`、`previewImage`、`openSetting`、`getWindowInfo`、`createSelectorQuery`、`canvasToTempFilePath`、`saveImageToPhotosAlbum`、`cloud.callFunction`）以及 `capturePage(modulePath)`、`captureComponent(modulePath)` 工厂（捕获配置并构造带 `setData` 合并能力的实例，彻底解决 `ReferenceError: Page is not defined`）。
- 保留并改造为标准 Jest 套件 + 新增回归覆盖：
  1. `tests/utils/points-system.test.js`（改造为标准 `describe/test/expect`）
  2. `tests/utils/avatar-system.test.js`（改造为标准 `describe/test/expect`，新增 13 个头像文件存在性与 `tierColor` 断言）
  3. `tests/utils/date-utils.test.js`（本地日期、跨月/跨年、模拟 UTC+8 凌晨 0–8 点、断签归零；测试内显式设定 `process.env.TZ` 并使用 mock 时钟，不依赖本机时区和真实时间）
  4. `tests/utils/birdingSpots.test.js`（6 点完整字段、别名匹配、与 `birdData` 每点至少匹配 1 种鸟）
  5. `tests/utils/birdData.test.js`（无 `.webp` 引用、所有 `imageUrl` 指向实际存在文件、画眉文案不含公园介绍、识别池按物种去重无重复图片）
  6. `tests/utils/school-data.test.js`（三类题型计分、单题/通关/徽章积分幂等、解锁下一关/下一主题）
  7. `tests/components/activity-panel/activity-panel.test.js`（由 `tests/utils/` 迁入并修复 mock 问题，直接测试真实 `activity-panel` 组件）
  8. `tests/pages/index/index.test.js`（修复 `Page` mock，验证本地模式跳过云函数、`onLoad`+`onShow` 不重复加载、选点过滤、图片校验与 `onImageError` 兜底、本地图走内置预览弹层）
  9. `tests/pages/activities.test.js`（验证识别游戏防连点、无重复选项、`restartGame` 重抽、`onUnload` 清定时器；知识问答防连点；签到本地日期与断签重置）
  10. `tests/pages/achievements.test.js`（验证 `titleIcon` 计算、初始称号不发 50 分、升级发 50 分且幂等、积分与学堂答对数口径分离）
  11. `tests/cloud-functions-sync.test.js`（两个云函数内的观鸟点名称/别名与 `utils/birdingSpots.js` 完全一致；云函数目录不再含失效外链）
- **文档与脚本同步**：
  - `README.md`：同步最新目录结构、删除"3 个 pre-existing 失败用例"过时说明、说明从仓库根目录打开微信开发者工具、新增 `scripts/` 与云开关配置说明；
  - `CLOUD_DEPLOY_GUIDE.md`：环境 ID 的配置位置由 `project.config.json` 改为 `miniprogram/utils/config.js`（`cloudEnabled` / `cloudEnvId`）；
  - `USAGE_GUIDE.md`（目前未纳入 git 的本地文档）：同步受影响的描述（观鸟点 5 → 6、成就入口）；是否提交由作者决定；
  - 新增 `docs/decisions/local-first-and-assets.md`：记录「本地优先 + 云开关」与「头像素材规范（200×200 PNG、禁用 WebP、同名文件可覆盖升级）」两项决议；
  - `init.sh`：同步检查最新云函数清单与 `miniprogramRoot`。
  - 其余根目录历史文档（`MVP_COMPLETE.md`、`PROJECT_STATUS.md` 等）不在本次范围内，保持不动。

---

## 5. 架构决策分工（已拍板 vs 留给实现者）

### 作者已确认的决策
- 采用**方案 B（本地优先 + 云开关显式化）**，默认 `cloudEnabled: false`。
- 主 `appid` 为 `wx4032eb130c121514`（`libVersion: "3.16.0"`），收口到根级 `project.config.json`（配置 `miniprogramRoot` / `cloudfunctionRoot`），移除嵌套 `miniprogram/.git`。
- 鸿蒙微信真机验收纳入本次完成标准（见 §6.2）。

### 我的判断（评审中替作者定下的，阅读时请重点核对）
1. **观鸟点为 6 个**并采用规范名 + `aliases` 机制；「福田红树林自然保护区」视为「内伶仃福田国家级自然保护区」的别名，而不是「福田红树林生态公园」的别名（初稿写反了，已更正）。
2. **为东湖公园补 1 条示例观察记录（苍鹭）**，写法与现有示例数据一致——如果不希望新增示例记录，可改为该点仅展示文字鸟种列表、地图上不落标记。
3. **画眉记录保留**但改用兜底图并标注「暂无该鸟种实拍图」；识别挑战只用 8 种有独立实拍图的鸟。
4. **13 个头像统一用脚本生成的插画徽章**（透明底 PNG、200×200、禁用 WebP），不与实拍图混搭；日后有更好素材直接覆盖同名文件。
5. **初始称号「观鸟学徒」不再发放 50 积分**，只有升到学者/专家/大师才发；老用户已领到的不追回。
6. **删除一整批未接入主流程的旧实现**：根目录旧版 `pages/`、`components/`、`utils/`、`images/`；`miniprogram/` 里的 `bird-quiz/`、`bird-game/`、`checkin-activity/`、`topic-card/`、`bird-game-demo` 页面，以及 `activity-utils.js`、`badge-data.js`（即早期那套「到观鸟点打卡」实现）。**如果想保留「到点打卡」这个功能方向，请提出，会改为保留。**
7. **`totalEarned` 兜底**：读旧存储时取 `Math.max(totalEarned, currentPoints)`，只增不减。
8. **成就页入口补到活动中心**，与 `USAGE_GUIDE.md` 的描述对齐。
9. **移除未使用的 `requiredBackgroundModes: ["audio"]` 声明**（全项目无音频接口调用）。

### 留给实现者的细节空间
- 13 张鸟类头像 PNG 的具体 SVG 矢量绘制细节、配色微调与圆角徽章样式（需满足：每张肉眼可一眼区分对应鸟种，200×200，透明背景，总大小 < 100KB）。
- 导航首页顶部用户状态栏、地图全屏大图预览弹层的具体 CSS 过渡动画与间距微调（需与现有 `#2e8b57` / `#f0f8f4` 主题色保持一致）。
- Canvas 2D 成就海报的具体排版像素坐标（需清晰展示头像/称号图标、称号名、完成进度、已获徽章列表、总获得积分与品牌落款，无文字截断）。
- Jest 测试内部 fixture 与辅助断言函数的具体组织方式。

---

## 6. 建议实施顺序与验收标准

按依赖关系分 4 个独立可验证阶段推进：

1. **阶段 1 — 基础数据与 Bug 修复**：落地 `config.js`、`date-utils.js`，升级 `birdingSpots.js` 与 `birdData.js`，修复地图页、观鸟点页、三大活动页与学堂页全部 Bug。
2. **阶段 2 — 体验闭环**：生成 13 张头像 PNG 并升级 `avatar-system` / `avatar-display` / `avatar-shop`；导航首页加用户状态条；成就页修 `titleIcon`、口径、升级发分与 Canvas 2D 海报。**完成后进行第 1 轮真机验收。**
3. **阶段 3 — 云端对齐与代码瘦身**：更新云函数、统一根级 `project.config.json`、清理嵌套 `miniprogram/.git` 与全部死代码/过时副本。
4. **阶段 4 — 测试基线与文档验收**：落地 `wx-mock.js` 与全部 Jest 测试套件，同步更新文档，执行全量验收与第 2 轮真机验收。

### 6.1 自动化验收标准（由实现者执行并给出证据）
- `npm test` 全部测试套件 **100% 通过**，0 跳过、0 失败。
- `find miniprogram -name "*.test.js"` 返回空；`grep -rn "\.webp" miniprogram/` 返回空；`grep -rn "未 provide" miniprogram/` 返回空。
- `du -sk miniprogram` 总大小 **< 1300KB**，且 `miniprogram/images/avatars/` 包含 13 个非空、互不相同的 PNG 文件。
- 微信开发者工具从仓库根目录打开可正常编译，无控制台启动报错；核心流程（首页 → 地图/选点/大图预览 → 识别挑战/问答/签到 → 学堂 → 成就/海报 → 头像商店兑换装备）在模拟器中全部走通。

### 6.2 真机验收标准（纳入完成标准，作者已确认）
开发者工具通过不等于真机通过，而本次新增的 13 张 PNG 头像、Canvas 2D 海报、全屏大图弹层正是与「鸿蒙微信 WebP 不渲染」同类的风险面。

- **分工**：实现者负责生成预览版并提供逐项清单；作者负责扫码验证并反馈；发现的问题由实现者修复后重新出预览。
- **预览方式**：优先由实现者通过开发者工具 CLI（`cli preview`，本机已安装）生成预览二维码。该操作等同于在工具里点「预览」，会把代码作为开发版上传到作者的微信账号下，**每次执行前都会先征得同意**。CLI 不可用时由作者在开发者工具中点击「预览」。
- **时机与设备**：共两轮——阶段 2 完成后的第 1 轮只验高风险 UI 项；全部完成后的第 2 轮做全量回归。鸿蒙微信为**必测**设备；第 2 轮另需一台 iOS 或 Android 微信。
- **检查清单**（第 1 轮验第 1–5 项，第 2 轮验全部 7 项）：
  1. **启动**：首页正常加载，无白屏、无报错弹窗。
  2. **首页状态栏**：头像、称号、积分显示正确；点头像只压入一层头像商店页（不重复跳转）；点积分进入成就页。
  3. **头像商店**：13 个头像全部正常渲染、彼此可区分、无空白或裂图；兑换 → 装备后返回首页，头像即时更新。
  4. **地图**：6 个观鸟点逐个「前往观鸟地图」均能定位到该点且标记正常显示；点标记弹出详情；点图片全屏预览可打开、可关闭。
  5. **成就海报**：能生成并保存到相册；首次拒绝相册授权后再次生成，会引导前往设置页开启。
  6. **活动**：识别挑战 4 题图片正常显示、快速连点不重复计分；签到当日只可签到一次且积分 +10。
  7. **学堂与成就回归**：任选一关通关并触发徽章；成就页的称号、学堂答对数、积分三类数字口径清晰不冲突。
- **完成定义**：自动化验收全绿 **且** 两轮真机验收清单全部通过，才算本次改造完成。
