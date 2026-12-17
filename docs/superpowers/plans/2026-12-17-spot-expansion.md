# 观鸟点扩容(17 新点 × 116 种全覆盖)实现计划

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 新增 17 个观鸟点(总数 23),五处数据镜像同步,116 种鸟全覆盖并由守卫测试强制。

**Architecture:** 数据事实源仍是 `miniprogram/utils/birdingSpots.js`,新点按生境分三批追加(id 7-23);每个云函数内嵌镜像数组与本地做 `toEqual` 深比较(现有 sync 测试),因此每个数据任务把三个云函数一起改;全覆盖由新守卫测试对「116 名录 × 23 点 special_species 并集」双向求差。

**Tech Stack:** 微信小程序原生 + Jest(wx-mock)+ 微信云函数(文本沙箱求值比对)。

**Spec:** `docs/superpowers/specs/2026-12-17-spot-expansion-design.md`

## Global Constraints

- 坐标一律 GCJ-02(高德口径),来源写「公开地图资料」,**全部标 `// TODO-真机核对`**;禁止混入维基等 WGS-84 值。
- 原 6 点(id 1-6)的 name/aliases/coordinates/radius/habitat/special_species **一个字节不动**;顺序即展示顺序,新点按 id 7-23 追加在数组尾部。
- 新点字段结构与现有点完全一致:id/name/aliases/location/coordinates{latitude,longitude}/radius/area/openingHours/transportation/habitat/description/features/bestBirdingTime/hotspots/observationTips/rating/special_species/ecology{habitat,vegetation,seasonalFeatures,conservationStatus}。
- 无可靠公开信息的字段(area/openingHours/transportation 等)一律空串,不允许编造;prose 字段每条 60-120 字,以真实公开资料为据。
- special_species 里的鸟名必须从 `miniprogram/utils/shenzhenBirds.js` 的名录**逐字复制**(含生僻字如「䳭」「䴙䴘」),禁止手打。
- 不改 birdData.js(凤凰山既有画眉记录自动认领,已核对在点 11 radius 内);不改图鉴 birdEncyclopedia.js。
- 新文案不写死「深圳观鸟记」品牌名;改动若涉及 wxss 需过 token 守卫(本计划仅 Task 5 动 wxml/js,不涉样式)。
- 全量测试 `npm test` 必须在每个任务结束时全绿。

## Review Focus

审查者应重点核查的真实输入/失败模式(每条已由对应任务的测试钉住):

1. **WGS-84 混入坐标**——17 个新点若有一个来自维基坐标系,地图标记偏移数百米。钉子:各任务锚点测试断言坐标值 + 注释标来源;Task 4 反向防漂移。
2. **special_species 鸟名与名录不一致**(错字/异体字,如「黑喉石䳭」的 䳭)——页面 chip 显示错鸟名、守卫误报。钉子:Task 4 双向守卫(新名单 ∉ 名录即红)。
3. **findSpotByName 子串误匹配**(如「大南山公园」/「小南山公园」对「南山」的歧义;新名与旧名互为子串)——深链 `?spot=` 打开错误的点。钉子:Task 4 名称回环测试。
4. **radius 过大导致「最近观鸟点」误判**(geo.js 找最近点用 radius/距离)——钉子:Task 4 断言所有点 radius ≤ 2.0。
5. **云函数镜像漏改/字段不一致**——`?spot=` 深链云端查不到、特色种空。钉子:现有 `tests/cloud-functions-sync.test.js` 全字段 `toEqual` 自动覆盖,每个数据任务全量跑绿。

---

### Task 1: 山林郊野 7 点入册(id 7-13)

**Files:**
- Modify: `miniprogram/utils/birdingSpots.js`(数组尾部追加)
- Modify: `cloudfunctions/getFeaturedBirdingSpots/index.js`、`cloudfunctions/getBirdDataBySpot/index.js`(镜像数组尾部追加)
- Test: `tests/utils/birdingSpots.test.js`(追加锚点)、`tests/pages/birding-spots/birding-spots.test.js`(length 断言改动态)

**Interfaces:**
- Produces: `SHENZHEN_BIRDING_SPOTS` 含 id 7-13 七条;后续 Task 2/3/4 依赖数组顺序与字段结构。

**钉死数据**(coordinates 全部 GCJ-02、全部 `// TODO-真机核对(公开地图资料)`;alias 如表;prose 字段由实现者按真实公开资料撰写,空串允许):

| id | name | aliases | location | lat, lng | radius | habitat | rating | special_species |
|----|------|---------|----------|----------|--------|---------|--------|-----------------|
| 7 | 梧桐山风景区 | ['梧桐山','梧桐山国家森林公园'] | 深圳市罗湖区、盐田区交界 | 22.584000, 114.191000 | 2.0 | 山地森林 | 4 | 山斑鸠、大山雀、灰树鹊、画眉、黑喉噪鹛、白喉扇尾鹟、凤头鹰、黑卷尾、黑冠鹃隼、紫啸鸫、黄眉柳莺、白腹蓝鹟、北灰鹟、红胁蓝尾鸲、普通鵟、燕隼 |
| 8 | 塘朗山郊野公园 | ['塘朗山'] | 深圳市南山区龙珠大道北侧 | 22.548000, 113.981000 | 1.8 | 低山林地 | 3 | 大山雀、白喉扇尾鹟、凤头鹰、黄眉柳莺、褐柳莺、北红尾鸲、白腹蓝鹟、红胁蓝尾鸲 |
| 9 | 马峦山郊野公园 | ['马峦山'] | 深圳市坪山区 | 22.628000, 114.337000 | 2.0 | 山地溪流林地 | 4 | 山斑鸠、小鸦鹃、灰树鹊、白喉扇尾鹟、黑卷尾、黑冠鹃隼、紫啸鸫、褐柳莺、普通鵟 |
| 10 | 七娘山 | ['大鹏半岛国家地质公园','七娘山登山道'] | 深圳市大鹏新区 | 22.487000, 114.508000 | 2.0 | 原生山地森林 | 4 | 灰树鹊、画眉、黑喉噪鹛、凤头鹰、紫啸鸫、蓝矶鸫、普通鵟、游隼、鹗 |
| 11 | 凤凰山森林公园 | ['凤凰山'] | 深圳市宝安区福永街道 | 22.654000, 113.841000 | 1.5 | 低山林地 | 3 | 画眉、凤头鹰、大山雀、白喉扇尾鹟、红隼、鹗 |
| 12 | 大南山公园 | ['大南山'] | 深圳市南山区蛇口 | 22.510000, 113.917000 | 1.2 | 丘陵林地 | 3 | 珠颈斑鸠、鹊鸲、蓝矶鸫、红隼、白头鹎、暗绿绣眼鸟 |
| 13 | 小南山公园 | ['小南山'] | 深圳市南山区赤湾 | 22.480000, 113.905000 | 1.0 | 丘陵林地 | 3 | 白头鹎、鹊鸲、蓝矶鸫、红耳鹎、暗绿绣眼鸟 |

注:点 11 的画眉与既有 birdData.js 观察记录(22.650,113.833)自洽,勿删记录。

- [ ] **Step 1: 写失败测试**

`tests/utils/birdingSpots.test.js` 追加(坐标断言沿用该文件现有锚点风格,每个点一条,注释标 GCJ-02 来源与 TODO):

```js
it('山林扩容锚点:id 7-13 坐标/半径/生境(GCJ-02 公开资料,TODO-真机核对)', () => {
  const pins = {
    '梧桐山风景区':   { lat: 22.584, lng: 114.191, r: 2.0, hab: '山地森林' },
    '塘朗山郊野公园': { lat: 22.548, lng: 113.981, r: 1.8, hab: '低山林地' },
    '马峦山郊野公园': { lat: 22.628, lng: 114.337, r: 2.0, hab: '山地溪流林地' },
    '七娘山':         { lat: 22.487, lng: 114.508, r: 2.0, hab: '原生山地森林' },
    '凤凰山森林公园': { lat: 22.654, lng: 113.841, r: 1.5, hab: '低山林地' },
    '大南山公园':     { lat: 22.510, lng: 113.917, r: 1.2, hab: '丘陵林地' },
    '小南山公园':     { lat: 22.480, lng: 113.905, r: 1.0, hab: '丘陵林地' },
  };
  Object.entries(pins).forEach(([name, p]) => {
    const s = SHENZHEN_BIRDING_SPOTS.find(x => x.name === name);
    expect(s).toBeTruthy();   // 失败时用例名即含 name(循环内联断言)
    expect(s.coordinates.latitude).toBe(p.lat);
    expect(s.coordinates.longitude).toBe(p.lng);
    expect(s.radius).toBe(p.r);
    expect(s.habitat).toBe(p.hab);
  });
});
```

同时把 `tests/pages/birding-spots/birding-spots.test.js:7` 的 `toBe(6)` 改为动态:`toBe(loadModule('miniprogram/utils/birdingSpots').SHENZHEN_BIRDING_SPOTS.length)`。

- [ ] **Step 2: 跑测试确认失败**

Run: `npx jest tests/utils/birdingSpots.test.js tests/pages/birding-spots/birding-spots.test.js`
Expected: FAIL(找不到「梧桐山风景区」等)

- [ ] **Step 3: birdingSpots.js 追加 7 条**

按钉死数据表逐字录入;prose 字段(description/features/bestBirdingTime/hotspots/observationTips/ecology 四子字段)各 60-120 字,以梧桐山/塘朗山/马峦山/七娘山/凤凰山/大南山/小南山的真实公开资料为据;area/openingHours/transportation 无可靠公开信息写空串。special_species 从 shenzhenBirds.js 名录逐字复制。

- [ ] **Step 4: 三个云函数镜像同步**

`getFeaturedBirdingSpots/index.js` 与 `getBirdDataBySpot/index.js` 的 `SHENZHEN_BIRDING_SPOTS` 数组尾部追加同 7 点的 `{ name, aliases, coordinates, radius, habitat, special_species }` 子集(值与本地逐字一致)。

- [ ] **Step 5: 全量测试跑绿**

Run: `npm test`
Expected: 全绿(含 cloud-functions-sync 深比较)

- [ ] **Step 6: Commit**

```bash
git add -A && git commit -m "feat(birds): 观鸟点扩容一批——山林郊野 7 点入册(id7-13)+ 三云函数镜像同步"
```

---

### Task 2: 城市公园 5 点入册(id 14-18)

**Files / Interfaces:** 同 Task 1 模式(Modify 同四个数据文件,Test 同两个测试文件)。

**钉死数据**(同上约束):

| id | name | aliases | location | lat, lng | radius | habitat | rating | special_species |
|----|------|---------|----------|----------|--------|---------|--------|-----------------|
| 14 | 笔架山公园 | [] | 深圳市福田区梅岗路 | 22.559000, 114.067000 | 1.2 | 城市公园 | 3 | 树麻雀、珠颈斑鸠、乌鸫、白头鹎、白喉红臀鹎、大山雀、北红尾鸲、红胁蓝尾鸲、黄眉柳莺、黄腰柳莺、灰背鸫、北灰鹟 |
| 15 | 中心公园 | ['福田中心公园'] | 深圳市福田区华富路 | 22.546000, 114.079000 | 1.2 | 城市公园 | 3 | 树麻雀、乌鸫、鹊鸲、黑领椋鸟、八哥、白头鹎、长尾缝叶莺、斑文鸟、棕背伯劳、白鹡鸰、树鹨、北红尾鸲、黄腰柳莺 |
| 16 | 洪湖公园 | [] | 深圳市罗湖区文锦北路 | 22.559000, 114.123000 | 1.2 | 城市湖泊湿地 | 4 | 乌鸫、白头鹎、长尾缝叶莺、白腰文鸟、斑文鸟、白鹡鸰、灰鹡鸰、黑水鸡、骨顶鸡、白腰草鹬、矶鹬、小䴙䴘、普通翠鸟 |
| 17 | 人才公园 | ['深圳人才公园'] | 深圳市南山区后海 | 22.522000, 113.940000 | 1.0 | 滨海城市公园 | 3 | 白头鹎、长尾缝叶莺、黄腹山鹪莺、褐头鹪莺、棕背伯劳、斑嘴鸭、金斑鸻、黑尾鸥、白额燕鸥 |
| 18 | 中山公园 | ['深圳中山公园','南头中山公园'] | 深圳市南山区南山大道 | 22.534000, 113.926000 | 1.0 | 城市公园 | 3 | 树麻雀、珠颈斑鸠、鹊鸲、黑领椋鸟、八哥、白喉红臀鹎、白腰文鸟、树鹨、红胁蓝尾鸲、灰椋鸟、灰背鸫、小鹀、黑尾蜡嘴雀 |

- [ ] **Step 1: 写失败测试**(锚点表换成本表 5 点,风格同 Task 1 Step 1)
- [ ] **Step 2: 跑测试确认失败**(`npx jest tests/utils/birdingSpots.test.js`,FAIL 找不到「笔架山公园」)
- [ ] **Step 3: birdingSpots.js 追加 5 条**(prose 撰写口径同 Task 1;洪湖公园的荷塘/芦苇、人才公园的滨海草坪是 prose 的真实素材)
- [ ] **Step 4: 三个云函数镜像同步**(同 Task 1 Step 4;getBirdDataBySpot 镜像里 radius 注释按各点值写)
- [ ] **Step 5: 全量测试跑绿**(`npm test`)
- [ ] **Step 6: Commit** `git add -A && git commit -m "feat(birds): 观鸟点扩容二批——城市公园 5 点入册(id14-18)+ 镜像同步"`

---

### Task 3: 前海西部湿地 3 点 + 东部海岸 2 点入册(id 19-23)

**Files / Interfaces:** 同 Task 1 模式。

**钉死数据**(同上约束):

| id | name | aliases | location | lat, lng | radius | habitat | rating | special_species |
|----|------|---------|----------|----------|--------|---------|--------|-----------------|
| 19 | 桂湾公园 | [] | 深圳市南山区前海桂湾片区 | 22.532000, 113.890000 | 1.2 | 淡水湿地 | 3 | 中白鹭、牛背鹭、斑嘴鸭、绿头鸭、黑水鸡、骨顶鸡、白鹡鸰、灰鹡鸰、白腰草鹬、矶鹬、林鹬、青脚鹬、红脚鹬、普通翠鸟 |
| 20 | 前海湾滨海公园 | ['前湾公园','前海湾公园'] | 深圳市前海滨海休闲带 | 22.527000, 113.872000 | 1.8 | 滨海滩涂 | 3 | 中白鹭、牛背鹭、白琵鹭、金眶鸻、环颈鸻、灰斑鸻、金斑鸻、青脚鹬、泽鹬、鹤鹬、白腰杓鹬、黑腹滨鹬、红颈滨鹬、翘嘴鹬、大杓鹬、黑尾鸥、红嘴巨鸥 |
| 21 | 西湾红树林湿地公园 | ['西湾公园','西湾红树林公园'] | 深圳市宝安区西乡海岸 | 22.571000, 113.840000 | 1.8 | 滨海红树林 | 4 | 八哥、灰椋鸟、黄腹山鹪莺、褐头鹪莺、棕背伯劳、褐翅鸦鹃、黑翅鸢、中白鹭、牛背鹭、青脚鹬、红脚鹬、泽鹬、鹤鹬、翘嘴鹬、大杓鹬、扇尾沙锥、灰头麦鸡 |
| 22 | 西涌海滩 | ['西涌','西涌沙滩'] | 深圳市大鹏新区南澳西涌 | 22.484000, 114.545000 | 2.0 | 沙岸海滩 | 4 | 金眶鸻、环颈鸻、金斑鸻、白额燕鸥、红嘴巨鸥、理氏鹨、红尾伯劳、蓝矶鸫、黑喉石䳭、灰头鹀、小鹀、红隼、游隼、燕隼、鹗 |
| 23 | 坝光银叶树湿地园 | ['坝光','银叶树湿地园','坝光湿地公园'] | 深圳市大鹏新区坝光 | 22.634000, 114.560000 | 1.5 | 红树林湿地 | 4 | 白喉红臀鹎、黄腹山鹪莺、褐头鹪莺、白腰文鸟、褐翅鸦鹃、小鸦鹃、黑翅鸢、黑卷尾、理氏鹨、红尾伯劳、黑喉石䳭、灰头鹀、扇尾沙锥、林鹬、灰头麦鸡、白胸翡翠 |

注:点 20 的白琵鹭依据为「深圳湾西侧滩涂偶见,种群里主体仍在深圳湾福田侧」,数据注释需保留这句依据(设计文档冲突让步条款)。

- [ ] **Step 1: 写失败测试**(锚点表换成本表 5 点,风格同 Task 1 Step 1)
- [ ] **Step 2: 跑测试确认失败**
- [ ] **Step 3: birdingSpots.js 追加 5 条**(prose 素材:桂湾淡水水廊道、前海湾滩涂、西湾红树林修复岸线、西涌沙岸+秋季猛禽过境、坝光银叶树群落;西涌猛禽过境 9-11 月写入 bestBirdingTime)
- [ ] **Step 4: 三个云函数镜像同步**
- [ ] **Step 5: 全量测试跑绿**(`npm test`)
- [ ] **Step 6: Commit** `git add -A && git commit -m "feat(birds): 观鸟点扩容三批——前海西部湿地 3 点+东部海岸 2 点入册(id19-23)+ 镜像同步"`

---

### Task 4: 116 种全覆盖守卫测试

**Files:**
- Create: `tests/utils/species-coverage.test.js`

**Interfaces:**
- Consumes: `SHENZHEN_BIRDING_SPOTS`(23 点齐备)、`shenzhenBirds.js` 的 116 名录、`findSpotByName`。

- [ ] **Step 1: 写守卫测试(先验证其红)**

```js
const { SHENZHEN_BIRDING_SPOTS, findSpotByName } = require('../../miniprogram/utils/birdingSpots');
const { SIBIAO_BIRDS } = require('../../miniprogram/utils/shenzhenBirds');

// 冲突让步豁免白名单:确实找不到有真实分布依据落点的种,逐条写原因。
// 形态:[{ name: '鸟名', reason: '为什么豁免' }];为空数组表示全覆盖。
const COVERAGE_EXEMPTS = [];

it('23 点 special_species 并集覆盖 116 名录(豁免白名单外缺一即红)', () => {
  expect(SHENZHEN_BIRDING_SPOTS.length).toBe(23);
  const names = SIBIAO_BIRDS.map(b => b.name);
  const union = new Set(SHENZHEN_BIRDING_SPOTS.flatMap(s => s.special_species));
  const missing = names.filter(n => !union.has(n) && !COVERAGE_EXEMPTS.some(e => e.name === n));
  expect(missing).toEqual([]);
});

it('反向防漂移:每个 special_species 名都存在于 116 名录(错字/异体字即红)', () => {
  const names = new Set(SIBIAO_BIRDS.map(b => b.name));
  const drift = SHENZHEN_BIRDING_SPOTS.flatMap(s => s.special_species).filter(n => !names.has(n));
  expect(drift).toEqual([]);
});

it('名称回环:23 点 findSpotByName(自身名) 均命中自身(子串误匹配即红)', () => {
  SHENZHEN_BIRDING_SPOTS.forEach(s => {
    expect(findSpotByName(s.name).name).toBe(s.name);
  });
  // 显式钉住已知歧义:「南山」按数组顺序命中大南山公园(id 12 先于小南山 id 13)
  expect(findSpotByName('南山').name).toBe('大南山公园');
});

it('radius 上限:所有点 radius ≤ 2.0(过大致「最近观鸟点」误判)', () => {
  SHENZHEN_BIRDING_SPOTS.forEach(s => expect(s.radius).toBeLessThanOrEqual(2.0));
});
```

先临时把任意一行的鸟名改错字跑一遍确认第 2 个用例红,再还原。

- [ ] **Step 2: 跑测试**

Run: `npx jest tests/utils/species-coverage.test.js`
Expected: 4 用例全 PASS(临时改错字时对应用例 FAIL,还原后 PASS)

- [ ] **Step 3: 全量测试跑绿**(`npm test`)
- [ ] **Step 4: Commit** `git add -A && git commit -m "test(birds): 116 种全覆盖守卫——并集覆盖/反向防漂移/名称回环/radius 上限"`

---

### Task 5: 首页「6大」文案数据驱动

**Files:**
- Modify: `miniprogram/pages/navigation/navigation.js`(data 增 `spotCount`,onLoad 从 birdingSpots 取长度)
- Modify: `miniprogram/pages/navigation/navigation.wxml:55`(`6大代表性观鸟地点` → `{{spotCount}}大代表性观鸟地点`)
- Test: `tests/pages/navigation/navigation.test.js`

- [ ] **Step 1: 写失败测试**

```js
it('推荐观鸟点卡片描述用动态点位数,不再写死 6', () => {
  page.onLoad();
  expect(page.data.spotCount).toBe(BIRDING_SPOTS.length);
  const wxml = fs.readFileSync(path.join(REPO, 'miniprogram/pages/navigation/navigation.wxml'), 'utf8');
  expect(wxml).toContain('{{spotCount}}大代表性观鸟地点');
  expect(wxml).not.toContain('6大代表性观鸟地点');
});
```

- [ ] **Step 2: 跑测试确认失败**(`npx jest tests/pages/navigation/navigation.test.js`,FAIL:spotCount undefined)
- [ ] **Step 3: 实现**——js 顶部 `const { SHENZHEN_BIRDING_SPOTS } = require('../../utils/birdingSpots');`,onLoad 里 `setData({ spotCount: SHENZHEN_BIRDING_SPOTS.length })`;wxml 改绑定。
- [ ] **Step 4: 全量测试跑绿**(`npm test`)
- [ ] **Step 5: Commit** `git add -A && git commit -m "feat(birds): 首页推荐观鸟点描述改动态点位数(23 点随数据源自动跟随)"`

---

### Task 6: 真机核对清单 + 收尾

**Files:**
- Create: `docs/spot-coordinate-checklist.md`

- [ ] **Step 1: 写核对清单**

表格 17 行(仅新点),列:`id / 名称 / 纬度 / 经度 / radius / 现状(待真机核对) / 核对结果(留空)`;文件头注明「坐标为公开地图资料的 GCJ-02 估计值,须在高德 App 长按取点核对,偏差即改 birdingSpots.js + 三个云函数四处并跑 sync 测试」。原 6 点不入表(已真机核对过)。

- [ ] **Step 2: 全量测试跑绿**

Run: `npm test`
Expected: 全绿

- [ ] **Step 3: Commit** `git add -A && git commit -m "docs(birds): 17 新点坐标真机核对清单"`

- [ ] **Step 4: 交付说明**——向用户列出需重新上传的云函数:`getFeaturedBirdingSpots`、`getBirdDataBySpot`、`initBirdDatabase`(无需重播种,种子数据未变,上传即可)。
