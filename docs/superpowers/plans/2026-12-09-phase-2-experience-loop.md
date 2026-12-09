# 阶段 2：体验闭环 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 打通「赚积分 → 换头像 → 晒成就」闭环：13 个互异头像资产、avatar 组件/商店升级、导航首页用户状态条、活动中心成就入口、成就页口径/称号奖励/Canvas 2D 海报修正，完成后进入第 1 轮鸿蒙真机验收。

**Architecture:** 新增 `scripts/generate-avatars.js`（离线 sharp 脚本）产出 13 张 200×200 PNG；`avatar-system` 指向真实图片并补充 `tierColor`；`avatar-display` 修裁切与双触发；`school-data.getRankTitle` 成为称号唯一算法（成就页与导航首页共用）；成就页改 Canvas 2D 并统一积分口径。页面只消费 utils 模块，测试沿用阶段 1 的 `tests/helpers/wx-mock.js`。

**Tech Stack:** 微信小程序原生、sharp 0.35（已有 devDependency）、Jest 29.7、Node 26。

**Spec:** `docs/superpowers/specs/2026-12-08-project-optimization-design.md` §4.2.2、§4.2.5、§4.2.6、§5、§6.2（第 1 轮真机验收清单 1–5 项）。§4.1/§4.2.1/§4.2.3/§4.2.4 已由阶段 1 完成；云函数与清理属阶段 3。

## Global Constraints

- 分支 `optimize/phase-2-experience`；每次提交只 `git add` 本任务列出的文件（禁止 `git add -A`）；不 push。
- 不引入新依赖（sharp 已有）；`scripts/` 下的脚本不得进 `miniprogram/`；`miniprogram/` 内不得出现 `*.test.js`。
- 头像资产：PNG、禁用 WebP、200×200、透明背景、居中圆形徽章构图、单张 ≤ 8192 字节、13 张总量 < 102400 字节、彼此字节不同。
- Storage key 名称与结构不变：`points-system`、`avatar-system`、`birding-school-progress`、`checkInData`、`selectedSpot`、`previous-title`。`avatar-system` 存储结构（`ownedAvatars` + `equippedAvatar`）100% 向前兼容。
- 初始称号「观鸟学徒」不发 50 积分；老用户已领的升级奖励不追回。
- 成就海报必须用 Canvas 2D API（`type="2d"` + `SelectorQuery.node`），不得用旧版 `wx.createCanvasContext`；源码中不得再出现 `createCanvasContext` 与 `canvas-id=`。
- `avatar-display` 组件内不得再有 `triggerEvent('tap')` 二次派发（原生 tap 冒泡即可）。
- 源码中 WebP 判断写 `/webp/i`，不写 `.webp` 字面量。
- 测试时区固定写法同阶段 1：文件顶部 `const ORIGINAL_TZ = process.env.TZ; process.env.TZ = 'Asia/Shanghai';`，`afterAll` 恢复；本阶段日期敏感用例少，涉及者照抄该写法。
- `tests/helpers/wx-mock.js` 的既有 10 个导出名与行为不得破坏（阶段 1 全部测试依赖）；只做向后兼容的扩展。

## Review Focus

设计未明说、真实使用中最可能咬人的 5 种情况，每条已补成测试放进负责任务：

1. 积分恰好等于档位门槛（100 / 400）时兑换 → 解锁判定必须是 `>=`（阶段 1 既有用例「总获得积分达到 100 时稀有档位解锁」已钉住 100 边界，Task 4 改造时必须保留该用例使其持续通过）。
2. 老用户存储缺 `totalEarned` 字段 → 成就页与档位解锁按 `Math.max(totalEarned, currentPoints)` 兜底，不显示「总获得 0」（Task 2）。
3. 首页/商店点头像 → 只压入一层面板，不重复跳转（Task 5：组件无 `triggerEvent('tap')`，页面单绑定）。
4. 保存海报被拒授权 → 弹窗引导 `wx.openSetting`，不静默失败（Task 7）。
5. 13 张头像任何一张缺失、超限或互相重复 → 资产测试拦截（Task 3）。

---

### Task 1: wx-mock 可配置返回值扩展

**Files:**
- Modify: `tests/helpers/wx-mock.js`
- Modify: `tests/helpers/wx-mock.test.js`

**Interfaces:**
- Consumes: 阶段 1 的全部既有导出（名称与行为不变）。
- Produces（Task 6、7 依赖）:
  - `createWxMock(overrides = {})`：先构造默认桩，再浅合并 `overrides`（覆盖同名 API）。默认值升级：`getWindowInfo` 返回 `{ windowWidth: 375, windowHeight: 667, pixelRatio: 2 }`；`showModal(options)` 自动同步调用 `options.success({ confirm: true })`；`createSelectorQuery()` 返回链式桩 `{ select(){return q}, fields(){return q}, exec(cb){ cb && cb([null]) } }`（默认 exec 交给回调 `[null]`）；`canvasToTempFilePath`、`saveImageToPhotosAlbum`、`openSetting` 保持纯 `jest.fn()`。
  - `installWxMock(overrides = {})`：透传 overrides。

- [ ] **Step 1: 在 `tests/helpers/wx-mock.test.js` 追加失败测试**

```js
it('getWindowInfo 默认给 375x667@2x，showModal 自动成功', () => {
  const wx = createWxMock();
  expect(wx.getWindowInfo()).toEqual({ windowWidth: 375, windowHeight: 667, pixelRatio: 2 });
  let confirmed = null;
  wx.showModal({ success: (res) => { confirmed = res; } });
  expect(confirmed).toEqual({ confirm: true });
});

it('createSelectorQuery 默认链式调用并以 [null] 回调', () => {
  const wx = createWxMock();
  let received;
  wx.createSelectorQuery().select('#a').fields({ node: true }).exec((res) => { received = res; });
  expect(received).toEqual([null]);
});

it('overrides 覆盖同名 API 且不影响其他默认', () => {
  const fakeNode = { getContext: () => ({}) };
  const wx = createWxMock({
    createSelectorQuery: () => ({ select: () => ({ fields: () => ({ exec: (cb) => cb([{ node: fakeNode }]) }) }) }),
    canvasToTempFilePath: (opts) => opts.success({ tempFilePath: 'tmp://poster.png' })
  });
  let node; let filePath;
  wx.createSelectorQuery().select('#p').fields({ node: true, size: true }).exec((res) => { node = res[0].node; });
  wx.canvasToTempFilePath({ canvas: node, success: (res) => { filePath = res.tempFilePath; } });
  expect(node).toBe(fakeNode); expect(filePath).toBe('tmp://poster.png');
  expect(wx.showToast).toBeDefined();
});
```

- [ ] **Step 2: 运行，确认失败**

Run: `npx jest tests/helpers/wx-mock.test.js`
Expected: FAIL（getWindowInfo 返回 undefined、exec 不回调等）

- [ ] **Step 3: 实现扩展**

`createWxMock(overrides = {})`：构造默认桩（按 Interfaces 升级 getWindowInfo/showModal/createSelectorQuery 三个默认值，其余不变），然后 `Object.assign(mock, overrides)` 返回。`installWxMock(overrides = {})` 透传。注意 `showModal` 的默认实现要在 `jest.fn` 内部调用 `options && options.success && options.success({ confirm: true })`。

- [ ] **Step 4: 运行全量测试，确认无回归**

Run: `npm test`
Expected: PASS，18 suites / 101 tests 全绿（既有套件不传 overrides，行为不变）

- [ ] **Step 5: 提交**

```bash
git add tests/helpers/wx-mock.js tests/helpers/wx-mock.test.js
git commit -m "test: wx-mock 支持可配置返回值，默认补齐 getWindowInfo/showModal/createSelectorQuery"
```

---

### Task 2: points-system 的 totalEarned 兜底

**Files:**
- Modify: `miniprogram/utils/points-system.js`
- Modify: `tests/utils/points-system.test.js`

**Interfaces:**
- Consumes: 无新依赖。
- Produces: `load()` 对旧存储缺 `totalEarned` 的兜底（`Math.max`，只增不减）；对外 API 签名全部不变。

- [ ] **Step 1: 追加失败测试到 `tests/utils/points-system.test.js` 的 describe 内**

```js
test('旧存储缺 totalEarned 时按 currentPoints 兜底', () => {
  wx.__storage.set('points-system', { currentPoints: 120, earnedKeys: {} });
  const fresh = loadModule('miniprogram/utils/points-system');
  expect(fresh.getTotalEarned()).toBe(120);
});

test('正常存储的 totalEarned 不被兜底抬高', () => {
  wx.__storage.set('points-system', { totalEarned: 200, currentPoints: 50, earnedKeys: {} });
  const fresh = loadModule('miniprogram/utils/points-system');
  expect(fresh.getTotalEarned()).toBe(200);
  expect(fresh.getCurrentPoints()).toBe(50);
});
```

（`wx`/`loadModule` 已是该文件的 beforeEach 既有变量，直接用；`loadModule` 会因 `installWxMock` 的 resetModules 拿到读新存储的全新模块实例。）

- [ ] **Step 2: 运行，确认失败**

Run: `npx jest tests/utils/points-system.test.js`
Expected: FAIL（getTotalEarned() 得 0）

- [ ] **Step 3: 实现**

`load()` 的 stored 分支改为：

```js
const currentPoints = Number(stored.currentPoints) || 0;
_state = {
  totalEarned: Math.max(Number(stored.totalEarned) || 0, currentPoints),
  currentPoints,
  earnedKeys: stored.earnedKeys || {}
};
```

- [ ] **Step 4: 运行**

Run: `npx jest tests/utils/points-system.test.js && npm test`
Expected: PASS（单文件 11 tests，全量 18 suites / 103 tests 全绿）

- [ ] **Step 5: 提交**

```bash
git add miniprogram/utils/points-system.js tests/utils/points-system.test.js
git commit -m "fix(miniprogram): 积分存储缺 totalEarned 时按 currentPoints 兜底"
```

---

### Task 3: 13 张差异化头像资产生成

**Files:**
- Create: `scripts/generate-avatars.js`
- Create: `miniprogram/images/avatars/<id>.png`（13 张，由脚本产出）
- Create: `tests/scripts/avatars.test.js`

**Interfaces:**
- Produces（Task 4 依赖）: 13 个 PNG 文件，路径恰为 `miniprogram/images/avatars/<id>.png`，`<id>` 逐一对应 `miniprogram/utils/avatar-system.js` 的 `AVATARS` 数组（sparrow、pigeon、swallow、kingfisher、egret、hoopoe、magpie、lapwing、goose、redstart、spoonbill、crested_ibis、oriental_stork）。

**物种区分表**（脚本的 SVG 按此表取色与特征；画面 = 纯色圆形徽章底 + 居中扁平鸟头/鸟身剪影 + 标志特征，风格统一）：

| id | 中文名 | 徽章底色 | 主体色 | 标志特征（必须可辨认） |
|----|--------|----------|--------|------------------------|
| sparrow | 小麻雀 | #E8D9C0 | #8D6E63 | 棕褐头、黑色颊斑 |
| pigeon | 城市鸽 | #D9E2EC | #78909C | 蓝灰颈、白色臀 |
| swallow | 小燕子 | #DCE9F5 | #37474F | 深蓝背、红色喉部、剪刀尾 |
| kingfisher | 蓝翠鸟 | #D2EAF7 | #1E88E5 | 钴蓝背、橙色腹部、细长直嘴 |
| egret | 白鹭仙子 | #EAF2E6 | #F5F5F0 | 通体白、黑色长腿、黄色细嘴 |
| hoopoe | 戴胜 | #F2E4C8 | #C9A227 | 沙色羽、末端黑色的扇形羽冠 |
| magpie | 蓝鹊 | #DDE7F2 | #3949AB | 蓝白配、超长蓝色尾羽 |
| lapwing | 凤头麦鸡 | #E3EEDD | #5B7B4A | 绿紫金属光泽背、细长冠羽 |
| goose | 斑头雁 | #E5E9EC | #90A4AE | 灰白体、头部黑色横纹 |
| redstart | 北红尾鸲 | #F7E3D4 | #B7492C | 锈橙腹部、头顶银灰 |
| spoonbill | 黑脸琵鹭 | #E4DCF2 | #ECEAE4 | 白羽、黑色匙状长嘴、黑色脸 |
| crested_ibis | 朱鹮 | #F6DFD8 | #D96C57 | 朱红面颊、灰色羽、下垂冠羽 |
| oriental_stork | 东方白鹳 | #E8EEF2 | #FAFAF8 | 白身黑翅、红色长嘴与红眼周 |

- [ ] **Step 1: 写失败测试 `tests/scripts/avatars.test.js`**

```js
const fs = require('fs'), path = require('path');
const sharp = require('sharp');
const REPO_ROOT = path.resolve(__dirname, '../..');
const IDS = ['sparrow', 'pigeon', 'swallow', 'kingfisher', 'egret', 'hoopoe', 'magpie', 'lapwing',
  'goose', 'redstart', 'spoonbill', 'crested_ibis', 'oriental_stork'];
const dir = path.join(REPO_ROOT, 'miniprogram/images/avatars');

it('13 张头像齐全、非空、单张 ≤ 8KB、总量 < 100KB、字节互异', () => {
  const buffers = IDS.map(id => {
    const p = path.join(dir, `${id}.png`);
    expect(fs.existsSync(p)).toBe(true);
    const buf = fs.readFileSync(p);
    expect(buf.length).toBeGreaterThan(0);
    expect(buf.length).toBeLessThanOrEqual(8192);
    return buf;
  });
  const total = buffers.reduce((n, b) => n + b.length, 0);
  expect(total).toBeLessThan(102400);
  expect(new Set(buffers.map(b => b.toString('base64'))).size).toBe(13);
});

it('每张头像均为 200x200 PNG', async () => {
  for (const id of IDS) {
    const meta = await sharp(path.join(dir, `${id}.png`)).metadata();
    expect(meta.format).toBe('png');
    expect(meta.width).toBe(200);
    expect(meta.height).toBe(200);
  }
});
```

- [ ] **Step 2: 运行，确认失败**

Run: `npx jest tests/scripts/avatars.test.js`
Expected: FAIL（文件不存在）

- [ ] **Step 3: 实现 `scripts/generate-avatars.js` 并产出**

- CommonJS 脚本，`require('sharp')`；内置上表的 13 条 `{ id, bg, body, accent, features }` 与一个 `birdSvg(spec)` 模板函数：200×200 viewBox、透明背景、居中圆形徽章（半径 ~92）填 `bg`、扁平鸟形（椭圆身 + 圆头 + 特征化嘴形：匙状/细长直/弯钩/短锥、羽冠：扇形/细长下垂/无、颊斑/喉部色块按 accent）。
- 逐个 `sharp(Buffer.from(svg)).png({ compressionLevel: 9 }).toFile(...)` 写出；控制单张 ≤ 8192 字节（必要时简化 path/减少渐变，不用渐变最稳）。
- 运行 `node scripts/generate-avatars.js` 产出 13 张。
- 自查：用脚本把 13 张拼成一张 4×4 总览图（`sharp` composite 到 `scripts/avatars-preview.png`，此文件不提交、加入 `.gitignore` 或事后删除——任选，确保不留未跟踪杂物），逐个检查可辨识度后进入下一步。

- [ ] **Step 4: 运行，确认通过**

Run: `npx jest tests/scripts/avatars.test.js`
Expected: PASS，2 tests。若单张超 8KB：简化对应 SVG（减少细节/统一用纯色块）后重新生成。

- [ ] **Step 5: 提交**

```bash
git add scripts/generate-avatars.js miniprogram/images/avatars tests/scripts/avatars.test.js
git commit -m "feat(miniprogram): 脚本生成 13 张互异 200x200 头像 PNG"
```

---

### Task 4: avatar-system 指向真实头像并补充 tierColor

**Files:**
- Modify: `miniprogram/utils/avatar-system.js`
- Modify: `tests/utils/avatar-system.test.js`

**Interfaces:**
- Consumes: Task 3 的 13 个 PNG（测试断言文件存在）。
- Produces（Task 5、6、7 依赖）: `AVATARS` 每条 `image: '/images/avatars/<id>.png'`；`getEquippedAvatar()` 返回值新增 `tierColor`（取 `TIERS[meta.tier].color`，即 normal `#4CAF50`、rare `#2196F3`、epic `#9C27B0`）。存储结构与其他 API 不变。

- [ ] **Step 1: 在 `tests/utils/avatar-system.test.js` 追加失败测试**

```js
const fs = require('fs'), path = require('path');
const REPO_ROOT = path.resolve(__dirname, '../..');

it('13 个头像均指向 images/avatars/<id>.png 且文件存在', () => {
  av.AVATARS.forEach(a => {
    expect(a.image).toBe(`/images/avatars/${a.id}.png`);
    expect(fs.existsSync(path.join(REPO_ROOT, 'miniprogram', a.image))).toBe(true);
  });
});

it('getEquippedAvatar 返回 tierColor', () => {
  av.reset(); av.init();
  expect(av.getEquippedAvatar().tierColor).toBe('#4CAF50');   // sparrow 是 normal
});
```

（`av` 为该文件 beforeEach 既有变量；`fs/path/REPO_ROOT` 若与现有 import 冲突则合并。）

- [ ] **Step 2: 运行，确认失败**

Run: `npx jest tests/utils/avatar-system.test.js`
Expected: FAIL（image 仍是 /images/default-bird.jpg、无 tierColor）

- [ ] **Step 3: 实现**

- `AVATARS` 13 条的 `image` 全部改为 `` `/images/avatars/${id}.png` `` 对应字面量。
- `getEquippedAvatar()` 的返回对象加 `tierColor: TIERS[meta.tier].color`。

- [ ] **Step 4: 运行**

Run: `npx jest tests/utils/avatar-system.test.js && npm test`
Expected: PASS（单文件 12 tests，全量全绿）

- [ ] **Step 5: 提交**

```bash
git add miniprogram/utils/avatar-system.js tests/utils/avatar-system.test.js
git commit -m "feat(miniprogram): 头像系统指向真实图片资产并暴露档位色"
```

---

### Task 5: avatar-display 修裁切与双触发 + avatar-shop 体验修正

**Files:**
- Modify: `miniprogram/components/avatar-display/avatar-display.js`、`avatar-display.wxml`、`avatar-display.wxss`
- Modify: `miniprogram/pages/avatar-shop/avatar-shop.js`、`avatar-shop.wxml`
- Create: `tests/components/avatar-display/avatar-display.test.js`
- Create: `tests/pages/avatar-shop/avatar-shop.test.js`

**Interfaces:**
- Consumes: Task 4 的 `getEquippedAvatar().tierColor`；Task 1 的 mock。
- Produces: `avatar-display` 对外属性不变（size/showName/showBorder），新增对外行为：`showBorder` 时边框色取当前头像 `tierColor`（数据字段 `tierColor`，默认 `#4CAF50`）；组件不再 `triggerEvent('tap')`；页面经原生冒泡收到一次 tap。

- [ ] **Step 1: 写失败测试 `tests/components/avatar-display/avatar-display.test.js`**

```js
const fs = require('fs'), path = require('path');
const { installWxMock, captureComponent, createComponentInstance, loadModule } = require('../../helpers/wx-mock');
let component;
beforeEach(() => {
  installWxMock();
  loadModule('miniprogram/utils/avatar-system').init();
  component = createComponentInstance(captureComponent('miniprogram/components/avatar-display/avatar-display'));
});

it('refresh 装备默认头像并取档位色，尺寸映射正确', () => {
  component.refresh();
  expect(component.data.avatarImage).toBe('/images/avatars/sparrow.png');
  expect(component.data.tierColor).toBe('#4CAF50');
  component.data.size = 'large';
  component.refresh();
  expect(component.data.sizePx).toBe(120);
});

it('组件不再二次派发 tap（源码无 triggerEvent)且 onError 单次回退', () => {
  const js = fs.readFileSync(path.resolve(__dirname, '../../miniprogram/components/avatar-display/avatar-display.js'), 'utf8');
  expect(js).not.toContain('triggerEvent');
  component.data.avatarImage = '/images/broken.png';
  component.setData.mockClear();
  component.onError();
  expect(component.data.avatarImage).toBe('/images/default-bird.jpg');
  component.setData.mockClear();
  component.onError();
  expect(component.setData).not.toHaveBeenCalled();
});

it('WXML：名称在圆形裁切框外层，边框色绑定 tierColor', () => {
  const wxml = fs.readFileSync(path.resolve(__dirname, '../../miniprogram/components/avatar-display/avatar-display.wxml'), 'utf8');
  expect(wxml).toContain('avatar-frame');
  expect(wxml).toContain('tierColor');
  expect(wxml.indexOf('avatar-name')).toBeGreaterThan(wxml.indexOf('/view'));
});
```

（`createComponentInstance` 不支持 overrides 参数——阶段 1 的签名是 `(config)`，尺寸断言通过改 `component.data.size` 后重跑 `refresh()` 完成，见上方代码。）

- [ ] **Step 2: 写失败测试 `tests/pages/avatar-shop/avatar-shop.test.js`**

```js
const { installWxMock, capturePage, createPageInstance, loadModule } = require('../../helpers/wx-mock');
let wx, page, ps;
beforeEach(() => {
  wx = installWxMock(); ps = loadModule('miniprogram/utils/points-system');
  ps.reset(); ps.addPoints('seed', 60);           // currentPoints = 60, totalEarned = 60
  loadModule('miniprogram/utils/avatar-system').reset();
  loadModule('miniprogram/utils/avatar-system').init();
  page = createPageInstance(capturePage('miniprogram/pages/avatar-shop/avatar-shop'));
});

it('档位未解锁时提示累计所需积分', () => {
  page.onAvatarTap({ currentTarget: { dataset: { id: 'hoopoe' } } });
  expect(wx.showToast).toHaveBeenCalledWith({ title: '再获得 40 积分可解锁', icon: 'none' });
});

it('积分不足时提示精确差额', () => {
  page.onAvatarTap({ currentTarget: { dataset: { id: 'pigeon' } } });   // 50 分，余额 60 → 兑换成功场景？
});
```

——上表第二条改为更精确的三段（余额 60：先买 pigeon 成功扣 50 剩 10；再点 egret 同价 50 → `insufficient_points` → toast「积分不足，还差 40 积分」）：

```js
it('积分不足时提示精确差额', () => {
  page.onAvatarTap({ currentTarget: { dataset: { id: 'pigeon' } } });   // 60-50=10
  page.refresh();
  page.onAvatarTap({ currentTarget: { dataset: { id: 'swallow' } } });  // 50 > 10
  expect(wx.showToast).toHaveBeenLastCalledWith({ title: '积分不足，还差 40 积分', icon: 'none' });
});

it('onCardImgError 用 data-id 精确回退对应项', () => {
  page.onCardImgError({ currentTarget: { dataset: { id: 'hoopoe' } } });
  const hoopoe = page.data.avatars.find(a => a.id === 'hoopoe');
  expect(hoopoe.image).toBe('/images/default-bird.jpg');
});
```

- [ ] **Step 3: 运行，确认失败**

Run: `npx jest tests/components/avatar-display tests/pages/avatar-shop`
Expected: FAIL（无 tierColor、源码含 triggerEvent、积分不足文案不符、data-index 逻辑）

- [ ] **Step 4: 改 `avatar-display` 三件套**

- js：`refresh()` 读 `equipped.tierColor`（缺失时回退 `#4CAF50`）写入 `data.tierColor`；删除 `onTap` 方法（原生 tap 冒泡即可）；`onError` 保持单次回退。
- wxml：改为

```xml
<view class="avatar-display {{showBorder ? 'with-border' : ''}}" bindtap="noop">
```
之外的完整重写——根节点不再自带裁切：`<view class="avatar-display {{showName ? 'with-name' : ''}}"><view class="avatar-frame" style="width: {{sizePx}}px; height: {{sizePx}}px; border-color: {{showBorder ? tierColor : 'transparent'}};"><image class="avatar-img" src="{{avatarImage}}" mode="aspectFit" binderror="onError" /></view><text wx:if="{{showName}}" class="avatar-name">{{avatarName}}</text></view>`（根节点不写 bindtap——冒泡自然发生）。
- wxss：`.avatar-frame { border-radius: 50%; overflow: hidden; border: 4rpx solid transparent; box-sizing: border-box; }`，`.avatar-display { display: inline-flex; flex-direction: column; align-items: center; background: transparent; }`，`.with-border .avatar-frame { border-width: 4rpx; }`，`.avatar-name` 保持 24rpx 外部显示。

- [ ] **Step 5: 改 `avatar-shop.{js,wxml}`**

- wxml：删除 `<text class="equipped-name">{{equippedAvatar.name}}</text>`（`avatar-display show-name` 已显示）；`onCardImgError` 的 `data-index` 改 `data-id`（`data-id="{{item.id}}"`）。
- js：`onCardImgError` 用 `data-id` 在 `this.data.avatars` 查索引后按路径回退；`onAvatarTap` 的 `insufficient_points` 分支 toast 改为「积分不足，还差 X 积分」（`X = avatar.price - this.data.currentPoints`）。

- [ ] **Step 6: 运行**

Run: `npx jest tests/components/avatar-display tests/pages/avatar-shop tests/wxml.test.js && npm test`
Expected: PASS（全量 21 suites / 113 tests 全绿）

- [ ] **Step 7: 提交**

```bash
git add miniprogram/components/avatar-display miniprogram/pages/avatar-shop tests/components/avatar-display tests/pages/avatar-shop
git commit -m "fix(miniprogram): 头像组件修裁切与双触发，商店补差额提示与精确回退"
```

---

### Task 6: getRankTitle 共用 + 导航首页状态条 + 活动中心成就入口

**Files:**
- Modify: `miniprogram/utils/school-data.js`
- Modify: `miniprogram/pages/navigation/navigation.js`、`navigation.wxml`、`navigation.wxss`、`navigation.json`
- Modify: `miniprogram/pages/activities/activity-center.js`、`activity-center.wxml`
- Create: `tests/utils/school-data.test.js`
- Create: `tests/pages/navigation/navigation.test.js`
- Create: `tests/pages/activities/activity-center.test.js`

**Interfaces:**
- Consumes: Task 1 mock；阶段 1 的 `pointsSystem.onChange` / `avatarSystem.onChange`；`avatar-display` 组件。
- Produces（Task 7 依赖）:

```js
// miniprogram/utils/school-data.js 新增并导出
getRankTitle(completedCount): { title: string, level: number, icon: string }
// 阈值：>=12 → { title:'观鸟大师', level:4, icon:'👑' }；>=8 → { '观鸟专家', 3, '🎖️' }；
// >=4 → { '观鸟学者', 2, '📚' }；否则 { '观鸟学徒', 1, '🎓' }
```

- [ ] **Step 1: 写失败测试 `tests/utils/school-data.test.js`**

```js
const { installWxMock, loadModule } = require('../helpers/wx-mock');
let schoolData;
beforeEach(() => { installWxMock(); schoolData = loadModule('miniprogram/utils/school-data'); });

it('getRankTitle 四档阈值（含恰好 4/8/12 的边界）', () => {
  expect(schoolData.getRankTitle(0)).toEqual({ title: '观鸟学徒', level: 1, icon: '🎓' });
  expect(schoolData.getRankTitle(3).title).toBe('观鸟学徒');
  expect(schoolData.getRankTitle(4)).toEqual({ title: '观鸟学者', level: 2, icon: '📚' });
  expect(schoolData.getRankTitle(8)).toEqual({ title: '观鸟专家', level: 3, icon: '🎖️' });
  expect(schoolData.getRankTitle(12)).toEqual({ title: '观鸟大师', level: 4, icon: '👑' });
  expect(schoolData.getRankTitle(20).title).toBe('观鸟大师');
});
```

- [ ] **Step 2: 写失败测试 `tests/pages/navigation/navigation.test.js`**

```js
const fs = require('fs'), path = require('path');
const { installWxMock, capturePage, createPageInstance, loadModule } = require('../../helpers/wx-mock');
let wx, page, ps;
const REPO = path.resolve(__dirname, '../../..');
beforeEach(() => {
  wx = installWxMock(); ps = loadModule('miniprogram/utils/points-system'); ps.reset();
  page = createPageInstance(capturePage('miniprogram/pages/navigation/navigation'));
});

it('状态条显示当前积分与称号，onShow 刷新，onUnload 退订', () => {
  ps.addPoints('seed', 30);
  page.onShow();
  expect(page.data.currentPoints).toBe(30);
  expect(page.data.rankTitle).toBe('观鸟学徒');
  ps.addPoints('seed2', 10);
  page.onShow();
  expect(page.data.currentPoints).toBe(40);
  page.onUnload();
});

it('json 注册 avatar-display，文案为 6 大观鸟点且积分入口指向成就页', () => {
  const json = JSON.parse(fs.readFileSync(path.join(REPO, 'miniprogram/pages/navigation/navigation.json'), 'utf8'));
  expect(json.usingComponents['avatar-display']).toBe('/components/avatar-display/avatar-display');
  const wxml = fs.readFileSync(path.join(REPO, 'miniprogram/pages/navigation/navigation.wxml'), 'utf8');
  expect(wxml).toContain('6大代表性观鸟地点');
  expect(wxml).not.toContain('5大代表性观鸟地点');
  expect(wxml).toContain('goToAchievements');
  expect(wxml).toContain('goToAvatarShop');
  expect(wxml).toContain('user-status-bar');
});
```

- [ ] **Step 3: 写失败测试 `tests/pages/activities/activity-center.test.js`**

```js
const fs = require('fs'), path = require('path');
const { installWxMock, capturePage, createPageInstance } = require('../../helpers/wx-mock');
let wx, page;
const REPO = path.resolve(__dirname, '../../..');
beforeEach(() => { wx = installWxMock(); page = createPageInstance(capturePage('miniprogram/pages/activities/activity-center')); });

it('包含头像商店与我的成就两项，成就直达 achievements', () => {
  page.goToAvatarShop();
  expect(wx.navigateTo).toHaveBeenCalledWith({ url: '/pages/avatar-shop/avatar-shop' });
  page.goToAchievements();
  expect(wx.navigateTo).toHaveBeenLastCalledWith({ url: '/pages/achievements/achievements' });
  const wxml = fs.readFileSync(path.join(REPO, 'miniprogram/pages/activities/activity-center.wxml'), 'utf8');
  expect(wxml).toContain('我的成就');
  expect(wxml).toContain('goToAchievements');
});
```

- [ ] **Step 4: 运行，确认失败**

Run: `npx jest tests/utils/school-data.test.js tests/pages/navigation tests/pages/activities/activity-center.test.js`
Expected: FAIL（getRankTitle 不存在、状态条字段缺失、goToAchievements 不存在）

- [ ] **Step 5: 实现 `school-data.getRankTitle`**

按 Interfaces 实现并加入 `module.exports`。

- [ ] **Step 6: 改导航首页四件套**

- `navigation.json`：加 `"usingComponents": { "avatar-display": "/components/avatar-display/avatar-display" }`。
- `navigation.js`：引入 `pointsSystem`（`../../utils/points-system`）、`avatarSystem`（`../../utils/avatar-system`）、`schoolData`（`../../utils/school-data`）；`data` 加 `currentPoints: 0, rankTitle: '', rankIcon: '🎓', equippedAvatarName: ''`；`onLoad` 订阅两个 onChange（句柄存 `this._unsub1/_unsub2`）；`onShow` 调 `refreshStatusBar()`；`onUnload` 退订；新方法 `refreshStatusBar()`：`currentPoints = pointsSystem.getCurrentPoints()`、`rank = schoolData.getRankTitle(schoolData.getProgress().completedLevels.length)` → `rankTitle/rankIcon`、`equippedAvatarName = avatarSystem.getEquippedAvatar().name`；新方法 `goToAvatarShop()`（navigateTo `/pages/avatar-shop/avatar-shop`）与 `goToAchievements()`（navigateTo `/pages/achievements/achievements`）。
- `navigation.wxml`：`<view class="page-wrapper">` 内最顶部插入状态条：

```xml
<view class="user-status-bar" bindtap="goToAvatarShop">
  <avatar-display size="small" show-border="{{true}}"></avatar-display>
  <view class="status-text">
    <text class="status-name">{{equippedAvatarName}}</text>
    <text class="status-rank">{{rankIcon}} {{rankTitle}}</text>
  </view>
  <view class="status-points" catchtap="goToAchievements">
    <text>🪙 {{currentPoints}}</text>
    <text class="status-points-label">成就 ›</text>
  </view>
</view>
```

  同文件：「5大代表性观鸟地点」→「6大代表性观鸟地点」；intro-stats 的 `<text class="stat-value">5</text>`（重点区域）→ `6`。
- `navigation.wxss`：`.user-status-bar`（flex 横排、白底圆角卡片、`margin: 24rpx 24rpx 0`、内边距、`align-items: center`）、`.status-text`（column，name 28rpx 加粗、rank 22rpx 灰）、`.status-points`（绿色胶囊 `#2e8b57` 白字 + 右侧「成就 ›」灰字）。

- [ ] **Step 7: 改活动中心**

- `activity-center.js`：加 `goToAchievements()`。
- `activity-center.wxml`：在「头像商店」项后新增：

```xml
<view class="activity-item" bindtap="goToAchievements">
  <view class="activity-icon">🏆</view>
  <view class="activity-content">
    <text class="activity-title">我的成就</text>
    <text class="activity-desc">称号·徽章·成就海报</text>
  </view>
  <view class="arrow">›</view>
</view>
```

- [ ] **Step 8: 运行**

Run: `npx jest tests/utils/school-data.test.js tests/pages/navigation tests/pages/activities/activity-center.test.js tests/wxml.test.js && npm test`
Expected: PASS（全量 24 suites / 117 tests 全绿）

- [ ] **Step 9: 提交**

```bash
git add miniprogram/utils/school-data.js miniprogram/pages/navigation miniprogram/pages/activities/activity-center.js miniprogram/pages/activities/activity-center.wxml tests/utils/school-data.test.js tests/pages/navigation tests/pages/activities/activity-center.test.js
git commit -m "feat(miniprogram): 首页用户状态条、共用称号算法与活动中心成就入口"
```

---

### Task 7: 成就页口径/称号奖励修正 + Canvas 2D 海报

**Files:**
- Modify: `miniprogram/pages/achievements/achievements.js`、`achievements.wxml`、`achievements.wxss`
- Create: `tests/pages/achievements/achievements.test.js`

**Interfaces:**
- Consumes: Task 1 mock（overrides 注入 canvas 节点与回调）；Task 6 的 `getRankTitle`；Task 2 的 `totalEarned` 兜底；既有 `points-system` / `school-data`。

- [ ] **Step 1: 写失败测试 `tests/pages/achievements/achievements.test.js`**

```js
const ORIGINAL_TZ = process.env.TZ; process.env.TZ = 'Asia/Shanghai';
const fs = require('fs'), path = require('path');
const { installWxMock, capturePage, createPageInstance, loadModule } = require('../../helpers/wx-mock');
const REPO = path.resolve(__dirname, '../../..');
let wx, page, ps;
const canvasNode = () => {
  const ctx = { fillStyle: '#000', font: '', textAlign: '', fillRect: jest.fn(), fillText: jest.fn(),
    beginPath: jest.fn(), arc: jest.fn(), fill: jest.fn(), stroke: jest.fn() };
  return { width: 375, height: 667, getContext: () => ctx };
};
const withCanvas = (saveBehavior) => installWxMock({
  createSelectorQuery: () => {
    const node = canvasNode();
    return { select: () => ({ fields: () => ({ exec: (cb) => cb([{ node, width: 375, height: 667 }]) }) }) };
  },
  canvasToTempFilePath: (o) => o.success({ tempFilePath: 'tmp://p.png' }),
  saveImageToPhotosAlbum: saveBehavior
});
afterAll(() => { if (ORIGINAL_TZ === undefined) delete process.env.TZ; else process.env.TZ = ORIGINAL_TZ; });

beforeEach(() => {
  withCanvas((o) => o.success({}));
  ps = loadModule('miniprogram/utils/points-system');
  page = buildPage();
});
function buildPage() { return createPageInstance(capturePage('miniprogram/pages/achievements/achievements')); }

it('titleIcon 经 setData 计算且初始称号为学徒', () => {
  page.onShow();
  expect(page.data.titleIcon).toBe('🎓');
  expect(page.data.titles[0]).toBe('观鸟学徒');
});

it('首次进入不发称号奖励', () => {
  page.onShow();
  expect(ps.getTotalEarned()).toBe(0);            // 学徒不发，也不写 previous-title
  page.onShow();
  expect(ps.getTotalEarned()).toBe(0);
});

it('completedLevels 达 4 时升至学者并发 50 分，再次 onShow 不重复', () => {
  const schoolData = loadModule('miniprogram/utils/school-data');
  ['eq-1', 'eq-2', 'eq-3', 'sf-1'].forEach(id => schoolData.completeLevel(id, 3));
  const before = ps.getTotalEarned();
  page.onShow();
  expect(page.data.titles[0]).toBe('观鸟学者');
  expect(ps.getTotalEarned()).toBe(before + 50);
  const after = ps.getTotalEarned();
  page.onShow();
  expect(ps.getTotalEarned()).toBe(after);
});

it('海报编排：canvasToTempFilePath 收到 canvas，保存成功 toast', () => {
  page.onShow();
  page.generatePoster();
  expect(wx.canvasToTempFilePath).toHaveBeenCalledWith(expect.objectContaining({ canvas: expect.any(Object) }));
  expect(wx.saveImageToPhotosAlbum).toHaveBeenCalled();
  expect(wx.showToast).toHaveBeenCalledWith(expect.objectContaining({ title: '海报已保存到相册' }));
});

it('保存被拒授权时弹窗并引导 openSetting', () => {
  withCanvas((o) => o.fail({ errMsg: 'saveImageToPhotosAlbum:fail auth deny' }));
  page = buildPage();
  page.onShow();
  page.generatePoster();
  expect(wx.showModal).toHaveBeenCalled();
  expect(wx.openSetting).toHaveBeenCalled();
});

it('口径分离：学堂答对数与积分分开展示', () => {
  const schoolData = loadModule('miniprogram/utils/school-data');
  schoolData.completeLevel('eq-1', 3);
  page.onShow();
  expect(page.data.schoolCorrectTotal).toBe(3);
  const wxml = fs.readFileSync(path.join(REPO, 'miniprogram/pages/achievements/achievements.wxml'), 'utf8');
  expect(wxml).toContain('schoolCorrectTotal');
  expect(wxml).not.toContain('createCanvasContext');
  expect(wxml).toContain('type="2d"');
});
```

（`buildPage` 用函数声明置于用例之后是为了引用顺序稳定；`withCanvas` 在用例中途重装 mock 后必须重建 `page`——见「保存被拒授权」用例。）

- [ ] **Step 2: 运行，确认失败**

Run: `npx jest tests/pages/achievements/achievements.test.js`
Expected: FAIL（无 titleIcon 数据、首入即发 50、canvas 走旧 API、无 schoolCorrectTotal）

- [ ] **Step 3: 改 `achievements.js`**

- `loadAchievements()`：称号改 `const rank = schoolData.getRankTitle(progress.completedLevels.length)`（`titles: [rank.title]`、`level: rank.level`）；`titleIcon: rank.icon` 进 setData；`schoolCorrectTotal: progress.totalScore`；只在 `rank.title !== '观鸟学徒' && wx.getStorageSync('previous-title') !== rank.title` 时 `pointsSystem.addPoints('title:' + rank.title, 50)` 并写 `previous-title`（学徒首次进入与重复进入都不发、不写 key）；去掉 `onLoad()`（只留 `onShow()`）。
- `generatePoster()` 重写为 Canvas 2D：

```js
generatePoster() {
  const query = wx.createSelectorQuery();
  query.select('#poster-canvas').fields({ node: true, size: true }).exec((res) => {
    const { node } = res[0];
    if (!node) { wx.showToast({ title: '生成失败', icon: 'none' }); return; }
    const info = wx.getWindowInfo();
    const dpr = (info && info.pixelRatio) || 2;
    node.width = info.windowWidth * dpr;
    node.height = info.windowHeight * 0.8 * dpr;
    const ctx = node.getContext('2d');
    ctx.scale(dpr, dpr);
    this.drawPoster(ctx, info.windowWidth, info.windowHeight * 0.8);
    wx.canvasToTempFilePath({
      canvas: node,
      success: (r) => this.savePoster(r.tempFilePath),
      fail: () => { wx.hideLoading(); wx.showToast({ title: '生成失败', icon: 'none' }); }
    });
  });
}
```

  `drawPoster(ctx, w, h)`：Canvas 2D 属性/方法（`ctx.fillStyle = '#2e8b57'; ctx.fillRect(...)`、`ctx.font = 'bold 40px sans-serif'; ctx.fillText(...)`、`beginPath/arc/fill` 画徽章底），内容含：标题「🏆 我的成就」、`titleIcon` + 称号名、`completedLevels` 完成关数、`badges.length` 徽章数、`总获得积分: totalEarned`、落款「深圳观鸟记」；布局自定，无文字截断即可。`savePoster(filePath)`：`wx.saveImageToPhotosAlbum({ filePath, success: toast 成功, fail: (e) => { /auth deny|authorize/i.test(e.errMsg) ? wx.showModal({ title: '需要相册权限', content: '请在设置中开启相册权限后重试', success: () => wx.openSetting() }) : wx.showToast({ title: '保存失败', icon: 'none' }); } })`。保留开头的 `wx.showLoading` 与成功后的 `wx.hideLoading`。
- `getTitleIcon()` 方法可保留（兼容）但 WXML 不再调用。

- [ ] **Step 4: 改 `achievements.wxml` / `achievements.wxss`**

- wxml：`{{getTitleIcon()}}` → `{{titleIcon}}`；称号卡分数区 `{{totalScore}} 积分` → `{{schoolCorrectTotal}}` + 单位「学堂答对题数」；学习进度卡第三个 stat（`累计积分 {{totalScore}}+`）→ `学堂答对 {{schoolCorrectTotal}}`；`rank-list` 第一项（观鸟学徒）的 `{{completedLevels >= 1 ? 'active' : ''}}` 改为恒 `active`；`<canvas canvas-id="poster-canvas" ...>` → `<canvas type="2d" id="poster-canvas" class="poster-canvas"></canvas>`。
- wxss：为新的分数单位文案加小字号样式（如 `.score-unit-new` 或复用现有 `.score-unit`），确保不截断。

- [ ] **Step 5: 运行**

Run: `npx jest tests/pages/achievements/achievements.test.js tests/wxml.test.js && npm test`
Expected: PASS（全量 25 suites / 123 tests 全绿）

- [ ] **Step 6: 阶段 2 自动化验收**

Run:

```bash
npm test
du -sk miniprogram
find miniprogram/images/avatars -name '*.png' | wc -l
grep -rn "createCanvasContext\|canvas-id" miniprogram/ --exclude-dir=.git ; echo "old-canvas-rc=$?"
grep -rnF '.webp' miniprogram/ --exclude-dir=.git ; echo "webp-rc=$?"
```

Expected：`npm test` 全绿；`du` < 1300；头像计数 13；两个 grep 均无输出（rc=1）。把命令与结果写进报告。

- [ ] **Step 7: 提交**

```bash
git add miniprogram/pages/achievements tests/pages/achievements
git commit -m "feat(miniprogram): 成就页口径统一、称号奖励修正与 Canvas 2D 海报"
```

---

## 阶段 2 完成后的衔接（控制器执行，非子代理任务）

1. 生成预览二维码前**先征得用户同意**（等同上传开发版到用户微信账号），用开发者工具 CLI：`/Applications/wechatwebdevtools.app/Contents/MacOS/cli preview --project /Users/adder.chia/programs/github/minipro/birds`（根目录导入后可用；若 CLI 报项目未打开，请用户在开发者工具中打开根目录项目一次）。
2. 把设计 §6.2 清单第 1–5 项（启动 / 首页状态栏 / 头像商店 13 头像 / 地图 6 点与大图预览 / 成就海报保存与授权引导）交给用户在鸿蒙微信真机逐项验证并回收结果。
3. 问题修复回到对应任务的 fix 循环；全部通过后按 §6 写阶段 3 计划（云函数、根配置收口、`miniprogram/.git` 与死代码清理）。
