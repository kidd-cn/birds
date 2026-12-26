# 学堂题池核验记录

- 题池化项目（2026-12-26 起）：池 12/关、每次进入随机抽 3、近期去重、生境章锚定点轮换
- 核验方式：复用题（21 道）走挑选确认；新起草题逐题过目
- 出处标签同问答项目：spot-special / habitat / image-feature / prep-legacy（旧题复用）/ 通用常识（prep 通用观鸟知识，非深圳鸟种事实）

## 批 1（行前三章 + 湿地 + 红树林）：2026-12-26 用户确认通过

- 复用清单 21 道确认（prep-1 弃 eq-1-q3 倍率填空——与池内倍率选择题同事实）
- 新起草 24 道（prep 6 + 湿地 9×2 + 红树林 9×2 中已计入）+ 点位变体 12 道全部通过
- 判定：批 1 全部 27 道新起草 + 21 道复用 + 12 变体 = 60 题通过

## 批 2（水库 + 山地）：核验中

## 批 2（水库 + 山地）：2026-12-26 用户确认通过

- 新起草 36 道全部通过（水库 L1/L2 各 9、山地 L1/L2 各 9）
- 点位变体 10 道通过（水库 5 点 × 2、山地 1 点 × 2）
- 批 2 扩展种（苍鹭/大白鹭/小白鹭/池鹭/蓝翡翠/凤头䴙䴘/白胸苦恶鸟/黑鸢）均经
  shenzhenBirds.habitats 水库湖泊/山地林地字段溯源，符合轮换增补的 roster 放宽规则

## 批 3（城市公园）：2026-12-26 用户确认通过

- 新起草 18 道全部通过（城市公园 L1/L2 各 9）
- 点位变体 8 道通过（洪湖/东湖/平峦山/尖岗山 × 2）
- 城市公园扩展种（白头鹎/珠颈斑鸠/乌鸫/树麻雀/山斑鸠）经 shenzhenBirds.habitats
  城市公园绿地 字段溯源；白头鹎特征出自 birdData 种子描述
- 批 3 顺带修正已确认：白胸苦恶鸟两题拆分（居留型 + 食性）；4 道水库池题与变体重合
  题干改写；全库题干唯一测试扩展至点位变体区

## 终审修复（2026-12-26，opus 终审 With fixes 后）

> 说明：以下为终审发现问题后的修复性内容改写，替换了批 1–3 中用户已确认的若干题目；改写后事实均改取 quiz-bank / birdData / shenzhenBirds / birdingSpots 可溯源表述。

- **Critical 1 锚定点轮换双触发**：topic-detail 改为进章 onLoad 单次 `resolveAnchor`，`onShow`/`loadTopic` 只读 `currentAnchor`；页面测试覆盖 onLoad+onShow、返回再 onShow、4 次进章走遍点池。
- **Important 2 点位分层归位**：多点章通用池不引用具体观鸟点——重写 20 道池内点位/综合题（湿地 4、红树林 5、水库 5、公园 5）为鸟种/生境事实；`hab-mangrove-1-q1` 去点名；`hab-mangrove-spot-fn-2` 由内伶仃事实改写为福田红树林贴士题；新增「多点章池不引用具体点」守卫测试。
- **Important 3 变体参与近期去重**：`sampleLevelQuestions` 近题记录 `{ pool, variant }` 分开排除，连续两次抽样（含变体）互不重复。
- **Important 4 填空口径统一**：`quiz-fill.onConfirm` 与 `calculateScore` 全同（`[correctAnswer, ...alternatives]` trim 精确匹配），新增组件/计分 parity 测试。
- **Important 5 测试缺口**：补关卡页端到端抽样计分（3 题、correctCount、question 积分键）、非默认锚点（锚/变体/goToSpot）、schema 守卫（bird ∈ SIBIAO_BIRDS + 生境/特色种匹配）、prep 非空抽样测试。
- **Important 6 不可溯源事实重写**：hab-reservoir-1-q9/q10、hab-reservoir-2-q5/q6/q8、hab-forest-1-q6/q7、hab-forest-2-q2/q6/q7/q8/q11、hab-mangrove-1-q8、hab-mangrove-2-q4/q7/q8/q10/q11（原 3-5枚/23天、浮巢、腐尸、西伯利亚/冻原、寄生植物、鸣唱等）全部改为库内可溯源事实；hab-mangrove-1-q2 explanation 删除「国家一级保护动物」（birdData 无白肩雕条目）；hab-mangrove-2-q3 黄胸鹀集群改为居留型（旅鸟，shenzhenBirds）；hab-forest-2-q12 黑鸢生境改为结构化 habitats 表述。
- **Important 7 选项均衡**：生境选择题与点位变体在模块加载时按题 id 哈希重排选项并重贴 A/B/C/D（正解位置分布约 35/37/29/30），加分布守卫测试。
- **Important 8 UI 文案**：章节描述去「锚定某点」、关卡名去点名（锚点轮换下中性）；level-card 改「每次 3 题」。
- 注：`hab-wetland-2-q3` 因点位事实归位重写为黑脸琵鹭繁殖地填空（原「深圳湾最佳季节」宽松 alternatives 收紧记录被此重写取代）。
