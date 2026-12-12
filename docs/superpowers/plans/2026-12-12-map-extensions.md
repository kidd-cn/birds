# 观鸟地图内容扩展 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 观鸟地图模块六条内容扩展（找附近+导航/观鸟点图层/季节筛选/公民科学上传/生态敏感区叠加/数据源抽象预留），每条独立真机验收，答辩 12-19 前完成。

**Architecture:** 全部为地图页（index）的增量能力：纯工具层（geo/dataSource）走 TDD；页面逻辑（定位/图层/筛选/表单）经 wx-mock 驱动 handler 测试；渲染面（标记/多边形/抽屉）真机验收。默认视图不变——图层与筛选默认收起/全部。

**Tech Stack:** 微信小程序（map 组件 markers/polygons、wx.getLocation/openLocation）、jest + wx-mock、云函数 addRealBirdData（已部署）

**Spec:** `docs/superpowers/specs/2026-12-12-map-extensions-design.md`（关键设计决策与四条 builder-check 裁决以 spec 为准）

## Global Constraints

- 测试基线绿：起点 27 套件/151 用例，全程只增不减；`npm test` 每任务收尾必跑
- 地图默认视图不变：鸟标记为主视图；观鸟点图层默认关、季节筛选默认「全部」、保护区图层默认关
- `locationName` 必须精确等于 6 大观鸟点名（闭环：核实后被 `getFeaturedBirdingSpots` 的 `_.in(6点名)` 命中）
- 观鸟点图层 marker id 用 `2000 + spot.id`（2001-2006），与鸟类 marker id 空间隔离；`onMarkerTap` 按 id≥2000 分支
- 季节匹配规则：夏季档=season 含「夏」；冬季档=含「冬」或含「全年」；「全年」记录两档恒显；点位视图筛至空 → toast「该观鸟点暂无此季节记录」+ 自动回退「全部」
- 保护区多边形必须伴显示「示意边界，以官方公布为准」文案
- 新 UI 复用主题 token 与键帽按钮体系（`--shadow-button` 系、`--radius-card`、`--icon-bg`）；禁 WebP；不动已冻结表面样式
- 隐私合规：`app.json` 补 `requiredPrivateInfos: ["getLocation"]`（`permission.scope.userLocation.desc` 已存在）；拒绝授权 → toast 降级，为一等路径
- 控制台前置（用户操作）：getLocation 接口开通 + 隐私指引声明，未完成前功能 1/2 不进演示动线
- 提交信息中文 conventional 风格；功能顺序 1→2→3(图层)→6(季节)→4(上传)→7(保护区)，即本计划 Task 2→3→4→5→6

## Review Focus

1. **控制台未开通时 getLocation 真机必失败**：拒绝授权路径是一等演示路径——Task 2 测试钉住 deny→toast+不崩溃
2. **点位视图季节空档**：Task 4 测试钉住「空档 → toast + 自动回退全部」
3. **上传 payload 的 locationName/coordinates 精确性**：Task 5 测试断言提交值恰等于所选点字段（闭环命中的关键）
4. **marker id 冲突**：Task 3 测试断言 spot marker id ≥2000 且与鸟类 id 集合无交集
5. **云不可用时的上传**：Task 5 测试钉住 fail → toast「需要网络」且本地不写入

---

### Task 1: 基建——隐私声明、wx-mock 定位 API、geo 工具

**Files:**
- Modify: `miniprogram/app.json`（`permission` 后新增 `"requiredPrivateInfos": ["getLocation"]`）
- Modify: `tests/helpers/wx-mock.js`（新增 `wx.getLocation`/`wx.openLocation` mock：getLocation 默认 success 回 `{latitude: 22.54, longitude: 113.93}`，支持 `wx.__locationDenied` 开关走 fail；openLocation 为 jest.fn()）
- Create: `miniprogram/utils/geo.js`
- Test: `tests/utils/geo.test.js`

**Interfaces:**
- Produces: `haversineDistance(lat1, lng1, lat2, lng2) → 米（Number）`；`findNearestSpot(lat, lng, spots) → { spot, distanceM }`（spots 为 `SHENZHEN_BIRDING_SPOTS`，空数组返回 null）；`wx.__locationDenied` 测试开关

- [ ] **Step 1: 写失败测试**（tests/utils/geo.test.js）：
  ```js
  const { haversineDistance, findNearestSpot } = require('../../miniprogram/utils/geo');
  const { SHENZHEN_BIRDING_SPOTS } = require('../../miniprogram/utils/birdingSpots');
  it('haversineDistance 计算两点米距（深圳湾→福田红树林约 1.1km）', () => {
    const d = haversineDistance(22.520, 113.993, 22.5185, 114.003);
    expect(d).toBeGreaterThan(900); expect(d).toBeLessThan(1400);
  });
  it('findNearestSpot 返回最近点与距离', () => {
    const r = findNearestSpot(22.5195, 113.998, SHENZHEN_BIRDING_SPOTS);
    expect(['深圳湾公园','福田红树林生态公园']).toContain(r.spot.name);
    expect(r.distanceM).toBeGreaterThan(0);
  });
  it('空 spots 返回 null', () => expect(findNearestSpot(22.5, 114, [])).toBeNull());
  ```
- [ ] **Step 2: 运行确认失败**：`npx jest tests/utils/geo.test.js` → FAIL（模块不存在）
- [ ] **Step 3: 实现 geo.js**：haversine 用标准球面公式（R=6371000）；findNearestSpot 线性扫描取最小
- [ ] **Step 4: 测试转绿 + 全量基线**：`npx jest tests/utils/geo.test.js` → PASS；`npm test` 全绿
- [ ] **Step 5: app.json 加 `requiredPrivateInfos`；wx-mock 加两个 API**（不影响现有用例）
- [ ] **Step 6: Commit**

```bash
git add miniprogram/app.json miniprogram/utils/geo.js tests/utils/geo.test.js tests/helpers/wx-mock.js
git commit -m "feat(map): geo 距离工具与定位隐私声明、wx-mock 定位 API（地图扩展 1/7）"
```

### Task 2: 找附近观鸟点 + 一键导航

**Files:**
- Modify: `miniprogram/pages/index/index.js`（data 增 `nearbySpot`；新增 `onFindNearby`、`onNavigateToSpot`）
- Modify: `miniprogram/pages/index/index.wxml`（找附近按钮 + 最近点卡片；观鸟点页见下）
- Modify: `miniprogram/pages/index/index.wxss`（按钮/卡片用 token + 键帽体系）
- Modify: `miniprogram/pages/birding-spots/birding-spots.wxml` + `.js`（详情区加「导航」按钮，`wx.openLocation(spot.coordinates…)`）
- Test: `tests/pages/index/index.test.js`

**Interfaces:**
- Consumes: Task 1 的 `findNearestSpot`、`SHENZHEN_BIRDING_SPOTS`
- Produces: `onNavigateToSpot(spot)`（参数为 birdingSpots 条目，内部 `wx.openLocation({ latitude, longitude, name, address })`）——Task 3 观鸟点小卡复用

- [ ] **Step 1: 写失败测试**（index.test.js 追加；`wx.__locationDenied` 为 Task 1 开关）：
  ```js
  it('找附近：定位成功显示最近点卡片', async () => {
    await page.onFindNearby();
    expect(page.data.nearbySpot.spot.name).toBeTruthy();
    expect(page.data.nearbySpot.distanceM).toBeGreaterThan(0);
  });
  it('找附近：拒绝授权 toast 降级不崩溃', async () => {
    wx.__locationDenied = true;
    await expect(page.onFindNearby()).resolves.not.toThrow();
    expect(wx.showToast).toHaveBeenCalled();
  });
  it('导航：openLocation 收到所选点坐标与名称', () => {
    page.onNavigateToSpot(SHENZHEN_BIRDING_SPOTS[0]);
    expect(wx.openLocation).toHaveBeenCalledWith(expect.objectContaining({
      latitude: 22.52, longitude: 113.993, name: '深圳湾公园' }));
  });
  ```
  （`SHENZHEN_BIRDING_SPOTS` 需在测试文件顶部引入）
- [ ] **Step 2: 运行确认失败**：`npx jest tests/pages/index/index.test.js -t "找附近\|导航"` → FAIL（方法不存在）
- [ ] **Step 3: 实现**：`onFindNearby` = `wx.getLocation` → `findNearestSpot` → `setData nearbySpot`；fail → `showToast('未获得定位权限，请手动选择观鸟点')`；`onNavigateToSpot` = `wx.openLocation({latitude, longitude, name, address: spot.location})`
- [ ] **Step 4: 测试转绿 + 全量**：定向 PASS；`npm test` 全绿
- [ ] **Step 5: WXML/WXSS**：按钮「📍 找附近」+ 卡片（名称/距离 km 格式/「导航」键帽小按钮）；观鸟点页详情加「导航」
- [ ] **Step 6: 括号平衡复查 + Commit**

```bash
for f in miniprogram/pages/index/index.wxss miniprogram/pages/birding-spots/birding-spots.wxss; do
  o=$(grep -o "{" "$f" | wc -l); c=$(grep -o "}" "$f" | wc -l); [ "$o" != "$c" ] && echo "不平衡: $f"
done
git add miniprogram/pages/index miniprogram/pages/birding-spots tests/pages/index/index.test.js
git commit -m "feat(map): 找附近观鸟点与一键导航（地图扩展 2/7）"
```

### Task 3: 观鸟点图层 + 观鸟点小卡

**Files:**
- Modify: `miniprogram/pages/index/index.js`（data 增 `spotLayerOn/spotMarkers/spotCard`；`buildSpotMarkers()`；`onToggleSpotLayer()`；`onMarkerTap` 头部加 id≥2000 分支 → `openSpotCard`；小卡内「导航」复用 `onNavigateToSpot`）
- Modify: `miniprogram/pages/index/index.wxml`（图层开关 chip + map 无需改（spotMarkers 并入 markers 数据源由 js 拼） + 观鸟点小卡抽屉）
- Modify: `miniprogram/pages/index/index.wxss`
- Test: `tests/pages/index/index.test.js`

**Interfaces:**
- Consumes: Task 2 的 `onNavigateToSpot`
- Produces: marker id 约定 `2000 + spot.id`（2001-2006）；`onToggleSpotLayer()` 开关时 markers = 鸟 markers (+ spot markers)

- [ ] **Step 1: 写失败测试**：
  ```js
  it('观鸟点图层：开启后标记含 6 个 spot 标记且 id 与鸟类标记无交集', () => {
    page.onToggleSpotLayer();
    const ids = page.data.markers.map(m => m.id);
    const spotIds = page.data.spotMarkers.map(m => m.id);
    expect(spotIds).toHaveLength(6);
    expect(spotIds.every(id => id >= 2001 && id <= 2006)).toBe(true);
    expect(ids.filter(id => id >= 2001 && id <= 2006)).toHaveLength(6);
  });
  it('点 spot 标记（id≥2000）弹观鸟点小卡而非鸟详情', () => {
    page.onToggleSpotLayer();
    page.onMarkerTap({ markerId: 2001 });
    expect(page.data.spotCard).toBeTruthy();
    expect(page.data.spotCard.name).toBe('深圳湾公园');
    expect(page.data.spotCard.specialSpecies).toHaveLength(12);
  });
  it('再关图层恢复纯鸟标记', () => {
    page.onToggleSpotLayer(); page.onToggleSpotLayer();
    expect(page.data.markers.some(m => m.id >= 2001)).toBe(false);
  });
  ```
- [ ] **Step 2: 确认失败**（onToggleSpotLayer 不存在）→ **Step 3: 实现**（`buildSpotMarkers` 用 `callout: {content: name}` 大标记样式区分；`onMarkerTap` 头部 `if (e.markerId >= 2000) return this.openSpotCard(e.markerId - 2000);`；小卡数据 = birdingSpots 条目投影 {name, habitat, specialSpecies, coordinates}）→ **Step 4: 转绿 + 全量**
- [ ] **Step 5: WXML/WXSS**：开关 chip「观鸟点图层」；小卡 = 底部抽屉（复用弹层模式）：名称/栖息地/特色鸟种数 + 鸟种 chip 墙（`--icon-bg` 底）+「导航」键帽按钮（调 `onNavigateToSpot(spot)`）+ 关闭
- [ ] **Step 6: 括号复查 + Commit**

```bash
git add miniprogram/pages/index tests/pages/index/index.test.js
git commit -m "feat(map): 观鸟点图层与观鸟点小卡（地图扩展 3/7）"
```

### Task 4: 季节筛选

**Files:**
- Create: `miniprogram/utils/season.js`（纯函数 `matchSeason(season, filter)`）
- Modify: `miniprogram/pages/index/index.js`（data 增 `seasonFilter: '全部'`；`onSeasonFilter(e)`：换档 → 重算鸟标记（由 `this.data.birdData` 经 matchSeason 过滤后重建）；点位视图空档 → toast + 回退「全部」）
- Modify: `miniprogram/pages/index/index.wxml`（筛选 chips 全部/夏季/冬季）+ `.wxss`
- Test: `tests/utils/season.test.js` + `tests/pages/index/index.test.js`

**Interfaces:**
- Produces: `matchSeason(season, filter)` 规则——`全部`→true；`夏季`→`season.includes('夏')`；`冬季`→`includes('冬') || includes('全年')`；含「全年」的记录夏季/冬季两档恒显

- [ ] **Step 1: 写失败测试**：
  ```js
  // tests/utils/season.test.js
  const { matchSeason } = require('../../miniprogram/utils/season');
  it('matchSeason 季节匹配规则', () => {
    expect(matchSeason('夏季', '夏季')).toBe(true);
    expect(matchSeason('冬季及春秋', '冬季')).toBe(true);
    expect(matchSeason('春季', '冬季')).toBe(false);
    expect(matchSeason('全年', '冬季')).toBe(true);
  });
  it('点位视图筛至空档：toast 并自动回退全部', () => {
    page.onLoad({});   // 默认全部
    page.onSeasonFilter({ currentTarget: { dataset: { filter: '冬季' } } });
    expect(page.data.seasonFilter).toBe('全部');
    expect(wx.showToast).toHaveBeenCalledWith(expect.objectContaining({
      title: expect.stringContaining('暂无此季节记录') }));
  });
  ```
  （`matchSeason` 放 utils/season.js：页面文件被 capturePage harness 以 Page() 注册，测试直接 require 页面文件不可靠）
- [ ] **Step 2: 确认失败**（`npx jest tests/utils/season.test.js` 模块不存在；index.test.js 空档用例同轮确认失败）→ **Step 3: 实现**（season.js + index.js 接入：chips bindtap=onSeasonFilter data-filter；重算标记复用 `buildBirdMarkers(filteredData)`）→ **Step 4: 转绿 + 全量**
- [ ] **Step 5: WXSS chips（选中档 `--icon-bg` 底+深绿 `#175635` 字——沿用分辨度裁决）+ Commit**

```bash
git add miniprogram/utils/season.js miniprogram/pages/index tests/utils/season.test.js tests/pages/index/index.test.js
git commit -m "feat(map): 季节筛选图层，空档自动回退全部（地图扩展 4/7）"
```

### Task 5: 公民科学上传（最小可用）

**Files:**
- Create: `miniprogram/utils/dataSource.js`（数据源抽象预留：`getObservations()` 返回本地事实源；头部注释定义 eBird 适配器契约）
- Modify: `miniprogram/pages/index/index.js`（data 增 `showObsForm/obsForm/myObservations`；`onOpenObsForm/onPickObsSpot/onQuickPickSpecies/onSubmitObservation/onToggleMyObs`）
- Modify: `miniprogram/pages/index/index.wxml` + `.wxss`（「📝 记录我的观察」入口 + 表单抽屉 + 我的观察折叠列表）
- Modify: `miniprogram/utils/birdData.js`（`getObservations` 走 dataSource；行为不变）
- Test: `tests/pages/index/index.test.js`

**Interfaces:**
- Consumes: `SHENZHEN_BIRDING_SPOTS`（六选一 + 快捷鸟种源）
- Produces: storage key `myObservations`（数组：{species, spotName, date, status: '已提交 · 待核实'}）；云 payload 形状（addRealBirdData 校验契约）：`{observation: {species, commonName, location: {latitude, longitude}, locationName, date, time, description, observer}}`

- [ ] **Step 0: 云端验证（用户配合）**：开发者工具 `addRealBirdData` 右键 → 云端测试，event 传 `{"observation":{"species":"测试","commonName":"测试","location":{"latitude":22.52,"longitude":113.993},"locationName":"深圳湾公园","date":"2026-01-01","time":"10:00","description":"链路验证","observer":"test"}}` → 期望 `success:true`（函数已于 2026-12-12 部署，此步为验证非部署）
- [ ] **Step 1: 写失败测试**：
  ```js
  it('上传成功：payload 精确携带所选点名称与坐标，本地留痕', async () => {
    page.onOpenObsForm();
    page.onPickObsSpot({ currentTarget: { dataset: { index: 0 } } });   // 深圳湾公园
    page.setData({ 'obsForm.species': '黑脸琵鹭' });
    await page.onSubmitObservation();
    expect(wx.cloud.callFunction).toHaveBeenCalledWith(expect.objectContaining({
      name: 'addRealBirdData',
      data: { observation: expect.objectContaining({
        locationName: '深圳湾公园',
        location: { latitude: 22.52, longitude: 113.993 } }) }
    }));
    expect(wx.getStorageSync('myObservations')).toHaveLength(1);
  });
  it('鸟种名为空：不调云函数', async () => {
    page.onOpenObsForm(); page.setData({ 'obsForm.species': ' ' });
    await page.onSubmitObservation();
    expect(wx.cloud.callFunction).not.toHaveBeenCalledWith(expect.objectContaining({ name: 'addRealBirdData' }));
  });
  it('云不可用：toast 需要网络且本地不写入', async () => {
    page.onOpenObsForm(); page.setData({ 'obsForm.species': '白鹭' });
    wx.cloud.callFunction.mockRejectedValueOnce(new Error('network'));
    await page.onSubmitObservation();
    expect(wx.showToast).toHaveBeenCalledWith(expect.objectContaining({
      title: expect.stringContaining('需要网络') }));
    expect(wx.getStorageSync('myObservations') || []).toHaveLength(0);
  });
  ```
- [ ] **Step 2: 确认失败** → **Step 3: 实现**（表单抽屉：鸟种输入框 + 快捷点选（选定观鸟点后列其 special_species，点选填入）、观鸟点六选一 chips（默认当前 selectedSpot 或深圳湾）、日期默认当天、备注选填；提交组装 payload（time 取当前时分，description=备注或默认「用户观察记录」，observer='观鸟用户'）→ 成功 toast「已提交，待核实后上图」+ storage 追加 + 关抽屉；失败 toast「提交失败，请检查网络」）
- [ ] **Step 4: 转绿 + 全量** → **Step 5: dataSource.js 落位**（birdData 改从 dataSource 取数，行为不变，既有用例守门）→ **Step 6: 括号复查 + Commit**

```bash
git add miniprogram/utils miniprogram/pages/index tests/pages/index/index.test.js
git commit -m "feat(map): 公民科学观察上传最小可用版（地图扩展 5/7）"
```

### Task 6: 生态敏感区叠加

**Files:**
- Modify: `miniprogram/pages/index/index.js`（data 增 `ecoLayerOn: false, ecoPolygons: []`；常量 `ECO_POLYGON`（5-8 点：内伶仃福田保护区沿岸近似区，范围约 lat 22.475-22.535 / lng 113.965-114.015）；`onToggleEcoLayer()`）
- Modify: `miniprogram/pages/index/index.wxml`（map 加 `polygons="{{ecoPolygons}}"` + 开关 chip + 开启时的声明文案「示意边界，以官方公布为准」）+ `.wxss`
- Test: `tests/pages/index/index.test.js`

**Interfaces:**
- Produces: `onToggleEcoLayer()`——开：ecoPolygons = [{points, strokeWidth: 2, strokeColor: '#2e8b57aa', fillColor: '#2e8b5722'}]；关：清空

- [ ] **Step 1: 写失败测试**：
  ```js
  it('保护区图层：开启设多边形并带声明，关闭清空', () => {
    page.onToggleEcoLayer();
    expect(page.data.ecoLayerOn).toBe(true);
    expect(page.data.ecoPolygons[0].points.length).toBeGreaterThanOrEqual(5);
    const wxml = fs.readFileSync(path.join(__dirname, '../../../miniprogram/pages/index/index.wxml'), 'utf8');
    expect(wxml).toContain('示意边界，以官方公布为准');
    page.onToggleEcoLayer();
    expect(page.data.ecoPolygons).toHaveLength(0);
  });
  ```
- [ ] **Step 2: 确认失败** → **Step 3: 实现** → **Step 4: 转绿 + 全量** → **Step 5: 括号复查 + Commit**

```bash
git add miniprogram/pages/index tests/pages/index/index.test.js
git commit -m "feat(map): 生态敏感区示意叠加图层（地图扩展 6/7）"
```

### Task 7: 全量回归 + 真机验收 + 文档

**Files:**
- Modify: `USAGE_GUIDE.md`（功能表加观鸟点图层/季节筛选/找附近/上传/保护区图层；答辩演示动线一节：含「控制台核实 → 上图」的演示步骤与 getLocation 控制台前置检查项）

- [ ] **Step 1: 全量回归**：`npm test` 全绿（预期 27 套件 / 158± 用例）
- [ ] **Step 2: 控制台前置确认（用户）**：getLocation 接口已开通 + 隐私指引已声明
- [ ] **Step 3: 出预览码**（上传开发版到用户微信——先征得同意）：
  ```bash
  /Applications/wechatwebdevtools.app/Contents/MacOS/cli preview --project /Users/adder.chia/programs/github/minipro/birds --qr-format image --qr-output /Users/adder.chia/programs/github/minipro/birds/preview-qr.png
  ```
- [ ] **Step 4: 真机验收清单（鸿蒙微信，逐条过）**：
  1. 找附近：授权 → 最近点卡 + 距离合理；拒绝授权 → toast 降级（一等路径）
  2. 导航：最近点卡与观鸟点详情的「导航」都能拉起微信地图
  3. 观鸟点图层：开关 → 6 个点标记；点击 → 小卡（特色鸟种 12 条 + 导航）
  4. 季节筛选：全部/夏季/冬季；点位视图冬季档 → toast 回退全部
  5. 上传：表单提交成功 toast → 控制台把该记录 `verified` 置 true → 重新编译进地图（闭环演示彩排）
  6. 保护区图层：多边形 + 声明文案
  7. 既有动线回归：chip 跳转/详情弹层/知识问答不受影响
- [ ] **Step 5: 反馈修复（限演示动线问题）+ 复验** → **Step 6: Commit + push**

```bash
git add USAGE_GUIDE.md && git commit -m "docs: 使用指南补地图扩展功能与答辩演示动线（地图扩展 7/7）" && git push origin master
```
