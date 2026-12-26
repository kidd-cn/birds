# 观鸟学堂重构·深圳观鸟研学 实施计划

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 把 12 关通用通识学堂重构为 6 章 13 关的「深圳观鸟研学」——行前准备（旧课精选）+ 五大生境研学（锚定观鸟点、教 18 种明星鸟、配 37 张真图），进度映射迁移、称号重校、徽章墙扩展、关卡完成页联动图鉴/地图。

**Architecture:** 数据层 `school-data.js` 重写为 CHAPTERS/LEVELS v2（章元数据含锚定点/徽章，题目素材三源库内已核实），进度 v2 + v1→v2 惰性映射迁移；页面层沿用三页面骨架（topic→chapter 语义替换）+ achievements 徽章墙扩展；图片经 bird→imageUrl 映射从 quiz-bank 派生（单一来源）。

**Tech Stack:** 微信小程序原生、Jest 29。无新依赖。

**Spec:** `docs/superpowers/specs/2026-12-26-birding-school-restructure-design.md`

## Global Constraints

- 结构：6 章 13 关每关 3 题；章节 id `prep` / `hab-wetland` / `hab-mangrove` / `hab-reservoir` / `hab-forest` / `hab-park`；关卡 id `prep-1..3`、`hab-<chapter>-1/2`。
- 锚定点（已按 special_species ∩ 37 明星鸟交集核定）：湿地海岸→深圳湾公园、红树林→福田红树林生态公园、水库湖泊→西丽湖、山地林区→仙湖植物园、城市公园绿地→洪湖公园（洪湖仅 2 种交集，roster 以生境级出处补足，见 Task 3）。
- 素材三源（birdingSpots / shenzhenBirds / quiz-bank 事实）；专名、居留型、结论与 quiz-bank 解析或结构化字段**逐字一致**；讲解文字可课程化；无特征文案的鸟用看图识特征题（图即出处）。
- 图片：`bird → imageUrl` 映射从 `utils/quiz-bank.js` QUIZ_QUESTIONS 派生（按 bird 字段取首条），不复制图片数据。
- 进度 v2 + 映射迁移：`eq*→prep-1`、`sf*→prep-2`、`bh*∪ad*→prep-3`（并集）；v2 `completedLevels` 只含新 id；旧分数/徽章移入 `archived` 命名空间不删；**迁移不发放任何积分**（历史等价积分已在旧键发放）；迁移幂等（version 字段守卫）。
- 称号：`>=13 观鸟大师 / >=9 观鸟专家 / >=5 观鸟学者 / 其余观鸟学徒`。
- 徽章：6 个新章徽章沿用 `${chapterId}-master` + 30 分机制；achievements badgeMap = 6 新键 + 旧 4 键归档渲染；统计口径（完成关数/称号/海报）一律新 id。
- 积分键机制不变：`question:<qid>` +5（答对，终身一次）、`level:<levelId>` +20（首通）、`badge:<chapterId>-master` +30。prep 关复用旧题**保留旧 question id**（积分连续性）；生境新题用新 id（新内容新积分）。
- 跳转：关卡完成页「去图鉴看真鸟」用本章 roster 鸟（`/pages/bird-encyclopedia/bird-encyclopedia?species=<名>`，白名单已覆盖）、「去地图看观鸟点」用锚定点（`/pages/birding-spots/birding-spots?spot=<精确名>`）；**prep 关无锚定点，不渲染跳转入口**。
- 测试纪律：`tests/utils/school-data.test.js` 重写（结构/迁移/称号），页面测试同步；时区惯例沿用。

## Review Focus

1. **迁移把 12 个旧 id 计入 completedLevels → 称号虚高** → 期望：v2 completedLevels 纯新 id，v1 旧 id 只进 archived → Task 1 步骤 1 fixture 断言。
2. **迁移重复发分**（badge:/level: 键按新 id 重发 = 老玩家双倍）→ 期望：迁移只挪记录不发积分 → Task 1 步骤 1 断言 earnedKeys 无新增 school 键。
3. **迁移非幂等**（二次读取重复映射/重复归档）→ 期望：version 字段守卫，二次 getProgress 结果不变 → Task 1 步骤 1 幂等用例。
4. **生境题出处脱钩**（把锚定点没有的鸟写成"在此可见"）→ 期望：每题带 source 标注（`spot-special` = 锚定点 special_species / `habitat` = shenzhenBirds.habitats 生境级表述 / `prep-legacy` = 旧题），核验清单强制出处检查 → Task 3 步骤 4 测试断言 source 字段合法值 + Task 3 步骤 5 人工核验。
5. **prep 关误显"去地图看观鸟点"入口** → 期望：仅 `level.anchorSpot` 存在时渲染 → Task 4 步骤 1 wxml 断言。

---

### Task 1: school-data v2 骨架 + v1→v2 迁移 + 称号重校

**Files:**
- Modify: `miniprogram/utils/school-data.js`（重写：CHAPTERS/LEVELS 元数据 + BIRD_IMAGE_MAP + v2 进度/迁移/称号/completeLevel；题目数组本任务先为空数组，Task 2/3 回填）
- Test: `tests/utils/school-data.test.js`（重写）

**Interfaces:**
- Consumes: `./quiz-bank` 的 `QUIZ_QUESTIONS`（bird/imageUrl）、`./points-system`。
- Produces（导出名保持不变以最小化页面改动，语义 topic→chapter，模块头注明）:
  - `TOPICS`（6 章数组：`{ id, name, icon, description, order, levels: [levelId], anchorSpot?, habitat?, badge: { name, icon } }`）；
  - `LEVELS`（13 关：`{ id, chapterId, name, order, anchorSpot?, questions: [] }`，题目 Task 2/3 回填）；
  - `BIRD_IMAGE_MAP`（`{ [bird]: imageUrl }`）；
  - 既有函数签名不变：`getTopics/getTopicById/getLevelsByTopicId/getLevelById/getQuestionsByLevelId/getNextLevel/calculateScore/completeLevel/getProgress/saveProgress/getRankTitle`；
  - 新增 `migrateProgress(stored) => v2`（纯函数，导出供测试直测）。

**章元数据决定表**（徽章名/图标可微调，键不可变）：

| chapterId | name | icon | anchorSpot | badge.name | badge.icon |
|---|---|---|---|---|---|
| prep | 行前准备 | 🎒 | （无） | 行前准备达人 | 🎒 |
| hab-wetland | 湿地海岸 | 🌊 | 深圳湾公园 | 湿地海岸使者 | 🌊 |
| hab-mangrove | 红树林 | 🍃 | 福田红树林生态公园 | 红树林卫士 | 🍃 |
| hab-reservoir | 水库湖泊 | 💧 | 西丽湖 | 水库湖泊观察员 | 💧 |
| hab-forest | 山地林区 | ⛰️ | 仙湖植物园 | 山林观鸟人 | ⛰️ |
| hab-park | 城市公园绿地 | 🏞️ | 洪湖公园 | 公园观鸟人 | 🏞️ |

关卡顺序（线性链）：prep-1 → prep-2 → prep-3 → hab-wetland-1/2 → hab-mangrove-1/2 → hab-reservoir-1/2 → hab-forest-1/2 → hab-park-1/2。DEFAULT_PROGRESS：`{ version: 2, unlockedLevels: ['prep-1'], completedLevels: [], scores: {}, badges: [], archived: {} }`。

**迁移映射决定表**：旧 id 前缀 `eq` → `prep-1`；`sf` → `prep-2`；`bh` 与 `ad` → `prep-3`（并集——唯一不丢完成态的读法）。v1 `completedLevels` 映射去重后入 v2；`unlockedLevels` 按线性链重建（首个未完成关及其全部前驱）；v1 `scores`/`badges` 原样移入 `archived`（附 `migratedAt`）；若映射后行前 3 关全完成，补发 `prep-master` 徽章条目但**不发 30 分**。`calculateScore`/`completeLevel` 机制照旧（best score、`level:<id>` +20、章完成铸 `badge:` +30、跨章解锁）。

- [ ] **Step 1: 写失败测试**（重写 `tests/utils/school-data.test.js`）：

```js
// 结构
it('6 章 13 关，锚定点与徽章元数据齐备', () => {});
it('关卡线性链与章内顺序正确（getNextLevel/跨章解锁）', () => {});
// 迁移（Review Focus 1/2/3）
it('v1 fixture（eq-1/sf-1/bh-1/ad-1 全完成）→ v2：completedLevels=["prep-1","prep-2","prep-3"]，不含任何旧 id', () => {});
it('迁移后 earnedKeys 无新增 school 积分键（不重发分）', () => {
  // 安装 wx-mock 后跑迁移，断言 points-system 存储的 earnedKeys
  // 不含 level:prep-* / badge:prep-master / question:prep-* 之外的新键，且 badge:prep-master 未出现
});
it('幂等：迁移后再 getProgress 结果不变，archived 只写一次', () => {});
it('v1 分数/徽章进 archived 且原样保留', () => {});
// 称号
it('称号刻度：3→学徒、5→学者、9→专家、13→大师（含边界值 4/8/12）', () => {});
// 图片映射
it('BIRD_IMAGE_MAP 覆盖 37 种且 imageUrl 全 https', () => {});
```

- [ ] **Step 2: 跑测试确认失败**

Run: `npx jest tests/utils/school-data.test.js`
Expected: FAIL（结构/迁移/称号均为旧版）

- [ ] **Step 3: 实现**——重写 `school-data.js`：CHAPTERS/LEVELS 决定表落地（`questions: []`）；`BIRD_IMAGE_MAP` 由 QUIZ_QUESTIONS reduce 派生；`migrateProgress` 纯函数 + `getProgress` 惰性调用（读到无 version 的 v1 结构即迁移并写回）；`getRankTitle` 新刻度；`completeLevel` 机制保持（跨章解锁、章徽章 +30 仅对新铸章生效）。

- [ ] **Step 4: 跑测试确认通过**

Run: `npx jest tests/utils/school-data.test.js`
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add miniprogram/utils/school-data.js tests/utils/school-data.test.js
git commit -m "feat(school): 学堂数据层 v2——六章结构 + 映射迁移 + 称号重校"
```

---

### Task 2: 行前准备 9 题（旧 36 精选合并）

**Files:**
- Modify: `miniprogram/utils/school-data.js`（prep-1/2/3 的 questions 回填）
- Test: `tests/utils/school-data.test.js`（prep 内容断言）

**Interfaces:**
- Consumes: 旧 36 题在 git 历史（`git show c543c37~1:miniprogram/utils/school-data.js` 可取旧文件）。
- Produces: prep 三关各 3 题，question 对象沿用旧格式（choice 带 `image` 字段可为 null），**question id 保留旧值**（积分连续性），每题 `source: 'prep-legacy'`。

**选题规则**（起草方按规则在旧 36 题中选，决策记录进核验文档）：prep-1 从 eq-* 选 3（覆盖 choice/sort/fill 至少两种题型）；prep-2 从 sf-* 选 3；prep-3 从 bh-*/ad-* 合并选 3（文明行为 2 + 记录方法 1）；事实稳的优先；题干为旧题原文（已上线文案）。

- [ ] **Step 1: 写失败测试**

```js
it('prep 三关各 3 题，question id 保留旧值，source=prep-legacy', () => {});
it('prep 题型覆盖：每关至少两种题型', () => {});
```

- [ ] **Step 2: 跑测试确认失败**

Run: `npx jest tests/utils/school-data.test.js`
Expected: FAIL（题目为空）

- [ ] **Step 3: 选题回填**（从 git 历史取旧题对象，id 不变，加 `source: 'prep-legacy'`）

- [ ] **Step 4: 跑测试确认通过**

Run: `npx jest tests/utils/school-data.test.js`
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add miniprogram/utils/school-data.js tests/utils/school-data.test.js
git commit -m "feat(school): 行前准备 3 关——旧 36 题精选合并（积分连续）"
```

---

### Task 3: 生境 30 题起草 → 逐题核验 → 落库

**Files:**
- Modify: `miniprogram/utils/school-data.js`（hab-* 十关 questions 回填）
- Create: `docs/school-content-verification.md`
- Test: `tests/utils/school-data.test.js`（生境内容断言）

**Interfaces:**
- Consumes: Task 1 `BIRD_IMAGE_MAP`；`birdingSpots.js` 锚定点字段（bestBirdingTime / observationTips / features / description）；`shenzhenBirds.js` 结构化字段（residency / habitats）；quiz-bank 已核验事实（explanation 引句）。

**roster 决定表**（18 种，跨章不重复；题目事实出处逐鸟可溯源）：

| 章 | roster（数量） | 出处 |
|---|---|---|
| 湿地海岸 | 黑脸琵鹭、反嘴鹬、红嘴鸥、针尾鸭（4） | 全部 spot-special（深圳湾 special_species） |
| 红树林 | 黄胸鹀、白肩雕、黑翅长脚鹬、弯嘴滨鹬（4） | 全部 spot-special（福田红树林） |
| 水库湖泊 | 夜鹭、白胸翡翠、小䴙䴘（3） | 全部 spot-special（西丽湖） |
| 山地林区 | 赤红山椒鸟、叉尾太阳鸟、红嘴蓝鹊、朱背啄花鸟（4） | 全部 spot-special（仙湖植物园） |
| 城市公园绿地 | 普通翠鸟、小䴙䴘已占→**暗绿绣眼鸟、红耳鹎、普通翠鸟**（3） | 普通翠鸟=spot-special（洪湖）；暗绿绣眼鸟/红耳鹎=habitat 生境级（题干表述「城市公园绿地常见」，溯源 shenzhenBirds.habitats） |

**起草规则**：每章 2 关各 3 题；每章至少 1 道看图识特征 choice（`image` 字段 = `BIRD_IMAGE_MAP[bird]`）；居留型/生境类事实直接引用结构化字段值（可机械断言）；特征/食性事实从 quiz-bank 对应题 explanation 对齐改写（专名与结论逐字一致）；观鸟点事实（最佳时间/贴士）引用锚定点字段；每题带 `source`（`spot-special` / `habitat` / `image-feature`）与 `bird` 字段。

- [ ] **Step 1: 写失败测试**

```js
it('hab 五章各 2 关、每关 3 题，共 30 题', () => {});
it('每题 bird ∈ 18 roster、image = BIRD_IMAGE_MAP[bird]（看图题必有图，非看图题 image 可空）', () => {});
it('每题 source ∈ {spot-special, habitat, image-feature}（Review Focus 4）', () => {});
it('看图题：每章 ≥1 道，image 字段非空', () => {});
it('居留型/生境类断言与 shenzhenBirds 结构化字段一致（机械断言）', () => {});
```

- [ ] **Step 2: 跑测试确认失败**

Run: `npx jest tests/utils/school-data.test.js`
Expected: FAIL（hab 关题目为空）

- [ ] **Step 3: 起草 30 题**（起草方按 roster 决定表与起草规则撰写，直接落入 school-data.js；讲解文字课程化、事实逐字对齐）

- [ ] **Step 4: 跑测试确认通过**

Run: `npx jest tests/utils/school-data.test.js`
Expected: PASS

- [ ] **Step 5: 用户逐题核验**（非抽查）：30 题打印给用户对照素材出处逐题过目 → 修正 → 直至用户确认。核验记录落 `docs/school-content-verification.md`（题 id / 判定 / 出处摘录 / 备注）。

- [ ] **Step 6: Commit**

```bash
git add miniprogram/utils/school-data.js tests/utils/school-data.test.js docs/school-content-verification.md
git commit -m "feat(school): 五大生境研学 30 题——roster 18 种逐题核验落库"
```

---

### Task 4: 页面改造（章节地图 / 完成页跳转 / 徽章墙）

**Files:**
- Modify: `miniprogram/pages/birding-school/school-home/school-home.js`、`.wxml`、`.wxss`
- Modify: `miniprogram/pages/birding-school/topic-detail/topic-detail.js`、`.wxml`（章语义文案 + 徽章卡）
- Modify: `miniprogram/pages/birding-school/level-detail/level-detail.js`、`.wxml`（完成页跳转入口）
- Modify: `miniprogram/pages/achievements/achievements.js`（badgeMap 6 新 + 4 旧归档）
- Test: `tests/pages/birding-school/`（现有 4 用例更新）+ `tests/pages/achievements/`（badgeMap 断言更新）

**Interfaces:**
- Consumes: Task 1 v2 数据层全部导出；`level.anchorSpot`（prep 关无此字段）；roster 鸟名（完成页「去图鉴」取本章 roster 首鸟）。
- Produces: 完成页跳转——`wx.navigateTo({ url: '/pages/bird-encyclopedia/bird-encyclopedia?species=' + encodeURIComponent(bird) })` 与 `/pages/birding-spots/birding-spots?spot=' + encodeURIComponent(level.anchorSpot)`。

- [ ] **Step 1: 写失败测试**（改造既有页面用例到新结构）：
  - school-home：6 章卡片渲染、称号文案展示（`getRankTitle(completedLevels.length)`）、旧 4 位置数组扩展为 6（`getTopicPosition`）；
  - level-detail：完成页含「去图鉴看真鸟」（`?species=`）与「去地图看观鸟点」（`?spot=`）入口；**prep 关完成后无 spot 入口**（Review Focus 5，wxml 断言 `wx:if="{{level.anchorSpot}}"`）；
  - achievements：badgeMap 含 6 新键（`prep-master` 等）与旧 4 键；未知键 fallback 不变。

- [ ] **Step 2: 跑测试确认失败**

Run: `npx jest tests/pages/birding-school tests/pages/achievements`
Expected: FAIL

- [ ] **Step 3: 实现页面**——school-home（chapters 数据 + 6 位置 + 称号）；topic-detail（文案「章」化，徽章卡文案用章 badge.name）；level-detail（完成页按钮区加两个入口，handler 拼 URL navigateTo）；achievements（badgeMap 扩 10 键，旧 4 键 desc 标注「基础课程（已归档）」）。

- [ ] **Step 4: 跑测试确认通过**

Run: `npx jest tests/pages/birding-school tests/pages/achievements`
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add miniprogram/pages/birding-school miniprogram/pages/achievements tests/pages/
git commit -m "feat(school): 章节地图/完成页联动图鉴地图/徽章墙扩展"
```

---

### Task 5: 全量回归 + 真机清单

**Files:**
- Modify: 无（验证与记录）

- [ ] **Step 1: 全量测试**

Run: `npm test`
Expected: 全绿零回归（wxml/wxss-structure/wxss-tokens-guard 必过；achievements 布局守卫随徽章口径变化同步更新）。

- [ ] **Step 2: 主包体积确认**

Run: `du -sh miniprogram/utils/school-data.js`
Expected: 相比旧版（约 30KB）增量 <20KB（spec 约束）。

- [ ] **Step 3: 真机验收清单**（留待用户执行，项目完成标准）

进学堂 → 章节地图与称号 → 行前准备答题 → 生境章看图题 → 完成页「去图鉴/去地图」跳转 → 完成章看徽章 → 成就页徽章墙（旧 4 + 新徽章）→ 老进度迁移结果目检（迁移过的设备上完成关数/称号符合映射预期）。

---

## Self-Review 记录

- **Spec 覆盖**：spec 目标 1↔Task 1/2/3；2↔Task 3 步骤 5；3↔Task 1 BIRD_IMAGE_MAP；4↔Task 1 迁移；5↔Task 1 链；6↔Task 4；7↔Task 1 称号；8↔Task 4。验收 1-6 全有任务。无缺口。
- **Step scan**：roster/迁移映射/锚定点均为决定表；选题规则给规则不给转录；无 TBD。
- **类型一致性**：`anchorSpot`/`badge`/`source`/`bird` 字段名跨任务一致；导出名保持旧名（TOPICS 等）已在 Task 1 Interfaces 注明；question id 规则（prep 保留旧 id / hab 新 id）与积分键约束一致。
- **Review Focus**：5 条各钉到 Task 1/3/4 测试步骤。
- **Proportion**：计划 ≈ spec 的 2 倍，决定表承载内容决策，无实现体转录。
