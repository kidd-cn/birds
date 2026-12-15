# 听声辨鸟 + 分享卡片 + 答辩前 Polish 设计

日期：2026-12-15
状态：已定稿（2026-12-16 builder 复核通过，用户已按推荐拍板全部决策点；复核修正两处笔误——图片规范函数实名 `normalizeBirdImageUrl`、键帽阴影 token 主体已于 12-12 完成仅剩 2 处色变体）
实施计划：`docs/superpowers/plans/2026-12-16-sound-game-share-polish.md`
背景：小程序（当前名「深圳观鸟记」，新名待定）用于 **2026-12-19（周六）科技夏令营答辩**演示。116 种鸟鸣链接已全部核验修正（黑脸琵鹭人声事故修复、鸭类串音修复、startTime 支持），这是本项目独有的、别队没有的演示资产，但尚未被任何玩法使用。本设计是答辩前最后一轮功能与质量投入。

## 意图与为什么

1. **听声辨鸟游戏**：把 116 条核验过的鸟鸣变成玩法——答辩现场最有说服力的亮点（现场放声音、当场答对）。
2. **分享卡片**：把静态的右上角分享升级为动态分享卡（鸟种/点位/战绩），评委转发即传播。
3. **Polish 清单**：清掉记录在案的演示穿帮点（季节重置 bug、过时地名、wx:key、样式 token、学名审计）。

## 目标 / 非目标 / 反目标

**目标**
- 三批工作全部 `npm test` 全绿，且按仓库完成标准经**真机（鸿蒙微信）验收**。
- 听声辨鸟在真机上：流式加载、自动播放、重播、静音键不吞音、离开页面停声。

**非目标**
- 不做排行榜、任何后端社交。
- 不做新的 canvas 分享海报（成就页海报已覆盖海报需求）。
- 不扩鸟种/观鸟点内容，不做拍照识鸟、热力图、订阅消息（答辩后）。

**反目标（做了即失败）**
- 破坏现有识鸟游戏（图片版）——它是答辩演示动线上的稳定环节。
- 为游戏打包音频文件（必须保持「链接流式」架构，主包体积红线）。
- 在任何新文案里写死「深圳观鸟记」品牌名（名字待改审，写死会给改名添工作量；功能描述、地名除外）。

## 约束

- 时间：12/19 答辩，今天 12/15；每批完成后需出预览码由用户真机验证（出预览=上传开发版，执行前征得同意）。
- 平台坑：鸿蒙微信不渲染 WebP（`image-utils` 已有守卫，新图源必须过 `normalizeBirdImage`）。
- 主包 1.0MB：新增工作全部是纯代码 + 复用现有图源，不新增打包资源。
- 分享卡 `imageUrl` 直接复用鸟种实拍图；参数传递用 URL（仓库裁决：跨页交接优先 URL 参数通道）。
- 测试：新页面配 Jest 页面测试，新 util 配单测；wx-mock 的 InnerAudioContext 桩已支持 `startTime`。

## 方案取舍（已与用户确认）

| 决策点 | 采纳 | 落选及原因 |
|--------|------|-----------|
| 听声辨鸟放哪 | 新页面 `pages/activities/sound-game` | 塞进现有识鸟游戏加模式切换——污染答辩动线上的稳定页面，回归风险 |
| 选项形式 | 纯文字四选一，作答后揭示鸟图 | 图+文选项——会退化成看图认鸟，失去「听声」意义 |
| 播放方式 | 进入题目自动播 + 可点重播 | 手动点播——答辩节奏慢一步 |
| 分享实现 | 原生 `onShareAppMessage`/`onShareTimeline` 动态卡 | 新 canvas 海报——成就页已有，重复建设 |

## 一、听声辨鸟游戏

### 页面与入口
- 新页面 `miniprogram/pages/activities/sound-game/`（js/wxml/wxss/json 四件套），`app.json` 注册。
- 活动中心加第 6 张卡（🔊 听声辨鸟 · 听叫声猜鸟种），`activity-center.js` 加 `goToSoundGame`。

### 题库（新 util：`miniprogram/utils/soundGame.js`）
- 数据源：`shenzhenBirds.js`（116 种：name/scientificName）∩ `BIRD_SOUNDS`（当前 116/116 全有）。
- 每个题目对象：`{ id: 种名, species, commonName, scientificName, sound: BIRD_SOUNDS[name], imageUrl }`。
- `imageUrl`：按 species 在 `realBirdObservations` 里找 `hasDistinctPhoto !== false` 的实拍图，经 `image-utils.normalizeBirdImage` 规范化（WebP 守卫）；无实拍图回退 `DEFAULT_BIRD_IMAGE`。
- 导出 `buildQuestionPool()` 与回合抽取（Fisher-Yates，与 `identification-game.shuffle` 同法）；可复用其实现或抽公共 util，builder 定（倾向：soundGame 内自带一份小实现，避免为两处用法过度抽象）。

### 玩法（复用识鸟游戏骨架）
- 每局 4 题；每题 4 个纯文字选项（正确 + 3 干扰，干扰项从题库取，洗牌）。
- **进入题目自动播放**叫声：`birdAudio.toggle(species, url, startTime)`；喇叭按钮再点=停/重播（按钮文案「▶ 重播叫声 / ⏸ 停止」）。
- 作答后：`birdAudio.stop()`；揭示正确鸟的 **照片 + 中文名 + 学名**；约 1.5s 后自动推进（同图片游戏节奏与防连点/定时器清理模式）。
- 计分与积分：答对 +5（积分键 `game-q:sound:${id}`）、完赛 +15（`game-finish:sound:${today}`），走 `points-system.addPoints`。
- 结果页：得分、每题结果列表（正确鸟图+名）、再来一局/退出、**分享战绩**按钮。
- 音频容错：播放失败 toast「叫声加载失败，可点重播」；播放状态复位依赖 `birdAudio.onError` 已有回调。
- 生命周期：`onUnload` 与 `onHide` 都调 `birdAudio.stop()`（离开页面必须断声）。

### 测试
- `tests/utils/soundGame.test.js`：题池构建（116 条、字段完整、imageUrl 回退）、回合抽取（不重复、数量正确、洗牌存在）。
- `tests/pages/activities/sound-game.test.js`：开局自动播放（断言 `audio.src`/`startTime`）、答对加分、完赛积分键、答后停声、`onHide`/`onUnload` 停声、分享 payload。
- wx-mock 需补 `_fireError` 触发器（现有桩只有 `_fireEnded`）。

## 二、分享卡片

现状：仅 3 个页面的静态分享（index「深圳鸟类分布图」、birding-spots「深圳观鸟点推荐」、navigation「深圳观鸟记」）。全部升级为**按页面状态动态返回**，并新增深链：

| 页面 | 分享内容 | 深链行为 |
|------|----------|----------|
| index（地图） | 详情弹层开着时：「我在{locationName}发现了{species}」+ 鸟图；否则保留现默认文案 | path 带 `?species={encodeURIComponent(种名)}`；接收方落地后自动弹出该鸟详情 |
| bird-encyclopedia | 详情卡打开时：鸟种卡（名+学名文案 + 鸟图）；否则默认 | path 带 `?species=...`，落地打开该鸟详情（本地记录走 `openBirdDetail`，无记录走既有 `loadBaikeDetail`） |
| identification-game | 完赛态：「识鸟挑战答对 X/4」 | path 到活动中心 |
| sound-game | 完赛态：「听声辨鸟 X/4」（全对可加「全对！」） | path 到活动中心 |
| birding-spots | 选中观鸟点时：「{点名}观鸟指南」；否则现默认 | path 带点位标识，落地选中该点（如实现成本高可先不带深链，builder 权衡） |
| navigation | 保持现状（入口页） | — |

- **深链契约（index）**：`onLoad(options)` 读 `options.species` → `decodeURIComponent` → **白名单校验**（必须严格命中 `shenzhenBirds` 种名，长度 ≤ 12）→ 写入既有 `pendingBirdSpecies` storage key → 数据装载完成后由现有 `consumePendingBirdDetail()` 弹详情。不新建并行机制。
- **onShareTimeline**：index 与 bird-encyclopedia 补上（query 同分享 path）。
- **详情卡分享按钮**：index 与 bird-encyclopedia 的详情弹层加 `button open-type="share"`，让分享入口可见（不止右上角）。
- 安全：species 参数只用于白名单匹配，不进任何模板拼接之外的路径。
- 测试：各页 `onShareAppMessage` payload 断言（含详情态/默认态两分支）；index 深链 onLoad → 详情弹出的页面测试。

## 三、Polish 清单（逐项独立可验收）

1. **羊台山 → 阳台山**：2020 年官方更名。代码内已知仅 `miniprogram/utils/birdEncyclopedia.js:25`；全仓 grep（含 docs/cloudfunctions/tests）一并清理。
2. **季节筛选重置 bug**：现状 `updateMapMarkers(data)` 在云端/本地装载路径（index.js:133/165/205）直接以未筛选数据覆盖 `birdData`，季节筛选激活时任何刷新都会让标记全量回显（筛选名存实亡）。修法：装载路径统一「`_seasonBase = 新数据` → 渲染时套用当前 `seasonFilter`」；`onSeasonFilter` 只改档位并基于 `_seasonBase` 渲染，不再把筛选结果写回 base（避免底表逐次收缩）。保留「筛至空档 toast 并保持原档位」的既有行为。
3. **wx:key 稳定键**：3 个文件 9 处 `wx:key="index"`（star-rating.wxml / index.wxml / knowledge-quiz.wxml），换为列表项自带稳定 id（如 `optionId`、marker id、星星值）；确无稳定 id 的纯装饰列表可保留 index。
4. **键帽阴影 token 化**：`app.wxss:44` 键帽立体阴影抽成 `:root` CSS 变量（如 `--keycap-shadow*`），消费点改引变量；视觉零变化。
5. **学名新分类审计**：对照最新《中国鸟类名录》/IOC 逐条核对 `shenzhenBirds.js` 116 条学名；**只改确凿过时项**，每处改动在提交信息里列学名依据；拿不准的保持原样并记录。
6. **toast 回调 + 装饰性残留**：对演示路径页面（navigation → index → 观鸟点 → 大全 → 活动中心 → 成就）做交互/视觉扫查（toast 后同步跳转截断、失效装饰元素等）；此两项来源记录模糊（「见提交记录」），**查无实据则如实记录并关闭**，不硬改。

## 交付顺序与验收

按已确认顺序，三批独立提交（每批一个 commit，均需测试全绿）：

1. **听声辨鸟**（约 1 天）→ 真机验听（流式加载、自动播、重播、静音键、鸿蒙渲染）。
2. **分享卡片**（约半天）→ 真机验证分享卡样式与深链落地。
3. **Polish**（约半天）→ 其中季节重置与 wx:key 需真机回归地图页。

完成标准沿用仓库惯例：`npm test` 全绿 + 用户真机验收通过。

## 留给 builder 的空间

- soundGame util 与 identification-game 的洗牌/选项生成是否抽公共函数（倾向不抽）。
- wx-mock InnerAudioContext 桩补 `_fireError` 的具体形态。
- birding-spots 深链做或不做（成本权衡）。
- 学名审计的具体名单与依据。
- 各页测试的具体断言组织方式（对齐仓库现有页面测试风格）。
