# 阶段 4：测试补齐、文档同步与全量真机验收 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 补齐各阶段终审缓期的测试断言，同步全部文档至收口后的现状，修复海报称号名白字缺陷，最后交付全量真机验收清单（合并第 1/2 轮）。

**Architecture:** 纯测试与文档任务，无产品逻辑变更（Task 2 的两处除外，均为一行级）；验收以 `npm test` 全绿 + 设计 §6.2 七项清单为完成定义。

**Tech Stack:** Jest 29.7、Markdown。

**Spec:** `docs/superpowers/specs/2026-12-08-project-optimization-design.md` §4.4.2、§6.2（全量清单）。阶段 1–3 已合并 master（至 185d29a）。

## Global Constraints

- 分支 `optimize/phase-4-tests-docs`；每次提交只 `git add` 本任务列出的文件；不 push。
- 不改任何产品逻辑（Task 2 两处一行级修复除外）；不动 Storage key；不引入依赖。
- 日期测试时区固定写法同前：`const ORIGINAL_TZ = process.env.TZ; process.env.TZ = 'Asia/Shanghai';` + `afterAll` 恢复。
- `USAGE_GUIDE.md` 为用户本地未跟踪文档：**不提交、不动内容**（作者决定项）；如需更新由作者自行处理。
- 文档中的命令示例必须与仓库现状一致（根目录导入、`npm test`、云环境 ID 在 `miniprogram/utils/config.js`）。

## Review Focus

1. 补齐的 navigation 订阅断言必须走生产路径（`onLoad` 真实订阅 → `onChange` 触发 → 页面刷新 → `onUnload` 退订后不再触发），不得只 mock 计数（Task 1）。
2. 海报称号名修复必须保留绿条内其余白色文字不受影响（只改称号名绘制前的 fillStyle，Task 2）。
3. 文档中的云环境 ID 配置位置必须指向 `miniprogram/utils/config.js`（Task 3）。

---

### Task 1: 测试断言补齐（TZ 恢复 + navigation 订阅路径）

**Files:**
- Modify: `tests/pages/activities/check-in.test.js`、`tests/pages/activities/identification-game.test.js`、`tests/pages/activities/knowledge-quiz.test.js`、`tests/pages/achievements/achievements.test.js`（各补 TZ `afterAll` 恢复片段—— achievements 已有，核对即可）
- Modify: `tests/pages/navigation/navigation.test.js`（订阅路径断言）

**Interfaces:**
- Produces: 无产品行为变化；navigation 测试新增一条用例。

- [ ] **Step 1: 四个页面测试文件补 TZ 恢复**

check-in / identification-game / knowledge-quiz / achievements 四文件顶部均已声明 `ORIGINAL_TZ`。为前三者追加统一的 `afterAll(() => { if (ORIGINAL_TZ === undefined) delete process.env.TZ; else process.env.TZ = ORIGINAL_TZ; });`（achievements 已有，核对即可）。各文件现有用例与断言一字不动。

- [ ] **Step 2: navigation 测试补订阅路径用例（先写后改产品，本条测试应直接通过——它钉住既有正确行为）**

```js
it('onLoad 订阅 onChange 实时刷新积分，onUnload 退订后不再刷新', () => {
  page.onLoad();
  ps.addPoints('live', 5);
  expect(page.data.currentPoints).toBe(5);      // onChange → refreshStatusBar，无需 onShow
  page.onUnload();
  ps.addPoints('live2', 5);
  expect(page.data.currentPoints).toBe(5);      // 退订后不再刷新
});
```

注意：该用例要求 `beforeEach` 的顺序已是阶段 3 修复后的形态（installWxMock → capturePage/createPageInstance → loadModule(ps) → ps.reset()），`page.onLoad()` 订阅的是 `ps` 同一实例。运行 `npx jest tests/pages/navigation/navigation.test.js`——若失败，修的是产品订阅逻辑而非删断言。

- [ ] **Step 3: 运行与提交**

Run: `npm test`
Expected: PASS，24 suites / 117 tests 全绿（+1 navigation 用例）

```bash
git add tests/pages
git commit -m "test: 补齐时区恢复片段与 navigation 订阅路径断言"
```

---

### Task 2: 海报称号名白字修复 + image-utils 注释订正

**Files:**
- Modify: `miniprogram/pages/achievements/achievements.js`
- Modify: `miniprogram/utils/image-utils.js`

**Interfaces:**
- Produces: 海报称号名以深色文字绘制在绿条下方浅色区域；其余白色文字（绿条内的标题等）不变。

- [ ] **Step 1: 修复海报称号名颜色**

`drawPoster` 中，绿条（`ctx.fillRect(0, 0, w, 170)`）绘制完成后、称号图标与称号名（y≈138/205）绘制前，把 fillStyle 从 `'#fff'` 切为深色（如 `'#2c3e50'`）——注意绿条内若还有白色文字须在其绘制完成后立即切色。这是历代海报固有缺陷：称号名白字画在 170px 绿条之下的近白背景上，不可见。为使断言可行，测试的 `canvasNode()` fake ctx 改为记录每次 `fillText` 调用时的颜色（fillText 用 `jest.fn(function (text) { this._texts.push({ style: this.fillStyle, text: String(text) }); })`，ctx 上挂 `_texts: []`），产品侧在 exec 回调里 `this.__lastPosterCtx = ctx`（一行）供测试读取。守卫断言：

```js
it('海报称号名使用深色文字（不再白字画在浅色区）', () => {
  page.onShow(); page.generatePoster();
  const texts = page.__lastPosterCtx._texts;
  const titleCall = texts.find(t => t.text === page.data.titles[0]);
  expect(titleCall).toBeDefined();
  expect(String(titleCall.style).toLowerCase()).toBe('#2c3e50');
});
```

产品实现：`drawPoster` 里称号名 `fillText(this.data.titles[0], ...)` 的前一行设 `ctx.fillStyle = '#2c3e50'`；绿条内的白色文字保持不变（注意绘制顺序——绿条内文字画完后立即切色）。

- [ ] **Step 2: image-utils 头注释订正**

`miniprogram/utils/image-utils.js:8` 附近注释「外链：http:// 或 https:// 开头」改为「外链：http(s):// 开头（大小写不敏感）」。

- [ ] **Step 3: 运行与提交**

Run: `npx jest tests/pages/achievements/achievements.test.js && npm test`
Expected: PASS，24 suites / 118 tests 全绿（+1）

```bash
git add miniprogram/pages/achievements/achievements.js miniprogram/utils/image-utils.js tests/pages/achievements/achievements.test.js
git commit -m "fix(miniprogram): 海报称号名改深色文字并订正 image-utils 注释"
```

---

### Task 3: 文档同步

**Files:**
- Modify: `README.md`、`CLOUD_DEPLOY_GUIDE.md`、`init.sh`
- Create: `docs/decisions/local-first-and-assets.md`

**Interfaces:**
- Produces: 文档与仓库现状一致。

- [ ] **Step 1: README.md 同步**

逐项更新（对照现状，不要照抄旧文）：项目结构树（根级已无 `pages/`/`components/`/`utils/`/`images/`/`project.private.config.json`；新增 `scripts/generate-avatars.js`、`tests/helpers|scripts|components|pages`、`miniprogram/utils/config.js|date-utils.js|image-utils.js`）；删除 devDependencies 里的 chai/sinon 表述（实际只有 jest/sharp）；「使用方法」改为从仓库根目录导入 + `npm install` + 云开关默认本地模式；「测试」段落改为 24 suites / 116+ 全绿现状表述（写「全部通过」，不写死数字避免再漂移）；功能说明观鸟点 6 个。

- [ ] **Step 2: CLOUD_DEPLOY_GUIDE.md 环境配置段订正**

「环境配置」节：环境 ID 的配置位置由 `project.config.json` 改为 `miniprogram/utils/config.js`（`cloudEnabled: true` + `cloudEnvId`），并注明默认本地模式无需云环境即可完整体验。其余部署步骤保留。

- [ ] **Step 3: init.sh 同步**

云函数检查数组更新为现清单（getBirdData / addBirdData / getRealBirdData / addRealBirdData / getBirdDataByLocation / getBirdDataBySpot / getFeaturedBirdingSpots / initBirdDatabase）；新增 miniprogramRoot 提示行；删除与现状不符的文案（音频、旧目录）。

- [ ] **Step 4: 新增 `docs/decisions/local-first-and-assets.md`**

记录两项决议（按 `docs/decisions/image-display.md` 的格式）：① 本地优先 + 云开关（`miniprogram/utils/config.js`，默认关闭；开启需 `cloudEnabled` + `cloudEnvId`）；② 头像素材规范（`miniprogram/images/avatars/<id>.png`、200×200 透明底、禁用 WebP、单张 ≤8KB、`scripts/generate-avatars.js` 确定性生成、同名覆盖升级）。

- [ ] **Step 5: 运行与提交**

Run: `npm test`
Expected: PASS，24 suites / 118 tests 全绿（文档任务不影响测试）

```bash
git add README.md CLOUD_DEPLOY_GUIDE.md init.sh docs/decisions/local-first-and-assets.md
git commit -m "docs: 同步收口后现状并新增本地优先与头像素材决议"
```

---

## 阶段 4 完成后的衔接（控制器执行）

1. **全量真机验收**（合并设计 §6.2 两轮为一次全量，清单 7 项全部验证）：先请用户在开发者工具中**从仓库根目录**打开项目（旧 miniprogram/ 入口已删除），然后征得同意后由控制器用 CLI 出预览二维码（`cli preview --project <仓库根目录>`），用户扫码逐项验证：① 启动；② 首页状态栏（头像/称号/积分、单次跳转）；③ 头像商店 13 张头像渲染与兑换装备；④ 地图 6 点定位、标记详情、大图预览；⑤ 成就海报生成保存与授权引导（**重点核对称号名文字清晰可见**——Task 2 刚修复）；⑥ 活动三件套防连点与签到积分；⑦ 学堂通关与成就页口径。
2. 验收问题回到对应任务的 fix 循环；全部通过后本设计（§1–§6）全部完成。
3. push 由作者决定（本地现领先远程 16+ 提交）。
