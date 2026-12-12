# UI 主题化与答辩演示精修 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 全局主题落地（消灭硬编码色）+ 四个答辩重点页按「清新湿地」方向精修，2026-12-19 答辩前冻结。

**Architecture:** 先修 token 层（app.wxss 去重 + 补 token），机械替换铺满非重点页与组件，再逐个精修重点页（每页独立提交、独立可验收），最后两轮真机迭代冻结。纯样式工作：WXSS/WXML 属性/JS 色值字面量三级替换，绑定与数据流不动。

**Tech Stack:** 微信小程序 WXSS/WXML（rpx）、jest（wx-mock harness）、WeChat DevTools CLI（预览出码）

**Spec:** `docs/superpowers/specs/2026-12-12-ui-theme-polish-design.md`（颜色映射规则、精修忠实度、页面清单以 spec 为准，本计划不重复其内容）

## Global Constraints

- 测试基线绿：`npm test` 26 套件（当前 148 用例，Task 4 会 +1）每个任务结束时必须全绿
- 禁止引入 WebP；新装饰元素禁用大范围 `blur`/高开销滤镜（鸿蒙真机教训）
- 颜色映射规则按 spec「约束」节执行：`#4caf50` 按语义分 `--primary-green`/`--success`；`#f44336`→`--error`、`#ffc107` 系→`--warning`、`#2196f3`/`#3498db`→`--info`；灰阶 `#333/#666/#888/#999`→`--text-primary/--text-secondary/--text-muted`；`#f5f5f5/#f0f0f0`→`--bg-card-alt`；纯白 `#fff` 可保留；拿不准的原样保留并在提交说明列清单
- var() 不可达处允许字面量替换：WXML 属性、JS 内样式对象；仅色值字符串改动，绑定/数据流/节点结构不动（新增纯装饰节点允许）
- 页面 `.json` 窗口底色：五页 `"backgroundColor"` → `#f0f8f4`
- 新 token（Task 1 定义，后续任务消费）：`--gradient-primary: linear-gradient(135deg, #2e8b57, #3cb371)`、`--icon-bg: #e8f5e9`；主题绿字面量统一写 `#2e8b57`
- 精修忠实度（spec 裁决）：只重样式现有元素，不加新 UI 表面；LOGO 照片保留；四张功能卡全保留
- 提交信息用中文 conventional 风格（对齐仓库历史）

## Review Focus

1. **WXSS 语法错误 → 整页样式丢失**：测试不读 WXSS，语法坏只有编译能暴露——每个改 WXSS 的任务以 `npm test` + 收尾 Task 7 的 CLI 预览编译成功为准；预期：预览出码成功即编译通过
2. **鸿蒙真机新装饰渲染回归**：渐变/色斑在真机的表现与模拟器可能不同——Task 7 真机目检重点页装饰元素；预期：装饰可见且不引起卡顿
3. **组件内 var() 继承失效**：组件样式隔离但 CSS 变量沿树继承，理论上安全——Task 2 对组件逐一 grep 确认写的是 `var(--x)` 而非新硬编码；预期：头像/评分星等组件在真机上是主题色
4. **地图 callout 色写错位置**：`buildBirdMarkers` 的色值在 JS——Task 4 用测试钉住 `#2e8b57`；预期：标记标签绿底白字
5. **quiz 选项对错色语义颠倒**：正确/错误态映射反了演示即翻车——Task 6 真机答对/答错各验一次；预期：答对绿、答错红

---

### Task 1: Token 层修复与扩展（app.wxss）

**Files:**
- Modify: `miniprogram/app.wxss`（重复块 45-131 与 133-219，删其一；`.button` 两处合并为一）
- Modify: `docs/superpowers/specs/2026-12-12-ui-theme-polish-design.md`、`docs/superpowers/plans/2026-12-12-ui-theme-polish.md`（随本任务首次入库）

**Interfaces:**
- Produces: `page` 选择器内新增 `--gradient-primary`、`--icon-bg` 两个 CSS 变量；`.button` 使用 `var(--primary-green)`；后续所有精修任务消费这两个 token

- [ ] **Step 1: 删除重复样式块**：45-131 行与 133-219 行完全重复，删除后者（保留前段，含 `var(--primary-green)` 版 `.button`），`#007aff` 版随之消失
- [ ] **Step 2: 扩展 token**：`page` 选择器内、功能色注释块之后追加：
  ```css
  /* 渐变与图标底色（2026-12-12 精修新增） */
  --gradient-primary: linear-gradient(135deg, #2e8b57, #3cb371);
  --icon-bg: #e8f5e9;
  ```
- [ ] **Step 3: 验证**：`grep -c "007aff" miniprogram/app.wxss` → `0`；`grep -c "\.bird-detail-modal {" miniprogram/app.wxss` → `1`；`grep -c "gradient-primary" miniprogram/app.wxss` → `1`
- [ ] **Step 4: 回归**：`npm test` → 26 套件全绿
- [ ] **Step 5: Commit**

```bash
git add miniprogram/app.wxss docs/superpowers/specs/2026-12-12-ui-theme-polish-design.md docs/superpowers/plans/2026-12-12-ui-theme-polish.md
git commit -m "feat(ui): app.wxss 去重修复蓝按钮并新增渐变/图标底色 token（UI 精修 1/8）"
```

### Task 2: 机械打底——非重点页、组件与窗口底色

**Files:**
- Modify: `miniprogram/pages/avatar-shop/avatar-shop.wxss`、`miniprogram/pages/achievements/achievements.wxss`、`miniprogram/pages/activities/activity-center.wxss`、`miniprogram/pages/activities/check-in.wxss`、`miniprogram/pages/activities/identification-game.wxss`、`miniprogram/pages/birding-school/school-home/school-home.wxss`、`miniprogram/pages/birding-school/topic-detail/topic-detail.wxss`、`miniprogram/pages/birding-school/level-detail/level-detail.wxss`
- Modify: `miniprogram/components/`（8 个组件的 .wxss：avatar-display、quiz-choice、progress-map、star-rating、activity-panel、level-card、quiz-fill、quiz-sort）
- Modify: `miniprogram/pages/activities/identification-game.wxml`（`activeColor="#4CAF50"` → `"#2e8b57"`，仅属性值）
- Modify: 5 个页面 `.json`（navigation、birding-spots、activities/knowledge-quiz、activities/activity-center、activities/identification-game）的 `"backgroundColor": "#f5f5f5"` → `"#f0f8f4"`

**Interfaces:**
- Consumes: Task 1 的 `--icon-bg`
- Produces: 非重点页与全部组件零 off-theme 硬编码色（白名单外）；五个演示路径页面窗口底色与全局一致。knowledge-quiz 页面级 wxss 不在本任务（Task 6 一并处理），但其 `.json` 在本任务

- [ ] **Step 1: 逐文件替换**：按 Global Constraints 映射规则处理上述 wxss 中所有硬编码色；组件内同样用 `var(--x)`（CSS 变量穿透样式隔离）；`check-in.wxss:74` 附近的紫渐变（`#667eea→#764ba2`）→ `var(--gradient-primary)`；浅状态底 `#ffebee/#fff8e1/#e3f2fd` 无对应 token，原样保留并记入提交说明清单
- [ ] **Step 2: 五个 `.json` 窗口底色** → `"#f0f8f4"`
- [ ] **Step 3: 验证**：`grep -rn "#4caf50\|#4CAF50\|#f44336\|#ffc107\|#2196f3\|#667eea\|#764ba2" miniprogram/pages miniprogram/components --include="*.wxss" | grep -v "pages/index\|pages/navigation\|pages/birding-spots\|activities/knowledge-quiz"` → 空输出；`grep -l "\"backgroundColor\": \"#f5f5f5\"" miniprogram/pages -r` → 空输出
- [ ] **Step 4: 回归**：`npm test` 全绿
- [ ] **Step 5: Commit**（提交说明附保留字面量清单）

```bash
git add -A miniprogram/pages miniprogram/components
git commit -m "feat(ui): 非重点页与组件主题变量归一，窗口底色统一（UI 精修 2/8）"
```

### Task 3: 导航首页精修（评委第一眼）

**Files:**
- Modify: `miniprogram/pages/navigation/navigation.wxss`
- Modify: `miniprogram/pages/navigation/navigation.wxml`（仅允许纯装饰节点/类名调整）

**Interfaces:**
- Consumes: Task 1 的 `--gradient-primary`、`--icon-bg`
- Produces: 首页观感 = mockup A（`.superpowers/brainstorm/88879-1797061368/content/visual-style.html`）；后续页面装饰密度以此为基准

- [ ] **Step 1: 头部与状态条**：白卡化（现有元素重样式：圆角/阴影走 `--shadow-card`/`--radius-card` 系），积分胶囊用 `--icon-bg` 底 + `--text-accent` 字；不增删数据绑定
- [ ] **Step 2: 装饰圆弱化**：`.top-decoration` 三个圆改低饱和绿色斑（`rgba(60,179,113,0.10~0.16)` 系），置于内容层之下不抢焦点
- [ ] **Step 3: feature 卡片**：四张卡圆角统一 `--radius-card`、阴影 `--shadow-card`、图标底 `--icon-bg`；间距节奏统一（上下间距一致即可，具体 rpx 自行裁量）
- [ ] **Step 4: intro-card 渐变条**：背景 `var(--gradient-primary)` 白字，`.stat-value` 加粗白色、`.stat-label` 白色 85% 透明度
- [ ] **Step 5: 验证**：`grep -c "var(--" miniprogram/pages/navigation/navigation.wxss` ≥ 10；`npm test` 全绿（wxml.test.js 不锁 navigation 类名）
- [ ] **Step 6: Commit**

```bash
git add miniprogram/pages/navigation
git commit -m "feat(ui): 导航首页清新湿地精修——状态条/装饰/卡片/渐变信息条（UI 精修 3/8）"
```

### Task 4: 观鸟地图页精修 + 标记色测试先行

**Files:**
- Modify: `miniprogram/pages/index/index.wxss`
- Modify: `miniprogram/pages/index/index.js:253-281`（`buildBirdMarkers` 的 callout/label 色值字面量）
- Test: `tests/pages/index/index.test.js`

**Interfaces:**
- Consumes: Task 1 token；既有 `page.data.markers`（loadLocalBirdData 后可用）
- Produces: 标记 callout/label 主题绿字面量 `#2e8b57`；弹层观感收紧

- [ ] **Step 1: 写失败测试**（tests/pages/index/index.test.js 末尾追加；注意 callout 是白底黑字，主题绿在 **label.bgColor**）：
  ```js
  it('地图标记 label 使用主题绿字面量', () => {
    page.onLoad({});
    const m = page.data.markers[0];
    expect(m.callout.bgColor).toBe('#ffffff');
    expect(m.label.bgColor).toBe('#2e8b57');
  });
  ```
- [ ] **Step 2: 运行确认失败**：`npx jest tests/pages/index/index.test.js -t "主题绿字面量"` → FAIL（label 现为 `#4CAF50`）
- [ ] **Step 3: 改 `buildBirdMarkers`**：label `bgColor` → `'#2e8b57'`；callout 保持白底不动
- [ ] **Step 4: 测试转绿**：同命令 → PASS；`npm test` 全绿
- [ ] **Step 5: 弹层 WXSS 精修**：`.bird-detail-modal`（app.wxss 全局版）标题区留白收紧、图片圆角统一 `--radius-card`；index.wxss 内 chip/角标色按映射规则归一；不加新表面
- [ ] **Step 6: Commit**

```bash
git add miniprogram/pages/index tests/pages/index/index.test.js
git commit -m "feat(ui): 地图标记与详情弹层主题化，callout 色测试钉住（UI 精修 4/8）"
```

### Task 5: 推荐观鸟点页精修

**Files:**
- Modify: `miniprogram/pages/birding-spots/birding-spots.wxss`
- Modify: `miniprogram/pages/birding-spots/birding-spots.wxml`（仅 star-rating `text-color` 字面量替换，若有）

**Interfaces:**
- Consumes: Task 1 token、Task 2 已处理的组件基线

- [ ] **Step 1: 标签墙两态主题化**：有记录 chip（📷）用 `--primary-green` 系强调；无记录 chip 用 `--text-muted`/`--bg-card-alt` 弱化；两态对比清晰但同一圆角/字号体系
- [ ] **Step 2: 列表卡与阴影统一**：卡片阴影/圆角走 token；spot 头图圆角统一
- [ ] **Step 3: WXML 字面量**：`text-color="{{'#666'}}"` → `"{{'#7f8c8d'}}"`（仅色值，绑定语法原样）
- [ ] **Step 4: 验证**：`grep -c "var(--" miniprogram/pages/birding-spots/birding-spots.wxss` ≥ 25；`npm test` 全绿
- [ ] **Step 5: Commit**

```bash
git add miniprogram/pages/birding-spots
git commit -m "feat(ui): 观鸟点页标签墙两态与卡片主题化（UI 精修 5/8）"
```

### Task 6: 知识问答页精修（现场演示页）

**Files:**
- Modify: `miniprogram/pages/activities/knowledge-quiz.wxml`（`<progress activeColor>` 字面量，结构不动）
- Modify: `miniprogram/pages/activities/knowledge-quiz.wxss`
- Modify: `miniprogram/components/quiz-choice/quiz-choice.wxss`（选项对/错态）

**Interfaces:**
- Consumes: Task 1 token；Task 2 已铺的组件基色
- Produces: 选项正确态 = `var(--success)` + `var(--icon-bg)` 浅底、错误态 = `var(--error)` 系；进度条与结算区主题绿

- [ ] **Step 1: WXML 进度条**：`activeColor="#2196F3"` → `activeColor="#2e8b57"`（仅属性值）
- [ ] **Step 2: 选项对/错态**：quiz-choice 中正确态边框/文字 `var(--success)`、底 `var(--icon-bg)`；错误态 `var(--error)`；两态测试按对错语义逐字核对（Review Focus 5）
- [ ] **Step 3: 页面级**：答题卡阴影/圆角 token 化；得分/结算区用 `var(--gradient-primary)` 白字强调
- [ ] **Step 4: 验证**：`grep -c "var(--" miniprogram/pages/activities/knowledge-quiz.wxss miniprogram/components/quiz-choice/quiz-choice.wxss`；`npm test` 全绿（quiz 相关用例含文案与绑定校验）
- [ ] **Step 5: Commit**

```bash
git add miniprogram/pages/activities/knowledge-quiz.wxml miniprogram/pages/activities/knowledge-quiz.wxss miniprogram/components/quiz-choice
git commit -m "feat(ui): 知识问答页主题化——进度条/选项对错态/结算区（UI 精修 6/8）"
```

### Task 7: 全量回归 + 真机验收第一轮

**Files:**
- Modify: 无代码（若目检发现问题，回到对应任务修复后重跑本任务）

**Interfaces:**
- Consumes: Task 1-6 全部产出

- [ ] **Step 1: 全量回归**：`npm test` 全绿（预期 26 套件 / 149 用例）
- [ ] **Step 2: 出预览码**（上传开发版到用户微信账号——**先征得用户同意**）：
  ```bash
  /Applications/wechatwebdevtools.app/Contents/MacOS/cli preview --project /Users/adder.chia/programs/github/minipro/birds --qr-format image --qr-output /Users/adder.chia/programs/github/minipro/birds/preview-qr.png
  ```
  预期：编译成功出码（WXSS 语法错误在此暴露，对应 Review Focus 1）
- [ ] **Step 3: 用户真机目检**（鸿蒙微信），清单交给用户：
  1. 导航首页：状态条/渐变信息条/装饰色斑
  2. 地图：标记绿标签 + 弹层；点一次 chip 跳转
  3. 观鸟点：标签墙两态
  4. 知识问答：**答对一题 + 答错一题**（对绿错红）、进度条绿色
  5. 活动中心 + 任选两非重点页（头像商店/成就）：无蓝紫残留、无灰底闪边（回弹处）
- [ ] **Step 4: 记录反馈**：用户逐条反馈，能立即修的当场修（回到对应任务范围），大项留 Task 8

### Task 8: 反馈微调 + 终验冻结

**Files:**
- Modify: 按 Task 7 反馈确定（预期 ≤ 3 个文件的小改）

- [ ] **Step 1: 落实反馈**：每条改动限样式级，遵守 Global Constraints；改完 `npm test` 全绿
- [ ] **Step 2: 终验出码**：同 Task 7 Step 2（先征得同意），用户真机复验反馈项
- [ ] **Step 3: 冻结**：用户确认「答辩观感达标」后停止样式改动；答辩前只允许修编译/渲染级故障
- [ ] **Step 4: Commit + push**

```bash
git add -A && git commit -m "polish(ui): 真机验收反馈微调，答辩版冻结（UI 精修 7-8/8）" && git push origin master
```
