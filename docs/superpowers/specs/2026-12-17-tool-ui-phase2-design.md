# UI 第二阶段 · 工具感改造(底部 TabBar 三分架构)· 设计稿

日期:2026-12-17 · 状态:待批准

## 意图与背景

第二阶段 UI 优化(第一阶段 token 收敛已完成并真机验证)。用户在可视化头脑风暴中先否掉三种「自然图鉴」方向,选定**工具感 D · 数据工作台**,并确认入口问题用**原生底部 TabBar** 解决(方案二),三分架构:**首页 / 图鉴 / 我的**。参照系:Merlin、eBird 这类专业观鸟工具。

## 目标 / 非目标 / 反目标

**目标:**
1. 原生 tabBar 三分:`首页`(D 数据工作台)/ `图鉴`(F 紧凑名录)/ `我的`(个人聚合页)
2. 首页 = D 骨架:绿色头部条(时令问候+品牌名)→ 统计瓷砖 ×3 → 快速开始宫格 ×4 → 观鸟点速览(迷你分布图 + 2 行数据 + 「全部 N 处 ›」)
3. 图鉴 tab = 现 bird-encyclopedia 升级:搜索框 + 过滤 chips + 顶部「观鸟地图 / 推荐观鸟点」入口 chips + 密排鸟种行
4. 我的 tab = 新页:成就 / 活动中心 / 观鸟学堂 / 头像商店 聚合
5. 现有功能零丢失:每个原入口都能在新架构中到达

**非目标:** 其余页面(地图/观鸟点详情/游戏页/成就页等)的二次重排(第一阶段已统一);新增图片素材;音频/图片链路。

**反目标:** 为工具感牺牲现有深链分享能力;tab 划分把活动四件套从首页拿走(快速宫格是 D 的核心)。

## 约束(硬性)

- **tabBar 页面不能用 `navigateTo` 跳转**,必须 `wx.switchTab`;builder check 证实仓内指向 tab 页的调用点仅一处(`navigation.js` 的 `goToBirdEncyclopedia`),改这一处即可;`index` 非 tab 页,跳 `index` 的调用保持 `navigateTo`
- **分享深链不受 switchTab 限制**:分享卡冷启动进入 tab 页时 query 照常传入 onLoad(builder check 证实),现有 `resolveSharedSpecies` 机制**原样保留**;禁止在 `onShareAppMessage` 里写 storage 交接——`pendingBirdSpecies` 已是「观鸟点→地图页」的在用通道,写入会污染发送方设备。真机验收加一项:分享卡冷启动 + 热启动两次验证深链到图鉴 tab 的定位
- wxss 守卫测试:新页 `pages/me/me.wxss` 必须加入守卫清单;navigation/bird-encyclopedia 重写后仍须全绿
- 主包体积红线、无新图片素材(迷你分布图用 CSS 渐变 + 定位圆点实现,不打包地图图片)
- 新文案不写死「深圳观鸟记」品牌名(存量豁免)

## 方案(已选定)

- **方案一 首页内嵌入口**——不引 tabBar,五入口压回首屏。弃:首屏重新变挤,入口不常驻。
- **方案二 底部 tabBar 三分架构** ✅——首页 D 工作台 / 图鉴 F 名录 / 我的聚合。改动大但一步到位,入口常驻拇指区。
- tab 划分备选的 4-tab(学堂独立)弃:学堂内容单薄,不值一个 tab,归入「我的」。

## 各 tab 规格

### Tab 1 首页(改造现 `pages/navigation`)

自上而下:
1. **绿色头部条**:时令问候(按月份/季节文案,写死 12 档即可)+「深圳观鸟记」
2. **统计瓷砖 ×3**:观测鸟种 180+ / 重点区域 6 / 年停留候鸟 50万+(现「关于深圳鸟类」卡的数据上浮;取数源与文案沿用现有)
3. **快速开始宫格 ×4**:听声辨鸟 → `sound-game`、识别挑战 → `identification-game`、每日签到 → `check-in`、知识问答 → `knowledge-quiz`(全部 `navigateTo`,非 tab 页)
4. **观鸟点速览**:迷你分布图(CSS 实现)+ 2 行观鸟点(名称/特色 + **「特色鸟种 12」**尾标——数据源为每点 `special_species` 12 条,如实标注「特色鸟种」,不冒称总观测数)+ 「全部 N 处 ›」→ `birding-spots`(`navigateTo`)
5. 底部一行「关于深圳鸟类」简介卡(保留,内容沿用)

用户状态条(头像/称号/积分):移入「我的」tab hero,首页不再重复。

**导航栏取舍**:首页(`navigation`)改 `navigationStyle: custom` 做绿色沉浸头(问候语+品牌名一体,状态栏同色);图鉴/我的保留原生绿导航栏(标题「图鉴」「我的」),避免双绿条叠品牌名。自定义导航的胶囊安全区(capsule 避让)由首页头部条布局处理。

### Tab 2 图鉴(改造现 `pages/bird-encyclopedia`)

1. **顶部入口 chips**:`🗺️ 观鸟地图` → `index`(`navigateTo`)、`📍 推荐观鸟点 N` → `birding-spots`
2. **搜索框**:按种名/别名过滤现有 116 种数据
3. **过滤**:季节 chips(全部/冬候鸟/留鸟/…,数据源 `residency` 字段)+ **现有区域下拉控件原样保留**(builder check 指出遗漏;零功能丢失目标要求保留,置于搜索框/入口 chips 之下的筛选行);保育等级 chips **不做**(数据无结构化字段)
4. **密排鸟种行**:缩略块(有实拍图用之,无则色块+首字,沿用张冠李戴守卫:绝不用 default-bird 冒名)+ 中文名 + 学名斜体 + 季节/区域小字;**频度条不做**(builder check 证实无可靠观测计数数据)
5. 现有点击行为不变:进入种详情(deep link `?species=` 机制保留兼容)

### Tab 3 我的(新建 `pages/me/me`)

1. **hero**:头像(avatar-display 组件)+ 称号 + Lv + 积分胶囊(点击链路沿用:头像→商店、积分→成就)
2. **聚合行**:我的成就(→achievements)/ 活动中心(→activity-center)/ 观鸟学堂(→birding-school 首页)/ 我的头像(→avatar-shop)

### app.json tabBar

- 颜色:选中 `#1e6b45` 系(与主题一致),图标**用 emoji 兜底不行**——tabBar 图标必须是图片(81×81px PNG)…**权衡:图标配图属于新增图片素材,与红线冲突。取舍:允许为 tabBar 新增 6 张(3 tab × 选中/未选中)极简单色 PNG 图标,体积可控(每个 <2KB),此为例外并明示;或用无图标的自定义 tabBar(风险高)。定案:新增 6 张极简 PNG,是本阶段唯一新增图片**
- 页面注册:`pages/me/me` 新增注册;navigation 与 bird-encyclopedia 已注册

## 实施注意(builder 必读)

- 指向 tab 页的 `navigateTo` 全局搜一遍改 `switchTab`(builder check 证实实际仅 `navigation.js` 的 `goToBirdEncyclopedia` 一处;sound-game `exitGame` 的 reLaunch 目标 activity-center 非 tab 页,不受影响)
- 现有页面测试改动:navigation 测试重写为新结构;`navigation.test.js:47` 的 navigateTo 断言改 `switchTab`;bird-encyclopedia 分享路径带 query 的断言(原 `:210` 一带)**保留**——深链机制不变;新增 me 页测试
- wxss 守卫清单新增 `pages/me/me.wxss`,并把「守卫清单与磁盘一致」的防漂移断言视为必须保持绿色

## 验收

- 全量测试绿(含守卫)
- 真机:三 tab 切换、快速宫格四活动、图鉴搜索/过滤/种详情、深链分享(转接机制)、观鸟点速览数据、关于卡
- 出预览码前征得用户同意
