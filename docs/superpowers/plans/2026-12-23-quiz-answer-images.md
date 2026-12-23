# 问答答案揭示期配图 实施计划

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 答案揭示期同步展示该鸟图片（百科 CDN，w_480 缩放），无图/加载失败优雅降级。

**Architecture:** 构建期把缩放后的百科配图 URL 烤入题库 schema（新增 `imageUrl` 字段）；运行时揭示期 `<image>` 直载 CDN——出题链路零云函数/零网络不变，图片属可降级装饰。新增独立烤图脚本（只改候选的 imageUrl 字段，不动已核验题目内容），兼作以后刷新流程的固定一步。

**Tech Stack:** 微信小程序原生 `<image>`、Node 脚本（无新依赖）、Jest 29。

**Spec:** `docs/superpowers/specs/2026-12-20-quiz-baike-knowledge-bank-design.md` 的「增补设计：答案揭示期配图（2026-12-23 已批准）」节。

## Global Constraints

- 出题链路零云函数/零网络依赖不变；图片是可降级 CDN 装饰（spec 增补节，用户确认的反目标解读）。
- `imageUrl` 字段：每题必有，值为 `https://` 开头或空串（空串=无图，运行时隐藏图片区）。
- 缩放参数：统一 BOS `x-bce-process=image/resize,w_480`，语义自 `cloudfunctions/getBirdEncyclopedia/index.js` 的 `withImageResize` **逐字复制**（原样 / 已含 resize / 链尾并入 / ?或& 追加四分支）。
- 烤图只写候选的 `imageUrl` 字段，**不得触碰已核验题目内容**；emit 时既有题内容变化会触发漂移守卫，烤图属合法变更，用 `--allow-drift` 放行。
- 不本地打包图片；不为无图种做占位图；不运行时调云函数。
- 摘要缓存 `scripts/quiz-bank-cache/` 已随旧工作区删除（gitignored 本地产物）——烤图脚本须缓存优先、缺失自拉（复用 build-quiz-bank 的注入式拉取与守卫）。
- 测试时区/jest 惯例沿用仓库现有写法；脚本测试全部注入 fetch/sleep，不发真网络。

## Review Focus

1. **百科返回非 https 或异常 imageUrl**（http://、相对路径、非字符串）→ 期望：烤图脚本归为空串，绝不进题库 → Task 2 步骤 1 校验器测试。
2. **无图种**（payload.imageUrl 为空）→ 期望：空串入库、揭示期不渲染图片区、题目解析不受影响 → Task 3 步骤 3 注入无图 fixture 测试 + Task 4 wxml `wx:if` 断言。
3. **CDN 图挂**（URL 合法但加载失败）→ 期望：`binderror` 隐藏图片区，不留白图占位 → Task 4 步骤 1 行为测试。
4. **birdImageFailed 跨题残留**（上一题图挂了，下一题有图也不显示）→ 期望：loadQuestion 每题重置 → Task 4 步骤 1 行为测试。
5. **烤图后 emit 触发漂移守卫**（73 题全部内容变化）→ ~~期望：守卫拒绝，`--allow-drift` 显式放行~~ **【2026-12-23 终审更正：本条前提不成立】守卫只比对 8 个内容字段（stripVolatile 排除 imageUrl），纯换图不触发拒绝、无需 --allow-drift——这是正确语义（守卫章程=积分键内容稳定），已加回归钉测试；本计划原文叙事失实，勿据其理解守卫行为。**

---

### Task 1: schema 管道增 imageUrl（withImageResize + 矿机 + 校验器）

**Files:**
- Modify: `scripts/lib/baike-client.js`（增 `withImageResize`）
- Modify: `scripts/lib/quiz-miner.js`（`mineQuestions` 增 `imageUrl` 参数并透传候选）
- Modify: `scripts/build-quiz-bank.js`（`runFetch` 传缩放 URL；`validateQuestions` 增 imageUrl 规则）
- Test: `tests/scripts/baike-client.test.js`、`tests/scripts/quiz-miner.test.js`、`tests/scripts/build-quiz-bank.test.js`

**Interfaces:**
- Consumes: 既有 `mineQuestions({ name, abstract, sourceUrl, otherBirds, rng })`、`validateQuestions(questions)`、`runFetch(opts)`。
- Produces: `withImageResize(imageUrl: string) => string`（baike-client 导出）；`Candidate/Question` 增字段 `imageUrl: string`（https 或空串）；`mineQuestions` 第四参 `imageUrl = ''`。Task 2 烤图脚本与 Task 3 页面消费。

- [ ] **Step 1: 写失败测试**——三处：
  ① baike-client：`withImageResize` 四分支（无查询参数追加 `?x-bce-process=image/resize,w_480`；已有其他查询参数用 `&` 追加；已含 resize 原样返回；`x-bce-process` 位于中间查询参数时把 resize 并入其链尾 `/` 分隔）——断言值从云函数 `withImageResize` 语义逐字对照；
  ② quiz-miner：`mineQuestions({..., imageUrl: 'https://x/1.jpg'})` 产出的每题带 `imageUrl === 'https://x/1.jpg'`；缺省时为 `''`；
  ③ build-quiz-bank：`validateQuestions` 对缺 `imageUrl` 字段、`http://` 开头、非 https 非空串的题报错；`runFetch` 注入的假 payload 带 `image: 'http://bkimg/x.jpg'` 时产出的候选 `imageUrl` 以 `https` 开头且含 `resize,w_480`（`withImageResize` 对 http 源只加参数不换协议——最终 URL 以源协议为准，校验器规则同步为「`https://` 开头**或空串**」时，若百科源 URL 为 http，`runFetch` 需把 `http://` 归一为 `https://` 再缩放；以实现时对真实返回的观察为准，倾向 bkimg 域名直接 https 化，测试锁定该行为）。

- [ ] **Step 2: 跑测试确认失败**

Run: `npx jest tests/scripts/baike-client.test.js tests/scripts/quiz-miner.test.js tests/scripts/build-quiz-bank.test.js`
Expected: FAIL（withImageResize 不存在；候选无 imageUrl 字段）

- [ ] **Step 3: 实现**——`withImageResize` 从 `cloudfunctions/getBirdEncyclopedia/index.js:39-63` 逐字复制（含注释）；`mineQuestions` 增第四解构参数并写入候选对象；`runFetch` 的 `mineQuestions({...})` 调用增 `imageUrl: withImageResize(payload.imageUrl || '')`（若源为 http 先归一 https）；`validateQuestions` 增规则：`imageUrl` 字段存在且（`''` 或 `https://` 开头），否则报错 `imageUrl 须为 https 链接或空串`。

- [ ] **Step 4: 跑测试确认通过**

Run: 同 Step 2
Expected: PASS（既有用例全数保持绿）

- [ ] **Step 5: Commit**

```bash
git add scripts/lib/baike-client.js scripts/lib/quiz-miner.js scripts/build-quiz-bank.js tests/scripts/
git commit -m "feat(quiz): 题库 schema 增 imageUrl——缩放参数复制云函数语义"
```

---

### Task 2: 烤图脚本 + 烤当前候选 + 重 emit

**Files:**
- Create: `scripts/bake-quiz-images.js`
- Modify: `scripts/quiz-bank-candidates.json`（73 题增 imageUrl 字段）
- Modify: `miniprogram/utils/quiz-bank.js`（重新 emit）
- Modify: `docs/quiz-bank-verification.md`（烤图记录）
- Test: `tests/scripts/bake-quiz-images.test.js`、`tests/utils/quiz-bank.test.js`

**Interfaces:**
- Consumes: Task 1 的 `withImageResize`；`baike-client` 的 `buildBaikeUrl/normalizeBaikePayload`；既有候选文件结构。
- Produces: CLI `node scripts/bake-quiz-images.js [--refresh]`——逐种（缓存优先，缺失自拉，限速/重试/守卫同 build-quiz-bank）取 `imageUrl`，**只写**候选中该鸟所有题的 `imageUrl` 字段（同鸟多题共享），不动其他任何字段；输出有图/无图清单。依赖注入 `fetchJsonImpl/sleepImpl` 与 build-quiz-bank 同模式。校验规则：非 https 或异常值归 `''`（Review Focus 1）。

- [ ] **Step 1: 写失败测试**（注入 fetch/sleep、临时目录，同 build-quiz-bank.test.js 模式）：① 有图种 → 该鸟所有题 `imageUrl` 为 https 且含 `resize,w_480`；② 无图种（payload 无 image 字段）→ `''`；③ 守卫 `found:false` → `''` 且记入报告；④ 候选的 question/options/explanation 等其他字段逐字节不变（deep 比对烤图前后）；⑤ 缓存命中第二次运行 fetch 调用数 0。

- [ ] **Step 2: 跑测试确认失败**

Run: `npx jest tests/scripts/bake-quiz-images.test.js`
Expected: FAIL（模块不存在）

- [ ] **Step 3: 实现脚本**——拉取/守卫/限速/缓存逻辑从 `scripts/build-quiz-bank.js` 的 `runFetch` 提取复用（如需抽公共函数，放 `scripts/lib/` 并保持两脚本行为不变；倾向最小复制，避免为 DRY 过早抽象）。

- [ ] **Step 4: 跑测试确认通过**

Run: `npx jest tests/scripts/bake-quiz-images.test.js`
Expected: PASS

- [ ] **Step 5: 真跑烤图 + 重 emit + 覆盖测试**

Run: `node scripts/bake-quiz-images.js && node scripts/build-quiz-bank.js --emit-bank --allow-drift && npx jest tests/utils/quiz-bank.test.js`
Expected: 烤图报告列出有图/无图种；emit 漂移守卫被 `--allow-drift` 放行（Review Focus 5）；覆盖测试绿。随后给 `tests/utils/quiz-bank.test.js` 的结构测试加一行断言：每题 `imageUrl` 字段存在且（`''` 或 `https://` 开头），实跑确认绿。

- [ ] **Step 6: 对照记录 + Commit**

`docs/quiz-bank-verification.md` 追加烤图记录节（有图/无图种清单、Review Focus 1 的归空规则说明）。

```bash
git add scripts/bake-quiz-images.js tests/scripts/bake-quiz-images.test.js scripts/quiz-bank-candidates.json miniprogram/utils/quiz-bank.js docs/quiz-bank-verification.md tests/utils/quiz-bank.test.js
git commit -m "feat(quiz): 烤图脚本 + 73 题 imageUrl 落库"
```

---

### Task 3: 页面揭示期图片区

**Files:**
- Modify: `miniprogram/pages/activities/knowledge-quiz.js`
- Modify: `miniprogram/pages/activities/knowledge-quiz.wxml`
- Modify: `miniprogram/pages/activities/knowledge-quiz.wxss`
- Test: `tests/pages/activities/knowledge-quiz.test.js`

**Interfaces:**
- Consumes: `currentQuestionData.imageUrl`（Task 2 产出，https 或空串）。
- Produces: 页面 data 增 `birdImageFailed: boolean`；`onBirdImageError()` 置 true；`loadQuestion()` 每题重置 false；wxml 图片区 `wx:if="{{currentQuestionData.imageUrl && !birdImageFailed}}"` + `binderror="onBirdImageError"`。

- [ ] **Step 1: 写失败测试**——①行为：`page.setData({ currentQuestionData: {imageUrl: 'https://x/1.jpg'} }); page.onBirdImageError();` → `page.data.birdImageFailed === true`；再触发一次 `loadQuestion`（或直接断言 `loadQuestion` 内重置逻辑：换题后 `birdImageFailed === false`，Review Focus 4）；②wxml：包含 `currentQuestionData.imageUrl && !birdImageFailed`、`binderror="onBirdImageError"`、`class="bird-image"`。

- [ ] **Step 2: 跑测试确认失败**

Run: `npx jest tests/pages/activities/knowledge-quiz.test.js`
Expected: FAIL

- [ ] **Step 3: 实现**——JS 三处（data 字段、loadQuestion 重置、onBirdImageError）；wxml 在 `feedback` 块内 `explanation-text` 之前插入：

```xml
<image
  wx:if="{{currentQuestionData.imageUrl && !birdImageFailed}}"
  src="{{currentQuestionData.imageUrl}}"
  mode="aspectFill"
  class="bird-image"
  binderror="onBirdImageError"
/>
```

wxss（仅 token）：`.bird-image { width: 100%; height: 180px; border-radius: var(--radius-small); margin-top: 8px; }`

- [ ] **Step 4: 跑测试确认通过**

Run: `npx jest tests/pages/activities/knowledge-quiz.test.js`
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add miniprogram/pages/activities/knowledge-quiz.js miniprogram/pages/activities/knowledge-quiz.wxml miniprogram/pages/activities/knowledge-quiz.wxss tests/pages/activities/knowledge-quiz.test.js
git commit -m "feat(quiz): 答案揭示期配鸟图——无图/加载失败优雅降级"
```

---

### Task 4: 全量回归与真机验收项

**Files:**
- Modify: 无（只验证与记录）

- [ ] **Step 1: 全量测试**

Run: `npm test`
Expected: 全绿，零回归（wxml/wxss-structure/wxss-tokens-guard 必过）。

- [ ] **Step 2: 主包体积确认**

Run: `du -sh miniprogram/utils/quiz-bank.js`
Expected: 增量 ≤3KB（73 个 URL 字段）。

- [ ] **Step 3: 真机验收清单增补**

真机验收项在原清单（答题→读解析→复制出处→下一题→完赛积分）上追加：**答案揭示期看到该鸟图片；无图种不显示图片区；解析与出题不受图片加载影响**。留待用户执行（项目完成标准）。

---

## Self-Review 记录

- **Spec 覆盖**：增补节验收三条 ↔ Task 2（schema/烤图）、Task 3（显示与降级）、Task 4（全量+真机清单）；反目标解读（出题零依赖）由既有守卫测试与 Task 2「只写 imageUrl」测试共同钉住。无缺口。
- **Step scan**：每步一个动作；withImageResize 四分支、烤图不变式、页面三处行为均有明确断言；无 TBD。
- **类型一致性**：`imageUrl` 字段名在 miner 候选、校验器、烤图脚本、页面 wxml 四处一致；`withImageResize` 导出名与云函数一致。
- **Review Focus**：5 条各钉到 Task 2/3/4 测试步骤，已标注。
- **Proportion**：计划 ≈ spec 增补节的 2 倍，无实现体转录。
