# 深圳鸟类大全 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 新增「深圳鸟类大全」：100+ 条已背书名录，按居留型（四季）与区域双维筛选，点鸟种出与系统现有一致的详情卡。

**Architecture:** 数据（纯数据文件）→ 纯函数层（区域反查/筛选）→ 新页面（列表+筛选+复制版式弹层）→ 首页入口。详情链复用既有口径：本地命中走记录详情，未命中走 `getBirdEncyclopedia` 百科合成，云不可用复制链接。

**Tech Stack:** 微信小程序页面（WXML/WXSS）、jest + wx-mock、既有云函数 `getBirdEncyclopedia`（不新增）

**Spec:** `docs/superpowers/specs/2026-12-12-bird-encyclopedia-design.md`（五条 builder-check 裁决以 spec 为准）

## Global Constraints

- 测试基线绿：起点 30 套件/175 用例，只增不减；每任务收尾跑 `npm test`
- 居留型枚举：`留鸟 | 冬候鸟 | 夏候鸟 | 旅鸟`；拿不准的种**不收**（宁缺毋滥）
- 白鹭=小白鹭（Egretta garzetta）同名归一：数据统一「小白鹭」，区域反查加别名「白鹭→小白鹭」
- 区域不入库：运行时从 `birdingSpots.js` 六点 `special_species` 反查；不在任何点的种归「全市公园绿地」
- 弹层**复制** index 的 WXML/WXSS 块，index 文件一行不动（冻结期红线）
- 百科卡无来源观鸟点：元信息行留空隐藏（不拿区域列表冒充观察地点）
- 新页面视觉用既有 token（`--icon-bg`/`#175635`/`--radius-card`/`--shadow-button` 系）；禁 WebP
- 首页入口图标 🐦，卡名「鸟类大全」
- 提交信息中文 conventional 风格

## Review Focus

1. **数据集语义错误**（清单形态测试查不出的名/学名/居留型错）：Task 1 完成后用户抽查鸟名清单；真机抽查 ≥10 种
2. **白鹭别名归一生效**：Task 2 测试断言「小白鹭」区域含仙湖植物园（listing 里写的是「白鹭」）
3. **详情分派错路**（百科鸟被当本地鸟、或本地鸟被当百科）：Task 4 两路各一测试
4. **云关时点无记录鸟**：Task 4 测试钉住降级复制链接、不崩溃
5. **新页面 WXML 结构**：`tests/wxml.test.js` 全局守护自动覆盖（标签配对）

---

### Task 1: 数据集与完整性守护测试

**Files:**
- Create: `miniprogram/utils/shenzhenBirds.js`
- Test: `tests/utils/shenzhenBirds.test.js`

**Interfaces:**
- Produces: `SIBIAO_BIRDS: Array<{ name: string, scientificName: string, residency: '留鸟'|'冬候鸟'|'夏候鸟'|'旅鸟', tier: 'spot-verified'|'common' }>`（模块导出名 `SIBIAO_BIRDS`，无区域字段）

- [ ] **Step 1: 写失败测试**（tests/utils/shenzhenBirds.test.js）：
  ```js
  const { SIBIAO_BIRDS } = require('../../miniprogram/utils/shenzhenBirds');
  const { SHENZHEN_BIRDING_SPOTS } = require('../../miniprogram/utils/birdingSpots');
  const ENUM = ['留鸟', '冬候鸟', '夏候鸟', '旅鸟'];
  it('数据集形态完整：≥100 条、无重复种名、枚举合法、学名非空', () => {
    expect(SIBIAO_BIRDS.length).toBeGreaterThanOrEqual(100);
    const names = SIBIAO_BIRDS.map(b => b.name);
    expect(new Set(names).size).toBe(names.length);
    SIBIAO_BIRDS.forEach(b => {
      expect(ENUM).toContain(b.residency);
      expect(['spot-verified', 'common']).toContain(b.tier);
      expect(b.scientificName.trim().length).toBeGreaterThan(3);
    });
  });
  it('六点特色鸟种并集（别名归一后）全部收录', () => {
    const normalize = (n) => (n === '白鹭' ? '小白鹭' : n);
    const union = new Set();
    SHENZHEN_BIRDING_SPOTS.forEach(s => s.special_species.forEach(n => union.add(normalize(n))));
    const names = new Set(SIBIAO_BIRDS.map(b => b.name));
    const missing = [...union].filter(n => !names.has(n));
    expect(missing).toEqual([]);
  });
  it('随机抽查锚点种居留型正确（答辩口径）', () => {
    const pick = (n) => SIBIAO_BIRDS.find(b => b.name === n);
    expect(pick('黑脸琵鹭').residency).toBe('冬候鸟');
    expect(pick('小白鹭').residency).toBe('留鸟');
    expect(pick('赤腹鹰').residency).toBe('夏候鸟');
    expect(pick('黄胸鹀').residency).toBe('旅鸟');
  });
  ```
- [ ] **Step 2: 运行确认失败**：`npx jest tests/utils/shenzhenBirds.test.js` → FAIL（模块不存在）
- [ ] **Step 3: 实现数据文件**：按 spec「数据集构成策略」逐条撰写——
  - 第一梯队 38 种（六点并集，白鹭归一为小白鹭），`tier: 'spot-verified'`，居留型按 spec 裁决与既有 10 条修正口径（黑脸琵鹭=冬候鸟、大白鹭=留鸟、黄胸鹀=旅鸟、赤腹鹰=夏候鸟、蛇雕=留鸟、东方白鹳/白肩雕/黑嘴鸥/卷羽鹈鹕=冬候鸟、弯嘴滨鹬/黑尾塍鹬=旅鸟、池鹭=夏候鸟、蓝翡翠=夏候鸟、夜鹭/小䴙䴘/白胸苦恶鸟=留鸟等）
  - 第二梯队 62+ 种深圳常见种，`tier: 'common'`，按类群组织：城市林鸟（麻雀/珠颈斑鸠/乌鸫/鹊鸲/黑领椋鸟/八哥/白喉红臀鹎/长尾缝叶莺/大山雀/白腰文鸟/棕背伯劳/黑卷尾(夏)/白鹡鸰/北红尾鸲(冬)/红胁蓝尾鸲(冬)/树鹨(冬)/红尾伯劳(冬)/黄眉柳莺(冬)/黄腰柳莺(冬)/褐柳莺(冬)/灰椋鸟(冬)/灰头鹀(冬)/小鹀(冬)/黑尾蜡嘴雀(冬)/白腹蓝鹟(旅)/北灰鹟(旅)/褐翅鸦鹃/小鸦鹃/灰树鹊…）、水鸟（斑嘴鸭(冬)/绿头鸭(冬)/牛背鹭/中白鹭(冬)/白琵鹭(冬)/黑水鸡/金眶鸻(冬)/环颈鸻(冬)/青脚鹬(冬)/红脚鹬(冬)/白腰草鹬(冬)/矶鹬(冬)/白腰杓鹬(冬)/红颈滨鹬(旅)/黑腹滨鹬(冬)/黑尾鸥(冬)/红嘴巨鸥(冬)/白额燕鸥(夏)…）、猛禽（黑翅鸢/凤头鹰/普通鵟(冬)/红隼(冬)/游隼(冬)/燕隼(旅)/鹗(冬)…）
  - 学名写拉丁名；每条过筛「深圳确有该居留型 + 常见度达标」，拿不准即弃
- [ ] **Step 4: 测试转绿 + 全量基线**：定向 PASS；`npm test` 全绿（31 套件）
- [ ] **Step 5: Commit**（列名清单摘要给用户抽查）

```bash
git add miniprogram/utils/shenzhenBirds.js tests/utils/shenzhenBirds.test.js
git commit -m "feat(birds): 深圳鸟类大全数据集 100+ 条（六点并集 38 + 常见种补足）"
```

### Task 2: 区域反查与双维筛选纯函数

**Files:**
- Create: `miniprogram/utils/birdEncyclopedia.js`
- Test: `tests/utils/birdEncyclopedia.test.js`

**Interfaces:**
- Consumes: `SIBIAO_BIRDS`（Task 1）、`SHENZHEN_BIRDING_SPOTS`
- Produces:
  - `buildSpeciesRegions(spots = SHENZHEN_BIRDING_SPOTS) → { [speciesName]: string[] }`（别名「白鹭」按「小白鹭」归档；无点归属由 `regionsOf` 兜底）
  - `regionsOf(name, regionMap) → string[]`（无命中返回 `['全市公园绿地']`）
  - `filterBirds(birds, { residency = '全部', region = '全部' }) → bird[]`（region 匹配 = `regionsOf` 含 region）

- [ ] **Step 1: 写失败测试**：
  ```js
  const { buildSpeciesRegions, regionsOf, filterBirds } = require('../../miniprogram/utils/birdEncyclopedia');
  const { SIBIAO_BIRDS } = require('../../miniprogram/utils/shenzhenBirds');
  it('区域反查：白鹭别名归入小白鹭（福田+仙湖+东湖三点）', () => {
    const map = buildSpeciesRegions();
    expect(map['小白鹭']).toEqual(expect.arrayContaining(['福田红树林生态公园', '仙湖植物园', '东湖公园']));
    expect(map['白鹭']).toBeUndefined();   // 别名键不得单独存在
  });
  it('无点归属种归全市公园绿地', () => {
    const map = buildSpeciesRegions();
    expect(regionsOf('珠颈斑鸠', map)).toEqual(['全市公园绿地']);
    expect(regionsOf('黑脸琵鹭', map)).toContain('深圳湾公园');
  });
  it('双维筛选：冬候鸟×深圳湾 与 全部 档行为', () => {
    const map = buildSpeciesRegions();
    const birds = SIBIAO_BIRDS.map(b => ({ ...b, regions: regionsOf(b.name, map) }));
    const winter = filterBirds(birds, { residency: '冬候鸟', region: '深圳湾公园' });
    expect(winter.length).toBeGreaterThan(0);
    expect(winter.every(b => b.residency === '冬候鸟' && b.regions.includes('深圳湾公园'))).toBe(true);
    expect(filterBirds(birds, {}).length).toBe(birds.length);
  });
  ```
- [ ] **Step 2: 确认失败** → **Step 3: 实现**（别名表 `ALIAS = { 白鹭: '小白鹭' }` 模块内常量；filterBirds 只做纯过滤不排序）→ **Step 4: 转绿 + 全量**
- [ ] **Step 5: Commit**

```bash
git add miniprogram/utils/birdEncyclopedia.js tests/utils/birdEncyclopedia.test.js
git commit -m "feat(birds): 区域反查（含白鹭别名归一）与双维筛选纯函数"
```

### Task 3: 大全页骨架 + 双维筛选 + 列表

**Files:**
- Create: `miniprogram/pages/bird-encyclopedia/bird-encyclopedia.js|.json|.wxml|.wxss`
- Modify: `miniprogram/app.json`（pages 注册 `pages/bird-encyclopedia/bird-encyclopedia`）
- Test: `tests/pages/bird-encyclopedia/bird-encyclopedia.test.js`

**Interfaces:**
- Consumes: Task 1 数据、Task 2 三个函数
- Produces: 页面 data `{ birds, filtered, residencyFilter, regionFilter, residencyTabs, regionChips, count }`；handlers `onResidencyTab(e.data.index)`、`onRegionChip(e.currentTarget.dataset.region)`、`applyFilter()`；列表项数据含 `{ name, residency, regions, regionText }`（`regionText = regions.join(' · ')`）

- [ ] **Step 1: 写失败测试**（capturePage harness，regionChips 首项「全部」，其后续 6 点名 + 「全市公园绿地」）：
  ```js
  it('onLoad 装载全量并按区域文本展开', () => { page.onLoad({}); expect(page.data.filtered.length).toBeGreaterThanOrEqual(100); expect(page.data.filtered[0].regionText).toBeTruthy(); });
  it('双维筛选联动与空态', () => {
    page.onLoad({});
    page.onRegionChip({ currentTarget: { dataset: { region: '仙湖植物园' } } });
    page.onResidencyTab({ currentTarget: { dataset: { index: 3 } } });   // 冬候鸟档（tabs 顺序 全部/留鸟/冬/夏/旅）
    page.applyFilter();
    expect(page.data.filtered.every(b => b.residency === '冬候鸟' && b.regions.includes('仙湖植物园'))).toBe(true);
    expect(page.data.count).toBe(page.data.filtered.length);
  });
  ```
- [ ] **Step 2: 确认失败** → **Step 3: 实现**（页面 onLoad：`SIBIAO_BIRDS.map(b => ({...b, regions, regionText}))` → filtered=全量；筛选页头两组 chips：居留型 tabs + 区域横向 scroll chips；列表行：鸟名 + 居留型小徽章 + regionText 摘要，chip 风格 `--icon-bg` 底/`#175635` 字；空态文案「该筛选组合下暂无鸟种」）→ **Step 4: 转绿 + 全量**（含 wxml.test.js 全局括号守护）
- [ ] **Step 5: Commit**

```bash
git add miniprogram/pages/bird-encyclopedia miniprogram/app.json tests/pages/bird-encyclopedia
git commit -m "feat(birds): 鸟类大全页——双维筛选与列表"
```

### Task 4: 详情弹层（复制版式 + 分派链）

**Files:**
- Modify: `miniprogram/pages/bird-encyclopedia/bird-encyclopedia.js|.wxml|.wxss`（复制 index 的 `bird-detail-modal`/`bird-info`/`info-item`/`baike-source-row` 结构与样式；新增分派与降级逻辑）
- Test: `tests/pages/bird-encyclopedia/bird-encyclopedia.test.js`（追加）

**Interfaces:**
- Consumes: `realBirdObservations`（本地记录）、`getBirdEncyclopedia` 云函数契约（`{ name } → { found, title, abstract, imageUrl, scientificName, sourceUrl }`）
- Produces: `onBirdTap(e.data.name)`、`closeDetail()`、`copyBaikeSource()`；data `{ showDetail, currentBird }`——currentBird 形状与 index 页一致（百科合成时 `locationName/habitat/season/date/time/observer` 全空串，元信息行按空隐藏）

- [ ] **Step 1: 写失败测试**：
  ```js
  it('本地命中：点鸟种直接出现记录详情', () => {
    page.onLoad({});
    page.onBirdTap({ currentTarget: { dataset: { name: '大白鹭' } } });
    expect(page.data.showDetail).toBe(true);
    expect(page.data.currentBird.species).toBe('大白鹭');
    expect(page.data.currentBird.locationName).toBeTruthy();   // 记录字段
  });
  it('未命中 + 云开：百科合成，元信息留空不造假', () => {
    config.CONFIG.cloudEnabled = true; config.CONFIG.cloudEnvId = 'env-1';
    wx.cloud.callFunction.mockImplementation((o) => o.success({ result: { found: true, title: '珠颈斑鸠', abstract: '摘要。', imageUrl: '', scientificName: 'Spilopelia chinensis', sourceUrl: 'https://baike.baidu.com/item/x' } }));
    page.onLoad({});
    page.onBirdTap({ currentTarget: { dataset: { name: '珠颈斑鸠' } } });
    expect(page.data.currentBird.fromBaike).toBe(true);
    expect(page.data.currentBird.locationName).toBe('');
    expect(page.data.currentBird.habitat).toBe('');
  });
  it('未命中 + 云关/失败：复制百科链接降级不崩溃', () => {
    config.CONFIG.cloudEnabled = false; config.CONFIG.cloudEnvId = '';
    page.onLoad({});
    expect(() => page.onBirdTap({ currentTarget: { dataset: { name: '珠颈斑鸠' } } })).not.toThrow();
    expect(wx.setClipboardData).toHaveBeenCalledWith(expect.objectContaining({ data: expect.stringContaining('baike.baidu.com') }));
  });
  ```
- [ ] **Step 2: 确认失败** → **Step 3: 实现**（分派：`realBirdObservations.find(b => (b.species||b.commonName) === name)` → `setData({showDetail:true, currentBird})`；未命中且 `isCloudEnabled()` → callFunction → found 合成（全空上下文）/found:false→复制链接；云关/异常→复制链接；弹出代码与 index 的 `consumePendingBirdDetail` 行为对齐但独立实现，不 import 页面）→ **Step 4: 转绿 + 全量**
- [ ] **Step 5: Commit**

```bash
git add miniprogram/pages/bird-encyclopedia tests/pages/bird-encyclopedia
git commit -m "feat(birds): 大全详情弹层——复用版式与本地记录/百科双路分派"
```

### Task 5: 首页入口 + 全量回归 + 真机验收 + 文档

**Files:**
- Modify: `miniprogram/pages/navigation/navigation.wxml`（features 区新增「🐦 鸟类大全」卡）+ `navigation.js`（`goToBirdEncyclopedia`）
- Modify: `USAGE_GUIDE.md`（功能表加鸟类大全行；答辩动线可加一句入口）
- Test: `tests/pages/navigation/navigation.test.js`（若存在则追加跳转断言；无则加最小用例）

- [ ] **Step 1: 写失败测试**（navigation 页 handler 跳转 `wx.navigateTo({ url: '/pages/bird-encyclopedia/bird-encyclopedia' })`）→ **Step 2: 确认失败** → **Step 3: 实现入口** → **Step 4: 转绿 + 全量**（预期 32 套件 / 180+ 用例）
- [ ] **Step 5: 数据抽查（用户）**：把 `SIBIAO_BIRDS` 名称清单（或大全页截图）交用户抽查鸟名与居留型
- [ ] **Step 6: 出预览码**（先征得同意）：
  ```bash
  /Applications/wechatwebdevtools.app/Contents/MacOS/cli preview --project /Users/adder.chia/programs/github/minipro/birds --qr-format image --qr-output /Users/adder.chia/programs/github/minipro/birds/preview-qr.png
  ```
- [ ] **Step 7: 真机验收清单**：①首页模块卡进大全页；②居留型 tabs × 区域 chips 组合筛选；③点黑脸琵鹭（本地记录不可用→百科）与大白鹭（本地命中）各一次，弹层版式与地图弹层一致；④云关时点无记录种→复制链接 toast；⑤地图/问答等既有动线无回归
- [ ] **Step 8: Commit + push**

```bash
git add -A && git commit -m "feat(birds): 鸟类大全首页入口与使用指南（大全 5/5）" && git push origin master
```
