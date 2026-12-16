# 成就页布局优化 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 收拾成就页首屏——删重复横幅、头像卡对齐栅格、去重「学堂答对」圆环、统一按钮边距。

**Architecture:** 纯 `achievements.wxml` + `achievements.wxss` 布局改动，不碰 `achievements.js`。结构守卫测试沿用本测试文件已有的 `fs.readFileSync` 读 wxml/wxss 断言模式。

**Tech Stack:** 微信小程序原生 WXML/WXSS,Jest(`npm test`)

**Spec:** `docs/superpowers/specs/2026-12-16-achievements-layout-design.md`

## Global Constraints

- 不修改 `miniprogram/pages/achievements/achievements.js`(海报 canvas、积分/称号计算不动)
- 复用现有 CSS 变量 token,不引入新颜色值
- `schoolCorrectTotal` 必须仍在 wxml 中至少出现一处(称号卡 `score-section`)——现有测试 `口径分离：学堂答对数与积分分开展示` 断言了这一点
- 颜色/圆角/边距走全页卡片既有值:margin `20rpx`、圆角 `20rpx`、卡片 padding `24rpx`

## Review Focus

- 删横幅后第一张卡(头像卡)必须自带 20rpx 上边距,不能出现贴顶或双倍间距——测试钉死 wxss 中 avatar-section 含 `margin: 20rpx`
- 「学堂答对」去重后称号卡仍是唯一展示点——测试钉死 wxml 中 `stat` 圆环只出现 2 个(关卡/徽章),`schoolCorrectTotal` 只出现在 title-card 区块
- wxss 死样式清理:banner 相关类(`.top-banner/.banner-*`)必须全删,不留僵尸 CSS——测试钉死 wxss 不含 `banner`
- 按钮栅格统一后海报按钮边距不受影响——测试钉死 `.poster-btn` 仍含 `margin: 30rpx 20rpx 20rpx`

---

### Task 1: 结构守卫测试先行（RED）

**Files:**
- Modify: `tests/pages/achievements/achievements.test.js`（文件末尾追加）

**Interfaces:**
- Consumes: 文件内已有的 `fs`/`path`/`REPO` 常量（第 2、4 行已定义）
- Produces: 4 条 wxml/wxss 结构守卫断言，Task 2 的实现以此为准

- [ ] **Step 1: 追加 4 条结构守卫测试**

```js
// ---- 布局优化结构守卫（2026-12-16 设计稿）----

const readAchievementsFile = (ext) =>
  fs.readFileSync(path.join(REPO, `miniprogram/pages/achievements/achievements.${ext}`), 'utf8');

it('布局守卫：删除与导航栏重复的顶部横幅，wxss 不留 banner 僵尸样式', () => {
  expect(readAchievementsFile('wxml')).not.toContain('top-banner');
  expect(readAchievementsFile('wxss')).not.toMatch(/banner/i);
});

it('布局守卫：头像卡对齐全页栅格（左右 20rpx、圆角 20rpx、自带上边距）', () => {
  expect(readAchievementsFile('wxss')).toMatch(/\.avatar-section\s*\{[^}]*margin:\s*20rpx/);
  expect(readAchievementsFile('wxss')).toMatch(/\.avatar-section\s*\{[^}]*border-radius:\s*20rpx/);
});

it('布局守卫：学习进度只保留关卡/徽章两环，学堂答对仅在称号卡出现一次', () => {
  const wxml = readAchievementsFile('wxml');
  expect((wxml.match(/class="stat-ring"/g) || []).length).toBe(2);
  expect((wxml.match(/schoolCorrectTotal/g) || []).length).toBe(1);
});

it('布局守卫：两个按钮统一栅格（shop-btn 补左右 20rpx，poster-btn 边距不动）', () => {
  expect(readAchievementsFile('wxss')).toMatch(/\.shop-btn\s*\{[^}]*margin:\s*24rpx 20rpx/);
  expect(readAchievementsFile('wxss')).toMatch(/\.poster-btn\s*\{[^}]*margin:\s*30rpx 20rpx 20rpx/);
});
```

- [ ] **Step 2: 跑测试确认 RED**

Run: `npx jest tests/pages/achievements/achievements.test.js -t "布局守卫"`
Expected: 4 条全 FAIL(横幅还在、圆环 3 个、边距缺失)

### Task 2: wxml/wxss 布局实施（GREEN）

**Files:**
- Modify: `miniprogram/pages/achievements/achievements.wxml:13-22`（删横幅）、`:62-68`（删第三圆环）
- Modify: `miniprogram/pages/achievements/achievements.wxss:7-46`（删 banner 样式）、`:379-387`（avatar-section）、`:419-427`（shop-btn）

**Interfaces:**
- Consumes: Task 1 的 4 条守卫测试
- Produces: 最终页面结构 = 头像卡 → 称号卡 → 学习进度(两环+进度条) → 徽章墙 → 称号进度 → 两按钮

- [ ] **Step 1: wxml 删横幅**

删除 `<!-- 顶部Banner -->` 整个 `<view class="top-banner">…</view>` 块(wxml 第 13-22 行)。

- [ ] **Step 2: wxml 删「学堂答对」第三圆环**

删除 `progress-stats` 内第三个 `<view class="stat-item">`(内容为 `schoolCorrectTotal`/`题`/`学堂答对`，wxml 第 62-68 行)。前两环(已完成关卡、获得徽章)不动。

- [ ] **Step 3: wxss 删 banner 样式块**

删除 `.top-banner`、`.banner-content`、`.banner-title`、`.banner-subtitle`、`.banner-decoration`、`.banner-icon` 六个规则(wxss 第 7-46 行)。

- [ ] **Step 4: wxss 头像卡对齐**

`.avatar-section` 的 `margin-bottom: 24rpx` 改为 `margin: 20rpx`，`border-radius: 16rpx` 改为 `20rpx`。其余属性(padding/display/background/box-shadow)不动。

- [ ] **Step 5: wxss 按钮栅格**

`.shop-btn` 的 `margin: 24rpx 0` 改为 `margin: 24rpx 20rpx`。`.poster-btn` 不动。

- [ ] **Step 6: 跑测试确认 GREEN**

Run: `npx jest tests/pages/achievements/achievements.test.js`
Expected: 全 PASS(含既有 6 条旧测试——第 81 行 `schoolCorrectTotal` 断言由称号卡满足)

- [ ] **Step 7: 全量回归**

Run: `npm test`
Expected: 278 + 4 = 282 全绿

- [ ] **Step 8: Commit**

```bash
git add miniprogram/pages/achievements/achievements.wxml \
        miniprogram/pages/achievements/achievements.wxss \
        tests/pages/achievements/achievements.test.js
git commit -m "style(birds): 成就页布局优化——删重复横幅、头像卡对齐栅格、去重学堂答对圆环、统一按钮边距"
```
