# 鸟类知识问答·百科挖题知识题库 实施计划

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 把只有 5 道硬编码题的知识问答，升级为覆盖 37 种明星鸟、从百度百科摘要挖出的 50–70 道知识题库（构建期生成、详细解析引原文带出处）。

**Architecture:** 构建期 Node 脚本链（拉百科摘要 → 缓存 → 模板挖题 → 候选文件 → 人工核验 → 生成静态题库），小程序端只读静态题库（零云依赖）。挖题与守卫逻辑为可单测的纯模块，题库文件由脚本确定性生成、内容源头是入库的候选 JSON。

**Tech Stack:** 微信小程序（原生 Page）、Node 脚本（内置 https，无新依赖）、Jest 29。

**Spec:** `docs/superpowers/specs/2026-12-20-quiz-baike-knowledge-bank-design.md`（已批准，随本计划执行）

## Global Constraints

- 问答页运行时零云/网络依赖：只读本地静态题库（spec 非目标/反目标）。
- 题库字段沿用现有页面契约：`question / options / correctAnswer / explanation`（另带 `id / bird / category / sourceUrl`）。
- 积分数额不变：答对 +5、完赛 +15；答对键改为**每题每日一次** `game-q:quiz:${questionId}:${formatLocalDate()}`（spec 已定决策）。
- 答题节奏：定时推进机制不变，揭示时长 2000ms → **12000ms**，解析揭示期点按可立即进下一题（沿用识别游戏交互模式）。
- 每轮 5 题；最近 **20** 个题 id 内不重复出题（storage key `quiz-recent-question-ids`）。
- 百科接口守卫（复制云函数语义，不改云函数）：`id` 非正数或缺失 → `found:false`；`desc === '汉语文字'`（字典条目）→ `found:false`；剥 HTML 标签（`<sup>` 整块移除）。请求间隔 ≥1500ms、超时 5s、失败重试 1 次。
- 摘要缓存（`scripts/quiz-bank-cache/`）只留本地，加入 `.gitignore`；候选文件 `scripts/quiz-bank-candidates.json` 与题库 `utils/quiz-bank.js` 入库（引用句级别，非全文）。
- 旧 5 道硬编码样例题整体废弃，不迁移。
- 洗牌一律 Fisher-Yates（注入 rng 便于测试），不得用 `sort(() => Math.random()-0.5)`。
- 脚本与矿机不进 `miniprogram/` 主包（主包体积敏感）；不改 `cloudfunctions/`（wx-server-sdk 已钉 4.0.3）。
- 测试时区约定沿用仓库惯例：`process.env.TZ = 'Asia/Shanghai'` + `jest.useFakeTimers()`。
- 题目 id 规则：`${bird}-${序号}`（如 `黑脸琵鹭-1`），**只增不改**——积分键引用 id，重编号会让历史 earnedKeys 指向错题。

## Review Focus

以下输入类是 spec 暗示但没有任务测试直接覆盖、最容易咬到人的，每条已钉到所属任务的测试步骤：

1. **百科命中消歧义/别词条目**（title ≠ 请求名，摘要内容是另一种鸟）→ 期望：候选文件把该种标记进 `flagged` 待人工核，不静默出题。→ Task 3 步骤 5。
2. **某鸟摘要过薄、7 个模板全部无命中** → 期望：候选报告列出缺题种名，覆盖测试红灯时错误信息直接点名（逼人工补题，不许静默少题）。→ Task 5 步骤 3。
3. **题库重新生成时 id 漂移**（顺序变化导致 `黑脸琵鹭-1` 指向另一道题）→ 期望：emitter 以 `bird-序号` 稳定生成，同候选输入两次生成 id 全等。→ Task 3 步骤 5。
4. **北京时区日期翻转边界**（0 点前后答题）→ 期望：答对键与完赛键同源 `formatLocalDate()`，取答题时刻的本地日期。→ Task 6 步骤 3。
5. **`quiz-recent-question-ids` 存储损坏**（非数组 / 抛异常）→ 期望：采样回退全池、页面不白屏。→ Task 4 步骤 3。

---

### Task 1: 百科客户端纯模块（守卫复制）

**Files:**
- Create: `scripts/lib/baike-client.js`
- Test: `tests/scripts/baike-client.test.js`

**Interfaces:**
- Consumes: 无（纯函数，无网络）。
- Produces: `buildBaikeUrl(name: string) => string`；`normalizeBaikePayload(raw: any, name: string) => {found:false} | {found:true, title, abstract, imageUrl, scientificName, sourceUrl}`。语义与 `cloudfunctions/getBirdEncyclopedia/index.js` 的 `_normalizeBaikePayload` 完全一致（守卫复制，模块头注释注明来源文件与"勿单向漂移"）。后续 Task 3 消费。

- [ ] **Step 1: 写失败测试**（fixtures 内联，不落盘）

```js
// tests/scripts/baike-client.test.js
const { buildBaikeUrl, normalizeBaikePayload } = require('../../scripts/lib/baike-client');

it('buildBaikeUrl 拼接编码后的固定串', () => {
  expect(buildBaikeUrl('黑脸琵鹭'))
    .toBe('https://baike.baidu.com/api/openapi/BaikeLemmaCardApi?scope=103&format=json&appid=379020&bk_key=' + encodeURIComponent('黑脸琵鹭') + '&bk_length=600');
});

it('命中词条：剥 HTML、提学名（m76_nameE card）、带 sourceUrl', () => {
  const raw = { id: 123, title: '<i>黑脸琵鹭</i>', abstract: '黑脸琵鹭<sup>[1]</sup>是鹈形目鹮科琵鹭属动物。',
    card: [{ key: 'm76_nameE', value: ['<i>Platalea minor</i>'] }] };
  const n = normalizeBaikePayload(raw, '黑脸琵鹭');
  expect(n).toMatchObject({ found: true, title: '黑脸琵鹭', abstract: '黑脸琵鹭是鹈形目鹮科琵鹭属动物。', scientificName: 'Platalea minor' });
  expect(n.sourceUrl).toBe('https://baike.baidu.com/item/' + encodeURIComponent('黑脸琵鹭'));
});

it('守卫：id 非正数 / 缺失 / 非对象 / desc=汉语文字 一律 found:false', () => {
  expect(normalizeBaikePayload(null, 'x')).toEqual({ found: false });
  expect(normalizeBaikePayload({ id: -1 }, 'x')).toEqual({ found: false });
  expect(normalizeBaikePayload({ id: 5, desc: '汉语文字', title: '鹗' }, '鹗')).toEqual({ found: false });
});
```

- [ ] **Step 2: 跑测试确认失败**

Run: `npx jest tests/scripts/baike-client.test.js`
Expected: FAIL（模块不存在）

- [ ] **Step 3: 实现** `scripts/lib/baike-client.js`

从 `cloudfunctions/getBirdEncyclopedia/index.js` 复制 `stripHtml` / `_normalizeBaikePayload` 逻辑与 URL 常量（`BAIKE_API_BASE`/`BAIKE_API_TAIL`/`SCIENTIFIC_NAME_CARD_KEY`），导出上面两个函数。不复制 `fetchJson`（网络归 Task 3 脚本）。

- [ ] **Step 4: 跑测试确认通过**

Run: `npx jest tests/scripts/baike-client.test.js`
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add scripts/lib/baike-client.js tests/scripts/baike-client.test.js
git commit -m "feat(quiz): 百科客户端纯模块——守卫与 URL 构造自云函数复制"
```

---

### Task 2: 挖题模板引擎

**Files:**
- Create: `scripts/lib/quiz-miner.js`
- Create: `tests/scripts/fixtures/baike-abstracts.js`
- Test: `tests/scripts/quiz-miner.test.js`

**Interfaces:**
- Consumes: 无。
- Produces: `mineQuestions({ name, abstract, sourceUrl, otherBirds, rng = Math.random }) => Candidate[]`；
  `Candidate = { bird, category, question, options: string[4], correctAnswer, explanation, sourceUrl }`；
  `TEMPLATES`（导出便于测试枚举）。Task 3 消费。

**模板决定表**（正则作用于已剥 HTML 的 abstract；每个模板命中句原文进入 explanation——格式 `「命中句」「相邻句(如有)」`，即 spec 要求的 2–4 句引用）：

| category | 命中正则 | 题干格式 | 干扰项池（correct 除外，抽 3） |
|---|---|---|---|
| 得名 | `/因(.{2,20}?)而得名/` | `${name}的得名源于什么？` | 尾羽似剪刀 / 头顶具丝状冠羽 / 鸣声如吹哨 / 翅上具白色翼镜 / 飞行呈人字形队列 |
| 别名 | `/(?:又名\|又称\|俗称\|被人?称之为)([^，。；、]{2,10})/` | `${name}还有什么别名？` | 燕尾太阳鸟 / 黑面鹭 / 水骆驼 / 雪客 / 红鹤 / 老等 |
| 食性 | `/(?:主要以\|主食)([^，。；]{2,25}?)(?:为食\|等\|。)/` 或 `/以([^，。；]{2,25}?)为食/` | `${name}主要以什么为食？` | 鱼类和甲壳类动物 / 花蜜和昆虫 / 谷物种子和嫩草 / 小型鼠类和鸟蛋 / 水生昆虫和螺类 |
| 捕食行为 | `/(?:觅食\|捕食)时[^。；]{2,22}/` | `${name}怎样捕食？`（correct=整句短语） | 空中悬停后垂直俯冲入水 / 潜水追逐猎物 / 地面奔跑啄取 / 头朝下倒立于水中滤食 |
| 繁殖-营巢 | `/营巢于([^，。；]{2,12})/` | `${name}通常在哪里营巢？` | 地面浅凹处 / 悬崖岩壁缝隙 / 芦苇丛深处 / 房屋屋檐下 / 树洞中 |
| 繁殖-窝卵数 | `/窝卵数为?([^，。；]{1,6}?枚)/` | `${name}一窝通常产几枚卵？` | 区间两端 ±1 的确定性组合（如 "3-4枚" → "2-3枚"/"4-5枚"/"5-6枚"） |
| 特征识别 | `/[喙嘴][^，。；]{0,10}(?:先端\|端部)([^，。；]{2,12})/` | `以下哪种鸟的喙先端${捕获}？` | **otherBirds 种名抽 3**（跨种选项） |
| 保护级别 | `/国家([一二三]级)保护动物/` | `${name}是国家几级保护动物？` | 固定四选：一级 / 二级 / 三级 / 无官方保护级别 |

通用规则：干扰项从池中 Fisher-Yates（注入 rng）抽 3、过滤与 correct 相等项；`options = shuffle([correct, ...distractors])`；一鸟一模板最多 1 题（首个命中）；捕获组与 correct 去除首尾空白后非空才出题。

- [ ] **Step 1: 写 fixtures** `tests/scripts/fixtures/baike-abstracts.js`——用**裁剪摘录**（每种 ≤300 字，只留模板相关句，非全文）：黑脸琵鹭（得名 + 冬候鸟句 + 栖息句）、卷羽鹈鹕（捕食 + 窝卵数 + 营巢树上）、叉尾太阳鸟（被称之为燕尾太阳鸟 + 主食花蜜）；另加 `国家一级保护动物` 一句的合成摘录用于保护级别模板。

- [ ] **Step 2: 写失败测试**——断言点：① 三种真实摘录各命中预期模板数与正确 answer（黑脸琵鹭-得名 correct='嘴与中国古典乐器中的琵琶相似'，叉尾太阳鸟-别名 correct='燕尾太阳鸟'，卷羽鹈鹕-窝卵 correct='3-4枚'）；② 干扰项确定性（stub rng 下 options 全等）；③ 无命中模板返回空数组（喂一段无模式文本）；④ options 恒 4 项、无重复、含 correct；⑤ explanation 含「」引用。

```js
const stubRng = () => 0; // Fisher-Yates 全取首元素 → 完全确定
it('黑脸琵鹭摘录命中得名模板', () => {
  const qs = mineQuestions({ name: '黑脸琵鹭', abstract: FIXTURES.黑脸琵鹭, sourceUrl: 'https://baike.baidu.com/item/x', otherBirds: ['大白鹭', '苍鹭', '夜鹭', '池鹭'], rng: stubRng });
  const etym = qs.find(q => q.category === '得名');
  expect(etym.correctAnswer).toContain('琵琶');
  expect(etym.options).toHaveLength(4);
});
```

- [ ] **Step 3: 跑测试确认失败**

Run: `npx jest tests/scripts/quiz-miner.test.js`
Expected: FAIL（模块不存在）

- [ ] **Step 4: 实现** `scripts/lib/quiz-miner.js`（模板表即上文决定表；`TEMPLATES` 为数据驱动的模板数组）

- [ ] **Step 5: 跑测试确认通过**

Run: `npx jest tests/scripts/quiz-miner.test.js`
Expected: PASS

- [ ] **Step 6: Commit**

```bash
git add scripts/lib/quiz-miner.js tests/scripts/fixtures/baike-abstracts.js tests/scripts/quiz-miner.test.js
git commit -m "feat(quiz): 挖题模板引擎——8 类知识模板 + 确定性干扰项"
```

---

### Task 3: 拉取/生成脚本

**Files:**
- Create: `scripts/build-quiz-bank.js`
- Modify: `.gitignore`（追加 `scripts/quiz-bank-cache/`）
- Test: `tests/scripts/build-quiz-bank.test.js`

**Interfaces:**
- Consumes: Task 1 `buildBaikeUrl/normalizeBaikePayload`；Task 2 `mineQuestions`；`miniprogram/utils/shenzhenBirds.js` 的 `SIBIAO_BIRDS`（纯数据模块，Node 可直接 require）。
- Produces: CLI `node scripts/build-quiz-bank.js [--refresh] [--emit-bank]`。默认模式：逐种取摘要（缓存优先，`--refresh` 强制重拉）→ 挖题 → 写 `scripts/quiz-bank-candidates.json` + 控制台报告；`--emit-bank`：读候选 → 校验 → 写 `miniprogram/utils/quiz-bank.js`（仅数据，见 Task 5 接口）。网络函数依赖注入：`fetchJsonImpl` 可被测试替换。

**候选文件结构**（入库，引用句级别）：

```json
{ "generatedAt": "ISO8601", "questions": ["<Task 2 Candidate + id>"], "flagged": [{ "bird": "…", "reason": "title-mismatch|thin-abstract|no-template-hit", "detail": "…" }] }
```

- [ ] **Step 1: 写失败测试**（`fetchJsonImpl` 注入假响应，不发网络）：

```js
it('缓存命中时不发请求（第二次运行 fetch 调用数为 0）', () => { /* 第一次跑完，重置 fetch 计数再跑，断言 0 */ });
it('desc=汉语文字 的响应记入 flagged 且不出题', () => {});
it('title 与请求名不一致记 flagged reason=title-mismatch', () => {});
it('--emit-bank：候选→题库文件，两次生成 id 全等（稳定 id）', () => {});
it('--emit-bank 拒绝非法候选（选项重复/正确答案不在选项中）且 exit 非 0', () => {});
it('请求间隔 ≥1500ms、超时 5s、失败重试 1 次', () => { /* 用 fake timers + 注入 fetch 断言调用时距与次数 */ });
```

- [ ] **Step 2: 跑测试确认失败**

Run: `npx jest tests/scripts/build-quiz-bank.test.js`
Expected: FAIL

- [ ] **Step 3: 实现脚本**——流程：`SIBIAO_BIRDS.filter(tier==='spot-verified')` → 逐种（缓存 `scripts/quiz-bank-cache/abstracts/${name}.json` 优先）→ `normalizeBaikePayload` 守卫 → 守卫失败/`title !== name` 记 flagged → `mineQuestions` → 候选赋 id（`${bird}-${该鸟内序号}`）→ 写候选文件与报告（每鸟题数、flagged 清单、**缺题种名列表**）。`--emit-bank` 模式：结构校验（4 选项、无重复、correct ∈ options、id 唯一、explanation 含「」且 ≥30 字、sourceUrl https 开头）→ 生成 `miniprogram/utils/quiz-bank.js`：

```js
// 由 scripts/build-quiz-bank.js --emit-bank 生成；人工修正请改 scripts/quiz-bank-candidates.json 后重新生成。
// 题目 id 被积分键引用（game-q:quiz:<id>:<date>），只增不改。
module.exports = { QUIZ_QUESTIONS: [ /* … */ ] };
```

- [ ] **Step 4: 跑测试确认通过**

Run: `npx jest tests/scripts/build-quiz-bank.test.js`
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add scripts/build-quiz-bank.js tests/scripts/build-quiz-bank.test.js .gitignore
git commit -m "feat(quiz): 百科挖题构建脚本——缓存/守卫/flagged/确定性 emit-bank"
```

---

### Task 4: 出题采样器

**Files:**
- Create: `miniprogram/utils/quiz-sampler.js`
- Test: `tests/utils/quiz-sampler.test.js`

**Interfaces:**
- Consumes: 无（纯函数；题库对象形状 = Task 5 的 `Question`）。
- Produces: `drawRoundQuestions(questions: Question[], recentIds: string[] = [], count = 5, rng = Math.random) => Question[]`——Fisher-Yates 注入 rng；排除 `recentIds`；剩余不足 count 时回退全池；返回浅拷贝、不改入参。Task 6 页面消费。

- [ ] **Step 1: 写失败测试**

```js
it('排除 recentIds 后抽样', () => {});
it('剩余不足 count 回退全池（不返回 <count）', () => {});
it('recentIds 非数组/含非字符串 → 视为空，不抛错（Review Focus 5）', () => {});
it('stub rng 下结果确定，且不改写传入数组', () => {});
it('返回数量 = min(count, 池大小)', () => {});
```

- [ ] **Step 2: 跑测试确认失败**

Run: `npx jest tests/utils/quiz-sampler.test.js`
Expected: FAIL

- [ ] **Step 3: 实现** `miniprogram/utils/quiz-sampler.js`

- [ ] **Step 4: 跑测试确认通过**

Run: `npx jest tests/utils/quiz-sampler.test.js`
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add miniprogram/utils/quiz-sampler.js tests/utils/quiz-sampler.test.js
git commit -m "feat(quiz): 出题采样器——Fisher-Yates + 近期去重 + 全池兜底"
```

---

### Task 5: 内容生产（跑脚本 → 逐题核验 → 题库落库）

**Files:**
- Create: `scripts/quiz-bank-candidates.json`（入库）
- Create: `miniprogram/utils/quiz-bank.js`（生成物，入库）
- Create: `docs/quiz-bank-verification.md`（对照记录，入库）
- Test: `tests/utils/quiz-bank.test.js`

**Interfaces:**
- Consumes: Task 3 CLI；Task 4 采样器（测试内用）。
- Produces: `utils/quiz-bank.js` 导出 `QUIZ_QUESTIONS: Question[]`，`Question = { id, bird, category, question, options[4], correctAnswer, explanation, sourceUrl }`。Task 6 页面消费。

- [ ] **Step 1: 跑拉取**

Run: `node scripts/build-quiz-bank.js`
Expected: 控制台报告 37 种逐种题数 + flagged 清单；`scripts/quiz-bank-candidates.json` 生成（此时不入 git）。

- [ ] **Step 2: 逐题核验（对照缓存摘要，全部 50–70 题，非抽查）**

对每条候选：读 `scripts/quiz-bank-cache/abstracts/${bird}.json` 的 abstract → 核对①correctAnswer 是否原文支持②干扰项是否明显错误不歧义③explanation 引用句是否原文原句④题干是否知识题而非属性背书。不合格的直接在候选 JSON 里修（改选项/改引用/改题干）或删除；某鸟全军覆没时依据该鸟摘要中可靠知识点手工补题（补题 explanation 同样引用原文，id 顺延）。核验中每题在对照记录落一行。

- [ ] **Step 3: 写覆盖/结构测试**（先写，红灯驱动补齐）

```js
// tests/utils/quiz-bank.test.js
const { SIBIAO_BIRDS } = require('../../miniprogram/utils/shenzhenBirds');
const { QUIZ_QUESTIONS } = require('../../miniprogram/utils/quiz-bank');
const spotVerified = SIBIAO_BIRDS.filter(b => b.tier === 'spot-verified').map(b => b.name);

it('37 种 spot-verified 种种有题（红灯信息点名缺题种，Review Focus 2）', () => {
  const covered = new Set(QUIZ_QUESTIONS.map(q => q.bird));
  const missing = spotVerified.filter(name => !covered.has(name));
  if (missing.length) throw new Error('缺题鸟种: ' + missing.join('、'));
});
it('每题结构：4 选项无重复、correct ∈ options、explanation 含「」且 ≥30 字、sourceUrl https', () => {});
it('题干无重复、id 唯一且匹配 /^\\S+-\\d+$/、总数 ≥50', () => {});
it('无属性背书题干：不含「属于哪种居留型」「属于哪个科」', () => {});
```

Run: `npx jest tests/utils/quiz-bank.test.js` —— 先看缺题名单 → 回 Step 2 补 → 直至 PASS。

- [ ] **Step 4: 生成题库**

Run: `node scripts/build-quiz-bank.js --emit-bank && npx jest tests/utils/quiz-bank.test.js`
Expected: PASS

- [ ] **Step 5: 写对照记录** `docs/quiz-bank-verification.md`——表：`题id | 判定(通过/修正/补题) | 原文摘录句 | 备注`；文末记录 flagged 处置（如某鸟 flagged reason=thin-abstract 且已人工补题）。

- [ ] **Step 6: Commit**

```bash
git add scripts/quiz-bank-candidates.json miniprogram/utils/quiz-bank.js docs/quiz-bank-verification.md tests/utils/quiz-bank.test.js
git commit -m "feat(quiz): 37 种明星鸟知识题库落库（逐题对照原文核验）"
```

---

### Task 6: 问答页改造

**Files:**
- Modify: `miniprogram/pages/activities/knowledge-quiz.js`
- Modify: `miniprogram/pages/activities/knowledge-quiz.wxml`
- Modify: `miniprogram/pages/activities/knowledge-quiz.wxml` 的进度绑定**不动**（现有测试断言 `{{quizCompleted ? questions.length : currentQuestion + 1}} / {{questions.length}}` 原样保留）
- Modify: `miniprogram/pages/activities/knowledge-quiz.wxss`（新增样式，沿用现有 token，不写裸色值——wxss-tokens-guard 会拦）
- Modify: `tests/pages/activities/knowledge-quiz.test.js`
- Test: 同上（改造既有用例 + 新增）

**Interfaces:**
- Consumes: Task 4 `drawRoundQuestions(questions, recentIds, count, rng)`；Task 5 `QUIZ_QUESTIONS`；现有 `points-system.addPoints`、`formatLocalDate`。
- Produces: 页面行为——进页出 5 题（近期 20 题去重）；答对 `addPoints(\`game-q:quiz:${q.id}:${formatLocalDate()}\`, 5)`；揭示期 `REVEAL_MS = 12000` 定时推进 + `skipReveal` 点按立即推进（同一守卫：`_answering`/`showResult`）；解析区显示 `currentQuestionData.explanation` 与出处行（`bindtap="copySource"` → `wx.setClipboardData`）；`quiz-recent-question-ids` 在出题时写入（try/catch + Array.isArray 守卫，截断至 20）。

- [ ] **Step 1: 改造既有测试到目标行为（红灯）**——现有 4 个用例逐一对齐：

```js
// 2000ms → 12000ms（揭示期连点守卫断言不变，只换时长）
it('12000ms 揭示期内连点只计一次分、只推进一题', () => {
  answerRight(); answerRight();
  expect(page.data.score).toBe(1);
  jest.advanceTimersByTime(12000);
  expect(page.data.currentQuestion).toBe(1);
});
// 答对键：每题每日一次（Review Focus 4；BEIJING_0030 → 2026-12-09）
it('答对积分键为 game-q:quiz:<id>:<本地日期>，同题同日只发一次', () => {
  answerRight();
  expect(Object.keys(wx.__storage.get('points-system').earnedKeys)).toContain(
    'game-q:quiz:' + page.data.currentQuestionData.id + ':2026-12-09');
});
// 新增：skipReveal 在 showResult 时立即推进；出题后 recent-ids 持久化且长度 ≤20
it('skipReveal 点按立即进入下一题', () => {});
it('出题后写入 quiz-recent-question-ids（≤20）', () => {});
```

进度文案与完赛键用例保持原断言（只把 `advanceTimersByTime(2000)` 改 12000）。

- [ ] **Step 2: 跑测试确认失败**

Run: `npx jest tests/pages/activities/knowledge-quiz.test.js`
Expected: FAIL（页面还是旧行为/旧题库）

- [ ] **Step 3: 实现 JS 改造**——`initQuiz` 用 `drawRoundQuestions(QUIZ_QUESTIONS, this.readRecentIds(), 5)` 出题并写 recent-ids；删除 `generateQuestions` 硬编码题；`selectAnswer` 答对分支换积分键；`_nextTimer = setTimeout(…, REVEAL_MS)`；新增 `skipReveal`（守卫同 selectAnswer，先 `clearNextTimer` 再 `nextQuestion`）；新增 `copySource`（`wx.setClipboardData`，`data` 取 dataset.source）。若 `tests/helpers/wx-mock.js` 无 `setClipboardData` 捕获，按其既有模式补桩并在 `wx-mock.test.js` 加断言。

- [ ] **Step 4: WXML/WXSS**——解析区：explanation 多行文本 + 出处行 `出处：百度百科 · 点按复制` + `下一题` 按钮（`wx:if="{{showResult && !quizCompleted}}" bindtap="skipReveal"`）；样式用现有 token 类（键帽按钮风格沿用 app.wxss 既有 class 优先）；反馈区不加固定高度截断。

- [ ] **Step 5: 跑测试确认通过**

Run: `npx jest tests/pages/activities/knowledge-quiz.test.js tests/helpers/wx-mock.test.js`
Expected: PASS

- [ ] **Step 6: Commit**

```bash
git add miniprogram/pages/activities/knowledge-quiz.js miniprogram/pages/activities/knowledge-quiz.wxml miniprogram/pages/activities/knowledge-quiz.wxss tests/pages/activities/knowledge-quiz.test.js tests/helpers/wx-mock.js tests/helpers/wx-mock.test.js
git commit -m "feat(quiz): 问答页接入百科知识题库——揭示期 12s 可跳过 + 每题每日积分键"
```

---

### Task 7: 全量回归与真机验收

**Files:**
- Modify: 无（只验证；如回归暴露问题，修复归属其所属任务文件）

- [ ] **Step 1: 全量测试**

Run: `npm test`
Expected: 全绿（现有 30+ 套件 + 新增 5 个测试文件），无回归。`wxml.test.js` / `wxss-structure.test.js` / `wxss-tokens-guard.test.js` 必须通过。

- [ ] **Step 2: 主包体积确认**

Run: `du -sh miniprogram/utils/quiz-bank.js`（预期 ≤40KB；远小于历史 872KB 主包预算）
Expected: 题库文件不显著膨胀主包。

- [ ] **Step 3: 交用户真机验收**（项目完成标准：改动涉及渲染面，开发者工具通过 ≠ 完成）

请用户在微信开发者工具出预览码真机验证：进问答 → 答题 → 读解析 → 复制出处 → 下一题 → 完赛积分到账。

---

## Self-Review 记录

- **Spec 覆盖**：spec 五条验收标准 ↔ Task 5 步骤 3/4（覆盖、结构）、Task 6（交互、积分键）、Task 7 步骤 1（回归）；"题库可刷新" ↔ Task 3 CLI 重跑 + `--refresh`；解析出处 ↔ Task 6 步骤 4。无缺口。
- **类型一致性**：`Candidate`（Task 2 产出、Task 3 消费）与 `Question`（Task 5 产出、Task 6 消费）字段一致（前者无 id，赋 id 后即后者）；`drawRoundQuestions` 签名在 Task 4 定义、Task 6 调用一致；earnedKeys 断言键格式两处（Task 6 步骤 1、Global Constraints）一致。
- **步幅**：每步一个动作；模板决定表与候选文件结构是"决定"，模板实现体留给实现者。
- **Review Focus**：5 条各钉到 Task 3/4/5/6 的测试步骤，已标注。
- **比例**：计划 ≈ spec 的 1.5 倍长度，代码块均为签名/断言/决定表，无实现体转录。
