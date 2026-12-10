# 阶段 3：云端对齐、根配置收口与死代码清理 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 云函数与本地观鸟点数据对齐并清掉失效外链；根级 `project.config.json` 成为唯一配置并移除嵌套 `miniprogram/.git`；清空主包与测试目录的全部死代码；顺手落地阶段 1/2 终审缓期的死代码小修。

**Architecture:** 云函数保持独立部署、无法 require 小程序模块，因此两份观鸟点副本只能以「同步守护测试」守住一致；死代码按「先断引用（app.json / json usingComponents）再删文件」的顺序清理；根配置一次收口（`miniprogramRoot` / `cloudfunctionRoot` / 主 appid）。

**Tech Stack:** 微信小程序原生、云函数（wx-server-sdk）、Jest 29.7。

**Spec:** `docs/superpowers/specs/2026-12-08-project-optimization-design.md` §4.3、§4.4、§5 缓期项、§3 采纳结论。§4.1/§4.2 已由阶段 1/2 完成；文档与 `init.sh` 同步属阶段 4。

## Global Constraints

- 分支 `optimize/phase-3-cloud-cleanup`；每次提交只 `git add` 本任务列出的文件（禁止 `git add -A`）；不 push。
- 云函数目录不引入新依赖；`wx-server-sdk` 未安装，测试**不得 require 云函数文件**，只能读文本 + 沙箱求值。
- 观鸟点统一为阶段 1 已定的 6 点（名称与别名以 `miniprogram/utils/birdingSpots.js` 为唯一事实源）；坐标/radius 沿用各云函数现值。
- 失效外链域名（`xiangha.com`、`bdstatic.com`、`bing.net`）在 `cloudfunctions/` 内必须清零；替换图片统一用 `miniprogram/utils/birdData.js` 中已存在的包内路径。
- Storage key 与结构不变；`app.json` 仅移除 `bird-game-demo` 页面项与 `requiredBackgroundModes`。
- 删除文件前必须按各任务列出的核查命令确认零引用；`miniprogram/` 内不得出现 `*.test.js`。
- 根级 `project.config.json` 的主 `appid` 统一为 `wx4032eb130c121514`、`libVersion: "3.16.0"`，并新增 `"miniprogramRoot": "miniprogram/"` 与 `"cloudfunctionRoot": "cloudfunctions/"`。
- 删除嵌套 `miniprogram/.git/` 前必须先跑任务内的核查命令（单提交、无独有内容、工作区干净），全部通过才允许删除；任何一条不满足即停并上报。
- 源码 WebP 判断写 `/webp/i`；`.webp` 字面量在 `miniprogram/` 与 `cloudfunctions/` 都不得新增。

## Review Focus

设计未明说、真实使用中最可能咬人的 5 种情况，每条已补成测试或核查步：

1. 云函数副本与本地事实源漂移（名字/别名/顺序不一致会让选点查询静默空结果）→ 同步守护测试逐字段断言（Task 1）。
2. 云端示例数据仍带失效外链 → 图片上传后域名白名单拦截导致真机裂图 → 守护测试断言外链域名清零（Task 1）。
3. 用户浏览器/devtools 把 `project.config.json` 写坏了（缺 miniprogramRoot）→ 收口任务先审本地未提交改动、以设计值重写完整文件（Task 5）。
4. 嵌套 `.git` 里有独有提交被误删 → 三条核查命令全过才删，任一失败即停（Task 5）。
5. 删除 `checkin-activity` 组件后其测试套件残留 → 套件与组件同任务删除，`npm test` 套件数用精确值守护（Task 4）。

---

### Task 1: 云函数观鸟点对齐 + 同步守护测试

**Files:**
- Modify: `cloudfunctions/getBirdDataBySpot/index.js`、`cloudfunctions/getFeaturedBirdingSpots/index.js`、`cloudfunctions/initBirdDatabase/index.js`、`cloudfunctions/getRealBirdData/index.js`
- Create: `tests/cloud-functions-sync.test.js`
- Commit（仅文档）: 本计划文件

**Interfaces:**
- Consumes: `miniprogram/utils/birdingSpots.js`（唯一事实源，测试侧 require 之）。
- Produces: 两个查询云函数的 `SHENZHEN_BIRDING_SPOTS` 为 6 点、含 `aliases` 字段；`initBirdDatabase` 与 `getRealBirdData` 的 `imageUrl` 全部为 `/images/...` 包内路径。

- [ ] **Step 1: 提交计划文档**

```bash
git checkout -b optimize/phase-3-cloud-cleanup
git add docs/superpowers/plans/2026-12-10-phase-3-cloud-config-cleanup.md
git commit -m "docs: 新增阶段 3 云端对齐与清理实施计划"
```

（worktree 流程已建好分支时跳过 checkout -b。）

- [ ] **Step 2: 写失败测试 `tests/cloud-functions-sync.test.js`**

```js
const fs = require('fs'), path = require('path');
const { installWxMock, loadModule } = require('../helpers/wx-mock');
const REPO_ROOT = path.resolve(__dirname, '../..');
const CF = (name) => path.join(REPO_ROOT, 'cloudfunctions', name, 'index.js');
// 云函数不可 require（wx-server-sdk 未安装）：读文本，取出 SHENZHEN_BIRDING_SPOTS 数组字面量沙箱求值
function extractSpots(name) {
  const src = fs.readFileSync(CF(name), 'utf8');
  const start = src.indexOf('const SHENZHEN_BIRDING_SPOTS');
  expect(start).toBeGreaterThan(-1);
  const snippet = src.slice(src.indexOf('[', start), src.indexOf('];', start) + 1);
  return new Function(`return ${snippet};`)();
}

describe('云函数与本地观鸟点事实源同步', () => {
  beforeEach(() => installWxMock());

  test('两个查询云函数的观鸟点与 birdingSpots 名称、别名完全一致', () => {
    const local = loadModule('miniprogram/utils/birdingSpots').SHENZHEN_BIRDING_SPOTS;
    ['getBirdDataBySpot', 'getFeaturedBirdingSpots'].forEach(name => {
      const spots = extractSpots(name);
      expect(spots.map(s => s.name)).toEqual(local.map(s => s.name));
      expect(spots.map(s => s.aliases || [])).toEqual(local.map(s => s.aliases));
    });
  });

  test('cloudfunctions 内无失效外链域名', () => {
    let hits = 0;
    fs.readdirSync(path.join(REPO_ROOT, 'cloudfunctions')).forEach(dir => {
      const p = path.join(REPO_ROOT, 'cloudfunctions', dir, 'index.js');
      if (!fs.existsSync(p)) return;
      const src = fs.readFileSync(p, 'utf8');
      ['xiangha.com', 'bdstatic.com', 'bing.net'].forEach(host => {
        if (src.includes(host)) { hits += 1; }
      });
    });
    expect(hits).toBe(0);
  });
});
```

- [ ] **Step 3: 运行，确认失败**

Run: `npx jest tests/cloud-functions-sync.test.js`
Expected: FAIL（云函数仅 5 点、无 aliases、外链命中）

- [ ] **Step 4: 改两个查询云函数**

- `getBirdDataBySpot/index.js` 与 `getFeaturedBirdingSpots/index.js`：把各自的 `SHENZHEN_BIRDING_SPOTS` 数组替换为与 `miniprogram/utils/birdingSpots.js` 完全一致的 6 条 `{ name, aliases, coordinates, radius, habitat, special_species }`（名称/别名/顺序逐字取自该模块；`coordinates`/`radius` 沿用云函数现值——两处现值与本地模块一致，无需改动数值；`habitat`/`special_species` 同样逐字对齐）。其余查询逻辑不动。
- `getBirdDataBySpot` 的选点匹配逻辑顺带升级：现有「双向子串兜底」改为与本地模块相同的三层顺序（`name` 精确 → `aliases` 精确 → 双向子串），避免「福田红树林生态公园」被子串误配到国家级保护区。`getFeaturedBirdingSpots` 的单层 `includes` 选点同样改为该三层顺序。

- [ ] **Step 5: 改两个数据云函数的外链**

`initBirdDatabase/index.js` 与 `getRealBirdData/index.js`：把所有 `https://img.xiangha.com/...`、`https://ss0.bdstatic.com/...`、`https://tse1.mm.bing.net/...` 的 `imageUrl` 替换为与 `miniprogram/utils/birdData.js` 同物种一致的包内路径（白鹭 → `/images/alba.jpg`，红耳鹎 → `/images/Chinese_Bubul.jpeg`，黑脸琵鹭 → `/images/Black_faced_spoonbill.jpeg`；`getRealBirdData` 内如还有其他记录则统一就近映射到同物种包内图，无对应物种的用 `/images/default-bird.jpg`）。

- [ ] **Step 6: 运行，确认通过**

Run: `npx jest tests/cloud-functions-sync.test.js && npm test`
Expected: PASS（全量 26 suites / 125 tests 全绿——阶段 2 基线 25 suites / 123 tests，本任务 +1 suite +2 tests；checkin-activity 套件的删除在 Task 4）

- [ ] **Step 7: 提交**

```bash
git add cloudfunctions tests/cloud-functions-sync.test.js
git commit -m "feat(cloudfunctions): 观鸟点对齐 6 点事实源并清失效外链"
```

---

### Task 2: image-utils 加固 + difficulty 残留清理

**Files:**
- Modify: `miniprogram/utils/image-utils.js`、`miniprogram/pages/activities/identification-game.js`
- Modify: `tests/utils/birdData.test.js`

**Interfaces:**
- Consumes: 阶段 1 的 `normalizeBirdImageUrl` 既有契约（合法输入行为不变）。
- Produces: 仅加固两处判定——外链前缀大小写不敏感（`/^https?:\/\//i`）、遍历检查能跨换行（lookahead 用 `[\s\S]`）；`identification-game` 移除 `data.difficulty` 与 `onLoad` 的 `options.difficulty` 读取（阶段 1 已删 filterBirdsByDifficulty，字段无任何消费方）。

- [ ] **Step 1: 追加失败测试到 `tests/utils/birdData.test.js` 的第一个用例**

```js
  expect(imageUtils.normalizeBirdImageUrl('HTTPS://EXAMPLE.COM/A.JPG')).toBe('HTTPS://EXAMPLE.COM/A.JPG');
  expect(imageUtils.normalizeBirdImageUrl('/images/\n../evil.jpg')).toBe(fallback);
```

（插在 `'images/alba.jpg'` 自动补斜杠断言之后；`fallback` 变量为该用例已有的 `'/images/default-bird.jpg'`。）

- [ ] **Step 2: 运行，确认失败**

Run: `npx jest tests/utils/birdData.test.js`
Expected: FAIL（HTTPS 大写回退、换行遍历串漏过）

- [ ] **Step 3: 实现**

`miniprogram/utils/image-utils.js`：
- 外链判定改 `/^https?:\/\//i`（WebP 拒绝逻辑保持其后）。
- 遍历正则的 lookahead 从 `(?!.*\.\.)` 改为 `(?![\s\S]*\.\.)`。
其余不动。

- [ ] **Step 4: 移除 difficulty 残留**

`miniprogram/pages/activities/identification-game.js`：删 `data.difficulty`；`onLoad(options)` 改为 `onLoad()`（不再读 options）。全文件确认无 `difficulty` 残留（`grep -n difficulty`）。

- [ ] **Step 5: 运行**

Run: `npx jest tests/utils/birdData.test.js tests/pages/activities/identification-game.test.js && npm test`
Expected: PASS（全量 26 suites / 127 tests 全绿）

- [ ] **Step 6: 提交**

```bash
git add miniprogram/utils/image-utils.js miniprogram/pages/activities/identification-game.js tests/utils/birdData.test.js
git commit -m "fix(miniprogram): 图片校验加固并清理 difficulty 残留"
```

---

### Task 3: 成就页/组件死代码小修

**Files:**
- Modify: `miniprogram/pages/achievements/achievements.js`、`achievements.wxml`
- Modify: `miniprogram/components/avatar-display/avatar-display.wxss`
- Modify: `miniprogram/pages/avatar-shop/avatar-shop.wxss`

**Interfaces:**
- Consumes: 无新依赖。
- Produces: 无对外行为变化（`_generating` 守卫为新增内部防抖）。

- [ ] **Step 1: 清理与守卫**

1. `avatar-display.wxss`：删除死规则 `.with-border .avatar-frame { ... }`（WXML 从不产出该类）。
2. `avatar-shop.wxss`：删除孤儿规则 `.equipped-name { ... }`（对应 WXML 已在阶段 2 删除）。
3. `achievements.js`：删除未被调用的 `getTitleIcon()` 方法与 `setData` 里的 `totalScore` 字段（WXML 已无绑定，先 grep 确认）。
4. `achievements.js` `generatePoster()`：入口加防抖——`if (this._generating) return; this._generating = true;`，在 `!node` 兜底分支与 `savePoster` 的 success/fail 两个终点 `this._generating = false;`（防快速双击触发两次生成与两次保存授权弹窗）。
5. `achievements.wxml` rank-list 四项的激活态从硬编码阈值改为派生自页面 `level` 数据：`{{level >= 2 ? 'active' : ''}}` / `>= 3` / `>= 4`，第一项恒 `active`；状态符号同理（`{{level >= 2 ? '✓' : ''}}` 等）。

- [ ] **Step 2: 运行**

Run: `npx jest tests/pages/achievements/achievements.test.js tests/wxml.test.js && npm test`
Expected: PASS（全量 24 suites / 120 tests 全绿——无行为断言变化）

- [ ] **Step 3: 提交**

```bash
git add miniprogram/pages/achievements miniprogram/components/avatar-display/avatar-display.wxss miniprogram/pages/avatar-shop/avatar-shop.wxss
git commit -m "chore(miniprogram): 清理成就页与组件死代码并加海报防抖"
```

---

### Task 4: 页面/组件/测试死代码清理

**Files:**
- Delete: `miniprogram/components/bird-quiz/`（整目录）、`miniprogram/components/bird-game/`、`miniprogram/components/checkin-activity/`、`miniprogram/components/topic-card/`、`miniprogram/pages/bird-game-demo/`、`miniprogram/utils/activity-utils.js`、`miniprogram/utils/badge-data.js`
- Modify: `miniprogram/app.json`（移除 `pages/bird-game-demo/bird-game-demo` 页面项与 `requiredBackgroundModes`）
- Delete: `tests/components/checkin-activity/`（两个套件，被测组件同批删除）、`tests/utils/activity-panel-component-test.js`、`tests/utils/comprehensive-badge-test.js`、`tests/utils/final-verification.js`、`tests/utils/integration-test.js`、`tests/utils/test-runner.js`、`tests/utils/validate-activity-utils.js`
- Commit（仅文档）: 阶段 3 计划文件若尚未入库（Task 1 已入库则跳过）

**Interfaces:**
- Produces: 无；主包与 `tests/` 不再含任何死代码。

- [ ] **Step 1: 逐项核查零引用（每条都跑，任一非空即停并上报）**

```bash
grep -rn "bird-quiz" miniprogram/app.json miniprogram/pages --include='*.json' ; echo "rc=$?"
grep -rln "bird-game\|checkin-activity\|topic-card" miniprogram/app.json miniprogram/pages miniprogram/components | grep -v "components/bird-game\|components/checkin-activity\|components/topic-card\|pages/bird-game-demo"
grep -rn "activity-utils\|badge-data" miniprogram | grep -v "miniprogram/.git"
grep -rn "requiredBackgroundModes" miniprogram/app.json
```

Expected：第一条无输出；第二条仅命中待删目录自身；第三条仅命中 `utils/activity-utils.js`、`utils/badge-data.js` 自身（它们内部的自引用）；第四条命中 app.json 一行。

- [ ] **Step 2: 删除与改 app.json**

```bash
git rm -r miniprogram/components/bird-quiz miniprogram/components/bird-game miniprogram/components/checkin-activity miniprogram/components/topic-card miniprogram/pages/bird-game-demo
git rm miniprogram/utils/activity-utils.js miniprogram/utils/badge-data.js
git rm -r tests/components/checkin-activity
git rm tests/utils/activity-panel-component-test.js tests/utils/comprehensive-badge-test.js tests/utils/final-verification.js tests/utils/integration-test.js tests/utils/test-runner.js tests/utils/validate-activity-utils.js
```

`miniprogram/app.json`：从 `pages` 数组删除 `"pages/bird-game-demo/bird-game-demo"`；整行删除 `"requiredBackgroundModes": ["audio"],`。

- [ ] **Step 3: 运行**

Run: `npm test && find miniprogram -name '*.test.js' -not -path 'miniprogram/.git/*' && ls miniprogram/components`
Expected: `npm test` = **24 suites / 120 tests** 全绿（26 套件 − 2 个 checkin-activity 套件；125+2（T2 的 birdData 用例）− 7（checkin-activity 两套件）= 120）；`find` 无输出；`components/` 只剩 activity-panel、avatar-display、level-card、progress-map、quiz-choice、quiz-fill、quiz-sort、star-rating。

- [ ] **Step 4: 提交**

```bash
git add miniprogram/app.json
git commit -m "chore(miniprogram): 清理旧活动组件、演示页与失效测试脚本"
```

---

### Task 5: 根级配置收口 + 嵌套 Git 移除

**Files:**
- Modify: `project.config.json`（根级）
- Modify: `.gitignore`
- Delete: `miniprogram/project.config.json`、`miniprogram/project.private.config.json`、`miniprogram/.gitignore`、`miniprogram/.git/`（嵌套仓库）
- Untrack: 根 `.DS_Store`、根 `project.private.config.json`

**Interfaces:**
- Produces: 根级 `project.config.json` 为唯一工具配置（`miniprogramRoot`/`cloudfunctionRoot`/`appid`/`libVersion`）；`miniprogram/` 内无任何 `.git`。

- [ ] **Step 1: 审阅本地未提交改动**

```bash
git diff project.config.json
git diff miniprogram/project.config.json
```

记录两份本地改动内容（预期：appid 已被改为 `wx4032eb130c121514` 和/或 devtools 写入的私有字段）。以此为准构建根级新配置。

- [ ] **Step 2: 重写根级 `project.config.json`**

完整重写为（compileType/miniprogramRoot/cloudfunctionRoot/appid/libVersion 为设计拍板值；`setting` 块保留现有根级内容中仍有意义的编译项——`urlCheck`、`es6`、`postcss`、`minified`、`minifyWXSS`、`minifyWXML`、`uploadWithSourceMap`、`babelSetting`——其余过时开关一律丢弃）：

```json
{
  "description": "深圳市鸟类分布地图小程序",
  "compileType": "miniprogram",
  "miniprogramRoot": "miniprogram/",
  "cloudfunctionRoot": "cloudfunctions/",
  "appid": "wx4032eb130c121514",
  "projectname": "shenzhen-bird-map",
  "libVersion": "3.16.0",
  "setting": {
    "urlCheck": true,
    "es6": true,
    "postcss": true,
    "minified": true,
    "minifyWXSS": true,
    "minifyWXML": true,
    "uploadWithSourceMap": true,
    "babelSetting": { "ignore": [], "disablePlugins": [], "outputPath": "" }
  },
  "packOptions": { "ignore": [], "include": [] },
  "condition": {}
}
```

- [ ] **Step 3: 移除子目录配置并收口 gitignore**

```bash
git rm miniprogram/project.config.json miniprogram/project.private.config.json miniprogram/.gitignore
git rm --cached project.private.config.json .DS_Store
```

根 `.gitignore` 追加两行（放在「Local environment」段）：

```
project.private.config.json
.code-review-graph/
```

- [ ] **Step 4: 嵌套 `.git` 删除前三条核查（全部通过才继续；任一失败即停并上报控制器）**

```bash
git -C miniprogram log --all --oneline
git -C miniprogram status --porcelain
git -C miniprogram diff HEAD --stat
```

Expected：第一条只有单个 `Initial Commit`；第二条空（工作区干净——注意 `project.config.json` 在嵌套仓库里的本地改动正是设计拍板的 appid 行，属已知差异）；第三条仅 `project.config.json` 一行改动。三条核对完成后：

```bash
rm -rf miniprogram/.git
find miniprogram -name '.git' ; echo "rc=$?"
```

Expected：`find` 无输出（rc=1）。

- [ ] **Step 5: 提交**

```bash
git add project.config.json .gitignore
git commit -m "chore: 根级配置收口（miniprogramRoot/主 appid）并移除嵌套 miniprogram/.git"
```

- [ ] **Step 6: 阶段 3 自动化验收**

```bash
npm test
find miniprogram -name '.git' ; echo "git-rc=$?"
grep -rn "xiangha.com\|bdstatic.com\|bing.net" cloudfunctions miniprogram --exclude-dir=.git ; echo "url-rc=$?"
grep -n "difficulty" miniprogram/pages/activities/identification-game.js ; echo "diff-rc=$?"
git status -s | head
```

Expected：`npm test` 全绿（24 suites / 120 tests）；`find` 与两个 `grep` 均无输出（rc=1）；`git status` 只剩设计内允许的本地项（`USAGE_GUIDE.md`、面试文档、`.claude/worktrees/`；被 ignore 的 `project.private.config.json` 与 `.DS_Store` 从列表消失）。

- [ ] **Step 7: 提交任何验收发现的残漏后，向控制器报告**

---

## 阶段 3 完成后的衔接（控制器执行）

1. 向用户说明开发者工具入口变化：**旧入口（`miniprogram/` 子目录）请从工具项目列表移除，改从仓库根目录导入**（根配置已带 `miniprogramRoot`）；工具会重新生成本地 `project.private.config.json`（已被 ignore）。
2. 第 1 轮鸿蒙真机验收（§6.2 清单 1–5 项）在阶段 2 末尾已出预览——若该预览基于旧入口失效，用新根目录项目重新出预览（先征得同意）。
3. 阶段 4 计划：剩余测试套件补齐（含 navigation 订阅断言、TZ 恢复片段）、文档同步（README / CLOUD_DEPLOY_GUIDE 的环境 ID 位置改为 `miniprogram/utils/config.js` / `init.sh` / 新增 `docs/decisions/local-first-and-assets.md`）+ 第 2 轮全量真机验收。
