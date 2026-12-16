# 深圳鸟类概览页 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 首页「50万+」瓷砖可点,进入约 2000 字的深圳鸟类专业全景介绍页。

**Architecture:** 新增纯内容页 `pages/bird-intro/bird-intro`(四件套),首页瓷砖 `navigateTo` 进入;内容以静态 wxml 分六节,事实沿用 app 既有口径。

**Tech Stack:** 微信小程序原生,Jest

**Spec:** `docs/superpowers/specs/2026-12-17-bird-intro-page-design.md`

## Global Constraints

- 正文中文 ≥1800 字(测试钉);六节标题齐全
- 事实只沿用 app 既有口径(116 收录 / 6 观鸟点 / 50万+ 年停留 / 东亚-澳大利西亚迁飞通道),不新增未核实数字
- 新文案不写死「深圳观鸟记」品牌名
- wxss 全 token,`pages/bird-intro/bird-intro.wxss` 直接加入守卫 ALL 清单(新页即受管)
- 概览页为非 tab 页,入口用 `navigateTo`

## Review Focus

- 字数统计口径:测试统计「wxml 去标签后的中文字符数」,≥1800——防未来删稿无人察觉
- 瓷砖入口跳转方式:navigateTo(非 tab 页),不得误用 switchTab
- 守卫清单防漂移:新 wxss 必须与磁盘一致断言保持绿

---

### Task 1: 概览页四件套 + 测试

**Files:**
- Create: `miniprogram/pages/bird-intro/bird-intro.{js,wxml,wxss,json}`
- Modify: `miniprogram/app.json`(pages 注册)
- Modify: `tests/wxss-tokens-guard.test.js`(ALL 加 bird-intro)
- Test: `tests/pages/bird-intro/bird-intro.test.js`

- [ ] **Step 1: 页面测试(RED)**——capturePage 载入页面(onLoad 无异常);读 wxml 断言六节标题(区位与迁飞通道/四种生境/四季鸟况/旗舰与珍稀物种/数字看深圳鸟/观鸟伦理)齐全,去标签中文字符数 ≥1800
- [ ] **Step 2: 实现四件套**——js 为空 Page;json 标题「深圳鸟类概览」;wxml 六节长文;wxss 全 token
- [ ] **Step 3: app.json 注册 + 守卫入册;`npm test` 全绿;Commit**

### Task 2: 首页瓷砖入口

**Files:**
- Modify: `miniprogram/pages/navigation/navigation.{js,wxml}`
- Test: `tests/pages/navigation/navigation.test.js`(追加)

- [ ] **Step 1: 测试(RED)**——`goBirdIntro()` 以 `url: '/pages/bird-intro/bird-intro'` 调 `wx.navigateTo`;wxml 第三格 `bindtap="goBirdIntro"`
- [ ] **Step 2: 实现;`npm test` 全绿;Commit**
