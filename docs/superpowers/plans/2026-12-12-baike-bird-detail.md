# 百度百科动态鸟种详情（无记录鸟种同款弹层）Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 点无观鸟记录的特色鸟种 chip 与有图鸟种同款体验：跳地图定位后弹出详情弹层，弹层内容由云函数代理百度百科动态获取（摘要/首图/拉丁学名），云不可用时降级为复制链接。

**Architecture:** 新云函数 `getBirdEncyclopedia` 代理百度百科开放接口（客户端 wx.request 受合法域名约束无法直连，云函数出站无限制）→ 整形为精简 JSON 返回；首页 `consumePendingBirdDetail` 的 miss 分支改造为「云开启 → 拉取并弹同款弹层；否则 → 复制链接降级」；观鸟点页无记录 chip 改为与有记录 chip 相同的跳转。

**Tech Stack:** 微信云函数（Node，wx-server-sdk）、https 模块、Jest 29.7 + wx-mock

**Spec:** 用户确认方案（2026-12-12 对话）：云函数代理 + 同款弹层 + 降级链 + 「内容来自百度百科」角标；前置条件为用户部署云函数并开 `cloudEnabled`。

## Global Constraints

- 百度百科接口固定串（2026-12-12 实测存活）：`https://baike.baidu.com/api/openapi/BaikeLemmaCardApi?scope=103&format=json&appid=379020&bk_key={URL编码鸟种名}&bk_length=600`，请求头带常规 UA。
- 云函数响应契约：`{ found: boolean, title, abstract, imageUrl, scientificName, sourceUrl }`，只含整形后字段（不透传 Baike 原始大 JSON）；任何错误（超时/非 200/查无词条/JSON 解析失败）一律返回 `found: false`，绝不向客户端抛异常；https 超时 5s。
- `imageUrl` 为 bkimg 外链，无查询参数时追加 `?x-bce-process=image/resize,w_480`（已有查询参数则不追加）；空则置空串。
- `scientificName` 取 card 中 `m76_nameE` 的 value[0]，剥离全部 HTML 标签（`<i>/<sup>/<a>` 等）。
- `sourceUrl` 固定 `https://baike.baidu.com/item/{encodeURIComponent(name)}`。
- 客户端云调用门控：`isCloudEnabled()` 为真且 `wx.cloud` 可用才调云函数；否则或 `found:false` 时降级：`wx.setClipboardData` 复制 `sourceUrl` + toast「已复制百科链接，请在浏览器打开」。
- `pendingBirdSpecies` 契约不变（鸟种名、一次性消费、remove-before-match）；无记录 chip 跳转后同样写入。
- 云函数代码风格随现有 cloudfunctions（双引号、wx-server-sdk 依赖版本抄 `getBirdDataBySpot/package.json`）；新函数不受 cloud-functions-sync 守护测试约束（那只同步观鸟点数据副本）。
- 不用 WebP；弹层图片加载失败走现有 `onImageError`/占位图路径；产品代码不为测试变形；测试先 `capturePage` 再 require。
- wx-mock 补 `wx.cloud.callFunction`（test 侧）：`jest.fn((opts) => opts.success && opts.success({ result: ... }))` 同步回调约定，用例内自行设定返回值。

## Review Focus

- Baike 返回的 `abstract`/`title` 含 HTML 实体或富文本残留 → 期望：纯文本入库（strip 标签 + trim），弹层不出现标签串。
- 大图原始 URL（实测 2.7MB jpeg）未缩放直接进弹层 → 期望：resize 参数生效，弱网可加载；加载失败占位图不破版。
- 云开启但云函数未部署/环境错 → `callFunction` fail 回调 → 期望：走降级链（复制+toast），不弹空白弹层、不报错。
- 同一 species 重复点击 → 每次重新拉取（无本地缓存）→ 期望：可接受（云函数侧可选 5 分钟 Map 缓存，非必须，不作为验收项）。

---

### Task 1: 云函数 getBirdEncyclopedia（代理 + 整形 + 单测）

**Files:**
- Create: `cloudfunctions/getBirdEncyclopedia/index.js`
- Create: `cloudfunctions/getBirdEncyclopedia/package.json`（依赖抄 getBirdDataBySpot）
- Create: `cloudfunctions/getBirdEncyclopedia/config.json`（如现有函数有则同样式；没有则不建）
- Test: `tests/cloudfunctions/getBirdEncyclopedia.test.js`

**Interfaces:**
- Produces: `main({ name }) → { found, title, abstract, imageUrl, scientificName, sourceUrl }`；模块导出 `_normalizeBaikePayload(raw, name)` 纯函数供单测直测

- [ ] **Step 1: 写失败测试**：真实成功响应 fixture（Task 1 实现前先用当前线上接口抓一份存为 `tests/cloudfunctions/fixtures/baike-spoonbill.json`，含 image/card/abstract 字段）→ 断言整形输出全字段正确（含 HTML 剥离：`Platalea minor` 无 `<i>`/`<sup>`；imageUrl 带 resize 参数；sourceUrl 编码正确）；`{id:-1}` 查无词条 fixture → `found:false`；`_normalizeBaikePayload(null)` / 抛错输入 → `found:false` 不抛
- [ ] **Step 2: 跑失败**：`npx jest tests/cloudfunctions/getBirdEncyclopedia --no-coverage`（FAIL：模块不存在）
- [ ] **Step 3: 实现**：`main` 内 https GET（5s timeout，UA 头）→ JSON.parse → `_normalizeBaikePayload`；`_normalizeBaikePayload` 纯函数不碰网络；错误一律 `return { found: false }`；`main` 导出用 `cloud.init`（抄现有函数的 init 写法）
- [ ] **Step 4: 跑通过**：单测 PASS；`npm test` 全绿（25 套件）
- [ ] **Step 5: 提交**：`feat(cloudfunctions): 新增 getBirdEncyclopedia 云函数代理百度百科鸟种词条`

### Task 2: 客户端——无记录 chip 跳转 + 首页云拉取弹层 + 降级链

**Files:**
- Modify: `miniprogram/pages/birding-spots/birding-spots.js`（`tapSpeciesChip` 无记录分支）
- Modify: `miniprogram/pages/index/index.js`（`consumePendingBirdDetail` miss 分支）
- Modify: `tests/helpers/wx-mock.js`（补 `wx.cloud.callFunction`）
- Test: `tests/pages/birding-spots/birding-spots.test.js`、`tests/pages/index/index.test.js`

**Interfaces:**
- Consumes: Task 1 云函数响应契约；`isCloudEnabled()`（`utils/config`，index.js 已引入的同一开关）
- Produces: 合成鸟对象进现有弹层：`{ species: name, commonName: title, scientificName, description: abstract, imageUrl, fromBaike: true, sourceUrl }`（无 location/date/observer 字段，弹层现有 `wx:if` 已容错）

- [ ] **Step 1: 写失败测试**
  - birding-spots：点无记录 chip（白鹭）→ `pendingBirdSpecies === '白鹭'` 且 `redirectTo` 被调用（替换现有「复制链接」断言用例；`!chip` 异常路径保留旧 toast 用例）
  - index 新增 4 例：①miss + 云开 + callFunction 返回 found payload → 弹层 `showDetail===true`、`currentBird.fromBaike===true`、`currentBird.description` 为摘要、无 setClipboardData；②miss + 云开 + found:false → setClipboardData 复制 `baike.baidu.com/item/…` + toast、不弹层；③miss + 云关（mock config 关）→ 直接降级、不调 callFunction；④miss + 云开 + callFunction 走 **fail 回调**（云函数未部署/环境错）→ 降级链、不弹层不报错
- [ ] **Step 2: 跑失败**（两文件各自 focused run，确认新用例 RED、旧「复制」用例按预期转 RED）
- [ ] **Step 3: 实现**
  - birding-spots `tapSpeciesChip`：`chip && chip.name` 时一律 `this.goToMap(chip.name)`（有无记录同路）；仅 `!chip` 走旧 toast；删除该文件内剪贴板代码
  - index `consumePendingBirdDetail` miss 分支：`isCloudEnabled() && wx.cloud && wx.cloud.callFunction` → `callFunction({ name: 'getBirdEncyclopedia', data: { name: pendingSpecies }, success: res => { const r = res && res.result; if (r && r.found) { setData 合成鸟弹层 } else { fallbackClipboard(pendingSpecies) } }, fail: () => fallbackClipboard(pendingSpecies) })`；`fallbackClipboard(name)` = setClipboardData(sourceUrl) + toast（sourceUrl 构造在本文件内联）；miss 分支 remove-first 顺序不变
- [ ] **Step 4: 跑通过**：focused PASS；`npm test` 全绿（套件 +2：云函数单测 + index/birding-spots 各自已存在）
- [ ] **Step 5: 提交**：`feat(miniprogram): 无记录鸟种 chip 同款跳转，详情弹层由云函数动态获取百度百科内容`

### Task 3: 弹层百度百科角标与来源行

**Files:**
- Modify: `miniprogram/pages/index/index.wxml`（bird-detail-modal 内来源行）
- Modify: `miniprogram/pages/index/index.wxss`（来源行样式，随现有 info-item 风格）
- Test: `tests/pages/index/index.test.js`（WXML 断言随现有「旧详情模态框已移除」用例风格：读 wxml 源码断言字符串存在）

- [ ] **Step 1: 写失败测试**：wxml 源码含「内容来自百度百科」且包在 `currentBird.fromBaike` 的 `wx:if` 内；来源行 bindtap 指向 `copyBaikeSource`
- [ ] **Step 2: 跑失败**
- [ ] **Step 3: 实现**：弹层底部来源行 `wx:if="{{currentBird.fromBaike}}"`：「内容来自百度百科 · 点按复制原文链接」，`bindtap="copyBaikeSource"`（复制 `currentBird.sourceUrl` + toast）；样式沿用 info-item 弱化色
- [ ] **Step 4: 跑通过**：focused PASS；`npm test` 全绿
- [ ] **Step 5: 提交**：`feat(index): 百度百科来源弹层标注与原文链接复制`
