# 全小程序 UI 统一 polish（答辩前第一阶段）· 设计稿

日期：2026-12-17 · 状态：待批准

## 意图与背景

答辩（2026-12-19）在即，用户要求全局 UI 优化，条件有五：风格与主题一致、所有页面风格统一、更实用、更美观、可借鉴同行设计。经讨论定为**两阶段**：本设计稿是**第一阶段（答辩前统一 polish）**——保守、低风险、3 天窗口内完成；第二阶段（借鉴同行的视觉升级，含门面页首屏重排）在此之后单独立项。

现状盘点：绿色主题 token 系统已存在（`app.wxss`）且大部分页面在用，但执行不齐——9 种圆角值散布、4 种手写阴影与 token 混用、成就页体系外自搞琥珀渐变按钮、`#fff`/页面渐变在各页重复手写。

## 目标 / 非目标 / 反目标

**目标：**
1. 尺寸纪律：圆角、阴影、间距全量收敛到 token
2. 按钮三级体系成型并在所有页面执行
3. 每页走查修掉明显布局 jank（重复标题、贴边卡片、重复数据展示这类）
4. 全量测试绿 + 真机预览过目

**非目标：** 信息架构/交互流改动、导航栏配色（已统一）、门面页首屏重排（第二阶段）、品牌文案（不动「深圳观鸟记」）。

**反目标：** 为「美观」引入新颜色/新风格语言导致与绿色键帽体系打架；为赶工跳过测试守卫。

## 约束（沿用仓库纪律）

- 全量测试保持绿；结构守卫测试先行（RED→GREEN）
- 鸿蒙真机不渲染 WebP——本阶段只动样式不动图片链路，原则上不触碰 `image` 相关代码
- 主包体积红线——不新增任何图片/音频资源
- 新文案不写死「深圳观鸟记」品牌名（存量豁免）
- 出预览码（上传开发版）前必须征得用户同意

## 方案（已选定 B）

- **A. 纯纪律统一**——只收敛 token，视觉不变。弃：评委看不出差别，「实用/美观」落空。
- **B. 纪律统一 + 页面走查修 jank + 按钮层级规范** ✅——统一之上每页走查，风险低、窗口内可完成、效果可见。
- **C. B + 门面页首屏重排**——效果最强但与真机验证挤在同一窗口，风险不成比例；归入第二阶段。

## 统一规范（本阶段的核心产出）

### 1. 圆角三档（token 对齐实践，改 token 值不改实践主流值）

实践统计：20rpx×10（卡片主流）、50rpx×10（胶囊按钮）、16rpx×9（历史杂散）。据此：

| token | 定值 | 适用 |
|---|---|---|
| `--radius-small` | 8rpx | chips/标签/小元素（原 3/8/10/12rpx 全归此档） |
| `--radius-card` | **15→20rpx**（改 token 值） | 卡片/弹窗/图片框（原 15/16/30rpx 归此档） |
| `--radius-large` | 20rpx（与 card 同值，保留名目备用） | — |
| 胶囊 | **新增 `--radius-pill: 50rpx`** | 胶囊按钮/badge（原 50/999rpx 归此档） |

### 2. 阴影归一

- 卡片：一律 `var(--shadow-card)`（含成就页头像卡的浅阴影——上次审查的 deferred minor 在此一并了结）
- 按钮：一律键帽 token（`--shadow-button`/`-neutral`/`-green`/`-amber` 及对应 `-press`）
- 弹窗：`var(--shadow-modal)`；页面里 4 种手写阴影全部消灭

### 3. 按钮三级体系

| 层级 | 样式 | 用于 |
|---|---|---|
| 主操作 | `--gradient-primary` + `--shadow-button` | 页面主 CTA |
| 次操作 | `--bg-card-alt` 底 + `--text-secondary` 文字 + `--shadow-button-neutral` | 次要/取消类动作 |
| 强调（奖励感） | 新增 `--gradient-amber: linear-gradient(135deg, #ffc107, #ff9800)` + `--shadow-button-amber` | 「奖励感」动作：签到、成就海报、成就/奖励入口按钮（含 birding-school level-detail 的成就入口 CTA），仅限此类语义 |

成就页手写的琥珀渐变与按压阴影（`#c77f00` 系列）改为引用 token。

### 4. 颜色收敛

- 白底 `#fff` → `var(--bg-card)`（文字反白场景 `color: #fff` 保留，属语义白而非卡片底）
- 页面渐变底 `linear-gradient(180deg, #e8f5e9 0%, #f0f8f4 100%)`（成就页/头像店重复手写）→ 新增 token `--gradient-page`
- 其余硬编码彩色逐个归到最近 token；归不进的（如徽章墙金底 `#fff8e1→#fff3cd`）保留但加注释说明为局部装饰色

### 5. 间距节奏

页面左右留白 20rpx、卡片内边距 24rpx、卡片间距 20rpx，全页一把尺；走查时顺手对齐。

### 6. 圆角守卫的边界细则

- `border-radius: 50%`（圆形头像/进度环/圆点）是合法几何，**不属守卫范围**，白名单放行
- px 单位圆角（activity-panel 16px/12px、check-in 25px）按 ×2 折算 rpx 后就近归档（12px→24rpx→card 档、16px→32rpx→card 档、25px→50rpx→pill 档）
- 统计未覆盖的杂散值就近归档：24rpx/32rpx→card 档、40rpx→pill 档

## 页面走查协议（每页一个任务）

每页任务 = 按上述规范过一遍该页 wxml/wxss + 修走查中发现的布局 jank（判据：与导航栏重复的页面级标题、无留白的贴边元素、同一数据重复展示、明显的对齐/间距断裂）。成就页（commit d1eb535）已完成的清理是本规范的样板。

**页面清单：** index（首页/地图）、navigation、bird-encyclopedia、birding-spots、birding-school 三个子页（school-home / topic-detail / level-detail）、activity-center、check-in、knowledge-quiz、identification-game、sound-game、avatar-shop（成就页已完成）；组件目录 components/*（progress-map、quiz-*、level-card、activity-panel 等）随所属页走。birding-school 子页是 builder check 补入的——首版清单漏列，但其中恰有体系外的琥珀按钮与多处手写阴影，守卫测试若不含它们将首日 RED。

## 验收

- **全局守卫测试**（新）：扫描所有页面/组件 wxss——圆角值只允许 8/20/50rpx（或对应 var，`50%` 白名单）、禁止手写 box-shadow（`none` 与键帽 token 除外）；先行 RED 再逐页 GREEN
- 全量 `npm test` 绿
- 出预览码真机过目（征得同意后上传），重点：各页按钮观感一致、无贴边/断裂、键帽按压反馈正常

## 交给实施者的裁量

- 各页具体 jank 由走查发现，按走查协议判据处理；拿不准的记台账不硬改
- token 值调整（radius-card 15→20）波及既有 `var(--radius-card)` 引用处属预期，一并回归
