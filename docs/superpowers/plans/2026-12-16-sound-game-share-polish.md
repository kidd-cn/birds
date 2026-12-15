# 听声辨鸟 + 分享卡片 + 答辩前 Polish 实施计划

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 在 12/19 答辩前交付三批工作——听声辨鸟游戏、动态分享卡片与深链、演示 polish 清单——每批测试全绿、独立提交。

**Architecture:** 听声辨鸟复用识鸟游戏骨架（4 题制、防连点、1500ms 推进、积分键）换叫声题库，音频走既有 `birdAudio` 单例链接流式（不打包音频）。分享全部走原生 `onShareAppMessage`/`onShareTimeline` 动态返回，深链用 URL 参数 + 既有 `pendingBirdSpecies` storage 通道，不新建并行机制。Polish 逐项独立可验收。

**Tech Stack:** 微信小程序原生（JS + WXML/WXSS）、Jest（wx-mock 页面桩）、Node。

**Spec:** `docs/superpowers/specs/2026-12-15-sound-game-share-polish-design.md`（已定稿；本计划修正其中两处笔误：图片规范函数实名 `normalizeBirdImageUrl`；键帽阴影 token 主体已于 12-12 完成，剩余 2 处色变体硬编码）

## Global Constraints

- 每个 Task 完成后 `npm test` 全绿（基线 223 用例，只增不减）。
- 不打包任何音频文件；叫声一律经 `BIRD_SOUNDS` 链接流式播放。
- 新增文案不写死「深圳观鸟记」品牌名（现有文案、地名、功能描述除外）。
- 新图源必须过 `normalizeBirdImageUrl`（鸿蒙微信不渲染 WebP 的既有守卫）。
- 新页面注册进 `miniprogram/app.json` 的 `pages` 数组（无分包）。
- 深链 URL 参数一律白名单校验后仅作种名匹配，不进任何拼接路径。
- 三批各一个 commit，message 风格沿用仓库惯例（`feat(birds): …` / `fix(birds): …`，中文摘要）。
- 出预览码（上传开发版）前必须先征得用户同意；本计划的验证步骤只含 `npm test`，真机验收由用户在各批次完成后进行。

## Review Focus

1. **深链 species 是外部输入**：非法/畸形/超长参数不得弹层、不得触发百科降级复制剪贴板 → Task 5（index 深链非法参数测试）、Task 6（bird-encyclopedia 同）。
2. **离开听声辨鸟页面声音必须断**：onHide/onUnload 都停声，定时器清掉 → Task 3 测试。
3. **答题后声音必须停**：作答即 `birdAudio.stop()`，揭示期不再出声 → Task 3 测试。
4. **季节筛选 + 数据刷新**：筛选激活时任何装载路径不得让标记全量回显；筛至空档不得留空地图 → Task 10 测试。
5. **鸿蒙 WebP**：题库 imageUrl 任何条目不得含 webp，无实拍图回退默认图 → Task 2 测试。

---

## 批次一：听声辨鸟

### Task 1: wx-mock 音频桩补 `_fireError` + birdAudio 错误监听

**Files:**
- Modify: `tests/helpers/wx-mock.js:99`（InnerAudioContext 桩）
- Modify: `miniprogram/utils/birdAudio.js`
- Test: `tests/utils/birdAudio.test.js`

**Interfaces:**
- Consumes: 既有 `birdAudio.toggle/stop/_reset`。
- Produces: `birdAudio.setErrorListener(fn)` —— 播放出错时以无参回调通知页面（Task 3 消费，做 toast 提示）；wx-mock 音频桩新增 `_fireError()`。

- [ ] **Step 1: 写失败测试**（追加到 `tests/utils/birdAudio.test.js`，沿用该文件 `_reset()` 惯例）

```js
it('播放出错时复位状态并通知 error 监听器', () => {
  const onState = jest.fn(), onError = jest.fn();
  birdAudio.setStateListener(onState);
  birdAudio.setErrorListener(onError);
  birdAudio.toggle('黑脸琵鹭', 'https://xeno-canto.org/134758/download', 26.8);
  const audio = wx.createInnerAudioContext.mock.results[0].value;
  audio._fireError();
  expect(onState).toHaveBeenLastCalledWith(false);
  expect(onError).toHaveBeenCalledTimes(1);
});
```

（若该文件 wx 未按此名暴露，参照文件内既有用例取 audio 实例的方式改写断言首行。）

- [ ] **Step 2: 跑测试确认失败**：`npx jest tests/utils/birdAudio.test.js` → FAIL（`setErrorListener is not a function`）
- [ ] **Step 3: 实现** —— `birdAudio.js`：模块级 `let onErrorListener = null;`；导出 `setErrorListener(fn)`；`getCtx()` 内 `ctx.onError` 回调在既有复位逻辑后追加 `if (onErrorListener) onErrorListener();`；`_reset()` 里置 `onErrorListener = null`。wx-mock 音频桩：`onError: jest.fn((cb) => { audio._error = cb; })`，新增 `_fireError: () => { if (audio._error) audio._error({ errMsg: 'play:fail' }); }`。
- [ ] **Step 4: 跑测试确认通过**：`npx jest tests/utils/birdAudio.test.js` → PASS
- [ ] **Step 5: 全量**：`npm test` → 全绿

### Task 2: soundGame 题库 util

**Files:**
- Create: `miniprogram/utils/soundGame.js`
- Test: `tests/utils/soundGame.test.js`

**Interfaces:**
- Consumes: `SIBIAO_BIRDS`（`miniprogram/utils/shenzhenBirds.js`，字段 name/scientificName）、`BIRD_SOUNDS`（`miniprogram/utils/birdSounds.js`，116/116）、`realBirdObservations`（`miniprogram/utils/birdData.js`，字段 species/imageUrl/hasDistinctPhoto）、`normalizeBirdImageUrl`/`DEFAULT_BIRD_IMAGE`（`miniprogram/utils/image-utils.js`）。
- Produces（Task 3 消费）:
  - `buildQuestionPool()` → `[{ id, species, commonName, scientificName, sound, imageUrl }]`（`id === species === 种名`，`sound` 为 `BIRD_SOUNDS` 原条目）
  - `drawRound(pool, count)` → Fisher-Yates 洗牌后取前 `count` 条
  - `buildOptions(pool, question)` → 4 个选项 `[...pool 排除本题后抽 3 + 本题]` 洗牌，每项 `{ optionId: 'option-<下标>', species }`（纯文字选项，不带图）

- [ ] **Step 1: 写失败测试**

```js
const { buildQuestionPool, drawRound, buildOptions } = require('../../miniprogram/utils/soundGame');
const { SIBIAO_BIRDS } = require('../../miniprogram/utils/shenzhenBirds');
const { BIRD_SOUNDS } = require('../../miniprogram/utils/birdSounds');
const { DEFAULT_BIRD_IMAGE } = require('../../miniprogram/utils/image-utils');

it('题池 116 条，与鸟种全集一一对应，字段完整', () => {
  const pool = buildQuestionPool();
  expect(pool.length).toBe(SIBIAO_BIRDS.length);
  expect(pool.length).toBe(Object.keys(BIRD_SOUNDS).length);
  expect(new Set(pool.map(q => q.id)).size).toBe(pool.length);
  pool.forEach(q => {
    expect(q.sound.url).toBeTruthy();
    expect(q.scientificName).toBe(SIBIAO_BIRDS.find(b => b.name === q.species).scientificName);
  });
});

it('imageUrl 无 WebP；无实拍图回退默认图', () => {
  buildQuestionPool().forEach(q => expect(q.imageUrl).not.toMatch(/webp/i));
  expect(buildQuestionPool().every(q => q.imageUrl)).toBe(true); // 至少为默认图
});

it('drawRound 抽 count 条不重复且与池内条目全等', () => {
  const pool = buildQuestionPool();
  const round = drawRound(pool, 4);
  expect(round.length).toBe(4);
  expect(new Set(round.map(q => q.id)).size).toBe(4);
  round.forEach(q => expect(pool.find(p => p.id === q.id)).toBe(q));
});

it('buildOptions 恒 4 项、含唯一正确项、洗过牌', () => {
  const pool = buildQuestionPool();
  const q = pool[0];
  let sawDifferentOrder = false;
  const first = buildOptions(pool, q).map(o => o.species).join(',');
  for (let i = 0; i < 30 && !sawDifferentOrder; i++) {
    sawDifferentOrder = buildOptions(pool, q).map(o => o.species).join(',') !== first;
  }
  expect(sawDifferentOrder).toBe(true);
  const opts = buildOptions(pool, q);
  expect(opts.length).toBe(4);
  expect(new Set(opts.map(o => o.species)).size).toBe(4);
  expect(opts.filter(o => o.species === q.species).length).toBe(1);
  expect(new Set(opts.map(o => o.optionId))).toEqual(new Set(['option-0','option-1','option-2','option-3']));
});
```

- [ ] **Step 2: 跑测试确认失败**：`npx jest tests/utils/soundGame.test.js` → FAIL（模块不存在）
- [ ] **Step 3: 实现** —— Fisher-Yates 就地小实现（设计裁决：不与 identification-game 抽公共 util）。`imageUrl` 取法：`realBirdObservations.find(b => (b.species === name || b.commonName === name) && b.hasDistinctPhoto !== false)`，命中则 `normalizeBirdImageUrl(b.imageUrl)`，否则 `DEFAULT_BIRD_IMAGE`。
- [ ] **Step 4: 跑测试确认通过**
- [ ] **Step 5: 全量 `npm test`**

### Task 3: 听声辨鸟页面

**Files:**
- Create: `miniprogram/pages/activities/sound-game/sound-game.{js,wxml,wxss,json}`
- Modify: `miniprogram/app.json`（pages 数组加 `"pages/activities/sound-game"`）
- Test: `tests/pages/activities/sound-game.test.js`

**Interfaces:**
- Consumes: Task 1 `birdAudio.setErrorListener`；Task 2 `buildQuestionPool/drawRound/buildOptions`；`pointsSystem.addPoints(key, amount)`；`formatLocalDate()`（`utils/date-utils`）；识鸟游戏的骨架模式（`_answering` 防连点、`_nextTimer` 1500ms 推进、`clearNextTimer()`）。
- Produces: 页面方法 `initGame/nextQuestion/selectAnswer/toggleSound/restartGame/exitGame/onShareAppMessage`；数据字段与识鸟游戏同名（`gameBirds/currentQuestion/score/options/showResult/selectedAnswerId/questionResults/completedProgress/gameStarted/gameCompleted`）另加 `isSoundPlaying`。积分键：`game-q:sound:${种名}` +5/题、`game-finish:sound:${formatLocalDate()}` +15 完赛。

- [ ] **Step 1: 写失败测试**（对齐 `tests/pages/activities/identification-game.test.js` 风格：fake timers、`installWxMock` + `capturePage` + `createPageInstance`、每个 `beforeEach` 里 `require('birdAudio')._reset()`）

用例清单（断言要点）：
1. **开局自动播放**：`page.onLoad({})` 后 `page.data.gameBirds.length === 4`；取 `const audio = wx.createInnerAudioContext.mock.results[0].value`，`audio.src === page.data.gameBirds[0].sound.url`，`audio.startTime === (gameBirds[0].sound.startTime || 0)`，`audio.play` 已调用；`page.data.isSoundPlaying === true`。
2. **重播按钮 toggle**：`page.toggleSound()` → 同一 audio `stop` 被调用、`isSoundPlaying === false`；再 `toggleSound()` → `play` 再次调用（新 src 同前）。
3. **作答即停声 + 答对加分**：取正确选项（`options.find(o => o.species === gameBirds[currentQuestion].species)`）`selectAnswer` → `audio.stop` 被调用；`wx.__storage.get('points-system').earnedKeys` 含 `game-q:sound:<种名>`；`questionResults[0].isCorrect === true`；`advanceTimersByTime(1500)` 推进一题。
4. **1500ms 内连点只记一次**（同识鸟游戏用例）。
5. **完赛积分键用本地日期**：答对 4 题 + 每题 advance 1500ms → `gameCompleted === true`，earnedKeys 含 `game-finish:sound:2026-12-16`（`jest.setSystemTime(new Date('2026-12-16T04:30:00Z'))`）。
6. **作答后揭示照片**：`showResult === true` 时 `page.data.currentBird.imageUrl` 非空且不含 webp。
7. **onHide / onUnload 停声 + 清定时器**：`pick(正确项)` 后分别调 `page.onHide()` / `page.onUnload()` → `audio.stop` 被调用、`advanceTimersByTime(2000)` 后 `currentQuestion` 仍为 0。
8. **分享 payload**：完赛 4/4 后 `page.onShareAppMessage()` → `title` 含「4/4」与「全对」，`path === '/pages/activities/activity-center'`；未完赛时 `title` 不含「全对」。
9. **播放失败 toast**：`page.onLoad({})` 后经 Task 1 的 `_fireError()` → `wx.showToast` 被以「叫声加载失败，可点重播」类文案调用（`icon: 'none'`）。

- [ ] **Step 2: 跑测试确认失败**：`npx jest tests/pages/activities/sound-game.test.js` → FAIL
- [ ] **Step 3: 实现页面** —— JS 结构逐段对照 `identification-game.js`（`initGame` 换 `drawRound(buildQuestionPool(), 4)`；`generateOptions` 换 `buildOptions(pool, currentBird)`；`selectAnswer` 在 `this._answering = true` 后立即 `birdAudio.stop()`；`endGame` 积分键换 `sound`）。`nextQuestion` 里 `setData` 后自动播：`const playing = birdAudio.toggle(q.species, q.sound.url, q.sound.startTime); this.setData({ isSoundPlaying: playing })`。`toggleSound` 即再次 `toggle` 同参并同步 `isSoundPlaying`。`onLoad` 里 `birdAudio.setStateListener(...)` + `birdAudio.setErrorListener(() => { this._soundErrorTimer 已在播放则 wx.showToast({ title: '叫声加载失败，可点重播', icon: 'none' }) })`。`onHide`/`onUnload` 都调 `birdAudio.stop()` 与 `clearNextTimer()`（onHide 不清游戏状态）。WXML：喇叭大按钮（`isSoundPlaying ? '⏸ 停止' : '▶ 重播叫声'`）+ 4 个纯文字选项按钮 + 揭示区（正确鸟 `image src="{{currentBird.imageUrl}}"` + 中文名 + 学名，`binderror` 回退默认图）+ 完赛结果列表 + 再来一局/退出 + `<button open-type="share">分享战绩</button>`。WXSS 复用 `identification-game.wxss` 的类名体系，新增喇叭按钮样式用 `var(--shadow-button)` token。`json`：`{"navigationBarTitleText": "听声辨鸟"}`。
- [ ] **Step 4: 跑测试确认通过**；`npm test` 全绿（含 `tests/wxml.test.js` 对新 wxml 的配对校验、`tests/app.test.js` 对 app.json 注册的间接校验）
- [ ] **Step 5: 全量 `npm test`**

### Task 4: 活动中心第 6 张卡 + 批次一提交

**Files:**
- Modify: `miniprogram/pages/activities/activity-center.js`（加 `goToSoundGame()` → `wx.navigateTo({ url: './sound-game' })`）
- Modify: `miniprogram/pages/activities/activity-center.wxml`（在识鸟挑战卡之后复制一张卡：图标 🔊、标题「听声辨鸟」、描述「听叫声猜鸟种」、`bindtap="goToSoundGame"`）
- Test: `tests/pages/activities/activity-center.test.js`

**Interfaces:** Produces: `goToSoundGame`（sound-game 完赛分享 path 指向 activity-center，本卡是其回流动线）。

- [ ] **Step 1: 追加失败测试**：`page.goToSoundGame(); expect(wx.navigateTo).toHaveBeenCalledWith({ url: './sound-game' });` 且 wxml 含「听声辨鸟」「goToSoundGame」。
- [ ] **Step 2: 确认失败 → Step 3: 实现 → Step 4: 通过**
- [ ] **Step 5: 全量 `npm test` 全绿**
- [ ] **Step 6: 批次一提交**：`git add` 本批全部新改文件（不含设计稿与计划文档——它们随批次三的 docs 提交一起走或单独 chore 提交），message：`feat(birds): 听声辨鸟游戏——116 种叫声四选一挑战（链接流式）`。

---

## 批次二：分享卡片

### Task 5: index 动态分享 + species 深链

**Files:**
- Modify: `miniprogram/pages/index/index.js`（`onLoad`、`onShareAppMessage`、新增 `onShareTimeline`、新增 `resolveSharedSpecies`、详情弹层加分享按钮的数据）
- Modify: `miniprogram/pages/index/index.wxml`（鸟详情弹层加 `<button open-type="share">`）+ `index.wxss`（按钮样式用 `--shadow-button` token）
- Test: `tests/pages/index/index.test.js`

**Interfaces:**
- Consumes: `SIBIAO_BIRDS`（新 require，白名单）、既有 `pendingBirdSpecies` storage key 与 `consumePendingBirdDetail()`（弹层消费已在 `updateMapMarkers` 挂点，无需改）。
- Produces: `resolveSharedSpecies(options)` → 合法种名字符串或 `''`。

- [ ] **Step 1: 写失败测试**（追加到 `tests/pages/index/index.test.js`，沿用该文件页面桩惯例）：
  1. `page.onLoad({ species: encodeURIComponent('黑脸琵鹭') })`（云关闭路径）→ 数据装载完成后 `page.data.showDetail === true`、`page.data.currentBird.species === '黑脸琵鹭'`；storage `pendingBirdSpecies` 已被消费清除。
  2. 非法参数：`page.onLoad({ species: encodeURIComponent('不存在的鸟名字') })` → `showDetail === false`，`wx.setClipboardData` 未被调用（白名单拦截在写入 pending 之前）。
  3. 畸形编码：`page.onLoad({ species: '%E0%A4%A' })` → 不抛错。
  4. 详情态分享：`page.openBirdDetail(<本地黑脸琵鹭记录>)` 后 `page.onShareAppMessage()` → `title === '我在福田红树林生态公园发现了黑脸琵鹭'`、`path` 含 `species=%E9%BB%91%E8%84%B8%E7%90%B5%E9%B9%AD`、`imageUrl` 为该记录图。默认态（关详情）→ 现文案「深圳鸟类分布图」不变。
  5. `page.onShareTimeline()` → `query` 含 `species=`（详情态）或空串（默认态）。
- [ ] **Step 2: 确认失败**
- [ ] **Step 3: 实现**：
  - `onLoad` 在 `resolveSelectedSpot` 之后：`const sharedSpecies = this.resolveSharedSpecies(options); if (sharedSpecies) wx.setStorageSync('pendingBirdSpecies', sharedSpecies);`
  - `resolveSharedSpecies(options)`：无 `options.species` 返回 `''`；`try { decoded = decodeURIComponent(options.species) } catch { return '' }`；`decoded.length <= 12 && SIBIAO_BIRDS.some(b => b.name === decoded)` 才返回 `decoded`，否则 `''`。
  - `onShareAppMessage`：`this.data.showDetail && this.data.currentBird.species` 时返回 `{ title: \`我在${this.data.currentBird.locationName || '深圳'}发现了${this.data.currentBird.commonName || this.data.currentBird.species}\`, path: \`/pages/index/index?species=${encodeURIComponent(species)}\`, imageUrl: currentBird.imageUrl || undefined }`；否则保持现默认。
  - `onShareTimeline`：`{ title: '深圳鸟类分布图', query: 详情态 ? \`species=${encodeURIComponent(...)}\` : '' }`。
  - wxml 详情弹层底部操作区加分享按钮 `<button class="detail-share-btn" open-type="share">分享给朋友</button>`（`open-type="share"` 直接触发 `onShareAppMessage`，无需 handler）。
- [ ] **Step 4: 通过；全量**
- [ ] **Step 5: `npm test`**

### Task 6: bird-encyclopedia 分享 + 深链

**Files:**
- Modify: `miniprogram/pages/bird-encyclopedia/bird-encyclopedia.js`（`onLoad` 接 options、新增 `onShareAppMessage`/`onShareTimeline`、抽取 `openSpeciesDetail(name)` 共用入口）
- Modify: `bird-encyclopedia.wxml`（详情弹层加分享按钮）+ `.wxss`
- Test: `tests/pages/bird-encyclopedia/bird-encyclopedia.test.js`

**Interfaces:**
- Consumes: 既有 `onBirdTap` 的「本地命中 → openBirdDetail(+enrichImageFromBaike)；未命中 → loadBaikeDetail」链路（抽成 `openSpeciesDetail(name)` 供深链复用，`onBirdTap` 改调它）。
- Produces: `openSpeciesDetail(name)`；深链 `?species=` 白名单同 Task 5（`SIBIAO_BIRDS` 名单、≤12 字）。

- [ ] **Step 1: 写失败测试**：
  1. `page.onLoad({ species: '黑脸琵鹭' })` → 本地命中路径：`showDetail === true`、`currentBird.species === '黑脸琵鹭'`。
  2. 白名单外鸟种（不在 116 名单）→ `showDetail === false`。
  3. 无本地记录的名单内鸟种（如无观察记录的种，实现时从 `realBirdObservations` 找一个缺席种）→ 不抛错（云关闭时走 `loadBaikeDetail` 降级复制剪贴板，断言 `wx.setClipboardData` 被调用）。
  4. 详情态分享 `onShareAppMessage()` → `title` 含种名与学名、`path` 含 `species=`；默认态 → title「深圳鸟类大全 · 116 种」、path 无 query。
  5. `onShareTimeline()` query 同分享 path 的 query。
- [ ] **Step 2: 确认失败 → Step 3: 实现 → Step 4: 通过**
- [ ] **Step 5: `npm test`**

### Task 7: 两个游戏完赛分享

**Files:**
- Modify: `miniprogram/pages/activities/identification-game.js`（新增 `onShareAppMessage`）
- Modify: `miniprogram/pages/activities/sound-game.js`（Task 3 已含，无需改动；本任务只补识鸟游戏）
- Test: `tests/pages/activities/identification-game.test.js`

**Interfaces:** Produces: 完赛态 `{ title: '识鸟挑战答对 X/4'（全对加「，全对！」）, path: '/pages/activities/activity-center' }`；未完赛默认 `{ title: '识鸟挑战 · 听图辨鸟', path: '/pages/activities/identification-game' }`。

- [ ] **Step 1: 失败测试**：未完赛 `page.onShareAppMessage()` → path 指向游戏页；答完 4 题（沿用文件既有循环写法）→ title 含「答对 4/4」与「全对」，path 为 activity-center。
- [ ] **Step 2–4: 失败 → 实现 → 通过**
- [ ] **Step 5: `npm test`**

### Task 8: birding-spots 动态分享 + 点位深链 + 批次二提交

**Files:**
- Modify: `miniprogram/pages/birding-spots/birding-spots.js`（`onLoad` 接 options、`onShareAppMessage` 动态化）
- Test: `tests/pages/birding-spots/birding-spots.test.js`

**Interfaces:**
- Consumes: `SHENZHEN_BIRDING_SPOTS`（`utils/birdingSpots`，字段 name）；既有 `selectSpot` 落点逻辑（深链复用其 setData 形态）。
- Produces: 深链 `?spot=` → `onLoad` 白名单校验（严格等于六点名单之一）后直接 setData `selectedSpot`（同 `selectSpot` 的 numericRating 形态）。

- [ ] **Step 1: 失败测试**：
  1. 选中态（先 `selectSpot` 任一点）分享 → `title === '<点名>观鸟指南'`、path 含 `spot=`；未选中态 → 现文案「深圳观鸟点推荐」不变。
  2. `page.onLoad({ spot: encodeURIComponent('深圳湾公园') })` → `selectedSpot.name === '深圳湾公园'`、`rating` 为 number。
  3. 非法点名 → `selectedSpot === null`。
- [ ] **Step 2–4: 失败 → 实现 → 通过**
- [ ] **Step 5: `npm test` 全绿**
- [ ] **Step 6: 批次二提交**：`feat(birds): 动态分享卡与深链——鸟种/点位/战绩卡 + species/spot 参数落地`

---

## 批次三：Polish

### Task 9: 羊台山 → 阳台山

**Files:**
- Modify: `miniprogram/utils/birdEncyclopedia.js:25`
- Modify: `tests/utils/birdEncyclopedia.test.js:55`
- （全仓 `grep -rn "羊台山"` 复查 docs/ 云函数，命中即改；设计稿自述除外）

- [ ] **Step 1: 先改测试断言**（`tests/utils/birdEncyclopedia.test.js:55` 的 `羊台山` → `阳台山`）
- [ ] **Step 2: 跑 `npx jest tests/utils/birdEncyclopedia.test.js` 确认 FAIL（源数据未改）**
- [ ] **Step 3: 改源数据 `birdEncyclopedia.js:25`**
- [ ] **Step 4: 测试通过；全仓 grep 无 `羊台山` 残留；`npm test`**

### Task 10: 季节筛选重置 bug

**Files:**
- Modify: `miniprogram/pages/index/index.js`（`updateMapMarkers` / `onSeasonFilter`）
- Test: `tests/pages/index/index.test.js`

**Interfaces:**
- 修法（设计已裁决）：`updateMapMarkers(birdData, options)` 成为唯一筛选点——入口先 `this._seasonBase = birdData`，`seasonFilter !== '全部'` 时套用 `matchSeason(b.season, this.data.seasonFilter)`，筛后为空则**保持全量渲染**（防演示空地图，档位不变）；`onSeasonFilter` 只改档位 + 空档 toast（保留既有行为）+ 调 `this.updateMapMarkers(this._seasonBase || this.data.birdData)`，不再自己 filter 后传 filtered 数据。

- [ ] **Step 1: 失败测试**：
  1. `onSeasonFilter` 选「冬候鸟」→ `birdData` 全为冬候鸟、markers 与之一致。
  2. **bug 复现**：筛选激活后再次 `page.loadLocalBirdData()`（模拟 onShow 重载）→ `markers.length` 与筛选后数量一致、`birdData` 仍为筛选集（修复前 markers 全量回显）。
  3. 切「全部」→ 底表完整恢复（不收缩）。
  4. 筛至空档（如点位视图无夏季记录时选「夏季」）→ toast、档位不变、地图不为空。
- [ ] **Step 2–4: 失败 → 实现 → 通过**
- [ ] **Step 5: `npm test`**

### Task 11: wx:key 稳定键

**Files:**
- Modify: `miniprogram/components/star-rating/star-rating.wxml:3`（`wx:key="index"` → `wx:key="*this"`，`starArray` 为数值数组、值唯一）
- Modify: `miniprogram/pages/activities/knowledge-quiz.wxml:22`（→ `wx:key="*this"`，options 为不重复选项文本）
- 保留：`miniprogram/pages/index/index.wxml:95`（`myObservations` 无稳定 id 且 append-only 不重排，index 键无实际风险——按设计「确无稳定 id 可保留」，加一行注释说明）
- Test: `tests/wxml.test.js` 加守护用例

- [ ] **Step 1: 失败测试**（`tests/wxml.test.js` 追加）：全仓 wxml 中 `wx:key="index"` 仅允许出现在 `pages/index/index.wxml`（计数为 0 或全部命中该文件）。
- [ ] **Step 2: 确认失败 → Step 3: 改两处 wxml 为 `*this` → Step 4: 通过 → Step 5: `npm test`**

### Task 12: 键帽阴影色变体 token 化

**Files:**
- Modify: `miniprogram/app.wxss` `:root`（在既有 `--shadow-button*` 旁追加两个色变体，取值从消费点原样搬迁）
- Modify: `miniprogram/pages/navigation/navigation.wxss:170`（绿色变体硬编码 → `var(--shadow-button-green)`）
- Modify: `miniprogram/pages/activities/check-in.wxss:146`（琥珀变体硬编码 → `var(--shadow-button-amber)`）

- [ ] **Step 1: 失败测试**：`tests/wxss-structure.test.js` 追加断言——navigation/check-in 两文件的 wxss 不含 `0 10rpx 0 #b5ccbf` 与 `0 10rpx 0 #a36100` 硬编码，app.wxss 含 `--shadow-button-green:` 与 `--shadow-button-amber:`。
- [ ] **Step 2–4: 失败 → 搬迁取值（视觉零变化）→ 通过**
- [ ] **Step 5: `npm test`**

### Task 13: 学名新分类审计

**Files:**
- Modify: `miniprogram/utils/shenzhenBirds.js`（仅确凿过时项）
- Test: `tests/utils/shenzhenBirds.test.js`（锚点断言随改动同步）

**Interfaces:** 政策：对照《中国鸟类名录与分布名录》(郑作新/郑光美 4.x) 与 IOC World Bird List 逐条核对 116 条 `scientificName`；**只改确凿过时项**（如分类学拆分/属迁移且中文界已普遍采用），每处改动在 commit message 里列「种名 旧名 → 新名 + 依据来源」；拿不准的保持原样并在 commit message 里列出存疑清单。重点排查方向（不预设结论）：鸫类拆分（Turdus 属）、噪鹛/钩嘴鹛属迁移（Garrulax → Pterorhinus/Ianthocincla 等）、鸳鸯属 Aix、鸻鹬科级属。研究手段：WebSearch/WebFetch 权威名录；不许凭记忆直改。

- [ ] **Step 1: 逐条核对并产出改动清单**（含依据）
- [ ] **Step 2: 有改动则同步 `tests/utils/shenzhenBirds.test.js` 的学名锚点断言并跑 FAIL→改源→PASS；无确凿改动则如实记录「核对完成、零改动 + 存疑清单」**
- [ ] **Step 3: `npm test`**

### Task 14: 演示路径扫查 + 批次三提交

**Files:** 视扫查结果而定（可能零改动）

- [ ] **Step 1: 沿演示动线（navigation → index → birding-spots → bird-encyclopedia → activity-center → achievements）读代码扫查两类记录在案但来源模糊的问题：① toast 成功后同步 `navigateTo/switchTab` 截断 toast（微信 toast 与跳转并存时 toast 被顶掉）；② 失效装饰元素（永不显示的分支、无绑定的样式类）。逐项判定「实修 / 查无实据」。
- [ ] **Step 2: 有实据则修复 + 补测试；查无实据则在批次三 commit message 里如实记录关闭**
- [ ] **Step 3: `npm test` 全绿**
- [ ] **Step 4: 批次三提交**（含 Task 9-14 与设计稿/计划文档）：
  ```
  fix(birds): 答辩前 polish——季节筛选重置、阳台山更名、wx:key、阴影 token、学名审计
  ```
  （学名改动与扫查结论在 message body 列明。）

---

## 交付后（每批次）

1. 批次完成 → `npm test` 全绿 → 征得同意后上传开发版出预览码，请用户鸿蒙真机验收：
   - 批次一：听声辨鸟（流式加载、自动播、重播、静音键、离开页面断声）。
   - 批次二：分享卡样式与深链落地（微信聊天内点开分享卡）。
   - 批次三：地图页季节筛选回归 + 阳台山文案。
2. 真机发现问题 → 回到对应 Task 修复，重新走该批次验收。
3. 三批全部验收后按惯例询问是否合回 `master`。
