# 观鸟学堂题池化 + 锚定点轮换 实施计划

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 学堂每关 12 题题池、每次进入随机抽 3 题（含近期去重），生境章锚定点按点池轮换（观鸟点事实题随锚定点取变体），题目总量扩至 156 + 点位变体，分 3 批核验交付。

**Architecture:** 数据层每关 questions 即题池；抽样/计分收进 school-data 纯函数（页面传当次抽中题计分，填空判分与组件口径统一为 alternatives-aware）；生境章元数据增 `spotPool`，锚定点经 `progress.lastSpot` 轮换并持久化；观鸟点事实题按「章 × 点」存独立变体区，抽样时只允许当前锚定点的变体入场。

**Tech Stack:** 微信小程序原生、Jest 29。无新依赖。

**Spec:** `docs/superpowers/specs/2026-12-26-school-question-pool-design.md`

## Global Constraints

- 池 12/关（素材不足的关最低 9，测试守护下限；不为凑量降低事实标准）；抽样 3/次。
- 素材三源 + birdData（保护级别）；专名/居留型/结论逐字对齐；看图题图 = `BIRD_IMAGE_MAP[bird]`。
- 填空判分与 quiz-fill 组件统一：`alternatives.includes(input) || input === correctAnswer` 计对；收紧 hab-wetland-2-q3（去 '10'）与 hab-reservoir-2-q3（去 '雀/鹊/鸥'）的 alternatives（正确答案不变，核验记录补记）。
- 计分纯函数化：`calculateScore(questions, answers)`（第一参为当次抽中题数组）；旧签名废弃。
- 抽样近期去重：每关记最近抽中 3 题 id（storage `school-recent-questions`），池不足时全量回退。
- 轮换：progress 增 `lastSpot: { [chapterId]: 点名 }`；每次进章选一个**不同于上次**的池内点；`lastSpot` 缺省=首次随机；单点池的章（山地林区）固定仙湖植物园（已知限制，其余山地点与研学鸟种无库内交集）。
- prep 关无锚定点：抽样纯池内 3 题，完成页无 spot 入口。
- 跨关无重复题干；复用题保留旧 question id（积分连续）；新题 id 前缀沿用所在关 id。
- 页面测试/结构守卫全绿；时区惯例沿用。

## Review Focus

1. **抽样与计分不一致**（页面展示的 3 题 ≠ 计分题）→ 期望：页面把抽中题传入纯函数计分 → Task 1 步骤 1 端到端用例。
2. **近期去重误伤小池**（池 ≤3 时排除后无可抽）→ 期望：全量回退不抛错 → Task 1 步骤 1 用例。
3. **轮换对单点池死循环**（山地林区仅仙湖，选"不同于上次"无解）→ 期望：单点池直接返回该点 → Task 2 步骤 1 用例。
4. **换锚后旧 spot 变体仍入场**（题目事实与当前研学地点不符）→ 期望：抽样只允许当前锚定点的变体 → Task 2 步骤 3 用例（A 锚存 lastSpot，重进解析 B 锚，变体断言）。
5. **填空口径分裂回归**（组件判绿计分判错）→ 期望：计分函数 alternatives-aware 有直接用例，两道收紧题的旧宽松值计错 → Task 1 步骤 1 用例。

---

### Task 1: 抽样 + 计分纯函数化 + 近期去重

**Files:**
- Modify: `miniprogram/utils/school-data.js`
- Modify: `miniprogram/pages/birding-school/level-detail/level-detail.js`
- Test: `tests/utils/school-data.test.js`、`tests/pages/birding-school/school-pages.test.js`

**Interfaces:**
- Consumes: 既有 LEVELS/completeLevel。
- Produces:
  - `sampleLevelQuestions(levelId, count = 3, rng = Math.random) => Question[]`：Fisher-Yates + 近期去重（storage `school-recent-questions` 记 `{ [levelId]: 最近3题id }`），池不足全量回退；返回浅拷贝；
  - `calculateScore(questions, answers) => correctCount`（纯函数；填空 `alternatives.includes(a.trim()) || a.trim() === correctAnswer` 计对）；
  - 数据层 `hab-wetland-2-q3` alternatives 去 `'10'`、`hab-reservoir-2-q3` alternatives 去 `'雀','鹊','鸥'`（正确答案不变）。

- [ ] **Step 1: 写失败测试**：
  - 抽样：`sampleLevelQuestions('prep-1')` 恒 3 题、注入 rng 确定结果、不改写池数组；
  - 近期去重：连续两次抽样（记录后）无重复题 id；池仅 2 题时全量回退不抛错（Review Focus 2）；
  - 计分纯函数：`calculateScore([q1,q2,q3], answers)` 只按传入题计分；填空传 alternatives 内的非 correctAnswer 值计**对**（口径统一）；传旧宽松值 `'10'`（hab-wetland-2-q3 收紧后不在 alternatives）计**错**（Review Focus 5）；
  - 页面端到端：loadLevel 后 `page.data.questions` 为抽中的 3 题，作答计分与展示一致。

- [ ] **Step 2: 跑测试确认失败**

Run: `npx jest tests/utils/school-data.test.js tests/pages/birding-school/school-pages.test.js`
Expected: FAIL（sampleLevelQuestions 不存在；calculateScore 旧签名）

- [ ] **Step 3: 实现**——`sampleLevelQuestions`（近期去重读写走 try/catch，损坏视为空）；`calculateScore` 改纯函数并 alternatives-aware（sort 仍按 correctOrder 深比较、choice 按 isCorrect.id）；`level-detail.loadLevel` 改用 `sampleLevelQuestions`；`completeLevel`（页面）把 `this.data.questions` 传入新计分；两道填空 alternatives 收紧。

- [ ] **Step 4: 跑测试确认通过**

Run: 同 Step 2 + 全量
Expected: PASS（注意：页面既有用例中按 `level.questions` 计数的断言改按 `page.data.questions`）

- [ ] **Step 5: Commit**

```bash
git add miniprogram/utils/school-data.js miniprogram/pages/birding-school/level-detail tests/utils/school-data.test.js tests/pages/birding-school
git commit -m "feat(school): 题池抽样 + 计分纯函数化（alternatives 口径统一）+ 近期去重"
```

---

### Task 2: 锚定点轮换 + 观鸟点事实题变体区

**Files:**
- Modify: `miniprogram/utils/school-data.js`
- Modify: `miniprogram/pages/birding-school/topic-detail/topic-detail.js`、`.wxml`
- Modify: `miniprogram/pages/birding-school/level-detail/level-detail.js`（anchorSpot 改读当前锚）
- Test: `tests/utils/school-data.test.js`、`tests/pages/birding-school/school-pages.test.js`

**Interfaces:**
- Consumes: Task 1 抽样；birdingSpots（锚定点元数据展示字段）。
- Produces:
  - `CHAPTERS[].spotPool: string[]`（决定表见下）；
  - `SPOT_QUESTIONS`：`{ [chapterId]: { [spotName]: Question[] } }`——观鸟点事实题变体区（本任务先建结构放 0 题，内容 Task 3-5 回填）；
  - `resolveAnchor(chapterId) => 点名`：读 `progress.lastSpot[chapterId]`，选池内**不同于上次**的点（单点池直接返回该点，Review Focus 3），持久化后返回；
  - `currentAnchor(chapterId) => 点名`：只读（无记录返回池首）；
  - `sampleLevelQuestions` 对生境关追加：**1 道当前锚定点的变体题**（`SPOT_QUESTIONS[chapterId][当前锚]` 中随机 1 题）+ 2 题池内题 = 3 题（池或变体不足时以池题补足 3）；
  - `getLevelById/getLevelsByTopicId` 返回的生境关 `anchorSpot` = 当前锚（动态）。

**spotPool 决定表**（按 roster 交集核定，已用数据核过）：

| chapterId | spotPool |
|---|---|
| prep | （无） |
| hab-wetland | 深圳湾公园 / 华侨城国家湿地公园 / 福田红树林生态公园 / 内伶仃福田国家级自然保护区 |
| hab-mangrove | 福田红树林生态公园 / 内伶仃福田国家级自然保护区 |
| hab-reservoir | 西丽湖 / 东湖公园 / 铁岗水库 / 九围湿地公园 / 石岩湿地公园 |
| hab-forest | 仙湖植物园（单点池——其余山地点与研学鸟种无库内交集，已知限制） |
| hab-park | 洪湖公园 / 东湖公园 / 平峦山公园 / 尖岗山公园 |

- [ ] **Step 1: 写失败测试**：
  - 轮换：seed lastSpot={hab-wetland:'深圳湾公园'} → resolveAnchor('hab-wetland') ≠ '深圳湾公园' 且 ∈ 池；连续 resolve 走完 4 点一圈前不重样（序列断言）；
  - 单点池：resolveAnchor('hab-forest') 恒 '仙湖植物园'（Review Focus 3）；
  - lastSpot 持久化：resolve 后 storage `birding-school-progress` 内 lastSpot 已更新；
  - 变体入场：seed SPOT_QUESTIONS[hab-wetland]['深圳湾公园'] = [变体题]，lastSpot=深圳湾 → sampleLevelQuestions('hab-wetland-1') 含该变体；lastSpot 切到内伶仃 → 不含深圳湾变体（Review Focus 4）；
  - prep 关抽样不含任何变体题；
  - 页面：topic-detail onLoad 展示「本次研学地点：{当前锚}」；level-detail 生境关完成页 spot 入口跳当前锚。

- [ ] **Step 2: 跑测试确认失败**

Run: `npx jest tests/utils/school-data.test.js tests/pages/birding-school`
Expected: FAIL（spotPool/resolveAnchor/SPOT_QUESTIONS 不存在）

- [ ] **Step 3: 实现**——CHAPTERS 增 spotPool；`resolveAnchor/currentAnchor`；`getLevelById/getLevelsByTopicId` 生境关 anchorSpot 动态覆盖；`sampleLevelQuestions` 增变体入场；topic-detail 页头展示锚定点。

- [ ] **Step 4: 跑测试确认通过**

Run: 同 Step 2
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add miniprogram/utils/school-data.js miniprogram/pages/birding-school tests/utils/school-data.test.js tests/pages/birding-school
git commit -m "feat(school): 生境章锚定点轮换 + 观鸟点事实题变体区"
```

---

### Task 3: 内容批 1——行前三池 + 湿地 + 红树林（含点位变体）

**Files:**
- Modify: `miniprogram/utils/school-data.js`（prep×3 + hab-wetland×2 + hab-mangrove×2 的池回填至 12；SPOT_QUESTIONS 回填变体）
- Create: `docs/school-pool-verification.md`
- Test: `tests/utils/school-data.test.js`（批 1 内容断言）

**Interfaces:**
- Consumes: 旧题库剩余 27 题（`git show cf787b8:miniprogram/utils/school-data.js`）；既有 39 题作各池种子。
- Produces: 批 1 七关池 = 12/关；`SPOT_QUESTIONS` 含湿地 4 点、红树林 2 点的变体（每点：L1 最佳时间变体、L2 观察贴士变体）；批 1 核验记录节。

**起草规则**：
- prep-1（装备 12）：现 3 + 复用 eq 剩余 6（eq-1-q3/eq-2-q1/q2/q3/eq-3-q1/q3）+ 新起草 3（choice 为主，事实：望远镜/服装/图鉴 App 通识，源=旧题解析同域知识，宁缺毋滥）；
- prep-2（安全 12）：现 3 + 复用 sf 剩余 6（sf-1-q2/q3、sf-2-q3、sf-3-q1/q2/q3）+ 新起草 3；
- prep-3（文明与记录 12）：现 3 + 复用 bh/ad 剩余 9（bh-1-q3、bh-2-q1/q3、bh-3-q1/q2/q3、ad-1-q1/q3、ad-2-q1…按 9 题择优）；
- 湿地/红树林每关 12 = 现 3 + 新 9：新题从 roster 鸟的 quiz-bank **未用事实**（每鸟约剩 2-4 条）+ 看图变体（同鸟不同考察角度：别名/食性/居留/特征）+ **锚定点 4 点的 bestBirdingTime 变体**（L1）与 **observationTips 变体**（L2）取材；
- 新填空 alternatives 只收真实别名；每关题型 ≥2 种；跨关题干唯一。

- [ ] **Step 1: 写失败测试**：批 1 七关每关池 = 12（prep-3 允许 = 12 恰好全复用）、题干跨关唯一、新题 source/bird 字段齐备、SPOT_QUESTIONS 覆盖湿地 4 点红树林 2 点、变体题事实含锚定点字段关键词。

- [ ] **Step 2: 跑测试确认失败**

Run: `npx jest tests/utils/school-data.test.js`
Expected: FAIL（池 3 < 12）

- [ ] **Step 3: 起草回填**（prep 复用 + 新起草；湿地/红树林新起草；变体区回填）

- [ ] **Step 4: 跑测试确认通过**

Run: `npx jest tests/utils/school-data.test.js tests/pages/birding-school`
Expected: PASS

- [ ] **Step 5: 用户批验**——向用户交付批 1 全部新起草题（复用题给挑选清单）逐题过目 → 修正 → 判定回填 `docs/school-pool-verification.md` → 用户确认。

- [ ] **Step 6: Commit**

```bash
git add miniprogram/utils/school-data.js tests/utils/school-data.test.js docs/school-pool-verification.md
git commit -m "feat(school): 题池批 1——行前三章+湿地+红树林（池 12/关 + 点位变体）"
```

---

### Task 4: 内容批 2——水库 + 山地

**Files:**
- Modify: `miniprogram/utils/school-data.js`
- Modify: `docs/school-pool-verification.md`
- Test: `tests/utils/school-data.test.js`

**Interfaces:**
- Consumes: Task 2 的 SPOT_QUESTIONS 结构（水库 5 点、山地 1 点变体）。
- Produces: 水库两关、山地两关池 = 12/关（山地关新题取材以仙湖特色种事实 + 山地林区生境级表述为主，仙湖 observationTips/bestBirdingTime 变体已备）。

- [ ] **Step 1: 写失败测试**（批 2 四关池 12、变体覆盖 5+1 点、跨关题干唯一）
- [ ] **Step 2: 跑测试确认失败**

Run: `npx jest tests/utils/school-data.test.js`
Expected: FAIL

- [ ] **Step 3: 起草回填**（水库 roster 夜鹭/白胸翡翠/小䴙䴘 + 扩展种（白鹭/普通鸬鹚等西丽湖 special_species 内明星鸟）；山地 roster 四鸟 + 扩展种）

- [ ] **Step 4: 跑测试确认通过**

Run: `npx jest tests/utils/school-data.test.js`
Expected: PASS

- [ ] **Step 5: 用户批验**（同 Task 3 流程）→ 判定回填

- [ ] **Step 6: Commit**

```bash
git add miniprogram/utils/school-data.js tests/utils/school-data.test.js docs/school-pool-verification.md
git commit -m "feat(school): 题池批 2——水库+山地（池 12/关 + 点位变体）"
```

---

### Task 5: 内容批 3——城市公园

**Files:**
- Modify: `miniprogram/utils/school-data.js`
- Modify: `docs/school-pool-verification.md`
- Test: `tests/utils/school-data.test.js`

**Interfaces / 规则**：同 Task 4（roster 普通翠鸟/暗绿绣眼鸟/红耳鹎 + 池内四点 special_species 扩展种；洪湖/东湖/平峦山/尖岗山 tip 变体）。

- [ ] **Step 1: 写失败测试**
- [ ] **Step 2: 跑测试确认失败**

Run: `npx jest tests/utils/school-data.test.js`
Expected: FAIL

- [ ] **Step 3: 起草回填**
- [ ] **Step 4: 跑测试确认通过**

Run: `npx jest tests/utils/school-data.test.js`
Expected: PASS

- [ ] **Step 5: 用户批验** → 判定回填
- [ ] **Step 6: Commit**

```bash
git add miniprogram/utils/school-data.js tests/utils/school-data.test.js docs/school-pool-verification.md
git commit -m "feat(school): 题池批 3——城市公园（池 12/关 + 点位变体）"
```

---

### Task 6: 全量回归 + 真机清单

**Files:**
- Modify: 无

- [ ] **Step 1: 全量测试**

Run: `npm test`
Expected: 全绿零回归。

- [ ] **Step 2: 真机验收清单增补**

同关两次进入题目不同；生境章连续两次进入锚定点不同且点事实题一致；填空用别名作答判对计分；近期去重体感。

---

## Self-Review 记录

- **Spec 覆盖**：spec 目标 1-4 ↔ Task 1-5；轮换增补 ↔ Task 2 + 各内容任务变体；验收 1-6 全有任务。无缺口。
- **Step scan**：决定表（spotPool/roster/复用清单规则）承载内容决策；抽样/计分签名钉死；无 TBD。
- **类型一致性**：`sampleLevelQuestions` / `calculateScore(questions, answers)` / `spotPool` / `SPOT_QUESTIONS` / `resolveAnchor` / `currentAnchor` 跨任务一致。
- **Review Focus**：5 条各钉到 Task 1/2 测试步骤。
- **Proportion**：决定表 + 规则为主，无实现体转录。
