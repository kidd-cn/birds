# 特色鸟种名录查看（观鸟点页「鸟类」标签页）Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 把 6 个观鸟点 × 12 种的 `special_species` 查证名录在现有观鸟点页「鸟类」标签页中展示，并可跳转首页地图查看有记录鸟种的详情。

**Architecture:** 不新增页面。观鸟点页 `buildParkDetails` 生成 `specialSpeciesChips`（含是否已有观鸟记录的标记），「鸟类」标签页新增「特色鸟种」标签墙；点有记录的种时通过 storage `pendingBirdId` 把记录 id 带到首页，首页 onLoad 后弹出该鸟详情弹层（复用 `onMarkerTap` 的 setData 路径）。

**Tech Stack:** 微信小程序原生（WXML/WXSS/JS CommonJS）、Jest 29.7 + `tests/helpers/wx-mock.js`

**Spec:** 用户确认的方案 A（2026-12-12 对话）：填充现有「鸟类」标签页；有记录的种加 📷 角标并可跳转；无记录的种提示；「常见鸟种」改名「观鸟记录」；观鸟点卡片加特色鸟种数量提示。

## Global Constraints

- 不使用 WebP；不新增任何图片资源。
- 不改云函数（`special_species` 已三处同步，页面读本地单源 `utils/birdingSpots.js`）。
- ~~Storage key 新增 `pendingBirdId`（读取后必须 `wx.removeStorageSync` 清除，一次性消费）。~~ → 已修订为 `pendingBirdSpecies`（鸟种名契约），见文末「修订记录」。
- 鸟种记录匹配规则：`realBirdObservations` 中 `r.species === 名称` 且 `matchesSpot(r.locationName, spot)`。
- 产品代码不得为测试机制改变形状（不得引入 globalThis 共享状态等，已裁决 3 次）。
- 测试模块加载顺序：先 `capturePage`/`captureComponent` 再 `require` 页面模块（resetModules 时序教训）。

## Review Focus

- 「特色鸟种」标签墙在 `special_species` 为空/缺字段时（旧数据、云函数返回对象）不渲染也不报错——期望：空数组静默处理。
- `pendingBirdId` 指向的记录不在当前首页数据中时（如用户清缓存后残留）不得弹层报错——期望：忽略并清除 key。
- 同一点内同名鸟种多条记录（如苍鹭在华侨城与东湖各有一条，但 per-spot 匹配后唯一）——期望：chip 取该点内第一条匹配。
- 卡片上 `special_species.length` 在字段缺失时显示 NaN——期望：显示 0 或不显示该行。

---

### Task 1: 观鸟点页「鸟类」标签页特色鸟种标签墙

**Files:**
- Modify: `miniprogram/pages/birding-spots/birding-spots.js`（`buildParkDetails`）
- Modify: `miniprogram/pages/birding-spots/birding-spots.wxml`（卡片提示行 + 鸟类标签页）
- Modify: `miniprogram/pages/birding-spots/birding-spots.wxss`（chip 样式）
- Test: `tests/pages/birding-spots/birding-spots.test.js`

**Interfaces:**
- Consumes: `getAllSpots()`、`matchesSpot(locationName, spot)`（`utils/birdingSpots`）、`realBirdObservations`（`utils/birdData`，字段 `id`/`species`/`locationName`）
- Produces: `selectedSpot.specialSpeciesChips: [{name: string, hasRecord: boolean, recordId: number|null}]`；`selectedSpot.specialSpeciesCount: number`；~~`specialSpeciesOf(spotIndex) → chips`（Task 2 的跳转依赖 `recordId`）~~（该接口从未实现，属计划过度规约；跳转改按鸟种名，`recordId` 仅作展示信息，见文末「修订记录」）

- [ ] **Step 1: 写失败测试**（`tests/pages/birding-spots/birding-spots.test.js` 追加用例）

```js
// 仙湖植物园（special_species 含 夜鹭；birdData id=5 夜鹭 locationName=仙湖植物园）
// buildParkDetails 后：
//  - specialSpeciesChips 长度 === spot.special_species.length (12)
//  - 夜鹭 chip: hasRecord === true, recordId === 5
//  - 白鹭 chip: hasRecord === false, recordId === null
//  - specialSpeciesCount === 12
//  - 有记录的种在原 birds 数组中仍然存在（观鸟记录不受影响）
// 构造 special_species 缺失的 spot（浅拷贝删字段）→ chips === [], count === 0，不抛错
```

- [ ] **Step 2: 跑测试确认失败**：`npx jest tests/pages/birding-spots --no-coverage`（FAIL：`specialSpeciesChips` undefined）

- [ ] **Step 3: 实现**（`buildParkDetails` 返回对象中追加）

```js
const specialSpeciesChips = (spot.special_species || []).map(name => {
  const record = realBirdObservations.find(
    r => r.species === name && matchesSpot(r.locationName, spot)
  );
  return { name, hasRecord: !!record, recordId: record ? record.id : null };
});
// 返回对象追加: specialSpeciesChips, specialSpeciesCount: specialSpeciesChips.length
```

WXML：观鸟点卡片 `spot-details` 末尾加 `<view class="detail-item"><text class="label">特色鸟种：</text><text class="value">{{item.specialSpeciesCount || 0}} 种精选名录</text></view>`；「鸟类」标签页在「常见鸟种」之前加「特色鸟种」区：标题 `特色鸟种（{{selectedSpot.specialSpeciesCount}}）`，`wx:for="{{selectedSpot.specialSpeciesChips}}"` 渲染 chip（`bindtap="tapSpeciesChip" data-index="{{index}}"`，`hasRecord` 时显示 📷 角标）；「常见鸟种」标题改为「观鸟记录」；`tapSpeciesChip`：有记录 → `wx.setStorageSync('pendingBirdId', recordId)` 后调用现有 `goToMap()`，无记录 → `wx.showToast({ title: '暂无观鸟记录，去现场遇见它', icon: 'none' })`。WXSS：chip 横向换行流式布局（`display:flex; flex-wrap:wrap`），chip 为圆角小胶囊。

- [ ] **Step 4: 跑测试确认通过**：`npx jest tests/pages/birding-spots --no-coverage`（PASS），再 `npm test` 全绿（24 套件）

- [ ] **Step 5: 提交**：`git add` 四个文件，`git commit -m "feat(birding-spots): 观鸟点详情鸟类标签页新增特色鸟种标签墙（12 种查证名录）"`

### Task 2: chip 跳转首页地图弹出该鸟详情

**Files:**
- Modify: `miniprogram/pages/index/index.js`（`onLoad` 尾部）
- Test: `tests/pages/index/index.test.js`

**Interfaces:**
- Consumes: Task 1 写入的 storage `pendingBirdId`（number，record.id）；首页现有 `birdData` 数组与 `onMarkerTap` 的弹层 setData 路径（`showDetail: true, currentBird`）
- Produces: 首页打开时一次性消费 `pendingBirdId` → 弹出对应鸟详情弹层

- [ ] **Step 1: 写失败测试**（`tests/pages/index/index.test.js` 追加用例）

```js
// 场景 1：storage 预置 pendingBirdId=2（大白鹭）→ 页面加载完成后 showDetail===true
//   且 currentBird.id===2；随后 storage 中 pendingBirdId 已被 removeStorageSync
// 场景 2：pendingBirdId=999（不存在）→ showDetail 不为 true，key 被清除，无异常
```

- [ ] **Step 2: 跑测试确认失败**：`npx jest tests/pages/index --no-coverage`（FAIL）

- [ ] **Step 3: 实现**：`onLoad` 末尾（及数据加载完成后若 onLoad 时机数据未就绪，则在加载完成点，实现者按 index.js 实际加载路径选择安全的单一挂点）读取 `pendingBirdId`，在 `this.data.birdData` 中按 `id` 匹配，命中即按 `onMarkerTap` 的路径 `setData({ showDetail: true, currentBird })`，最后无论命中与否 `wx.removeStorageSync('pendingBirdId')`。

- [ ] **Step 4: 跑测试确认通过**：`npx jest tests/pages/index --no-coverage`（PASS），再 `npm test` 全绿

- [ ] **Step 5: 提交**：`git commit -m "feat(index): 观鸟点页特色鸟种 chip 可跳转地图并弹出对应鸟种详情"`

---

## 修订记录

- **2026-12-12（终审修复）**：chip → 首页跳转契约由 storage `pendingBirdId`（数字记录 `id`）改为 `pendingBirdSpecies`（鸟种名，`bird.species` 严格相等匹配）。原因：云端记录只有 `_id` 无数字 `id`，`cloudEnabled` 开启后 id 契约永不命中。同时 `goToMap(speciesName)` 仅在坐标校验通过后写入 key（紧邻 `redirectTo`），修复无效观鸟点路径的 storage 泄漏；WXML `bindtap` 会把事件对象作首参传入，故 `goToMap` 内按 `typeof === 'string'` 校验。一次性消费（先清除再匹配）语义不变。
- `specialSpeciesOf(spotIndex)` 计划接口未实现（计划过度规约，已废弃）；`specialSpeciesChips` 形状 `{name, hasRecord, recordId}` 保持不变，`recordId` 仅作展示信息，导航不再使用。
