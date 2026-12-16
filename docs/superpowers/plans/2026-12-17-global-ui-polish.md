# 全局 UI 统一 polish Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 圆角/阴影/颜色/间距全量收敛到 token 体系,每页走查修布局 jank,全局守卫测试钉死。

**Architecture:** 先在 `app.wxss` 补齐 token(胶囊圆角、页面渐变、琥珀/蓝键帽变体)并搭「豁免名单棘轮」式全局守卫测试;之后每任务从一个页面/组件簇开始——把该簇文件移出豁免名单(RED),修复违规(GREEN),一簇一 commit。

**Tech Stack:** 微信小程序原生 WXSS,Jest(`npm test`)

**Spec:** `docs/superpowers/specs/2026-12-17-global-ui-polish-design.md`

## Global Constraints

- 不修改任何 `.js` 页面逻辑、不触碰 image/音频链路、不新增资源(主包体积红线)
- 新文案不写死「深圳观鸟记」品牌名(存量豁免)
- `--radius-card` token 值 15→20rpx(向实践主流对齐);既有 `var(--radius-card)` 引用随波及,一并回归
- 圆角守卫白名单:`8rpx`/`20rpx`/`50rpx`/`var(--radius-*`/`50%`(复合值逐段检查);px 值 ×2 折算就近归档
- 阴影守卫:仅允许 `none` 与 `var(--shadow-*`
- `background(-color): #fff` 禁止(`color: #fff` 文字反白保留);页面渐变字面量 `linear-gradient(180deg, #e8f5e9 0%, #f0f8f4 100%)` 禁止
- 每任务走查判据(spec §页面走查协议):与导航栏重复的页面级标题、无留白贴边元素、同一数据重复展示、明显对齐/间距断裂;间距节奏(页面留白 20rpx、卡片内边距 24rpx)顺手对齐;拿不准的记台账不硬改
- token 新增走「原硬编码搬迁」先例(app.wxss 既有 green/amber 变体注释体例)

## Review Focus

- `--radius-card` 15→20 的波及面:所有 `var(--radius-card)` 引用处(弹窗/卡片/图片框)观感轻微变圆,回归时须确认无布局破裂——由每任务的全量 `npm test` + 守卫测试兜底,真机预览兜目检
- quiz-fill/quiz-sort 的蓝键帽是**答题确认**语义色,搬迁为 token 不得改成绿色(改了会与选项对错反馈混淆)——守卫断言两个组件的提交按钮阴影引用 `--shadow-button-blue`
- activity-panel 是 px 体系的底部弹层,换算时保持「顶部圆角、底部贴边」结构不破坏
- 每页走查发现 jank 只修判据内的;判据外的记台账——防答辩前夜扩大战场
- 守卫棘轮不可回拨:任何任务不得把文件加回豁免名单——守卫测试自身含「豁免名单只减不增」断言

---

### Task 1: token 补齐 + 守卫棘轮搭架

**Files:**
- Modify: `miniprogram/app.wxss`(token 区 + `.button` 圆角)
- Create: `tests/wxss-tokens-guard.test.js`

**Interfaces:**
- Produces: token `--radius-pill: 50rpx`、`--gradient-page: linear-gradient(180deg, #e8f5e9 0%, #f0f8f4 100%)`、`--gradient-amber: linear-gradient(135deg, #ffc107, #ff9800)`、`--shadow-button-blue`/`--shadow-button-blue-press`、`--shadow-button-amber-press`、`--shadow-button-green-press`、`--shadow-active`(选中态绿光晕,取值 `0 4rpx 16rpx rgba(46, 139, 87, 0.3)`);守卫测试导出结构:文件顶 `EXEMPT` 数组(豁免名单,含全部 pages/components wxss 相对路径),后续任务从中删除
- `--radius-card: 15rpx → 20rpx`;`.button` 的 `border-radius: 10rpx` → `var(--radius-small)`

- [ ] **Step 1: 写守卫测试(此时尚全豁免,应 PASS;对 app.wxss 单文件先验证规则正确)**

测试结构(写死以下规则,供后续任务复用):

```js
// 全局 wxss token 守卫:豁免名单棘轮(只减不增)。规则依据 2026-12-17 设计稿。
const fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '../../miniprogram');
// 全量文件清单(硬编码),EXEMPT 之外的都受守卫管辖
const ALL = [
  'app.wxss',
  'pages/index/index.wxss',
  'pages/navigation/navigation.wxss',
  'pages/bird-encyclopedia/bird-encyclopedia.wxss',
  'pages/birding-spots/birding-spots.wxss',
  'pages/birding-school/school-home/school-home.wxss',
  'pages/birding-school/topic-detail/topic-detail.wxss',
  'pages/birding-school/level-detail/level-detail.wxss',
  'pages/activities/activity-center.wxss',
  'pages/activities/check-in.wxss',
  'pages/activities/knowledge-quiz.wxss',
  'pages/activities/identification-game.wxss',
  'pages/activities/sound-game.wxss',
  'pages/avatar-shop/avatar-shop.wxss',
  'pages/achievements/achievements.wxss',
  'components/progress-map/progress-map.wxss',
  'components/activity-panel/activity-panel.wxss',
  'components/level-card/level-card.wxss',
  'components/quiz-choice/quiz-choice.wxss',
  'components/quiz-fill/quiz-fill.wxss',
  'components/quiz-sort/quiz-sort.wxss',
];
const EXEMPT = ALL.filter(f => f !== 'app.wxss');
const read = (f) => fs.readFileSync(path.join(ROOT, f), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
const RADIUS_OK = new Set(['8rpx', '20rpx', '50rpx', '50%']);

describe('wxss token 守卫', () => {
  it('豁免名单合法:无重复、均为 ALL 成员(棘轮只减不增靠评审把关,此测试防伪造文件名)', () => {
    expect(new Set(EXEMPT).size).toBe(EXEMPT.length);
    EXEMPT.forEach(f => expect(ALL).toContain(f));
  });

  it.each(ALL.filter(f => !EXEMPT.includes(f)))('%s 圆角全走三档/变量/50%', (f) => {
    const vals = [...read(f).matchAll(/border-radius:\s*([^;]+);/g)].map(m => m[1]);
    vals.forEach(v => {
      v.trim().split(/\s+/).forEach(seg => {
        expect(seg.startsWith('var(--radius') || RADIUS_OK.has(seg)).toBe(true);
      });
    });
  });

  it.each(ALL.filter(f => !EXEMPT.includes(f)))('%s 阴影只走 token 或 none', (f) => {
    const vals = [...read(f).matchAll(/box-shadow:\s*([^;]+);/g)].map(m => m[1]);
    vals.forEach(v => {
      expect(v.trim() === 'none' || v.trim().startsWith('var(--shadow')).toBe(true);
    });
  });

  it.each(ALL.filter(f => !EXEMPT.includes(f)))('%s 无 background #fff、无页面渐变字面量', (f) => {
    const css = read(f);
    expect(css).not.toMatch(/background(?:-color)?:\s*#fff\b/);
    expect(css).not.toContain('linear-gradient(180deg, #e8f5e9 0%, #f0f8f4 100%)');
  });
});
```

- [ ] **Step 2: 跑守卫确认 RED — Expected: app.wxss 圆角规则 FAIL(`.button` 仍是 10rpx;`#fff`/渐变规则对 app.wxss 不触发)**

- [ ] **Step 3: app.wxss 补 token(注释体例照既有「色变体键帽」条目)、`--radius-card` 15→20、`.button` 圆角改 `var(--radius-small)`**

- [ ] **Step 4: 跑 `npx jest tests/wxss-tokens-guard.test.js` — Expected: PASS;再跑全量 `npm test` — Expected: 全绿(var(--radius-card) 15→20 波及处无测试断裂)**

- [ ] **Step 5: Commit**

```bash
git add miniprogram/app.wxss tests/wxss-tokens-guard.test.js
git commit -m "style(birds): token 补齐(胶囊圆角/页面渐变/琥珀与蓝键帽变体)+ 全局 wxss 守卫棘轮"
```

### Task 2: navigation 页

**Files:** Modify `miniprogram/pages/navigation/navigation.wxss`;Test 同 Task 1 文件(下同,不再重复)

**Interfaces:** Consumes Task 1 的守卫与 token;Produces 无

- [ ] **Step 1: 从 EXEMPT 删除 `'pages/navigation/navigation.wxss'`,跑守卫 — Expected: FAIL(该页 4 条圆角 30/16rpx、4 条手写阴影、1 条页面渐变字面量)**
- [ ] **Step 2: 修复**:`30rpx`→`var(--radius-card)`、`16rpx`→`var(--radius-card)`;`:93` 浅绿键帽→`var(--shadow-button-green)`、`:99`→`var(--shadow-button-green-press)`、`:176`(0 3rpx 0 #b5ccbf)→`var(--shadow-button-green-press)`、`:129` 重投影→`var(--shadow-modal)`;`:2` 页面渐变→`var(--gradient-page)`
- [ ] **Step 3: 走查 wxml**(判据见 Global Constraints;birding-school 入口卡片等如发现 jank 一并修,拿不准记台账)
- [ ] **Step 4: `npm test` 全绿;Commit** — `git commit -m "style(birds): navigation 页收敛 token + 守卫入册"`

### Task 3: index 首页

**Files:** Modify `miniprogram/pages/index/index.wxss`

- [ ] **Step 1: 移出豁免,守卫 FAIL(圆角 10/12rpx、`:523` 手写阴影)**
- [ ] **Step 2: 修复**:`91`/`483` 圆角→`var(--radius-small)`/`var(--radius-card)`(按元素形态选档);`:523` 大按钮投影→按元素形态选 `var(--shadow-button)` 系或 `var(--shadow-card)`
- [ ] **Step 3: 走查 wxml**(index 是门面页,只修判据内 jank,首屏重排属第二阶段)
- [ ] **Step 4: `npm test` 全绿;Commit** — `style(birds): index 页收敛 token + 守卫入册`

### Task 4: bird-encyclopedia 页

**Files:** Modify `miniprogram/pages/bird-encyclopedia/bird-encyclopedia.wxss`

- [ ] **Step 1: 移出豁免,守卫 FAIL(圆角 16/10rpx)**
- [ ] **Step 2: 修复**:`87`→`var(--radius-card)`、`200`→`var(--radius-small)`
- [ ] **Step 3: 走查 wxml**
- [ ] **Step 4: `npm test` 全绿;Commit** — `style(birds): bird-encyclopedia 页收敛 token + 守卫入册`

### Task 5: birding-spots 页

**Files:** Modify `miniprogram/pages/birding-spots/birding-spots.wxss`

- [ ] **Step 1: 移出豁免,守卫 FAIL(圆角 30/3/12rpx、3 条手写阴影,其中 2 条绿光晕为选中态)**
- [ ] **Step 2: 修复**:`110`/`265`→`var(--radius-card)`、`314`(3rpx 进度条)→`var(--radius-small)`、`358`→`var(--radius-small)`;`:54`/`:138` 绿光晕→`var(--shadow-active)`、`:361`→`var(--shadow-card)`
- [ ] **Step 3: 走查 wxml**
- [ ] **Step 4: `npm test` 全绿;Commit** — `style(birds): birding-spots 页收敛 token + 守卫入册`

### Task 6: birding-school 三子页 + level-card

**Files:** Modify `miniprogram/pages/birding-school/school-home/school-home.wxss`、`topic-detail/topic-detail.wxss`、`level-detail/level-detail.wxss`、`components/level-card/level-card.wxss`

- [ ] **Step 1: 四文件移出豁免,守卫 FAIL(圆角 16/24/30/32rpx、level-detail 5 条手写阴影含琥珀 `:274`、school-home `:32`)**
- [ ] **Step 2: 修复**:圆角 16/24/32→`var(--radius-card)`、30→`var(--radius-card)`;`background: #fff`→`var(--bg-card)`;level-detail `:113`→`var(--shadow-modal)`、`:125` 绿投影→`var(--shadow-active)` 或 `var(--shadow-button)`(按元素形态)、`:274` 琥珀成就入口→`var(--shadow-button-amber)`、`.action-btn.achievements` 渐变→`var(--gradient-amber)`;school-home `:32`→`var(--shadow-card)`;level-card `:6` 圆角→`var(--radius-card)`
- [ ] **Step 3: 走查三个子页 wxml**
- [ ] **Step 4: `npm test` 全绿;Commit** — `style(birds): birding-school 收敛 token + 守卫入册`

### Task 7: activities 四页 + quiz 三组件

**Files:** Modify `miniprogram/pages/activities/check-in.wxss`、`knowledge-quiz.wxss`、`identification-game.wxss`、`sound-game.wxss`、`components/quiz-choice/quiz-choice.wxss`、`quiz-fill/quiz-fill.wxss`、`quiz-sort/quiz-sort.wxss`

**Interfaces:** Consumes Task 1 的 `--shadow-button-blue`/`-press`(蓝键帽取值 = quiz-fill `:122`/`:133` 原样搬迁 `#1a5c8a` 系)

- [ ] **Step 1: 七文件移出豁免,守卫 FAIL**
- [ ] **Step 2: 修复**:check-in `65`(25px)→`var(--radius-pill)`、`:152` 琥珀按压→`var(--shadow-button-amber-press)`;sound-game `55`(999rpx)→`var(--radius-pill)`;knowledge-quiz/identification-game 按各自违规清单处理;quiz-choice 圆角 16→`var(--radius-card)`、40→`var(--radius-pill)`;quiz-fill/quiz-sort 圆角 12→`var(--radius-small)`、16→`var(--radius-card)`,蓝键帽 `:122`/`:133`(quiz-fill)与 `:109`/`:120`(quiz-sort)→`var(--shadow-button-blue)`/`var(--shadow-button-blue-press)`
- [ ] **Step 2b: 蓝键帽语义钉死测试(追加进守卫文件)**:断言 quiz-fill 与 quiz-sort 的 wxss 均含 `var(--shadow-button-blue`(防后人顺手改成绿色键帽、与选项对错反馈混淆)——先跑确认绿(Step 2 已迁),此测试只作回归钉
- [ ] **Step 3: 走查四页 wxml**(游戏类页面揭示态/选项态在 12 月已多轮真机打磨,只修判据内 jank)
- [ ] **Step 4: `npm test` 全绿;Commit** — `style(birds): activities 页组收敛 token + 守卫入册`

### Task 8: avatar-shop 页

**Files:** Modify `miniprogram/pages/avatar-shop/avatar-shop.wxss`

- [ ] **Step 1: 移出豁免,守卫 FAIL(圆角 16rpx×4、浅阴影、4 处 `background: #fff`、页面渐变字面量)**
- [ ] **Step 2: 修复**:圆角→`var(--radius-card)`、阴影→`var(--shadow-card)`、`#fff` 底→`var(--bg-card)`、渐变→`var(--gradient-page)`
- [ ] **Step 3: 走查 wxml**
- [ ] **Step 4: `npm test` 全绿;Commit** — `style(birds): avatar-shop 页收敛 token + 守卫入册`

### Task 9: achievements 收尾

**Files:** Modify `miniprogram/pages/achievements/achievements.wxss`

- [ ] **Step 1: 移出豁免,守卫 FAIL(圆角 16rpx×3、12rpx、5 条手写阴影、4 处 `#fff` 底、页面渐变字面量)**
- [ ] **Step 2: 修复**:圆角 16→`var(--radius-card)`、12→`var(--radius-small)`;`:15`/`:86`→`var(--shadow-card)`、`:206`→`var(--shadow-card)`、`:311`→`var(--shadow-button-amber)`、`:317`→`var(--shadow-button-amber-press)`、`:345`→`var(--shadow-card)`;`#fff` 底→`var(--bg-card)`;`:3` 渐变→`var(--gradient-page)`;`:303`/`:21` 琥珀渐变→`var(--gradient-amber)`;badge-item 金底 `#fff8e1→#fff3cd` 保留(局部装饰色,加注释)
- [ ] **Step 3: 走查 wxml**(12-16 已走查过一遍,复检即可)
- [ ] **Step 4: `npm test` 全绿;Commit** — `style(birds): achievements 收敛 token + 守卫入册`

### Task 10: 共享组件收尾(守卫转全量)

**Files:** Modify `miniprogram/components/progress-map/progress-map.wxss`、`components/activity-panel/activity-panel.wxss`

- [ ] **Step 1: 两文件移出豁免,守卫 FAIL(progress-map 圆角 24rpx + 2 阴影 + `#fff` 底;activity-panel px 体系 16px/12px 圆角、8px/4px 阴影、`background-color: #fff`)**
- [ ] **Step 2: 修复**:progress-map `:6`→`var(--radius-card)`、`:40`→`var(--shadow-card)`、`:88`→`var(--shadow-modal)`、`:38` `#fff`→`var(--bg-card)`(`:5` 的 `#e8f5e9→#c8e6c9` 渐变非页面渐变,保留不动);activity-panel `28`(16px 16px 0 0)→`20rpx 20rpx 0 0`、`81`(12px)→`var(--radius-card)`、`:33`(0 8px 32px)→`var(--shadow-modal)`、`:90`(0 4px 8px)→`var(--shadow-card)`、`:27` `#fff`→`var(--bg-card)`——保持弹层「顶部圆角、底部贴边」结构
- [ ] **Step 3: `npm test` 全绿 —— 此时 EXEMPT 为空,守卫覆盖全部 21 个文件**
- [ ] **Step 4: Commit** — `style(birds): 共享组件收敛 token,守卫转全量`
