# UI 第二阶段 tabBar 工具感改造 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 原生底部 tabBar 三分架构(首页 D 工作台 / 图鉴 F 名录 / 我的聚合),入口常驻拇指区,现有功能零丢失。

**Architecture:** T1 生成 tabBar 图标资产 → T2 app.json 注册 tabBar + 新建 me 页 → T3 navigation 重写为 D 首页(自定义沉浸导航)→ T4 bird-encyclopedia 升级 F 名录 → T5 全局跳转清点收尾。每任务 TDD、独立可测、单 commit。

**Tech Stack:** 微信小程序原生(WXML/WXSS/Page/app.json tabBar)、Python stdlib(图标生成)、Jest

**Spec:** `docs/superpowers/specs/2026-12-17-tool-ui-phase2-design.md`

## Global Constraints

- 分享深链机制原样保留:`resolveSharedSpecies`、`onShareAppMessage` path 带 `?species=`、`pendingBirdSpecies` 既有通道一律不动;禁止在 `onShareAppMessage` 写 storage
- `switchTab` 只用于跳 tab 页(navigation/bird-encyclopedia);跳 `index` 一律保持 `navigateTo`
- 张冠李戴守卫延续:名录缩略块无实拍图 → 色块+种名首字,**绝不用 default-bird.jpg 冒名**
- wxss 守卫(`tests/wxss-tokens-guard.test.js`)与磁盘一致性断言必须保持绿;新 `pages/me/me.wxss` 必须入册
- 品牌文案纪律:新文案不写死「深圳观鸟记」品牌名(存量豁免);本任务存量文案迁移视为存量豁免
- 不新增除 tabBar 图标外的任何图片;迷你分布图纯 CSS
- 数据诚实:观鸟点尾标用「特色鸟种 12」(每点 `special_species` 恰 12 条),不冒称总观测数;频度条与保育等级 chips 不做

## Review Focus

- **navigateTo 到 tab 页会运行时静默失败**:T5 全局 grep 清点必须为 0 处(含 wxml navigator 标签——builder check 证实现无,但 T3/T4 重写期间可能引入)——T5 测试:扫所有 .js/.wxml 断言无 `navigateTo.*navigation|navigateTo.*bird-encyclopedia`
- **分享卡深链进 tab 页**:path 带参数的断言保留在 T4;真机冷/热启动两次验证列入验收(测试无法覆盖)
- **custom nav 胶囊避让**:首页沉浸头用 `wx.getWindowInfo().statusBarHeight`(wx-mock 缺该字段,取值须 `|| 44` 兜底,单位 px,头部条 padding-top 用之)——T3 测试钉 fallback 路径
- **名录缩略块冒名**:T4 测试钉「无 imageUrl 行渲染首字色块、绝不出现 default-bird.jpg」
- **时令问候月份全覆盖**:T3 测试遍历 1-12 月断言非空

---

### Task 1: tabBar 图标资产生成

**Files:**
- Create: `scripts/gen-tabbar-icons.py`
- Create: `miniprogram/images/tabbar/{home,home-active,guide,guide-active,me,me-active}.png`(脚本产出)
- Test: `tests/assets/tabbar-icons.test.js`

**Interfaces:**
- Produces: 6 张 81×81 RGBA PNG(home/guide/me 字形;未选中灰 `#9aa79e`、选中绿 `#1e6b45`),app.json tabBar 引用;测试断言文件存在 + PNG 魔数 + IHDR 尺寸 81×81 + 体积 <2KB

- [ ] **Step 1: 写资产测试(RED)**

```js
// tests/assets/tabbar-icons.test.js
const fs = require('fs'), path = require('path');
const DIR = path.resolve(__dirname, '../../miniprogram/images/tabbar');
const ICONS = ['home', 'home-active', 'guide', 'guide-active', 'me', 'me-active'];
it.each(ICONS)('tabBar 图标 %s.png 存在且为 81×81 PNG(<2KB)', (name) => {
  const buf = fs.readFileSync(path.join(DIR, `${name}.png`));
  expect(buf.subarray(0, 8)).toEqual(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]));  // PNG 魔数
  expect(buf.readUInt32BE(16)).toBe(81);   // IHDR width
  expect(buf.readUInt32BE(20)).toBe(81);   // IHDR height
  expect(buf.length).toBeLessThan(2048);
});
```

Run: `npx jest tests/assets/tabbar-icons.test.js` — Expected: 6 FAIL(文件不存在)

- [ ] **Step 2: 写 `scripts/gen-tabbar-icons.py`**——纯 stdlib(zlib/struct)逐像素画 81×81 RGBA:home(三角屋顶+方身)、guide(翻开书形两页矩形)、me(头圆+肩半圆),形状用几何判定函数(到点距离/多边形包含),灰/绿两色输出 6 文件

- [ ] **Step 3: 运行脚本产出 PNG,测试 GREEN**

Run: `python3 scripts/gen-tabbar-icons.py && npx jest tests/assets/tabbar-icons.test.js`
Expected: 6 PASS

- [ ] **Step 4: Commit** — `feat(birds): tabBar 图标资产 + 生成脚本`

### Task 2: app.json tabBar + 我的页

**Files:**
- Modify: `miniprogram/app.json`(pages 加 `pages/me/me`;新增 tabBar:`color: #9aa79e`、`selectedColor: #1e6b45`,list 三项 navigation/bird-encyclopedia/me)
- Create: `miniprogram/pages/me/me.{js,wxml,wxss,json}`(json 标题「我的」+ avatar-display 组件)
- Modify: `tests/wxss-tokens-guard.test.js`(ALL 加 `'pages/me/me.wxss'`)
- Test: `tests/pages/me/me.test.js`

**Interfaces:**
- Consumes: Task 1 的 6 张图标路径 `images/tabbar/<name>.png`;`points-system.getCurrentPoints/getTotalEarned`、`school-data.getRankTitle`、avatar-display 组件
- Produces: me 页四行跳转 `goAchievements/goActivityCenter/goSchool/goAvatarShop`(全部 `navigateTo`,目标均非 tab 页)

- [ ] **Step 1: me 页测试(RED)**——capturePage 载入 `pages/me/me`,断言:①onShow 后 data 有 `rankTitle/rankIcon/currentPoints`(仿 navigation.test 的 loadAchievements 断言写法);②四个跳转方法各以 `url: '/pages/achievements/achievements'`、`'/pages/activities/activity-center'`、`'/pages/birding-school/school-home/school-home'`、`'/pages/avatar-shop/avatar-shop'` 调 `wx.navigateTo`
- [ ] **Step 2: 建 me 页四件套**——hero(avatar-display size=large + 称号/Lv + 积分胶囊 catchtap 进成就,逻辑照 navigation.js 现状迁移)+ 白卡四行(🏆 我的成就/🎯 活动中心/📖 观鸟学堂/🎨 我的头像);wxss 全走 token(绿沉浸 hero 用 `--gradient-primary` 底白字,此页保留原生导航栏不做沉浸)
- [ ] **Step 3: app.json 加 tabBar + me 注册;守卫清单加 me.wxss**——Run `npx jest tests/wxss-tokens-guard.test.js` Expected: PASS(清单一致断言校验 me.wxss 已入册)
- [ ] **Step 4: `npm test` 全绿;Commit** — `feat(birds): 底部 tabBar 注册 + 我的聚合页`

### Task 3: 首页重写(D 数据工作台)

**Files:**
- Modify: `miniprogram/pages/navigation/navigation.{js,wxml,wxss,json}`(整页重写;json 加 `"navigationStyle": "custom"`)
- Modify: `tests/pages/navigation/navigation.test.js`(重写)

**Interfaces:**
- Consumes: `birdingSpots` 数据(special_species 12 条/点,取前两点做速览行)、points-system/school-data(状态条数据不再首页用,移除相关代码)
- Produces: 首页四组区块;`greetingFor(month)` 方法(12 个月文案,12 月态含「冬候鸟季」字样)

- [ ] **Step 1: 重写 navigation.test.js(RED)**——断言:①`greetingFor` 遍历 1-12 返回非空,12 月含「冬候鸟」;②快速宫格四方法 `goSoundGame/goIdentification/goCheckIn/goQuiz` 各以正确 url 调 `wx.navigateTo`(`/pages/activities/sound-game|identification-game|check-in|knowledge-quiz`);③速览渲染 2 行(名称含 birdingSpots 前 2 点 name、尾标「特色鸟种 12」);④「全部 N 处」= birdingSpots.length;⑤页面 data/方法中**不存在** `goToBirdEncyclopedia`(入口已移交图鉴 tab);⑥头部 padding-top 用 statusBarHeight(mock 覆盖 `getWindowInfo` 返回 `statusBarHeight: 44`,断言 `headerPadTop === 44`;不覆盖时兜底 44)
- [ ] **Step 2: 重写页面**——js:数据装配(birdingSpots 前 2 点、月份问候、getWindowInfo 兜底)+ 宫格/速览跳转;wxml:绿沉浸头(greeting+品牌名)→ 状态条移除 → 瓷砖 ×3(180+/6/50万+)→ 快速宫格 ×4 → 观鸟点速览(mini-map CSS 针脚 + 2 行 + 全部 N 处 → birding-spots)→ 关于卡一行;wxss 全 token,守卫保持绿
- [ ] **Step 3: `npm test` 全绿;Commit** — `feat(birds): 首页重写为 D 数据工作台(自定义沉浸导航)`

### Task 4: 图鉴升级(F 紧凑名录)

**Files:**
- Modify: `miniprogram/pages/bird-encyclopedia/bird-encyclopedia.{js,wxml,wxss}`(版式重构;js 增搜索与季节过滤;`?species=` 深链与分享 path 原样保留)
- Modify: `tests/pages/bird-encyclopedia/bird-encyclopedia.test.js`(增改)

**Interfaces:**
- Consumes: `birdEncyclopedia.filterBirds(birds, { residency, region })`(已存在,签名不变)、`PLACE_GROUPS` 区域下拉(原样保留)
- Produces: `searchKeyword` data 字段 + `onSearchInput`、`seasonFilter` + `onPickSeason` 方法

- [ ] **Step 1: 增测试(RED)**——①搜索:设 `searchKeyword: '琵鹭'` 过滤后列表含黑脸琵鹭、不含普通鸬鹚(关键词对中文名不区分大小写子串匹配;学名匹配与否由实现定,测试只钉中文名);②季节 chips:`seasonFilter: '冬候鸟'` 时列表每行 bird.residency === '冬候鸟';③季节+区域叠加生效;④入口 chips:两方法分别以 `/pages/index/index`、`/pages/birding-spots/birding-spots` 调 `navigateTo`;⑤行渲染守卫:列表项 imageUrl 空时 wxml 渲染首字色块,全文不出现 `default-bird`;⑥深链不变:现有分享 path 带 `?species=` 的断言**保留仍绿**
- [ ] **Step 2: 实现改版**——js:`searchKeyword`/`onSearchInput`(中文名子串,复用 filterBirds 后内存过滤)、`seasonFilter`/`onPickSeason`;wxml:入口 chips(地图/观鸟点)→ 搜索框 → 季节 chips + 区域下拉(原控件)→ 密排行(缩略块 44rpx + 中文名 + 学名斜体 + regionText);wxss 全 token
- [ ] **Step 3: `npm test` 全绿;Commit** — `feat(birds): 图鉴升级 F 紧凑名录(搜索+季节过滤+入口 chips)`

### Task 5: 全局跳转清点 + 收尾回归

**Files:**
- Modify: 视清点结果而定(预期无或极少)
- Test: `tests/structure/no-navigateto-tabpages.test.js`(新建)

**Interfaces:**
- Consumes: 前四任务的最终结构
- Produces: 结构守卫(防回归)

- [ ] **Step 1: 写清点测试(对当前代码应即 GREEN;若 RED 则逐处改 switchTab)**

```js
// tests/structure/no-navigateto-tabpages.test.js
const fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '../../miniprogram');
function walk(dir, exts, out = []) {
  fs.readdirSync(dir, { withFileTypes: true }).forEach((e) => {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) walk(p, exts, out);
    else if (exts.includes(path.extname(e.name))) out.push(p);
  });
  return out;
}
const TAB_PAGES = ['pages/navigation/navigation', 'pages/bird-encyclopedia/bird-encyclopedia'];
it('全局无 navigateTo/redirectTo 指向 tab 页(js 与 wxml navigator)', () => {
  walk(ROOT, ['.js', '.wxml']).forEach((f) => {
    const src = fs.readFileSync(f, 'utf8');
    TAB_PAGES.forEach((tp) => {
      expect(src).not.toMatch(new RegExp(`navigateTo[\\s\\S]{0,80}${tp.replace(/\//g, '\\/')}`));
      expect(src).not.toMatch(new RegExp(`redirectTo[\\s\\S]{0,80}${tp.replace(/\//g, '\\/')}`));
      expect(src.includes(`navigator url="/${tp}`)).toBe(false);
    });
  });
});
```

Run: `npx jest tests/structure/` — 若 FAIL:把命中处改 `wx.switchTab`(tab 页间跳转语义不变);Expected: GREEN

- [ ] **Step 2: 全量 `npm test` 全绿;Commit** — `test(birds): tab 页跳转结构守卫`
