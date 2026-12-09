# 阶段 1：统一数据层与 Bug 修复 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 建立绿色测试基线，把观鸟点、鸟类数据、日期、云开关收敛为单一事实源，并修完地图、观鸟点、三大活动页与学堂页的已知 Bug。

**Architecture:** 新增或升级 5 个纯函数模块（`date-utils`、`config`、`image-utils`、`birdingSpots`、`birdData`），页面只消费这些模块；测试统一用 `tests/helpers/wx-mock.js` 模拟微信运行时（`wx` / `Page` / `Component` / `App`），每个任务先写失败测试再实现。

**Tech Stack:** 微信小程序原生（WXML / WXSS / CommonJS JS）、Jest 29.7（已有）、Node 26。

**Spec:** `docs/superpowers/specs/2026-12-08-project-optimization-design.md`。本计划覆盖 §4.1 全部、§4.2.1、§4.2.3、§4.2.4；§4.2.2 / §4.2.5 / §4.2.6 属阶段 2，§4.3 与 §4.4 的清理部分属阶段 3，剩余测试套件与文档属阶段 4。

## Global Constraints

- 不使用 WebP；不删除 `miniprogram/images/default-bird.jpg`；不给地图 marker 加自定义图标（设计 §2.3）。
- 不改动任何 Storage key 的名称与结构：`points-system`、`avatar-system`、`birding-school-progress`、`checkInData`、`selectedSpot`、`previous-title`。
- `miniprogram/` 内不得出现 `*.test.js` 或脚本，测试一律放 `tests/`（`openspec/specs/repo-hygiene/spec.md`）。
- 源码用 CommonJS（`require` / `module.exports`），不引入新依赖；`fs`、`path` 等 Node API 只能出现在测试里。
- 所有提交在特性分支 `optimize/phase-1-data-bugfix` 上进行，不 push；每次提交只 `git add` 本任务列出的文件（禁止 `git add -A` / `git add .`）。工作区里与本计划无关的未跟踪文件（`USAGE_GUIDE.md`、`docs/self-introduction-*.md`、`miniprogram/.gitignore`）和 `miniprogram/project.config.json` 的本地改动一律不动、不提交。
- 判断 WebP 时写 `/webp/i`，不要写 `.webp` 字面量（验收命令 `grep -rnF '.webp' miniprogram/ --exclude-dir=.git` 必须为空）。
- 日期相关测试文件顶部写 `process.env.TZ = 'Asia/Shanghai'`，并在 `afterAll` 恢复原值；模拟「现在」统一用北京时间 2026-12-09 00:30，即 `new Date('2026-12-08T16:30:00Z')`（此时 UTC 日期仍是 2026-12-08）。
- `tests/helpers/wx-mock.js` 里不要声明 `const jest`：Jest 已把 `jest` 注入模块作用域，重复声明会报 `Identifier 'jest' has already been declared`。
- 页面测试统一写法：`beforeEach` 里先 `wx = installWxMock();`，再用 `capturePage('miniprogram/pages/…')` 加载页面（`installWxMock` 会清空模块缓存，保证每个用例拿到全新模块）。
- 设置与恢复时区的固定写法（放在测试文件最顶部）：`const ORIGINAL_TZ = process.env.TZ; process.env.TZ = 'Asia/Shanghai';`，`afterAll(() => { if (ORIGINAL_TZ === undefined) delete process.env.TZ; else process.env.TZ = ORIGINAL_TZ; });`

## Review Focus

设计文档没有明说、但真实使用中最可能咬人的 5 种情况。每条都已补成测试，放在负责该代码的任务里：

1. 签到按钮在渲染完成前被连点 → 一天只记一次签到（Task 4）。
2. `checkInData` 存储内容损坏（不是预期对象）→ 签到页照常打开并从默认值开始，不白屏（Task 4）。
3. 地图页被带非法参数的链接打开（坐标是 `abc`、`spotName` 不是合法编码）→ 不抛错，不把坏数据写进 `selectedSpot`（Task 11）。
4. 云端已开启但调用失败或返回 `success: false` → 回退本地数据，地图不空白（Task 11）。
5. 存储里的 `selectedSpot` 缺少坐标（旧格式或损坏）→ 地图页不报错，保持默认中心并按名称过滤（Task 11）。

## 与设计文档的差异（执行时留意）

- **测试前置**：设计把测试体系放在阶段 4；本计划按 TDD 把测试桩和每个任务的测试提前，阶段 4 只保留剩余套件、文档与验收。
- **`completeBirdData.js` 的删除**从 §4.1.4 挪到识别挑战任务（Task 8）里一起做，保证每次提交后小程序都能运行。
- **失效测试提前删除**：设计在阶段 4 才清理的 6 个失败套件，在 Task 2 就删除，否则前 11 个任务都无法用 `npm test` 判断是否回归。它们对应的模块（`activity-utils.js`、`badge-data.js`、`bird-quiz/` 等）仍在阶段 3 才删。
- **学堂首页的「查看我的成就」按钮**（§4.2.4）与其它入口一起放到阶段 2；本计划只修该页的提示文案和重复加载。

---

### Task 1: 测试桩（`wx-mock.js` 与 WXML 配对检查）

**Files:**
- Create: `tests/helpers/wx-mock.js`、`tests/helpers/wx-mock.test.js`
- Create: `tests/helpers/wxml.js`、`tests/wxml.test.js`
- Commit（仅文档）: `docs/superpowers/specs/2026-12-08-project-optimization-design.md`、本计划文件

**Interfaces:**
- Produces（后续所有测试任务都依赖，名称不可改）:

```js
// tests/helpers/wx-mock.js —— REPO_ROOT = path.resolve(__dirname, '../..')；参数 p 是相对仓库根目录的路径
createWxMock(): wx               // 全新的 wx 桩，API 见下
installWxMock(): wx              // jest.resetModules() + global.wx = createWxMock()，返回该 wx
loadModule(p): any               // 按仓库根路径 require 一个模块
capturePage(p): config           // 用捕获版 global.Page 加载页面模块，返回传给 Page() 的配置
captureComponent(p): config      // 同上，针对 Component()
captureApp(p): config            // 同上，针对 App()
createPageInstance(config, overrides = {}): page      // data 深拷贝；绑定 config 上所有函数成员；setData 把补丁合并进 data
                                                        // （支持 'a.b'、'arr[0].k' 路径）再执行回调；最后合并 overrides
createComponentInstance(config): component           // data = 属性默认值 + data；properties = 属性默认值；triggerEvent 为 jest.fn()；
                                                        // 绑定 methods 与 lifetimes
createAppInstance(config): app                       // globalData 深拷贝 + 绑定函数成员
applyPatch(target, patch): void
```

  `wx` 桩的 API：`getStorageSync`（取不到返回 `''`）、`setStorageSync`（深拷贝后存）、`removeStorageSync`、`showToast`、`showModal`、`showLoading`、`hideLoading`、`navigateTo`、`redirectTo`、`navigateBack`、`setNavigationBarTitle`、`previewImage`、`openSetting`、`getWindowInfo`、`createSelectorQuery`、`canvasToTempFilePath`、`saveImageToPhotosAlbum`、`cloud: { init, callFunction }`。除 Storage 三个外都是 `jest.fn()`；测试夹具通过 `wx.__storage`（`Map`）直接读写存储。
- Produces: `tests/helpers/wxml.js` 导出 `findUnbalancedTags(source: string): string[]`：去掉注释后用栈检查标签开闭，自闭合的 `<tag … />` 不入栈，每条错误说明涉及的标签。

- [ ] **Step 1: 建分支并提交两个文档**

在 worktree 中执行时由 using-git-worktrees 技能建好分支；两个文档在主工作区是未跟踪状态，需复制到 worktree 的同路径。

```bash
git checkout -b optimize/phase-1-data-bugfix
git add docs/superpowers/specs/2026-12-08-project-optimization-design.md docs/superpowers/plans/2026-12-08-phase-1-data-and-bugfix.md
git commit -m "docs: 新增全链路优化设计与阶段 1 实施计划"
```

- [ ] **Step 2: 写失败测试 `tests/helpers/wx-mock.test.js`**

```js
const { createWxMock, installWxMock, loadModule, applyPatch, createPageInstance, createComponentInstance } = require('./wx-mock');
afterAll(() => { ['wx', 'Page', 'Component', 'App'].forEach(k => { delete global[k]; }); });

it('applyPatch 支持嵌套路径、数组下标和平铺键', () => {
  const data = { bird: {}, list: [] };
  applyPatch(data, { 'bird.imageUrl': '/x.jpg', 'list[0].name': '苍鹭', plain: 1 });
  expect(data).toEqual({ bird: { imageUrl: '/x.jpg' }, list: [{ name: '苍鹭' }], plain: 1 });
});

it('Storage 桩：取不到返回空串，写入时深拷贝', () => {
  const wx = createWxMock();
  expect(wx.getStorageSync('nope')).toBe('');
  const original = { a: 1 };
  wx.setStorageSync('k', original); original.a = 2;
  expect(wx.getStorageSync('k')).toEqual({ a: 1 });
  wx.removeStorageSync('k'); expect(wx.getStorageSync('k')).toBe('');
});

it('installWxMock + loadModule：模块缓存被清空', () => {
  installWxMock(); loadModule('miniprogram/utils/points-system').addPoints('t', 1);
  installWxMock(); const total = loadModule('miniprogram/utils/points-system').getTotalEarned();
  expect(total).toBe(0);
});

it('createPageInstance：data 独立、方法可用、setData 生效', () => {
  const config = { data: { n: 1 }, onLoad() { this.setData({ n: this.data.n + 1 }); } };
  const page = createPageInstance(config);
  page.onLoad();
  expect(page.data.n).toBe(2); expect(config.data.n).toBe(1); expect(page.setData.mock.calls.length).toBe(1);
});

it('createComponentInstance：属性默认值进 data，triggerEvent 可断言', () => {
  const component = createComponentInstance({
    properties: { visible: { type: Boolean, value: false } }, data: { list: [] },
    methods: { tap() { this.setData({ 'list[0].id': 'x' }); this.triggerEvent('close'); } }
  });
  expect(component.data.visible).toBe(false);
  component.tap();
  expect(component.data.list[0].id).toBe('x'); expect(component.triggerEvent).toHaveBeenCalledWith('close');
});
```

- [ ] **Step 3: 运行，确认失败**

Run: `npx jest tests/helpers/wx-mock.test.js`
Expected: FAIL，`Cannot find module './wx-mock'`

- [ ] **Step 4: 实现 `tests/helpers/wx-mock.js`**

按 Interfaces 实现 10 个导出，行为以 Step 2 的断言为准。

- [ ] **Step 5: 运行，确认通过**

Run: `npx jest tests/helpers/wx-mock.test.js`
Expected: PASS，5 tests

- [ ] **Step 6: 写失败测试 `tests/wxml.test.js`**

```js
const fs = require('fs'), path = require('path');
const { findUnbalancedTags } = require('./helpers/wxml');
const REPO_ROOT = path.resolve(__dirname, '..');
function listWxml(dir, out = []) { /* 递归收集 miniprogram 下所有 .wxml，跳过 .git 与 node_modules */ return out; }

it('配对、自闭合、注释内的标签都通过；未闭合与错配被报告', () => {
  expect(findUnbalancedTags('<view><text>hi</text></view>')).toEqual([]);
  expect(findUnbalancedTags('<image src="/images/a.jpg" />')).toEqual([]);
  expect(findUnbalancedTags('<!-- <view> 注释 --><text>a</text>')).toEqual([]);
  expect(findUnbalancedTags('<view><text>a</view>').length).toBeGreaterThan(0);   // 错配
  expect(findUnbalancedTags('<view><text>a</text>').length).toBeGreaterThan(0);    // view 未闭合
});

it('miniprogram 下所有 WXML 标签开闭配对', () => {
  const files = listWxml(path.join(REPO_ROOT, 'miniprogram'));
  expect(files.length).toBeGreaterThan(0);
  files.forEach(file => {
    expect({ file, errors: findUnbalancedTags(fs.readFileSync(file, 'utf8')) }).toEqual({ file, errors: [] });
  });
});
```

- [ ] **Step 7: 运行，确认失败**

Run: `npx jest tests/wxml.test.js`
Expected: FAIL，`Cannot find module './helpers/wxml'`

- [ ] **Step 8: 实现 `tests/helpers/wxml.js` 的 `findUnbalancedTags`**

用正则逐个取出 `<tag …>`、`</tag>`、`<tag … />`；遇到闭合标签时与栈顶比较，不一致即报告一条错误；扫描结束后栈里剩余的标签各报告一条。

- [ ] **Step 9: 运行，确认通过**

Run: `npx jest tests/helpers tests/wxml.test.js`
Expected: PASS，2 suites。此时 `npm test` 仍会因旧套件失败，属预期，由 Task 2 处理。

- [ ] **Step 10: 提交**

```bash
git add tests/helpers/wx-mock.js tests/helpers/wx-mock.test.js tests/helpers/wxml.js tests/wxml.test.js
git commit -m "test: 新增 wx-mock 测试桩与 WXML 配对检查"
```

---

### Task 2: 绿色基线（迁移现有测试、清理失效套件）

**Files:**
- Rewrite: `tests/utils/points-system.test.js`、`tests/utils/avatar-system.test.js`
- Create: `tests/components/activity-panel/activity-panel.test.js`
- Delete: `tests/utils/activity-panel.test.js`、`tests/pages/index/index.test.js`、`tests/bird-knowledge-quiz.test.js`、`tests/utils/activity-utils.test.js`、`tests/utils/badge-data.test.js`、`tests/utils/badge-data-integration.test.js`
- Modify: `README.md`（项目结构里的 `tests/` 三行、第 87 行的测试说明）

**Interfaces:**
- Consumes: Task 1 的 `installWxMock`、`loadModule`、`captureComponent`、`createComponentInstance`。
- Produces: 无（不改产品代码）。完成后 `npm test` 全绿，是后续每个任务的回归判据。

本任务没有「先红后绿」：旧文件的断言本身是通过的，只是没写成 `test()` 导致整个套件失败。每个文件写完立即运行，应当直接通过。

- [ ] **Step 1: 把 `points-system.test.js` 改写成标准 Jest**

每个用例开头 `wx = installWxMock(); ps = loadModule('miniprogram/utils/points-system');`，保留原文件全部断言：

- `首次 addPoints 发放积分`：`addPoints('test:1', 5)` → `{ awarded: true, currentPoints: 5, totalEarned: 5 }`
- `重复 key 不再发放`：再次调用 → `awarded: false`，仍为 5 / 5
- `spendPoints 余额充足时扣减`：`spendPoints(3, 'test purchase')` → `success: true, currentPoints: 2`
- `spendPoints 余额不足时失败且不扣减`：`spendPoints(100, 'too expensive')` → `{ success: false, reason: 'insufficient_points' }`，`getCurrentPoints()` 仍为 2
- `spendPoints 不减少 totalEarned`：`getTotalEarned()` 仍为 5
- `addPoints 与 spendPoints 触发 onChange，退订后不再触发`：监听器计数先到 1 再到 2；`unsub()` 后再加分，计数仍为 2
- `空 key、负数、NaN 都不发放`：三种输入均 `awarded: false`，`getCurrentPoints()` 与 `getTotalEarned()` 都是 0
- `spendPoints(NaN) 返回 invalid_amount 且余额不变`：先 `addPoints('seed', 10)`，再 `spendPoints(NaN, 'test')` → `{ success: false, reason: 'invalid_amount' }`，余额 10
- `onChange 传入非函数时返回可调用的空操作`

- [ ] **Step 2: 运行**

Run: `npx jest tests/utils/points-system.test.js`
Expected: PASS，9 tests

- [ ] **Step 3: 把 `avatar-system.test.js` 改写成标准 Jest**

`ps`、`av` 都用 `loadModule` 加载；各用例用不同的积分 key；需要预置存储时直接 `wx.__storage.set('avatar-system', …)`。保留原文件全部场景：

- `首次 init 后拥有并装备默认头像 sparrow`
- `普通档位始终解锁，总获得积分不足 100 时稀有档位未解锁`（先 `ps.addPoints('setup', 50)`，再 `av.reset(); av.init()`）
- `总获得积分达到 100 时稀有档位解锁`（断言 hoopoe）
- `积分足够时购买 pigeon 成功`（再 `ps.addPoints('more2', 200)`）
- `档位未解锁时购买返回 tier_locked`（`ps.addPoints('low', 10)` 后 `av.reset(); av.init()`，买 hoopoe）
- `已拥有时购买返回 already_owned`（`ps.addPoints('enough', 500)`，买两次 pigeon）
- `装备已拥有的头像成功，装备未拥有的返回 not_owned`
- `总获得积分异常为 NaN 时 getAllAvatars 不崩溃`（临时把 `ps.getTotalEarned` 换成返回 NaN 的函数；结果长度等于 `av.AVATARS.length`）
- `init 修复「已装备头像不在已拥有列表」的损坏状态`（预置 `{ ownedAvatars: ['sparrow'], equippedAvatar: 'ghost' }`，`av.init()` 后 `getEquippedAvatar().id === 'sparrow'`）
- `ownedAvatars 不是数组时回退为只拥有默认头像`（预置 `{ ownedAvatars: 'not-an-array', equippedAvatar: 'sparrow' }`，`av.init()` 后已拥有的头像数量为 1）

- [ ] **Step 4: 运行**

Run: `npx jest tests/utils/avatar-system.test.js`
Expected: PASS，10 tests

- [ ] **Step 5: 写 `tests/components/activity-panel/activity-panel.test.js`（测真实组件）**

```js
const fs = require('fs'), path = require('path');
const { installWxMock, captureComponent, createComponentInstance } = require('../../helpers/wx-mock');
let component;
beforeEach(() => { installWxMock(); component = createComponentInstance(captureComponent('miniprogram/components/activity-panel/activity-panel')); });

it('默认不可见，列出三个活动', () => {
  expect(component.data.visible).toBe(false);
  expect(component.data.activities.map(a => a.id)).toEqual(['identification-game', 'knowledge-quiz', 'check-in']);
});

it('关闭与选择活动时派发对应事件', () => {
  component.handleClose();
  expect(component.triggerEvent).toHaveBeenCalledWith('close', { visible: false });
  component.triggerEvent.mockClear();
  component.handleActivitySelect({ currentTarget: { dataset: { activityId: 'knowledge-quiz' } } });
  expect(component.triggerEvent).toHaveBeenCalledWith('activitySelected', {
    activity: expect.objectContaining({ id: 'knowledge-quiz' }), activityId: 'knowledge-quiz'
  });
});

it('点遮罩关闭，点面板内容不关闭', () => {
  component.handleOverlayClick({ target: { id: 'overlay' } });
  expect(component.triggerEvent).toHaveBeenCalledWith('close', { visible: false });
  component.triggerEvent.mockClear();
  component.handleOverlayClick({ target: { id: 'panel-content' } });
  expect(component.triggerEvent).not.toHaveBeenCalled();
});

it('WXML 与 JS 的 dataset / id 约定一致', () => {
  const wxml = fs.readFileSync(path.resolve(__dirname, '../../../miniprogram/components/activity-panel/activity-panel.wxml'), 'utf8');
  expect(wxml).toContain('data-activity-id="{{item.id}}"');
  expect(wxml).toContain('id="overlay"');
});
```

- [ ] **Step 6: 运行**

Run: `npx jest tests/components/activity-panel`
Expected: PASS，4 tests

- [ ] **Step 7: 删除 6 个失效套件**

```bash
git rm tests/utils/activity-panel.test.js tests/pages/index/index.test.js tests/bird-knowledge-quiz.test.js tests/utils/activity-utils.test.js tests/utils/badge-data.test.js tests/utils/badge-data-integration.test.js
```

`tests/pages/index/index.test.js` 在 Task 11 重写；`tests/utils/activity-panel.test.js` 已由 Step 5 的文件取代；其余 4 个测的是阶段 3 要删除的模块。

- [ ] **Step 8: 更新 `README.md` 的测试说明**

项目结构里的 `tests/` 三行改为：

```
├── tests/                        # Jest 测试
│   ├── utils/                    # 针对 miniprogram/utils/ 的单元测试
│   ├── pages/ · components/      # 页面与组件测试
│   └── helpers/                  # 微信运行时测试桩
```

第 87 行整段替换为：「Jest 会运行 `tests/**/*.test.js`：工具模块测试在 `tests/utils/`，页面与组件测试在 `tests/pages/`、`tests/components/`，测试桩在 `tests/helpers/`。提交前 `npm test` 必须全部通过。」

- [ ] **Step 9: 全量运行**

Run: `npm test`
Expected: PASS，7 suites（`tests/helpers/wx-mock.test.js`、`tests/wxml.test.js`、`points-system`、`avatar-system`、`activity-panel`、`tests/components/checkin-activity/` 下两个旧套件），0 failed

- [ ] **Step 10: 提交**

```bash
git add tests/utils/points-system.test.js tests/utils/avatar-system.test.js tests/components/activity-panel/activity-panel.test.js README.md
git commit -m "test: 迁移为标准 Jest 用例并清理失效测试，npm test 恢复全绿"
```

### Task 3: 本地时区日期工具 `date-utils`

**Files:**
- Create: `miniprogram/utils/date-utils.js`
- Test: `tests/utils/date-utils.test.js`

**Interfaces:**
- Produces（Task 4、8、9 依赖）:

```js
formatLocalDate(date = new Date()): string                        // 本地时区的 'YYYY-MM-DD'，月日补零
getRelativeLocalDate(offsetDays, baseDate = new Date()): string  // 同一格式；不得修改 baseDate
getEffectiveStreak(lastCheckInDate, consecutiveDays, today = new Date()): number
```

- [ ] **Step 1: 写失败测试 `tests/utils/date-utils.test.js`**

```js
const ORIGINAL_TZ = process.env.TZ; process.env.TZ = 'Asia/Shanghai';
const { installWxMock, loadModule } = require('../helpers/wx-mock');
const BEIJING_0030 = new Date('2026-12-08T16:30:00Z');   // 北京时间 2026-12-09 00:30
let formatLocalDate, getRelativeLocalDate, getEffectiveStreak;
beforeEach(() => {
  installWxMock();
  ({ formatLocalDate, getRelativeLocalDate, getEffectiveStreak } = loadModule('miniprogram/utils/date-utils'));
});

it('formatLocalDate 按本地时区取日期，凌晨 00:30 不会记成前一天', () => {
  expect(BEIJING_0030.toISOString().split('T')[0]).toBe('2026-12-08');   // 旧写法得到的结果
  expect(formatLocalDate(BEIJING_0030)).toBe('2026-12-09');
  expect(formatLocalDate(new Date('2027-01-05T02:00:00Z'))).toBe('2027-01-05');
});

it('formatLocalDate 不传参数时取当前时间', () => {
  jest.useFakeTimers(); jest.setSystemTime(BEIJING_0030);
  expect(formatLocalDate()).toBe('2026-12-09');
  jest.useRealTimers();
});

it('getRelativeLocalDate(-1) 正确跨月、跨年，且不修改传入的 Date', () => {
  const base = new Date('2026-03-01T10:00:00Z');
  expect(getRelativeLocalDate(-1, base)).toBe('2026-02-28');
  expect(getRelativeLocalDate(-1, new Date('2026-01-01T02:00:00Z'))).toBe('2025-12-31');
  expect(base.getTime()).toBe(new Date('2026-03-01T10:00:00Z').getTime());
});

it('getEffectiveStreak：今天或昨天签到过则保留连续天数', () => {
  expect(getEffectiveStreak('2026-12-09', 5, BEIJING_0030)).toBe(5);
  expect(getEffectiveStreak('2026-12-08', 5, BEIJING_0030)).toBe(5);
});

it('getEffectiveStreak：断签超过一天、从未签到或天数为 0 时归零', () => {
  expect(getEffectiveStreak('2026-12-06', 5, BEIJING_0030)).toBe(0);
  expect(getEffectiveStreak('', 5, BEIJING_0030)).toBe(0);
  expect(getEffectiveStreak('2026-12-09', 0, BEIJING_0030)).toBe(0);
});
```

文件末尾按 Global Constraints 的固定写法在 `afterAll` 里恢复时区（下面各日期相关测试文件同理，不再重复）。

- [ ] **Step 2: 运行，确认失败**

Run: `npx jest tests/utils/date-utils.test.js`
Expected: FAIL，`Cannot find module` 指向 `date-utils`

- [ ] **Step 3: 实现 `miniprogram/utils/date-utils.js`**

- `formatLocalDate`：用 `getFullYear()`、`getMonth() + 1`、`getDate()` 拼接，月和日不足两位补零。全文件不得出现 `toISOString`。
- `getRelativeLocalDate`：克隆 `baseDate` 后 `setDate(getDate() + offsetDays)`，再交给 `formatLocalDate`。
- `getEffectiveStreak`：`!lastCheckInDate || consecutiveDays <= 0` → `0`；`lastCheckInDate` 等于 `formatLocalDate(today)` 或 `getRelativeLocalDate(-1, today)` → `consecutiveDays`；否则 `0`。
- `module.exports = { formatLocalDate, getRelativeLocalDate, getEffectiveStreak };`

- [ ] **Step 4: 运行，确认通过**

Run: `npx jest tests/utils/date-utils.test.js`
Expected: PASS，5 tests

- [ ] **Step 5: 提交**

```bash
git add miniprogram/utils/date-utils.js tests/utils/date-utils.test.js
git commit -m "feat(miniprogram): 新增本地时区日期工具 date-utils"
```

---

### Task 4: 每日签到改用本地日期

**Files:**
- Modify: `miniprogram/pages/activities/check-in.js`、`miniprogram/pages/activities/check-in.wxml`
- Test: `tests/pages/activities/check-in.test.js`

**Interfaces:**
- Consumes: Task 3 的 `formatLocalDate`、`getRelativeLocalDate`、`getEffectiveStreak`；Task 1 的测试桩。
- Produces: 页面方法 `readCheckInData(): CheckInData`（读取并校验 `checkInData`，形状不对时返回默认值 `{ lastCheckInDate: '', consecutiveDays: 0, totalCheckIns: 0, checkInDates: [] }`）。存储 key 与结构不变。

- [ ] **Step 1: 写失败测试 `tests/pages/activities/check-in.test.js`**

```js
const ORIGINAL_TZ = process.env.TZ; process.env.TZ = 'Asia/Shanghai';
const fs = require('fs'), path = require('path');
const { installWxMock, capturePage, createPageInstance } = require('../../helpers/wx-mock');
const BEIJING_0030 = new Date('2026-12-08T16:30:00Z');
let wx, page;
const checkInData = () => wx.__storage.get('checkInData');
const earned = () => wx.__storage.get('points-system');
beforeEach(() => {
  jest.useFakeTimers(); jest.setSystemTime(BEIJING_0030);
  wx = installWxMock(); page = createPageInstance(capturePage('miniprogram/pages/activities/check-in'));
});
afterEach(() => jest.useRealTimers());

it('凌晨 00:30 签到记为北京时间当天，而不是 UTC 的前一天', () => {
  page.checkIn();
  expect(checkInData().lastCheckInDate).toBe('2026-12-09');
  expect(earned().earnedKeys).toHaveProperty('check-in:2026-12-09');
  expect(earned().totalEarned).toBe(10);
});

it('同一天重复或连点签到只记一次', () => {
  page.checkIn(); page.checkIn();
  expect(checkInData().totalCheckIns).toBe(1);
  expect(earned().totalEarned).toBe(10);
  expect(wx.showToast).toHaveBeenLastCalledWith({ title: '今天已签到', icon: 'none' });
});

it('昨天签到过则连续天数加一', () => {
  wx.__storage.set('checkInData', { lastCheckInDate: '2026-12-08', consecutiveDays: 3, totalCheckIns: 3, checkInDates: ['2026-12-08'] });
  page.checkIn();
  expect(checkInData().consecutiveDays).toBe(4);
});

it('断签后再次签到从 1 开始', () => {
  wx.__storage.set('checkInData', { lastCheckInDate: '2026-12-01', consecutiveDays: 5, totalCheckIns: 5, checkInDates: ['2026-12-01'] });
  page.checkIn();
  expect(checkInData().consecutiveDays).toBe(1);
});

it('打开页面时，断签的连续天数显示为 0', () => {
  wx.__storage.set('checkInData', { lastCheckInDate: '2026-12-01', consecutiveDays: 5, totalCheckIns: 5, checkInDates: ['2026-12-01'] });
  page.onLoad();
  expect(page.data.consecutiveDays).toBe(0);
  expect(page.data.streakMessage).toBe('开始连续签到吧！');
});

it('跨零点回到页面时 onShow 重新加载状态', () => {
  wx.__storage.set('checkInData', { lastCheckInDate: '2026-12-09', consecutiveDays: 1, totalCheckIns: 1, checkInDates: ['2026-12-09'] });
  expect(page.data.todayCheckedIn).toBe(false);
  page.onShow();
  expect(page.data.todayCheckedIn).toBe(true);
});

it('checkInData 存储损坏时回退默认值，不抛错', () => {
  wx.__storage.set('checkInData', 'garbage');
  expect(() => page.onLoad()).not.toThrow();
  expect(page.data.totalCheckIns).toBe(0);
  page.checkIn();
  expect(checkInData().totalCheckIns).toBe(1);
});

it('不再依赖 school-data，提示文案与实际激励一致', () => {
  const dir = path.resolve(__dirname, '../../../miniprogram/pages/activities');
  expect(fs.readFileSync(path.join(dir, 'check-in.js'), 'utf8')).not.toContain('school-data');
  const wxml = fs.readFileSync(path.join(dir, 'check-in.wxml'), 'utf8');
  expect(wxml).toContain('每日签到 +10 积分');
  expect(wxml).toContain('头像商店兑换专属鸟类头像');
  expect(wxml).not.toContain('连续签到可获得徽章奖励');
});
```

- [ ] **Step 2: 运行，确认失败**

Run: `npx jest tests/pages/activities/check-in.test.js`
Expected: FAIL。第 1 个用例得到 `'2026-12-08'`；涉及 `onShow`、损坏存储的用例报 `not a function` 或抛错。

- [ ] **Step 3: 改 `check-in.js`**

- 引入 `require('../../utils/date-utils')` 的三个函数；删除未使用的 `require('../../utils/school-data')`。
- 新增 `readCheckInData()`：从 `wx.getStorageSync('checkInData')` 读取，仅当它是对象、`checkInDates` 是数组、`totalCheckIns` 与 `consecutiveDays` 是有限数字时原样返回，否则返回默认值（见 Interfaces）。
- `loadCheckInData()`：`today` 用 `formatLocalDate()`；`todayCheckedIn = checkInDates.includes(today)`；展示的 `consecutiveDays` 用 `getEffectiveStreak(checkInData.lastCheckInDate, checkInData.consecutiveDays)`。
- `checkIn()`：先 `readCheckInData()`，若 `checkInDates` 已包含 `today` 则提示「今天已签到」并返回（以存储为准，不依赖 `this.data.todayCheckedIn`）；连续天数为「上次签到是昨天（`getRelativeLocalDate(-1)`）则加一，否则为 1」；其余逻辑与提示文案不变。
- 新增 `onShow() { this.loadCheckInData(); }`。

- [ ] **Step 4: 改 `check-in.wxml` 的「签到奖励」三条**

```xml
<text class="tip-item">• 每日签到 +10 积分</text>
<text class="tip-item">• 积分可在头像商店兑换专属鸟类头像</text>
<text class="tip-item">• 培养观鸟好习惯</text>
```

- [ ] **Step 5: 运行，确认通过**

Run: `npx jest tests/pages/activities/check-in.test.js tests/wxml.test.js`
Expected: PASS，2 suites，日期用例 8 个全过

- [ ] **Step 6: 提交**

```bash
git add miniprogram/pages/activities/check-in.js miniprogram/pages/activities/check-in.wxml tests/pages/activities/check-in.test.js
git commit -m "fix(miniprogram): 每日签到改用本地日期，修复凌晨签到记错天与断签不归零"
```

---

### Task 5: 云开发显式配置

**Files:**
- Create: `miniprogram/utils/config.js`
- Modify: `miniprogram/app.js`
- Test: `tests/utils/config.test.js`、`tests/app.test.js`

**Interfaces:**
- Produces（Task 11 依赖）:

```js
// miniprogram/utils/config.js
CONFIG = { cloudEnabled: false, cloudEnvId: '' }
isCloudEnabled(): boolean     // Boolean(CONFIG.cloudEnabled && CONFIG.cloudEnvId)
getCloudEnvId(): string
module.exports = { CONFIG, isCloudEnabled, getCloudEnvId }
```

- [ ] **Step 1: 写失败测试 `tests/utils/config.test.js`**

```js
const { installWxMock, loadModule } = require('../helpers/wx-mock');
let config;
beforeEach(() => { installWxMock(); config = loadModule('miniprogram/utils/config'); });

it('默认关闭云开发', () => {
  expect(config.isCloudEnabled()).toBe(false);
  expect(config.getCloudEnvId()).toBe('');
});

it('开关打开且填了环境 ID 才启用', () => {
  config.CONFIG.cloudEnabled = true;
  expect(config.isCloudEnabled()).toBe(false);
  config.CONFIG.cloudEnvId = 'env-123';
  expect(config.isCloudEnabled()).toBe(true);
  expect(config.getCloudEnvId()).toBe('env-123');
  config.CONFIG.cloudEnabled = false;
  expect(config.isCloudEnabled()).toBe(false);
});
```

- [ ] **Step 2: 写失败测试 `tests/app.test.js`**

```js
const { installWxMock, captureApp, createAppInstance, loadModule } = require('./helpers/wx-mock');
let wx, app, config;
const enableCloud = () => { config.CONFIG.cloudEnabled = true; config.CONFIG.cloudEnvId = 'env-123'; };
beforeEach(() => {
  wx = installWxMock(); config = loadModule('miniprogram/utils/config');
  app = createAppInstance(captureApp('miniprogram/app'));
});

it('未开启云开发时不调用 wx.cloud.init', () => { app.onLaunch(); expect(wx.cloud.init).not.toHaveBeenCalled(); });
it('开启后用配置的环境 ID 初始化', () => { enableCloud(); app.onLaunch(); expect(wx.cloud.init).toHaveBeenCalledWith({ env: 'env-123', traceUser: true }); });
it('基础库不支持云开发时不抛错', () => { enableCloud(); delete wx.cloud; expect(() => app.onLaunch()).not.toThrow(); });
it('启动时初始化积分与头像系统', () => { app.onLaunch(); expect(wx.__storage.has('avatar-system')).toBe(true); });
```

- [ ] **Step 3: 运行，确认失败**

Run: `npx jest tests/utils/config.test.js tests/app.test.js`
Expected: FAIL，`Cannot find module` 指向 `config`

- [ ] **Step 4: 实现 `config.js`，改 `app.js`**

`app.js` 里把「`if (!wx.cloud) { console.error(…) } else { wx.cloud.init({ env: 'release-env', … }) }`」整段换成：

```js
if (isCloudEnabled() && wx.cloud) {
  wx.cloud.init({ env: getCloudEnvId(), traceUser: true });
} else {
  console.log('云开发未启用，使用本地数据');
}
```

源码中不得再出现 `release-env`。

- [ ] **Step 5: 运行，确认通过**

Run: `npx jest tests/utils/config.test.js tests/app.test.js`
Expected: PASS，2 suites，6 tests

- [ ] **Step 6: 提交**

```bash
git add miniprogram/utils/config.js miniprogram/app.js tests/utils/config.test.js tests/app.test.js
git commit -m "feat(miniprogram): 云开发改为显式配置，默认本地模式"
```

---

### Task 6: 观鸟点统一数据源

**Files:**
- Rewrite: `miniprogram/utils/birdingSpots.js`
- Test: `tests/utils/birdingSpots.test.js`

**Interfaces:**
- Produces（Task 7、11、12 依赖）:

```js
SHENZHEN_BIRDING_SPOTS: Spot[]                              // 6 个，顺序即列表展示顺序
getAllSpots(): Spot[]                                       // 浅拷贝列表
findSpotByName(spotName): Spot | null
matchesSpot(locationName, spotOrName): boolean              // spotOrName 可为 Spot 对象或名称字符串
module.exports = { SHENZHEN_BIRDING_SPOTS, getAllSpots, findSpotByName, matchesSpot }
```

`Spot` 的字段固定为：`id`、`name`、`aliases`、`location`、`coordinates: { latitude, longitude }`、`radius`、`area`、`openingHours`、`transportation`、`habitat`、`description`、`features`、`bestBirdingTime`、`hotspots`、`observationTips`、`rating`、`special_species`、`ecology: { habitat, vegetation, seasonalFeatures, conservationStatus }`。现有导出 `SPOT_MARKER_ID_BASE` 没有任何使用方，一并删除。

- [ ] **Step 1: 写失败测试 `tests/utils/birdingSpots.test.js`**

```js
const { installWxMock, loadModule } = require('../helpers/wx-mock');
let spots;
beforeEach(() => { installWxMock(); spots = loadModule('miniprogram/utils/birdingSpots'); });

const SPOT_NAMES = ['深圳湾公园', '福田红树林生态公园', '华侨城国家湿地公园', '内伶仃福田国家级自然保护区', '仙湖植物园', '东湖公园'];
const REQUIRED_KEYS = ['id', 'name', 'aliases', 'location', 'coordinates', 'radius', 'area', 'openingHours', 'transportation',
  'habitat', 'description', 'features', 'bestBirdingTime', 'hotspots', 'observationTips', 'rating', 'special_species', 'ecology'];
const STRING_KEYS = ['name', 'location', 'area', 'openingHours', 'transportation', 'habitat', 'description', 'features',
  'bestBirdingTime', 'hotspots', 'observationTips'];

it('统一维护 6 个观鸟点，顺序固定', () => {
  expect(spots.SHENZHEN_BIRDING_SPOTS.map(s => s.name)).toEqual(SPOT_NAMES);
  expect(spots.SHENZHEN_BIRDING_SPOTS.map(s => s.id)).toEqual([1, 2, 3, 4, 5, 6]);
});

it('每个观鸟点字段完整、类型正确', () => {
  spots.SHENZHEN_BIRDING_SPOTS.forEach(s => {
    expect(Object.keys(s).sort()).toEqual([...REQUIRED_KEYS].sort());
    STRING_KEYS.forEach(k => expect(typeof s[k]).toBe('string'));
    expect(Array.isArray(s.aliases)).toBe(true);
    expect(Number.isFinite(s.coordinates.latitude) && Number.isFinite(s.coordinates.longitude)).toBe(true);
    expect(typeof s.rating).toBe('number');
    expect(s.special_species.length).toBeGreaterThan(0);
    expect(Object.keys(s.ecology).sort()).toEqual(['conservationStatus', 'habitat', 'seasonalFeatures', 'vegetation']);
  });
});

it('公园详情挂在正确的观鸟点上', () => {
  expect(spots.SHENZHEN_BIRDING_SPOTS[3].location).toBe('深圳市福田区红树林路1号');   // id 4 取自页面里「福田红树林自然保护区」那一项
  expect(spots.SHENZHEN_BIRDING_SPOTS[1].rating).toBe(5);                             // id 2 由页面默认列表整理而来
  expect(spots.SHENZHEN_BIRDING_SPOTS[1].transportation).toBe('地铁3号线益田站D出口 / 7号线沙尾站B出口');
});

it('findSpotByName：规范名、别名、子串、未知', () => {
  expect(spots.findSpotByName('深圳湾公园').id).toBe(1);
  expect(spots.findSpotByName('福田红树林生态公园').id).toBe(2);
  expect(spots.findSpotByName('福田红树林自然保护区').id).toBe(4);   // 国家级保护区的通俗简称
  expect(spots.findSpotByName('华侨城湿地').id).toBe(3);               // 子串兜底
  expect(spots.findSpotByName('不存在公园')).toBeNull();
  expect(spots.findSpotByName('')).toBeNull();
});

it('matchesSpot：生态公园与国家级保护区是两个地点，互不匹配', () => {
  expect(spots.matchesSpot('福田红树林生态公园', '福田红树林生态公园')).toBe(true);
  expect(spots.matchesSpot('福田红树林生态公园', '福田红树林自然保护区')).toBe(false);
  expect(spots.matchesSpot('内伶仃福田国家级自然保护区', '福田红树林自然保护区')).toBe(true);
  expect(spots.matchesSpot('深圳湾公园地铁站南侧滩涂', '深圳湾公园')).toBe(true);    // 记录地点名包含观鸟点名
  expect(spots.matchesSpot('深圳湾公园', spots.SHENZHEN_BIRDING_SPOTS[0])).toBe(true); // 支持传对象
  expect(spots.matchesSpot('莲花山公园', '深圳湾公园')).toBe(false);
  expect(spots.matchesSpot('深圳湾公园', '不存在公园')).toBe(false);
});

it('getAllSpots 返回副本，修改不影响源数据', () => {
  spots.getAllSpots()[0].name = '被改掉的名称';
  expect(spots.SHENZHEN_BIRDING_SPOTS[0].name).toBe('深圳湾公园');
});
```

- [ ] **Step 2: 运行，确认失败**

Run: `npx jest tests/utils/birdingSpots.test.js`
Expected: FAIL，`findSpotByName is not a function`

- [ ] **Step 3: 重写 `miniprogram/utils/birdingSpots.js` 的数据**

把 `miniprogram/pages/birding-spots/birding-spots.js` 的 `onLoad` 里那 5 个带 `id` 的条目，与现有 `utils/birdingSpots.js` 里带 `habitat` / `special_species` / `radius` 的 5 个条目，按下表合并成 6 个对象。公园详情字段（`location`、`description`、`area`、`openingHours`、`transportation`、`features`、`bestBirdingTime`、`hotspots`、`observationTips`、`rating`、`ecology`）原样搬入，不新写事实；坐标以现有 `utils/birdingSpots.js` 为准。

| id | `name` | `aliases` | 公园详情来源 | `habitat` / `special_species` / `radius` |
|----|--------|-----------|--------------|------------------------------------------|
| 1 | 深圳湾公园 | `[]` | 页面 `onLoad` 列表的同名条目 | 取现有 `utils/birdingSpots.js` 同名条目 |
| 2 | 福田红树林生态公园 | `[]` | 下方给定对象 | 同上 |
| 3 | 华侨城国家湿地公园 | `['华侨城湿地公园']` | 页面 `onLoad` 列表的同名条目 | 同上 |
| 4 | 内伶仃福田国家级自然保护区 | `['福田红树林自然保护区', '内伶仃福田自然保护区']` | 页面 `onLoad` 列表里 `name` 为「福田红树林自然保护区」的条目，`name` 改为规范名 | 同上 |
| 5 | 仙湖植物园 | `[]` | 页面 `onLoad` 列表的同名条目 | 同上 |
| 6 | 东湖公园 | `['深圳东湖公园']` | 页面 `onLoad` 列表的同名条目 | `'城市湖泊湿地'` / `['鹭类', '黑水鸡']` / `1.5` |

id 6 的 `habitat` 与 `special_species` 取自该园现有文案（`features` 的第一段、`hotspots` 里的鸟种）；`radius` 没有现成值，暂取 `1.5`，只有云函数按坐标查询时会用到。id 2 没有现成的富内容，字段全部由页面 `data` 默认列表里的同名条目整理而来（`area`、`openingHours` 留空串，页面已有「未知」「详见公园公告」兜底）：

```js
{
  id: 2,
  name: '福田红树林生态公园',
  aliases: [],
  location: '深圳市福田区',
  coordinates: { latitude: 22.483333, longitude: 113.950000 },
  radius: 1.2,
  area: '',
  openingHours: '',
  transportation: '地铁3号线益田站D出口 / 7号线沙尾站B出口',
  habitat: '红树林湿地',
  description: '与香港米埔自然保护区一河之隔，同属深圳湾生态系统核心。红雨湖的生态浮岛是秋季观鸟的好地方，吸引大量水鸟在此栖息。',
  features: '红树林湿地，与香港米埔自然保护区一河之隔，同属深圳湾生态系统核心',
  bestBirdingTime: '全年，春秋迁徙季节最佳',
  hotspots: '红雨湖生态浮岛',
  observationTips: '携带望远镜，保持安静，不投喂鸟类。',
  rating: 5,
  special_species: ['黑脸琵鹭', '白肩雕', '黄胸鹀', '苍鹭'],
  ecology: {
    habitat: '红树林湿地',
    vegetation: '红树林',
    seasonalFeatures: '秋季观鸟的好地方，吸引大量水鸟栖息',
    conservationStatus: '与香港米埔自然保护区一河之隔，同属深圳湾生态系统核心'
  }
}
```

- [ ] **Step 4: 实现三个函数**

- `findSpotByName(spotName)`：入参不是非空字符串 → `null`；依次尝试「`name` 精确相等」「`aliases` 中精确相等」「`name` / `aliases` 与入参互为子串」，每种方式内按数组顺序取第一个。
- `matchesSpot(locationName, spotOrName)`：`locationName` 不是非空字符串 → `false`；`spotOrName` 是对象直接用，是字符串则走 `findSpotByName`，找不到 → `false`；`locationName` 与该点的 `name` 或任一 `alias` 相等、或互为子串 → `true`。

- [ ] **Step 5: 运行，确认通过**

Run: `npx jest tests/utils/birdingSpots.test.js`
Expected: PASS，6 tests

- [ ] **Step 6: 提交**

```bash
git add miniprogram/utils/birdingSpots.js tests/utils/birdingSpots.test.js
git commit -m "feat(miniprogram): 观鸟点收敛为统一数据源（6 点 + 别名匹配）"
```

### Task 7: 图片校验与鸟类观察数据统一

**Files:**
- Create: `miniprogram/utils/image-utils.js`
- Modify: `miniprogram/utils/birdData.js`
- Delete: `miniprogram/images/Hua_Mei.jpeg`
- Test: `tests/utils/birdData.test.js`

**Interfaces:**
- Consumes: Task 6 的 `birdingSpots`（仅测试中校验覆盖率）。
- Produces（Task 8、11 依赖）:

```js
// miniprogram/utils/image-utils.js
DEFAULT_BIRD_IMAGE = '/images/default-bird.jpg'
normalizeBirdImageUrl(imageUrl): string    // 允许 http(s):// 或 /images/<相对路径>.(jpg|jpeg|png|gif)，不区分大小写；
                                           // 拒绝 WebP、相对路径穿越（..）、空值与其他路径，不合法一律回退 DEFAULT_BIRD_IMAGE
module.exports = { DEFAULT_BIRD_IMAGE, normalizeBirdImageUrl }

// miniprogram/utils/birdData.js
realBirdObservations: BirdObservation[]    // 10 条：原 9 条（画眉已修）+ 新增 id 10 东湖公园苍鹭
getIdentifiableBirds(): BirdObservation[]  // 过滤 hasDistinctPhoto !== false 并按 species 去重（8 条），元素为浅拷贝
module.exports = { realBirdObservations, getIdentifiableBirds }
```

- [ ] **Step 1: 写失败测试 `tests/utils/birdData.test.js`**

```js
const fs = require('fs'), path = require('path');
const { installWxMock, loadModule } = require('../helpers/wx-mock');
const REPO_ROOT = path.resolve(__dirname, '../..');
let imageUtils, birdData, spots;
beforeEach(() => {
  installWxMock();
  imageUtils = loadModule('miniprogram/utils/image-utils');
  birdData = loadModule('miniprogram/utils/birdData');
  spots = loadModule('miniprogram/utils/birdingSpots');
});

it('normalizeBirdImageUrl：接受合法本地图与外链，拒绝 WebP 和非法路径', () => {
  const fallback = '/images/default-bird.jpg';
  expect(imageUtils.DEFAULT_BIRD_IMAGE).toBe(fallback);
  expect(imageUtils.normalizeBirdImageUrl('/images/alba.jpg')).toBe('/images/alba.jpg');
  expect(imageUtils.normalizeBirdImageUrl('/images/Black_faced_spoonbill.JPEG')).toBe('/images/Black_faced_spoonbill.JPEG');
  expect(imageUtils.normalizeBirdImageUrl('images/alba.jpg')).toBe('/images/alba.jpg');    // 无前导斜杠时自动补齐
  expect(imageUtils.normalizeBirdImageUrl('https://example.com/a.jpg')).toBe('https://example.com/a.jpg');
  ['', null, '/images/a.' + 'webp', '/images/no-ext', '/images/../app.js', '/other/a.jpg'].forEach(bad => {
    expect(imageUtils.normalizeBirdImageUrl(bad)).toBe(fallback);
  });
});

it('所有观察记录的图片路径合法、无 WebP、磁盘文件存在', () => {
  expect(birdData.realBirdObservations.length).toBe(10);
  birdData.realBirdObservations.forEach(bird => {
    expect(imageUtils.normalizeBirdImageUrl(bird.imageUrl)).toBe(bird.imageUrl);
    expect(bird.imageUrl).not.toMatch(/webp/i);
    expect(fs.existsSync(path.join(REPO_ROOT, 'miniprogram', bird.imageUrl))).toBe(true);
  });
  expect(fs.existsSync(path.join(REPO_ROOT, 'miniprogram/images/Hua_Mei.jpeg'))).toBe(false);
});

it('画眉简介已修正，并标记为无独立实拍图', () => {
  const huamei = birdData.realBirdObservations.find(b => b.id === 9);
  expect(huamei.species).toBe('画眉');
  expect(huamei.description).not.toContain('凤凰山');
  expect(huamei.description).not.toContain('宝安区');
  expect(huamei.imageUrl).toBe('/images/default-bird.jpg');
  expect(huamei.hasDistinctPhoto).toBe(false);
});

it('6 个推荐观鸟点各自至少匹配到一条观察记录', () => {
  spots.SHENZHEN_BIRDING_SPOTS.forEach(spot => {
    const matched = birdData.realBirdObservations.filter(b => spots.matchesSpot(b.locationName, spot));
    expect({ spot: spot.name, count: matched.length }).toEqual({ spot: spot.name, count: expect.any(Number) });
    expect(matched.length).toBeGreaterThan(0);
  });
});

it('getIdentifiableBirds 返回 8 种各具独立实拍图的去重鸟类', () => {
  const pool = birdData.getIdentifiableBirds();
  expect(pool.length).toBe(8);
  expect(new Set(pool.map(b => b.species)).size).toBe(8);
  expect(new Set(pool.map(b => b.imageUrl)).size).toBe(8);
  expect(pool.find(b => b.species === '画眉')).toBeUndefined();
});
```

- [ ] **Step 2: 运行，确认失败**

Run: `npx jest tests/utils/birdData.test.js`
Expected: FAIL，`Cannot find module` 指向 `image-utils`

- [ ] **Step 3: 实现 `miniprogram/utils/image-utils.js`**

`normalizeBirdImageUrl(imageUrl)`：非字符串或空串 → `DEFAULT_BIRD_IMAGE`；`http://` / `https://` 开头（非 WebP）原样返回；否则先去首尾空白，没前导 `/` 的补 `/`；要求 `/^\/images\/(?!.*\.\.)[^?#]+\.(jpg|jpeg|png|gif)$/i` 匹配才返回，否则 `DEFAULT_BIRD_IMAGE`。源码里不要写 `.webp` 字面量。

- [ ] **Step 4: 删掉 `miniprogram/images/Hua_Mei.jpeg`，更新 `miniprogram/utils/birdData.js`**

```bash
git rm miniprogram/images/Hua_Mei.jpeg
```

修改 `miniprogram/utils/birdData.js`：
1. `id: 9`（画眉）：`imageUrl` 改为 `'/images/default-bird.jpg'`，新增 `hasDistinctPhoto: false`，`description` 改为：`"中型林鸟，体羽棕褐色，最具辨识度的特征是白色眼圈并向后延伸成白色眉纹。善鸣，声音洪亮婉转，多栖息于山地灌丛与次生林中，在深圳山林公园常见。"`
2. 数组末尾新增 `id: 10`（东湖公园苍鹭示例记录）：`species: "苍鹭"`、`scientificName: "Ardea cinerea"`、`commonName: "苍鹭"`、`location: { latitude: 22.539000, longitude: 114.103000 }`、`locationName: "东湖公园"`、`date: "2026-05-20"`、`time: "07:15"`、`habitat: "城市湖泊湿地"`、`season: "冬季及春秋"`、`description: "大型涉禽，常在东湖公园湖岸浅水区与芦苇湿地边静立守候，捕食鱼虾与水生小动物。"`、`imageUrl: "/images/Ardea_cinerea.jpg"`、`observer: "深圳观鸟爱好者"`、`confidence: 0.90`。
3. 新增并导出 `getIdentifiableBirds()`：过滤 `hasDistinctPhoto !== false`，按 `species` 首次出现去重，每个元素做浅拷贝。

- [ ] **Step 5: 运行，确认通过**

Run: `npx jest tests/utils/birdData.test.js`
Expected: PASS，5 tests

- [ ] **Step 6: 提交**

```bash
git add miniprogram/utils/image-utils.js miniprogram/utils/birdData.js tests/utils/birdData.test.js
git commit -m "fix(miniprogram): 新增图片校验，修正画眉数据、补东湖公园记录并去重识别池"
```

---

### Task 8: 识别挑战改用单一数据源、修复防连点与重抽

**Files:**
- Modify: `miniprogram/pages/activities/identification-game.js`
- Delete: `miniprogram/utils/completeBirdData.js`
- Test: `tests/pages/activities/identification-game.test.js`

**Interfaces:**
- Consumes: Task 3 的 `formatLocalDate`；Task 7 的 `getIdentifiableBirds`、`DEFAULT_BIRD_IMAGE`；Task 1 的测试桩。
- Produces: 无新增外部接口。删除未调用的 `filterBirdsByDifficulty` 与 `getSampleBirdData`（数据源已可靠）。

- [ ] **Step 1: 写失败测试 `tests/pages/activities/identification-game.test.js`**

```js
const ORIGINAL_TZ = process.env.TZ; process.env.TZ = 'Asia/Shanghai';
const fs = require('fs'), path = require('path');
const { installWxMock, capturePage, createPageInstance } = require('../../helpers/wx-mock');
const BEIJING_0030 = new Date('2026-12-08T16:30:00Z');
let wx, page;
const correctOpt = () => page.data.options.find(o => o.originalId === page.data.currentBird.id);
const wrongOpt = () => page.data.options.find(o => o.originalId !== page.data.currentBird.id);
const pick = (opt) => page.selectAnswer({ currentTarget: { dataset: { id: opt.optionId } } });
beforeEach(() => {
  jest.useFakeTimers(); jest.setSystemTime(BEIJING_0030);
  wx = installWxMock();
  global.getApp = () => ({ globalData: {} });
  page = createPageInstance(capturePage('miniprogram/pages/activities/identification-game'));
  page.onLoad({});
});
afterEach(() => { delete global.getApp; jest.useRealTimers(); });

it('每局抽 4 道不重复鸟种，每题 4 个不重复选项，均含唯一正确项且无 WebP', () => {
  expect(page.data.gameBirds.length).toBe(4);
  expect(new Set(page.data.gameBirds.map(b => b.species)).size).toBe(4);
  page.data.gameBirds.forEach(b => expect(b.imageUrl).not.toMatch(/webp/i));
  expect(page.data.options.length).toBe(4);
  expect(new Set(page.data.options.map(o => o.commonName)).size).toBe(4);
  expect(correctOpt()).toBeDefined();
});

it('1500ms 延迟内连点两次只记一题分数、只推进一题', () => {
  const c = correctOpt();
  pick(c); pick(c);
  expect(page.data.score).toBe(1);
  expect(page.data.questionResults.length).toBe(1);
  jest.advanceTimersByTime(1500);
  expect(page.data.currentQuestion).toBe(1);
});

it('答完 4 题结算，完赛积分 key 使用本地日期', () => {
  for (let i = 0; i < 4; i++) { pick(correctOpt()); jest.advanceTimersByTime(1500); }
  expect(page.data.gameCompleted).toBe(true);
  expect(page.data.score).toBe(4);
  expect(wx.__storage.get('points-system').earnedKeys).toHaveProperty('game-finish:identification:2026-12-09');
});

it('restartGame 清掉未触发的定时器，并重新随机抽题', () => {
  pick(wrongOpt());   // 挂起 1500ms 定时器
  page.restartGame();
  jest.advanceTimersByTime(2000);
  expect(page.data.currentQuestion).toBe(0);
  const firstRun = page.data.gameBirds.map(b => b.id).join(',');
  let changed = false;
  for (let i = 0; i < 20 && !changed; i++) { page.restartGame(); changed = page.data.gameBirds.map(b => b.id).join(',') !== firstRun; }
  expect(changed).toBe(true);   // 8 选 4 共 70 种组合，20 次全相同的概率可忽略
});

it('onUnload 清理未触发的定时器，离开后不再改页面状态', () => {
  pick(correctOpt());
  page.onUnload();
  jest.advanceTimersByTime(2000);
  expect(page.data.currentQuestion).toBe(0);
});

it('图片加载失败时回退默认图，已是默认图时不再重复 setData', () => {
  page.setData.mockClear();
  page.onImageError();
  expect(page.data.currentBird.imageUrl).toBe('/images/default-bird.jpg');
  page.setData.mockClear();
  page.onImageError();
  expect(page.setData).not.toHaveBeenCalled();
});

it('completeBirdData.js 已删除且源码无残留引用', () => {
  const root = path.resolve(__dirname, '../../..');
  expect(fs.existsSync(path.join(root, 'miniprogram/utils/completeBirdData.js'))).toBe(false);
  expect(fs.readFileSync(path.join(root, 'miniprogram/pages/activities/identification-game.js'), 'utf8')).not.toContain('completeBirdData');
});
```

- [ ] **Step 2: 运行，确认失败**

Run: `npx jest tests/pages/activities/identification-game.test.js`
Expected: FAIL（连点得分 2、日期 key 为 `2026-12-08`、`onUnload` 不存在、`completeBirdData.js` 仍存在等）

- [ ] **Step 3: 删 `completeBirdData.js`，改 `identification-game.js`**

```bash
git rm miniprogram/utils/completeBirdData.js
```

修改 `miniprogram/pages/activities/identification-game.js`：
- 引入 `getIdentifiableBirds`、`DEFAULT_BIRD_IMAGE`、`formatLocalDate`；不再引用 `completeBirdData` 和 `getApp()`；删 `filterBirdsByDifficulty`、`getSampleBirdData`。
- `selectRandomBirds` 用 Fisher-Yates 洗牌（`sort(() => 0.5 - Math.random())` 有偏置，且 `restartGame` 依赖真随机）。`generateOptions` 里的洗牌同样改用 Fisher-Yates。
- `initGame()`：直接调用 `getIdentifiableBirds()`，重置 `currentQuestion: 0`、`score: 0`、`gameCompleted: false`、`showResult: false`、`selectedAnswerId: ''`、`questionResults: []`、`completedProgress: 0`，置 `this._answering = false`，抽 4 题后调 `nextQuestion()`。
- `selectAnswer(e)`：入口判断 `if (this._answering || this.data.showResult) return; this._answering = true;`；`selectedBird` 找不到时解锁返回；定时器句柄存到 `this._nextTimer`，回调执行前先清零 `this._nextTimer = null` 和 `this._answering = false`。
- `endGame()`：`today` 用 `formatLocalDate()`。
- `restartGame()`：调 `this.clearNextTimer()`，再调 `this.initGame()` 重新抽题。
- 新增 `clearNextTimer()` 与 `onUnload() { this.clearNextTimer(); }`。
- `onImageError()`：仅当 `this.data.currentBird && this.data.currentBird.imageUrl !== DEFAULT_BIRD_IMAGE` 时 `this.setData({ 'currentBird.imageUrl': DEFAULT_BIRD_IMAGE })`。

- [ ] **Step 4: 运行，确认通过**

Run: `npx jest tests/pages/activities/identification-game.test.js`
Expected: PASS，7 tests

- [ ] **Step 5: 提交**

```bash
git add miniprogram/pages/activities/identification-game.js tests/pages/activities/identification-game.test.js
git commit -m "fix(miniprogram): 识别挑战改用去重鸟类源，移除 completeBirdData 并防连点"
```

---

### Task 9: 知识问答修复防连点、本地日期与进度显示

**Files:**
- Modify: `miniprogram/pages/activities/knowledge-quiz.js`、`miniprogram/pages/activities/knowledge-quiz.wxml`
- Test: `tests/pages/activities/knowledge-quiz.test.js`

**Interfaces:**
- Consumes: Task 3 的 `formatLocalDate`；Task 1 的测试桩。
- Produces: 无新增外部接口。

- [ ] **Step 1: 写失败测试 `tests/pages/activities/knowledge-quiz.test.js`**

```js
const ORIGINAL_TZ = process.env.TZ; process.env.TZ = 'Asia/Shanghai';
const fs = require('fs'), path = require('path');
const { installWxMock, capturePage, createPageInstance } = require('../../helpers/wx-mock');
const BEIJING_0030 = new Date('2026-12-08T16:30:00Z');
let wx, page;
const answerRight = () => page.selectAnswer({ currentTarget: { dataset: { answer: page.data.currentQuestionData.correctAnswer } } });
beforeEach(() => {
  jest.useFakeTimers(); jest.setSystemTime(BEIJING_0030);
  wx = installWxMock(); page = createPageInstance(capturePage('miniprogram/pages/activities/knowledge-quiz'));
  page.onLoad({});
});
afterEach(() => jest.useRealTimers());

it('2000ms 延迟内连点只计一次分、只推进一题', () => {
  answerRight(); answerRight();
  expect(page.data.score).toBe(1);
  jest.advanceTimersByTime(2000);
  expect(page.data.currentQuestion).toBe(1);
});

it('答完所有题后完赛积分使用本地日期', () => {
  const total = page.data.questions.length;
  for (let i = 0; i < total; i++) { answerRight(); jest.advanceTimersByTime(2000); }
  expect(page.data.quizCompleted).toBe(true);
  expect(page.data.score).toBe(total);
  expect(wx.__storage.get('points-system').earnedKeys).toHaveProperty('game-finish:quiz:2026-12-09');
});

it('restartQuiz 与 onUnload 清理挂起的定时器', () => {
  answerRight(); page.restartQuiz(); jest.advanceTimersByTime(2500);
  expect(page.data.currentQuestion).toBe(0);
  answerRight(); page.onUnload(); jest.advanceTimersByTime(2500);
  expect(page.data.currentQuestion).toBe(0);
});

it('进度文案在第 1 题显示 1/N，完成态显示 N/N', () => {
  const wxml = fs.readFileSync(path.resolve(__dirname, '../../../miniprogram/pages/activities/knowledge-quiz.wxml'), 'utf8');
  expect(wxml).toContain('{{quizCompleted ? questions.length : currentQuestion + 1}} / {{questions.length}}');
  expect(wxml).not.toContain('>{{currentQuestion}} / {{questions.length}}<');
});
```

- [ ] **Step 2: 运行，确认失败**

Run: `npx jest tests/pages/activities/knowledge-quiz.test.js`
Expected: FAIL（连点得分 2、日期 key 为 `2026-12-08`、`onUnload` 不存在、WXML 仍是 `{{currentQuestion}} / {{questions.length}}`）

- [ ] **Step 3: 改 `knowledge-quiz.js` 与 `knowledge-quiz.wxml`**

- `knowledge-quiz.js`：引入 `formatLocalDate`；加 `this._answering`、`this._nextTimer`、`clearNextTimer()`、`onUnload()`（同 Task 8 模式）；`restartQuiz()` 先清定时器并置 `this._answering = false`；`endQuiz()` 用 `formatLocalDate()`；`generateQuestions` 的洗牌不原地修改源数组。
- `knowledge-quiz.wxml` 第 10 行：`{{currentQuestion}} / {{questions.length}}` 改为 `{{quizCompleted ? questions.length : currentQuestion + 1}} / {{questions.length}}`。

- [ ] **Step 4: 运行，确认通过**

Run: `npx jest tests/pages/activities/knowledge-quiz.test.js tests/wxml.test.js`
Expected: PASS，2 suites

- [ ] **Step 5: 提交**

```bash
git add miniprogram/pages/activities/knowledge-quiz.js miniprogram/pages/activities/knowledge-quiz.wxml tests/pages/activities/knowledge-quiz.test.js
git commit -m "fix(miniprogram): 知识问答防连点、改用本地日期并修正进度显示"
```

---

### Task 10: 观鸟学堂防错加固与文案修正

**Files:**
- Modify: `miniprogram/pages/birding-school/level-detail/level-detail.js`
- Modify: `miniprogram/pages/birding-school/school-home/school-home.js`、`miniprogram/pages/birding-school/school-home/school-home.wxml`
- Test: `tests/pages/birding-school/school-pages.test.js`

**Interfaces:**
- Consumes: 现有 `miniprogram/utils/school-data.js`；Task 1 的测试桩。
- Produces: 无新增外部接口。

- [ ] **Step 1: 写失败测试 `tests/pages/birding-school/school-pages.test.js`**

```js
const fs = require('fs'), path = require('path');
const { installWxMock, capturePage, createPageInstance } = require('../../helpers/wx-mock');
let wx, levelPage, homePage;
beforeEach(() => {
  jest.useFakeTimers(); wx = installWxMock();
  levelPage = createPageInstance(capturePage('miniprogram/pages/birding-school/level-detail/level-detail'));
  homePage = createPageInstance(capturePage('miniprogram/pages/birding-school/school-home/school-home'));
});
afterEach(() => jest.useRealTimers());

it('无效 levelId 时提示并返回，不抛错', () => {
  expect(() => levelPage.onLoad({ levelId: 'no-such-level' })).not.toThrow();
  expect(wx.showToast).toHaveBeenCalledWith(expect.objectContaining({ icon: 'none' }));
  expect(wx.navigateBack).toHaveBeenCalled();
});

it('800ms 切题延迟内重复收到 answer 事件只推进一题；onUnload 清理定时器', () => {
  levelPage.onLoad({ levelId: 'eq-1' });
  levelPage.onQuestionAnswer({ detail: { answer: 'A' } });
  levelPage.onQuestionAnswer({ detail: { answer: 'B' } });
  jest.advanceTimersByTime(800);
  expect(levelPage.data.currentQuestionIndex).toBe(1);
  expect(levelPage.data.answers[0]).toBe('A');
  levelPage.onQuestionAnswer({ detail: { answer: ['a'] } });
  levelPage.onUnload();
  jest.advanceTimersByTime(1000);
  expect(levelPage.data.currentQuestionIndex).toBe(1);
});

it('level-detail 定义 onImageError，题图加载失败时隐藏该图而不是换成鸟类照片', () => {
  levelPage.onLoad({ levelId: 'eq-1' });
  levelPage.setData({ 'questions[0].image': '/images/broken.jpg' });
  expect(typeof levelPage.onImageError).toBe('function');
  levelPage.onImageError();
  expect(levelPage.data.questions[0].image).toBeNull();
});

it('school-home：只在 onShow 加载，不与 onLoad 重复；提示文案为「观鸟大师」', () => {
  const spy = jest.spyOn(homePage, 'loadTopics');
  homePage.onLoad(); homePage.onShow();
  expect(spy).toHaveBeenCalledTimes(1);
  const wxml = fs.readFileSync(path.resolve(__dirname, '../../../miniprogram/pages/birding-school/school-home/school-home.wxml'), 'utf8');
  expect(wxml).toContain('完成全部 12 关可解锁「观鸟大师」称号');
  expect(wxml).not.toContain('观鸟学者');
});
```

- [ ] **Step 2: 运行，确认失败**

Run: `npx jest tests/pages/birding-school/school-pages.test.js`
Expected: FAIL（无效 `levelId` 抛 `Cannot read properties of null`、`onImageError` 为 `undefined`、`loadTopics` 被调 2 次、文案仍是「观鸟学者」）

- [ ] **Step 3: 改 `level-detail.js`、`school-home.js`、`school-home.wxml`**

- `level-detail.js`：
  - `loadLevel(levelId)`：`const level = schoolData.getLevelById(levelId);` 为空（或 `topic` 为空）时 `wx.showToast({ title: '关卡不存在', icon: 'none' }); wx.navigateBack(); return;`；
  - 实现 `onImageError()`：把当前题（`this.data.currentQuestionIndex`）的 `image` 置为 `null`。WXML 已有 `wx:if` 判断 `image`，置空即隐藏；不要用兜底鸟图顶替题图；
  - `onQuestionAnswer(e)`：加 `this._answering` 防重入和 `this._nextTimer`；切题/结算前复位锁与句柄；新增 `onUnload()` 清定时器。
- `school-home.js`：去掉 `onLoad()` 里的 `this.loadTopics()`（保留 `onShow()`）。
- `school-home.wxml` 第 16 行改为：`<text class="tip-text">💡 完成全部 12 关可解锁「观鸟大师」称号</text>`。

- [ ] **Step 4: 运行，确认通过**

Run: `npx jest tests/pages/birding-school/school-pages.test.js tests/wxml.test.js`
Expected: PASS，2 suites

- [ ] **Step 5: 提交**

```bash
git add miniprogram/pages/birding-school/level-detail/level-detail.js miniprogram/pages/birding-school/school-home/school-home.js miniprogram/pages/birding-school/school-home/school-home.wxml tests/pages/birding-school/school-pages.test.js
git commit -m "fix(miniprogram): 观鸟学堂补齐防重入、异常关卡兜底与文案修正"
```

---

### Task 11: 地图页修复（本地优先、去重加载、大图预览弹层、清理死代码）

**Files:**
- Modify: `miniprogram/pages/index/index.js`、`index.wxml`、`index.wxss`、`index.json`
- Create: `tests/pages/index/index.test.js`

**Interfaces:**
- Consumes: Task 5 的 `isCloudEnabled`；Task 6 的 `matchesSpot`；Task 7 的 `realBirdObservations`、`DEFAULT_BIRD_IMAGE`、`normalizeBirdImageUrl`；Task 1 的测试桩。
- Produces: 无新对外接口。页面保留的绑定方法：`showActivityPanel`、`hideActivityPanel`、`onActivitySelected`、`onMarkerTap`、`closeDetail`、`previewBirdImage`、`closeImagePreview`、`onImageError`、`goToAvatarShop`。

- [ ] **Step 1: 写失败测试 `tests/pages/index/index.test.js`**

```js
const fs = require('fs'), path = require('path');
const { installWxMock, capturePage, createPageInstance, loadModule } = require('../../helpers/wx-mock');
let wx, page, config;
const buildPage = () => createPageInstance(capturePage('miniprogram/pages/index/index'));
// config 必须在 buildPage() 之后加载：capturePage 内部会 resetModules，
// 先加载 config 会拿到与 index.js 所绑实例不同的另一份模块
beforeEach(() => { wx = installWxMock(); page = buildPage(); config = loadModule('miniprogram/utils/config'); });

it('本地模式下跳过云函数，不重复加载（onLoad 后紧跟 onShow）', () => {
  const spy = jest.spyOn(page, 'loadLocalBirdData');
  page.onLoad({}); page.onShow();
  expect(wx.cloud.callFunction).not.toHaveBeenCalled();
  expect(spy).toHaveBeenCalledTimes(1);
  expect(page.data.birdData.length).toBe(10);
});

it('带观鸟点参数进入时用别名匹配，onShow 不重复加载', () => {
  const spy = jest.spyOn(page, 'loadLocalBirdData');
  page.onLoad({ latitude: '22.483', longitude: '113.945', spotName: encodeURIComponent('福田红树林自然保护区') });
  page.onShow();
  expect(spy).toHaveBeenCalledTimes(1);
  expect(page.data.birdData.length).toBe(1);
  expect(page.data.birdData.every(b => b.locationName === '内伶仃福田国家级自然保护区')).toBe(true);
  expect(page.data.latitude).toBeCloseTo(22.483);
});

it('清除 selectedSpot 后回到页面，onShow 重新加载全深圳数据', () => {
  page.onLoad({ latitude: '22.539', longitude: '114.103', spotName: encodeURIComponent('东湖公园') });
  expect(page.data.birdData.length).toBe(1);
  wx.removeStorageSync('selectedSpot');
  page.onShow();
  expect(page.data.birdData.length).toBe(10);
});

it('非法 URL 参数不抛错，坐标非法时不写入坏的 selectedSpot', () => {
  expect(() => page.onLoad({ latitude: 'abc', longitude: '114', spotName: 'ABC' })).not.toThrow();
  expect(wx.__storage.has('selectedSpot')).toBe(false);
  expect(page.data.birdData.length).toBe(10);
  expect(() => page.onLoad({ latitude: '22.5', longitude: '113.9', spotName: '%E0%A4%A' })).not.toThrow();
  expect(wx.__storage.get('selectedSpot').name).toBe('%E0%A4%A');   // 解码失败时退回原串
});

it('storage 里的 selectedSpot 缺少坐标时不抛错，保持默认中心并按名过滤', () => {
  wx.__storage.set('selectedSpot', { name: '东湖公园' });
  expect(() => page.onLoad({})).not.toThrow();
  expect(page.data.latitude).toBeCloseTo(22.547);
  expect(page.data.birdData.length).toBe(1);
});

it('筛选无匹配记录时给提示、保持观鸟点中心并兜底展示全部记录', () => {
  page.onLoad({ latitude: '22.6', longitude: '114.2', spotName: encodeURIComponent('未知湿地公园') });
  expect(wx.showToast).toHaveBeenCalledWith(expect.objectContaining({ title: '该观鸟点暂无详细记录，已展示周边/全部记录', icon: 'none' }));
  expect(page.data.latitude).toBeCloseTo(22.6);
  expect(page.data.birdData.length).toBe(10);
});

it('云端启用后调用云函数，失败或 success:false 时回退本地数据', async () => {
  config.CONFIG.cloudEnabled = true; config.CONFIG.cloudEnvId = 'env-1';
  wx.cloud.callFunction.mockRejectedValueOnce(new Error('network'));
  await page.loadBirdData();
  expect(wx.cloud.callFunction).toHaveBeenCalledWith(expect.objectContaining({ name: 'getFeaturedBirdingSpots' }));
  expect(page.data.birdData.length).toBe(10);

  wx.cloud.callFunction.mockResolvedValueOnce({ result: { success: false } });
  await page.loadBirdData();
  expect(page.data.birdData.length).toBe(10);
});

it('大图预览：本地图开内置弹层，外链图走 wx.previewImage', () => {
  page.setData({ currentBird: { commonName: '大白鹭', imageUrl: '/images/alba.jpg' } });
  page.previewBirdImage();
  expect(page.data.showImagePreview).toBe(true);
  expect(wx.previewImage).not.toHaveBeenCalled();
  page.closeImagePreview();
  expect(page.data.showImagePreview).toBe(false);

  page.setData({ currentBird: { commonName: '外链', imageUrl: 'https://example.com/a.jpg' } });
  page.previewBirdImage();
  expect(wx.previewImage).toHaveBeenCalledWith({ urls: ['https://example.com/a.jpg'], current: 'https://example.com/a.jpg' });
});

it('onImageError 回退默认图，已是默认图时不再 setData', () => {
  page.setData({ currentBird: { imageUrl: '/images/broken.jpg' } });
  page.setData.mockClear();
  page.onImageError();
  expect(page.data.currentBird.imageUrl).toBe('/images/default-bird.jpg');
  page.setData.mockClear();
  page.onImageError();
  expect(page.setData).not.toHaveBeenCalled();
});

it('index.json 仅注册两个在用组件，index.js 无遗留死方法且无 WebP 字面量', () => {
  const dir = path.resolve(__dirname, '../../../miniprogram/pages/index');
  const json = JSON.parse(fs.readFileSync(path.join(dir, 'index.json'), 'utf8'));
  expect(Object.keys(json.usingComponents).sort()).toEqual(['activity-panel', 'avatar-display']);
  const js = fs.readFileSync(path.join(dir, 'index.js'), 'utf8');
  expect(js).not.toMatch(/webp/i);
  ['selectActivity', 'setGameDifficulty', 'startIdentificationGame', 'startKnowledgeQuiz', 'startCheckInActivity', 'goToSchool'].forEach(dead => {
    expect(page[dead]).toBeUndefined();
  });
});
```

- [ ] **Step 2: 运行，确认失败**

Run: `npx jest tests/pages/index/index.test.js`
Expected: FAIL（尝试调云函数、重复加载、未定义 `closeImagePreview`、`index.json` 含 5 个组件等）

- [ ] **Step 3: 改 `miniprogram/pages/index/index.js`**

- 引入 `isCloudEnabled`（`../../utils/config`）、`matchesSpot`（`../../utils/birdingSpots`）、`realBirdObservations`（`../../utils/birdData`）、`DEFAULT_BIRD_IMAGE` 和 `normalizeBirdImageUrl`（`../../utils/image-utils`）。
- 删掉 `isValidImagePath`，图片路径统一交给 `normalizeBirdImageUrl`；删掉遗留的 `activityType` / `gameDifficulty` / `gameBirds` / `currentGameQuestion` / `score` / `gameStarted` 字段和 6 个死方法；新增 `data.showImagePreview: false`、`data.selectedSpot: null`。
- `resolveSelectedSpot(options)`：有 `latitude` 和 `longitude` 时先转 `Number`，两者都 `Number.isFinite` 才构造 `{ name, coordinates }`（`spotName` 的 `decodeURIComponent` 包在 `try/catch` 里，失败时退回原串）；参数无效时退回读 `wx.getStorageSync('selectedSpot') || null`。
- `loadBirdData()`：未开启云开发时直接调 `this.loadLocalBirdData()` 并 `return Promise.resolve(false)`；开启时按是否有 `selectedSpot` 调对应云函数，失败或 `result.result.success` 非真则回退 `this.loadLocalBirdData()`。
- `loadLocalBirdData()`：从 `realBirdObservations` 取数据，有 `selectedSpot && selectedSpot.name` 时用 `matchesSpot(bird.locationName, selectedSpot)` 过滤；过滤为空时 `wx.showToast({ title: '该观鸟点暂无详细记录，已展示周边/全部记录', icon: 'none' })` 并保留全量列表；总是调用 `applyMapCenterFromSpot(selectedSpot)`（无坐标时它安全返回 `false`）。所有记录用 `normalizeBirdImageUrl` 标准化 `imageUrl`，最后 `updateMapMarkers(birdData, { extra: { selectedSpot: selectedSpot || null } })` 并记录 `this._loadedSpotName = (selectedSpot && selectedSpot.name) || ''`。云端分支成功后同样记录 `this._loadedSpotName`。
- `onShow()`：取当前 storage 中的 `spotName = (selectedSpot && selectedSpot.name) || ''`，仅当 `this._loadedSpotName !== undefined && spotName !== this._loadedSpotName` 时更新中心点并调 `this.loadBirdData()`。
- `previewBirdImage()`：外链（`/^https?:\/\//i`）走 `wx.previewImage`；本地路径 `this.setData({ showImagePreview: true })`。新增 `closeImagePreview() { this.setData({ showImagePreview: false }); }`。
- `onImageError()`：仅当 `currentBird.imageUrl !== DEFAULT_BIRD_IMAGE` 时回退。

- [ ] **Step 4: 改 `index.json`、`index.wxml`、`index.wxss`**

- `index.json`：`usingComponents` 只留 `activity-panel` 和 `avatar-display`。
- `index.wxml`：
  1. 详情弹窗的 `<view class="bird-image-container">` 下方补一行占位提示：`<text class="photo-placeholder-hint" wx:if="{{currentBird.hasDistinctPhoto === false}}">暂无该鸟种实拍图</text>`（设计 §4.1.4）；
  2. 页面末尾（关闭 `.container` 之前）加全屏预览弹层：

```xml
  <!-- 本地图片全屏预览弹层 -->
  <view class="image-preview-overlay" wx:if="{{showImagePreview}}" bindtap="closeImagePreview">
    <image class="image-preview-full" src="{{currentBird.imageUrl || '/images/default-bird.jpg'}}" mode="aspectFit"></image>
    <text class="image-preview-caption">{{currentBird.commonName || currentBird.species}} · 点击关闭</text>
  </view>
```

- `index.wxss`：
  1. `.avatar-entry` 的 `z-index` 提到 `999`；在 `@media (max-width: 375px)` 里补 `.avatar-entry { top: 20rpx; right: 200rpx; }`，与 `.activity-entry-button` 高度对齐、不重叠；
  2. 新增 `.photo-placeholder-hint`（浅灰居中、22rpx）和 `.image-preview-overlay` / `.image-preview-full` / `.image-preview-caption`（固定定位全屏黑底 `rgba(0,0,0,0.92)`、`z-index: 1200`、居中 flex）。

- [ ] **Step 5: 运行，确认通过**

Run: `npx jest tests/pages/index/index.test.js tests/wxml.test.js`
Expected: PASS，2 suites，页面用例 10 个全过

- [ ] **Step 6: 提交**

```bash
git add miniprogram/pages/index/index.js miniprogram/pages/index/index.wxml miniprogram/pages/index/index.wxss miniprogram/pages/index/index.json tests/pages/index/index.test.js
git commit -m "fix(miniprogram): 地图页改走本地优先、去重加载并补全屏预览弹层"
```

---

### Task 12: 推荐观鸟点页改用统一数据源、清理旧弹窗与错字

**Files:**
- Modify: `miniprogram/pages/birding-spots/birding-spots.js`、`birding-spots.wxml`、`birding-spots.wxss`
- Test: `tests/pages/birding-spots/birding-spots.test.js`

**Interfaces:**
- Consumes: Task 6 的 `getAllSpots`、`matchesSpot`；Task 7 的 `realBirdObservations`；Task 1 的测试桩。
- Produces: 无新对外接口。

- [ ] **Step 1: 写失败测试 `tests/pages/birding-spots/birding-spots.test.js`**

```js
const fs = require('fs'), path = require('path');
const { installWxMock, capturePage, createPageInstance } = require('../../helpers/wx-mock');
let wx, page;
beforeEach(() => { wx = installWxMock(); page = createPageInstance(capturePage('miniprogram/pages/birding-spots/birding-spots')); page.onLoad(); });

it('加载统一的 6 个观鸟点，且每个点的详情都匹配到至少 1 种鸟', () => {
  expect(page.data.birdingSpots.length).toBe(6);
  page.data.birdingSpots.forEach((_, index) => {
    page.viewSpotDetail({ currentTarget: { dataset: { index } } });
    expect(page.data.showParkDetails).toBe(true);
    expect(page.data.selectedSpot.birds.length).toBeGreaterThan(0);
  });
});

it('选中东湖公园后点前往地图，写入 selectedSpot 并 redirectTo 地图页', () => {
  page.selectSpot({ currentTarget: { dataset: { index: 5 } } });
  page.goToMap();
  expect(wx.__storage.get('selectedSpot')).toEqual({ name: '东湖公园', coordinates: { latitude: 22.539, longitude: 114.103 } });
  expect(wx.redirectTo).toHaveBeenCalledWith({
    url: `../index/index?latitude=22.539&longitude=114.103&spotName=${encodeURIComponent('东湖公园')}`
  });
});

it('未选观鸟点时点前往地图给出提示，不跳转', () => {
  page.goToMap();
  expect(wx.showToast).toHaveBeenCalledWith({ title: '请选择一个观鸟点', icon: 'none' });
  expect(wx.redirectTo).not.toHaveBeenCalled();
});

it('旧详情模态框已移除，WXML 无「未 provide」错字', () => {
  const dir = path.resolve(__dirname, '../../../miniprogram/pages/birding-spots');
  const wxml = fs.readFileSync(path.join(dir, 'birding-spots.wxml'), 'utf8');
  const js = fs.readFileSync(path.join(dir, 'birding-spots.js'), 'utf8');
  expect(wxml).not.toContain('未 provide');
  expect(wxml).not.toContain('showDetailModal');
  expect(js).not.toContain('showDetailModal');
  expect(js).not.toContain('closeDetailModal');
});
```

- [ ] **Step 2: 运行，确认失败**

Run: `npx jest tests/pages/birding-spots/birding-spots.test.js`
Expected: FAIL（目前只有 5 个点、东湖公园匹配到 0 种鸟、WXML 含 6 处 `未 provide` 与旧模态框）

- [ ] **Step 3: 改 `birding-spots.js`、`birding-spots.wxml`、`birding-spots.wxss`**

- `birding-spots.js`：
  - 引入 `getAllSpots`、`matchesSpot`（`../../utils/birdingSpots`）和 `realBirdObservations`（`../../utils/birdData`）；
  - `data.birdingSpots` 初始化为 `[]`，删掉 `showDetailModal`、`currentSpotDetail`、`closeDetailModal()` 及所有硬编码的观鸟点数组；
  - `onLoad()`：`this.setData({ birdingSpots: getAllSpots() });`；
  - `buildParkDetails(spot)`：把 `bird.locationName.includes(spot.name) || …` 换成 `matchesSpot(bird.locationName, spot)`。
- `birding-spots.wxml`：删掉整个 `<view class="detail-modal" wx:if="{{showDetailModal}}">…</view>` 块；6 处 `'未 provide'` / `'未 provided'` 全部改为 `'未提供'`。
- `birding-spots.wxss`：删掉第 141–233 行仅供旧模态框使用的样式（`.detail-modal` 到 `.section-content`）；保留 `.species-list` 以下的样式（注意 `.section-title` 在第 403 行还有一份供公园详情面板使用，保留那一份）。

- [ ] **Step 4: 运行，确认通过**

Run: `npx jest tests/pages/birding-spots/birding-spots.test.js tests/wxml.test.js`
Expected: PASS，2 suites

- [ ] **Step 5: 阶段 1 整体验收**

Run:

```bash
npm test
grep -rnF '.webp' miniprogram/ --exclude-dir=.git ; echo "webp-rc=$?"
grep -rn '未 provide' miniprogram/ --exclude-dir=.git ; echo "typo-rc=$?"
grep -rn 'toISOString' miniprogram/ --exclude-dir=.git ; echo "utc-rc=$?"
find miniprogram -name '*.test.js' -not -path 'miniprogram/.git/*'
```

Expected：
- `npm test`：全部 14 个套件通过，0 failed；
- 三个 `grep` 均无输出（`rc=1`）；
- `find` 无输出。

- [ ] **Step 6: 提交**

```bash
git add miniprogram/pages/birding-spots/birding-spots.js miniprogram/pages/birding-spots/birding-spots.wxml miniprogram/pages/birding-spots/birding-spots.wxss tests/pages/birding-spots/birding-spots.test.js
git commit -m "fix(miniprogram): 观鸟点页改用统一数据源，移除旧弹窗并修正错字"
```

---

## 阶段 1 完成后的衔接

阶段 1 交付一个独立可运行、测试全绿的版本，主包里已无 WebP 引用、UTC 日期偏差、重复选项、观鸟点失配与防连点问题。之后按设计 §6 继续写并执行：

- 阶段 2 计划：体验闭环（13 个头像、`avatar-display` / `avatar-shop`、首页状态栏、活动中心补成就入口、成就页口径与 Canvas 2D 海报 + 第 1 轮鸿蒙真机验收）；
- 阶段 3 计划：云函数同步、根级 `project.config.json` 收口、移除 `miniprogram/.git` 与死代码清理；
- 阶段 4 计划：补齐剩余测试套件、文档与 `init.sh` 同步 + 第 2 轮全量真机验收。

