/**
 * 观鸟学堂数据层 v2——「深圳观鸟研学」。
 *
 * 结构：6 章 13 关。第 1 章行前准备（旧 12 关通用通识精选，prep-legacy），
 * 第 2–6 章五大生境研学（每章锚定 1 个观鸟点，教 2–4 个明星鸟，配图取自问答题库真图）。
 *
 * 导出名保持旧名（TOPICS/getTopicById/getLevelsByTopicId…）以最小化页面改动，
 * 语义已从 topic 迁移为 chapter。进度存储版本化：读到无 version 的 v1 结构即按
 * 映射迁移（eq→prep-1、sf→prep-2、bh∪ad→prep-3），旧分数/徽章移入 archived
 * 命名空间不删；迁移是纯记录搬移，不发放任何积分（历史等价积分已在旧键发放）。
 *
 * 设计文档：docs/superpowers/specs/2026-12-26-birding-school-restructure-design.md
 */
const STORAGE_KEY = 'birding-school-progress';

const pointsSystem = require('./points-system');
const { QUIZ_QUESTIONS } = require('./quiz-bank');

// ============================================================================
// bird → 真图映射（单一来源：问答题库派生，不复制图片数据）
// ============================================================================

const BIRD_IMAGE_MAP = QUIZ_QUESTIONS.reduce((map, q) => {
  if (!map[q.bird] && q.imageUrl) map[q.bird] = q.imageUrl;
  return map;
}, {});

// ============================================================================
// CHAPTERS - 6 章（语义 = 旧 TOPICS）
// ============================================================================

const CHAPTERS = [
  {
    id: 'prep',
    name: '行前准备',
    icon: '🎒',
    description: '装备、安全与文明观鸟——出发前的必修课',
    order: 1,
    levels: ['prep-1', 'prep-2', 'prep-3'],
    badge: { name: '行前准备达人', icon: '🎒' }
  },
  {
    id: 'hab-wetland',
    name: '湿地海岸',
    icon: '🌊',
    description: '锚定深圳湾公园——冬候鸟的餐桌，辨认滩涂水鸟',
    order: 2,
    anchorSpot: '深圳湾公园',
    habitat: '湿地海岸',
    spotPool: ['深圳湾公园', '华侨城国家湿地公园', '福田红树林生态公园', '内伶仃福田国家级自然保护区'],
    levels: ['hab-wetland-1', 'hab-wetland-2'],
    badge: { name: '湿地海岸使者', icon: '🌊' }
  },
  {
    id: 'hab-mangrove',
    name: '红树林',
    icon: '🍃',
    description: '锚定福田红树林生态公园——保护区的明星与过客',
    order: 3,
    anchorSpot: '福田红树林生态公园',
    habitat: '红树林',
    spotPool: ['福田红树林生态公园', '内伶仃福田国家级自然保护区'],
    levels: ['hab-mangrove-1', 'hab-mangrove-2'],
    badge: { name: '红树林卫士', icon: '🍃' }
  },
  {
    id: 'hab-reservoir',
    name: '水库湖泊',
    icon: '💧',
    description: '锚定西丽湖——开阔水面上的游泳好手',
    order: 4,
    anchorSpot: '西丽湖',
    habitat: '水库湖泊',
    spotPool: ['西丽湖', '东湖公园', '铁岗水库', '九围湿地公园', '石岩湿地公园'],
    levels: ['hab-reservoir-1', 'hab-reservoir-2'],
    badge: { name: '水库湖泊观察员', icon: '💧' }
  },
  {
    id: 'hab-forest',
    name: '山地林区',
    icon: '⛰️',
    description: '锚定仙湖植物园——林间枝头的小精灵',
    order: 5,
    anchorSpot: '仙湖植物园',
    habitat: '山地林区',
    spotPool: ['仙湖植物园'],
    levels: ['hab-forest-1', 'hab-forest-2'],
    badge: { name: '山林观鸟人', icon: '⛰️' }
  },
  {
    id: 'hab-park',
    name: '城市公园绿地',
    icon: '🏞️',
    description: '锚定洪湖公园——家门口就能看到的鸟',
    order: 6,
    anchorSpot: '洪湖公园',
    habitat: '城市公园绿地',
    spotPool: ['洪湖公园', '东湖公园', '平峦山公园', '尖岗山公园'],
    levels: ['hab-park-1', 'hab-park-2'],
    badge: { name: '公园观鸟人', icon: '🏞️' }
  }
];

// ============================================================================
// LEVELS - 13 关（题目由内容任务回填：行前 = 旧题精选，生境 = 五生境研学题）
// ============================================================================

const LEVELS = [
  {
    id: 'prep-1', topicId: 'prep', name: '观鸟装备', order: 1,
    questions: [
      {
        id: 'eq-1-q1', type: 'choice', text: '观鸟时，双筒望远镜放大倍率多少合适？', image: null,
        options: [
          { id: 'A', text: '5-8倍', isCorrect: true },
          { id: 'B', text: '20-30倍', isCorrect: false },
          { id: 'C', text: '50倍以上', isCorrect: false }
        ],
        explanation: '5-8倍最适合观鸟手持使用，视野大且稳定',
        source: 'prep-legacy'
      },
      {
        id: 'eq-1-q2', type: 'sort', text: '将望远镜使用步骤按正确顺序排列',
        options: ['调整眼罩', '调节焦距', '对准目标', '取下镜头盖'],
        correctOrder: ['取下镜头盖', '调整眼罩', '对准目标', '调节焦距'],
        source: 'prep-legacy'
      },
      {
        id: 'eq-3-q2', type: 'choice', text: '观鸟时，以下哪种装备不是必需的？', image: null,
        options: [
          { id: 'A', text: '望远镜', isCorrect: false },
          { id: 'B', text: '相机', isCorrect: true },
          { id: 'C', text: '鸟类图鉴或App', isCorrect: false }
        ],
        explanation: '望远镜是观鸟的核心装备，而相机是可选的记录工具',
        source: 'prep-legacy'
      }
    ]
  },
  {
    id: 'prep-2', topicId: 'prep', name: '户外与湿地安全', order: 2,
    questions: [
      {
        id: 'sf-1-q1', type: 'choice', text: '观鸟时，以下哪种做法不利于安全？', image: null,
        options: [
          { id: 'A', text: '结伴而行', isCorrect: false },
          { id: 'B', text: '单独进入偏远湿地', isCorrect: true },
          { id: 'C', text: '告知家人行程', isCorrect: false }
        ],
        explanation: '单独进入偏远地区存在安全风险，应结伴而行并告知行程',
        source: 'prep-legacy'
      },
      {
        id: 'sf-2-q1', type: 'choice', text: '在湿地区域观鸟，以下哪种行为最危险？', image: null,
        options: [
          { id: 'A', text: '沿着栈道行走', isCorrect: false },
          { id: 'B', text: '远离水域警戒线', isCorrect: false },
          { id: 'C', text: '为了近距离观鸟越过警戒线', isCorrect: true }
        ],
        explanation: '湿地地形复杂，越过警戒线可能陷入危险，应遵守规定',
        source: 'prep-legacy'
      },
      {
        id: 'sf-2-q2', type: 'sort', text: '湿地观鸟安全装备准备排序',
        options: ['穿着防滑鞋', '携带防水袋', '准备防晒用品', '告知行程'],
        correctOrder: ['告知行程', '穿着防滑鞋', '携带防水袋', '准备防晒用品'],
        source: 'prep-legacy'
      }
    ]
  },
  {
    id: 'prep-3', topicId: 'prep', name: '文明观鸟与记录', order: 3,
    questions: [
      {
        id: 'bh-1-q1', type: 'choice', text: '观鸟时，以下哪种行为是正确的？', image: null,
        options: [
          { id: 'A', text: '大声喧哗吸引鸟类注意', isCorrect: false },
          { id: 'B', text: '保持安静，不干扰鸟类正常活动', isCorrect: true },
          { id: 'C', text: '投喂食物吸引鸟类靠近', isCorrect: false }
        ],
        explanation: '文明观鸟应保持安静，不干扰鸟类的自然行为和正常活动',
        source: 'prep-legacy'
      },
      {
        id: 'bh-1-q2', type: 'sort', text: '观鸟行为准则排序（从重要到次要）',
        options: ['不投喂食物', '不追逐鸟类', '保持安静', '不破坏栖息地'],
        correctOrder: ['不破坏栖息地', '不追逐鸟类', '不投喂食物', '保持安静'],
        source: 'prep-legacy'
      },
      {
        id: 'ad-1-q2', type: 'choice', text: '记录鸟类观察时，最重要的是记录什么？', image: null,
        options: [
          { id: 'A', text: '鸟类的颜色', isCorrect: false },
          { id: 'B', text: '观察时间、地点和数量', isCorrect: true },
          { id: 'C', text: '鸟类的体重', isCorrect: false }
        ],
        explanation: '时间、地点和数量是科学观鸟记录的核心数据',
        source: 'prep-legacy'
      }
    ]
  },
  {
    id: 'hab-wetland-1', topicId: 'hab-wetland', name: '深圳湾·冬候鸟的餐桌', order: 1, anchorSpot: '深圳湾公园',
    questions: [
      {
        id: 'hab-wetland-1-q1', type: 'choice', bird: '黑脸琵鹭', source: 'image-feature',
        text: '图中水鸟的喙长直扁平、先端膨大呈琵琶状，眼部周围连成一片黑色裸区——它是谁？',
        image: BIRD_IMAGE_MAP['黑脸琵鹭'],
        options: [
          { id: 'A', text: '黑脸琵鹭', isCorrect: true },
          { id: 'B', text: '大白鹭', isCorrect: false },
          { id: 'C', text: '苍鹭', isCorrect: false },
          { id: 'D', text: '反嘴鹬', isCorrect: false }
        ],
        explanation: '黑脸琵鹭是全球濒危物种、深圳湾的明星冬候鸟。它喙呈琵琶状、面部黑色裸区连成一体，也因此得名"黑脸"。'
      },
      {
        id: 'hab-wetland-1-q2', type: 'choice', bird: '反嘴鹬', source: 'spot-special',
        text: '反嘴鹬在浅水中怎样觅食？', image: null,
        options: [
          { id: 'A', text: '用上翘的长嘴在浅水中左右扫动滤食', isCorrect: true },
          { id: 'B', text: '潜入水下追逐鱼群', isCorrect: false },
          { id: 'C', text: '从高空直扎入水中', isCorrect: false },
          { id: 'D', text: '头朝下倒立在水中滤食', isCorrect: false }
        ],
        explanation: '反嘴鹬的嘴细长而上翘，觅食时像小扫把一样在浅水中左右扫动，滤食小型甲壳类和水生昆虫。'
      },
      {
        id: 'hab-wetland-1-q3', type: 'choice', bird: '红嘴鸥', source: 'spot-special',
        text: '深圳湾上成群盘旋、体形像鸽子的小水鸟，观鸟人俗称它"水鸽子"——它是谁？', image: null,
        options: [
          { id: 'A', text: '红嘴鸥', isCorrect: true },
          { id: 'B', text: '针尾鸭', isCorrect: false },
          { id: 'C', text: '黑脸琵鹭', isCorrect: false },
          { id: 'D', text: '苍鹭', isCorrect: false }
        ],
        explanation: '红嘴鸥体形和毛色都与鸽子相似，嘴和脚皆呈红色，是深圳湾冬季最热闹的客人。'
      }
    ]
  },
  {
    id: 'hab-wetland-2', topicId: 'hab-wetland', name: '深圳湾·辨认水鸟', order: 2, anchorSpot: '深圳湾公园',
    questions: [
      {
        id: 'hab-wetland-2-q1', type: 'choice', bird: '针尾鸭', source: 'image-feature',
        text: '图中鸭科水鸟的尾羽长而尖、形似针状，它的名字由此而来——它是谁？',
        image: BIRD_IMAGE_MAP['针尾鸭'],
        options: [
          { id: 'A', text: '针尾鸭', isCorrect: true },
          { id: 'B', text: '绿翅鸭', isCorrect: false },
          { id: 'C', text: '琵嘴鸭', isCorrect: false },
          { id: 'D', text: '赤颈鸭', isCorrect: false }
        ],
        explanation: '针尾鸭因尾羽长而尖、形似针状而得名，冬季在深圳湾等水域越冬。'
      },
      {
        id: 'hab-wetland-2-q2', type: 'choice', bird: '针尾鸭', source: 'spot-special',
        text: '针尾鸭主要以什么为食？', image: null,
        options: [
          { id: 'A', text: '水生植物', isCorrect: true },
          { id: 'B', text: '小型鱼类', isCorrect: false },
          { id: 'C', text: '花蜜和昆虫', isCorrect: false },
          { id: 'D', text: '小型鼠类和鸟蛋', isCorrect: false }
        ],
        explanation: '针尾鸭主要以水生植物为食，繁殖期也会取食其他水生动物。'
      },
      {
        id: 'hab-wetland-2-q3', type: 'fill', bird: '黑脸琵鹭', source: 'spot-special',
        text: '填空：深圳湾观鸟最佳季节是每年___月至次年3月，低潮位时水鸟集中在滩涂觅食',
        correctAnswer: '11',
        alternatives: ['11', '12', '1'],
        explanation: '深圳湾每年11月至次年3月最佳，低潮位（潮汐1.2米以下）时滩涂视野开阔、水鸟集中。',
        image: null
      }
    ]
  },
  {
    id: 'hab-mangrove-1', topicId: 'hab-mangrove', name: '福田红树林·保护区的明星', order: 1, anchorSpot: '福田红树林生态公园',
    questions: [
      {
        id: 'hab-mangrove-1-q1', type: 'choice', bird: '黄胸鹀', source: 'spot-special',
        text: '在福田红树林生态公园能观察到的黄胸鹀（俗称禾花雀），是国家几级保护动物？', image: null,
        options: [
          { id: 'A', text: '一级', isCorrect: true },
          { id: 'B', text: '二级', isCorrect: false },
          { id: 'C', text: '三级', isCorrect: false },
          { id: 'D', text: '无官方保护级别', isCorrect: false }
        ],
        explanation: '黄胸鹀是国家一级保护动物、极危物种，因过度捕捉数量锐减，迁徙季节经停深圳。'
      },
      {
        id: 'hab-mangrove-1-q2', type: 'choice', bird: '白肩雕', source: 'image-feature',
        text: '图中大型猛禽肩部带白色羽斑，在森林高大树木上营巢——它是谁？',
        image: BIRD_IMAGE_MAP['白肩雕'],
        options: [
          { id: 'A', text: '白肩雕', isCorrect: true },
          { id: 'B', text: '黑鸢', isCorrect: false },
          { id: 'C', text: '蛇雕', isCorrect: false },
          { id: 'D', text: '赤腹鹰', isCorrect: false }
        ],
        explanation: '白肩雕因肩部白色羽斑得名，是国家一级保护动物，冬季在深圳偶有记录。'
      },
      {
        id: 'hab-mangrove-1-q3', type: 'choice', bird: '黑翅长脚鹬', source: 'spot-special',
        text: '黑翅长脚鹬两脚特长、喙黑色细长笔直，它的别名是？', image: null,
        options: [
          { id: 'A', text: '红腿娘子', isCorrect: true },
          { id: 'B', text: '水鸽子', isCorrect: false },
          { id: 'C', text: '老等', isCorrect: false },
          { id: 'D', text: '雪客', isCorrect: false }
        ],
        explanation: '黑翅长脚鹬别名"红腿娘子"、"高跷鸻"——红色的长腿像踩高跷一样在浅水中行走。'
      }
    ]
  },
  {
    id: 'hab-mangrove-2', topicId: 'hab-mangrove', name: '福田红树林·过客与留居', order: 2, anchorSpot: '福田红树林生态公园',
    questions: [
      {
        id: 'hab-mangrove-2-q1', type: 'choice', bird: '弯嘴滨鹬', source: 'image-feature',
        text: '图中鹬类的喙细长、明显向下弯曲，它是谁？',
        image: BIRD_IMAGE_MAP['弯嘴滨鹬'],
        options: [
          { id: 'A', text: '弯嘴滨鹬', isCorrect: true },
          { id: 'B', text: '反嘴鹬', isCorrect: false },
          { id: 'C', text: '黑翅长脚鹬', isCorrect: false },
          { id: 'D', text: '青脚鹬', isCorrect: false }
        ],
        explanation: '弯嘴滨鹬是小型涉禽，喙细长且明显向下弯曲，在深圳多为迁徙过境的旅鸟。'
      },
      {
        id: 'hab-mangrove-2-q2', type: 'choice', bird: '白肩雕', source: 'spot-special',
        text: '白肩雕通常在哪里营巢？', image: null,
        options: [
          { id: 'A', text: '森林中高大树木上', isCorrect: true },
          { id: 'B', text: '芦苇丛深处', isCorrect: false },
          { id: 'C', text: '悬崖岩壁缝隙', isCorrect: false },
          { id: 'D', text: '房屋屋檐下', isCorrect: false }
        ],
        explanation: '白肩雕繁殖期营巢于森林中高大树木上，窝卵数2-3枚，雌雄亲鸟轮流孵化。'
      },
      {
        id: 'hab-mangrove-2-q3', type: 'choice', bird: '黄胸鹀', source: 'spot-special',
        text: '黄胸鹀非繁殖期（迁徙和冬季）的集群有什么特点？', image: null,
        options: [
          { id: 'A', text: '集成数百至数千只大群', isCorrect: true },
          { id: 'B', text: '严格单独活动', isCorrect: false },
          { id: 'C', text: '只以雌雄成对活动', isCorrect: false },
          { id: 'D', text: '固定三只一组', isCorrect: false }
        ],
        explanation: '黄胸鹀非繁殖期集成数百至数千只大群，最多可达7000只，迁徙季覆盖华南。'
      }
    ]
  },
  {
    id: 'hab-reservoir-1', topicId: 'hab-reservoir', name: '西丽湖·水面游泳好手', order: 1, anchorSpot: '西丽湖',
    questions: [
      {
        id: 'hab-reservoir-1-q1', type: 'choice', bird: '小䴙䴘', source: 'image-feature',
        text: '图中水鸟体形圆胖、尾短不显，善于潜水，俗称"水葫芦"——它是谁？',
        image: BIRD_IMAGE_MAP['小䴙䴘'],
        options: [
          { id: 'A', text: '小䴙䴘', isCorrect: true },
          { id: 'B', text: '凤头䴙䴘', isCorrect: false },
          { id: 'C', text: '白胸苦恶鸟', isCorrect: false },
          { id: 'D', text: '普通翠鸟', isCorrect: false }
        ],
        explanation: '小䴙䴘是水库湖泊常见的小型游禽，受惊时会瞬间潜水消失，俗称"水葫芦"。'
      },
      {
        id: 'hab-reservoir-1-q2', type: 'choice', bird: '夜鹭', source: 'spot-special',
        text: '夜鹭的得名源于什么？', image: null,
        options: [
          { id: 'A', text: '多在晨昏和夜间活动', isCorrect: true },
          { id: 'B', text: '羽毛颜色像夜空', isCorrect: false },
          { id: 'C', text: '来自一首古诗词', isCorrect: false },
          { id: 'D', text: '鸣声像夜莺', isCorrect: false }
        ],
        explanation: '夜鹭白天隐蔽休息，晨昏和夜间才出来觅食，"夜"字正是它作息的写照。'
      },
      {
        id: 'hab-reservoir-1-q3', type: 'choice', bird: '白胸翡翠', source: 'spot-special',
        text: '白胸翡翠还有什么别名？', image: null,
        options: [
          { id: 'A', text: '白喉翠鸟', isCorrect: true },
          { id: 'B', text: '水葫芦', isCorrect: false },
          { id: 'C', text: '红腿娘子', isCorrect: false },
          { id: 'D', text: '长尾山鹊', isCorrect: false }
        ],
        explanation: '白胸翡翠别名"白喉翠鸟"，胸部纯白，是深圳水域色彩最艳的翡翠之一。'
      }
    ]
  },
  {
    id: 'hab-reservoir-2', topicId: 'hab-reservoir', name: '西丽湖·岸边守望者', order: 2, anchorSpot: '西丽湖',
    questions: [
      {
        id: 'hab-reservoir-2-q1', type: 'choice', bird: '夜鹭', source: 'spot-special',
        text: '夜鹭一窝通常产几枚卵？', image: null,
        options: [
          { id: 'A', text: '3-8枚', isCorrect: true },
          { id: 'B', text: '1枚', isCorrect: false },
          { id: 'C', text: '9-10枚', isCorrect: false },
          { id: 'D', text: '12枚以上', isCorrect: false }
        ],
        explanation: '夜鹭窝卵数3-8枚，常在近水的树上集群营巢，形成"鹭巢林"。'
      },
      {
        id: 'hab-reservoir-2-q2', type: 'choice', bird: '夜鹭', source: 'spot-special',
        text: '在西丽湖观鸟，正确的做法是？', image: null,
        options: [
          { id: 'A', text: '仅在开放碧道观鸟，不进入水源保护区', isCorrect: true },
          { id: 'B', text: '进入水源保护区近距离观察', isCorrect: false },
          { id: 'C', text: '划船到湖心看鸟巢', isCorrect: false },
          { id: 'D', text: '夜间带强光灯探湖', isCorrect: false }
        ],
        explanation: '西丽湖是水源保护区：观鸟请在开放碧道进行，不进入保护区和管理设施。'
      },
      {
        id: 'hab-reservoir-2-q3', type: 'fill', bird: '白胸翡翠', source: 'spot-special',
        text: '填空：白胸翡翠的别名是"白喉___"',
        correctAnswer: '翠鸟',
        alternatives: ['翠鸟'],
        explanation: '白胸翡翠别名"白喉翠鸟"，颏喉和胸部的纯白色是它的标志。',
        image: null
      }
    ]
  },
  {
    id: 'hab-forest-1', topicId: 'hab-forest', name: '仙湖·林间枝头（上）', order: 1, anchorSpot: '仙湖植物园',
    questions: [
      {
        id: 'hab-forest-1-q1', type: 'choice', bird: '叉尾太阳鸟', source: 'image-feature',
        text: '图中雄鸟喉胸绛红、中央尾羽针状延长如燕尾，它是谁？',
        image: BIRD_IMAGE_MAP['叉尾太阳鸟'],
        options: [
          { id: 'A', text: '叉尾太阳鸟', isCorrect: true },
          { id: 'B', text: '暗绿绣眼鸟', isCorrect: false },
          { id: 'C', text: '赤红山椒鸟', isCorrect: false },
          { id: 'D', text: '红耳鹎', isCorrect: false }
        ],
        explanation: '叉尾太阳鸟是深圳最小的鸟之一，雄鸟喉胸绛红，中央尾羽延长似燕尾，故别名"燕尾太阳鸟"。'
      },
      {
        id: 'hab-forest-1-q2', type: 'choice', bird: '叉尾太阳鸟', source: 'spot-special',
        text: '叉尾太阳鸟主要以什么为食？', image: null,
        options: [
          { id: 'A', text: '花蜜和其他植物分泌物', isCorrect: true },
          { id: 'B', text: '小型鱼类', isCorrect: false },
          { id: 'C', text: '谷物种子', isCorrect: false },
          { id: 'D', text: '鼠类和鸟蛋', isCorrect: false }
        ],
        explanation: '叉尾太阳鸟主食花蜜，常悬停在花前取食，被称为"东方蜂鸟"，兼食昆虫。'
      },
      {
        id: 'hab-forest-1-q3', type: 'choice', bird: '赤红山椒鸟', source: 'spot-special',
        text: '哪种林鸟雄鸟腰羽赤红、常成小群在树冠活动，俗名"红十字鸟"？', image: null,
        options: [
          { id: 'A', text: '赤红山椒鸟', isCorrect: true },
          { id: 'B', text: '红耳鹎', isCorrect: false },
          { id: 'C', text: '朱背啄花鸟', isCorrect: false },
          { id: 'D', text: '红嘴蓝鹊', isCorrect: false }
        ],
        explanation: '赤红山椒鸟雄鸟腰和尾上覆羽赤红色，成群飞行时像树冠间撒落的红色"山椒"。'
      }
    ]
  },
  {
    id: 'hab-forest-2', topicId: 'hab-forest', name: '仙湖·林间枝头（下）', order: 2, anchorSpot: '仙湖植物园',
    questions: [
      {
        id: 'hab-forest-2-q1', type: 'choice', bird: '红嘴蓝鹊', source: 'spot-special',
        text: '红嘴蓝鹊还有什么别名？', image: null,
        options: [
          { id: 'A', text: '长尾山鹊', isCorrect: true },
          { id: 'B', text: '水骆驼', isCorrect: false },
          { id: 'C', text: '老等', isCorrect: false },
          { id: 'D', text: '黑面鹭', isCorrect: false }
        ],
        explanation: '红嘴蓝鹊别名"长尾山鹊"，尾羽极长，飞行姿态飘逸，鸦科中难得的艳色。'
      },
      {
        id: 'hab-forest-2-q2', type: 'choice', bird: '朱背啄花鸟', source: 'image-feature',
        text: '图中雄鸟体型小巧，顶冠、背及腰呈猩红色——它是谁？',
        image: BIRD_IMAGE_MAP['朱背啄花鸟'],
        options: [
          { id: 'A', text: '朱背啄花鸟', isCorrect: true },
          { id: 'B', text: '赤红山椒鸟', isCorrect: false },
          { id: 'C', text: '叉尾太阳鸟', isCorrect: false },
          { id: 'D', text: '红耳鹎', isCorrect: false }
        ],
        explanation: '朱背啄花鸟体长仅9厘米左右，雄鸟背腰猩红色，常光顾寄生植物丰富的林园。'
      },
      {
        id: 'hab-forest-2-q3', type: 'choice', bird: '叉尾太阳鸟', source: 'spot-special',
        text: '仙湖植物园的观鸟贴士建议什么时间观察林鸟？', image: null,
        options: [
          { id: 'A', text: '清晨，鸟鸣最活跃', isCorrect: true },
          { id: 'B', text: '正午烈日下', isCorrect: false },
          { id: 'C', text: '深夜', isCorrect: false },
          { id: 'D', text: '下雨天', isCorrect: false }
        ],
        explanation: '仙湖贴士：观察林鸟建议清晨前往，鸟鸣最活跃；山林蚊虫多，记得带驱蚊用品。'
      }
    ]
  },
  {
    id: 'hab-park-1', topicId: 'hab-park', name: '洪湖·荷塘边的邻居（上）', order: 1, anchorSpot: '洪湖公园',
    questions: [
      {
        id: 'hab-park-1-q1', type: 'choice', bird: '普通翠鸟', source: 'image-feature',
        text: '图中鸟背体蓝绿色，常停在水边枝头伺机捕鱼，它是谁？',
        image: BIRD_IMAGE_MAP['普通翠鸟'],
        options: [
          { id: 'A', text: '普通翠鸟', isCorrect: true },
          { id: 'B', text: '白胸翡翠', isCorrect: false },
          { id: 'C', text: '蓝翡翠', isCorrect: false },
          { id: 'D', text: '暗绿绣眼鸟', isCorrect: false }
        ],
        explanation: '普通翠鸟是洪湖荷塘的常客，捕鱼时如箭入水，身影一闪就是一道蓝光。'
      },
      {
        id: 'hab-park-1-q2', type: 'choice', bird: '普通翠鸟', source: 'spot-special',
        text: '普通翠鸟主要以什么为食？', image: null,
        options: [
          { id: 'A', text: '小鱼', isCorrect: true },
          { id: 'B', text: '水草种子', isCorrect: false },
          { id: 'C', text: '花蜜', isCorrect: false },
          { id: 'D', text: '鼠类和鸟蛋', isCorrect: false }
        ],
        explanation: '普通翠鸟是捕鱼高手，主要以小鱼为食，常守定水边枝头，伺机箭式入水。'
      },
      {
        id: 'hab-park-1-q3', type: 'choice', bird: '暗绿绣眼鸟', source: 'habitat',
        text: '城市公园绿地里常见的小巧群鸟，眼周有白色眼圈像绣了一圈——它的别名是？', image: null,
        options: [
          { id: 'A', text: '绣眼', isCorrect: true },
          { id: 'B', text: '水葫芦', isCorrect: false },
          { id: 'C', text: '高髻冠', isCorrect: false },
          { id: 'D', text: '燕尾太阳鸟', isCorrect: false }
        ],
        explanation: '暗绿绣眼鸟别名"绣眼"，白色的眼圈像刺绣一圈，城市公园绿地里成小群活动。'
      }
    ]
  },
  {
    id: 'hab-park-2', topicId: 'hab-park', name: '洪湖·荷塘边的邻居（下）', order: 2, anchorSpot: '洪湖公园',
    questions: [
      {
        id: 'hab-park-2-q1', type: 'choice', bird: '红耳鹎', source: 'image-feature',
        text: '图中鸟头顶有高耸的黑色冠羽、耳后具红色斑块，它是谁？',
        image: BIRD_IMAGE_MAP['红耳鹎'],
        options: [
          { id: 'A', text: '红耳鹎', isCorrect: true },
          { id: 'B', text: '白头鹎', isCorrect: false },
          { id: 'C', text: '暗绿绣眼鸟', isCorrect: false },
          { id: 'D', text: '珠颈斑鸠', isCorrect: false }
        ],
        explanation: '红耳鹎别名"高髻冠"——黑色冠羽像发髻，耳后红斑是其"红耳"名称的由来。'
      },
      {
        id: 'hab-park-2-q2', type: 'choice', bird: '红耳鹎', source: 'habitat',
        text: '红耳鹎在深圳属于哪种居留型？', image: null,
        options: [
          { id: 'A', text: '留鸟', isCorrect: true },
          { id: 'B', text: '冬候鸟', isCorrect: false },
          { id: 'C', text: '夏候鸟', isCorrect: false },
          { id: 'D', text: '旅鸟', isCorrect: false }
        ],
        explanation: '红耳鹎是华南城市绿地的常见留鸟，一年四季都能在公园里见到。'
      },
      {
        id: 'hab-park-2-q3', type: 'choice', bird: '普通翠鸟', source: 'spot-special',
        text: '在洪湖公园观鸟，贴士推荐怎么做？', image: null,
        options: [
          { id: 'A', text: '沿湖步道定点静观，水鸟多在荷叶边缘出没', isCorrect: true },
          { id: 'B', text: '投喂食物引鸟靠近', isCorrect: false },
          { id: 'C', text: '下水接近水鸟拍摄', isCorrect: false },
          { id: 'D', text: '夜间用手电照鸟', isCorrect: false }
        ],
        explanation: '洪湖贴士：沿湖步道定点静观，夏荷冬鸟各有看点；不投喂，保持湖面清洁。'
      }
    ]
  }
];

// 线性解锁链（LEVELS 定义顺序即链序）
const LINEAR_CHAIN = LEVELS.map(l => l.id);

// 兼容旧导出名（语义 = CHAPTERS / 章内关卡）
const TOPICS = CHAPTERS;

// ============================================================================
// 锚定点轮换 + 观鸟点事实题变体区
// ============================================================================

// 观鸟点事实题变体：{ [chapterId]: { [spotName]: Question[] } }
// 内容由题池批任务回填；抽样时仅当前锚定点的变体可入场
const SPOT_QUESTIONS = {};

/**
 * 当前锚定点（只读，不写存储）：lastSpot 有记录且在池内则用之，否则池首。
 * 无点池的章（prep）返回 null。
 */
function currentAnchor(chapterId) {
  const chapter = CHAPTERS.find(c => c.id === chapterId);
  if (!chapter || !Array.isArray(chapter.spotPool) || chapter.spotPool.length === 0) return null;
  const last = (getProgress().lastSpot || {})[chapterId];
  return chapter.spotPool.includes(last) ? last : chapter.spotPool[0];
}

/**
 * 解析并轮换本章锚定点：按池序确定性轮转——本次 = 上次在池中的下一位，
 * 走完一圈才回到起点（设计要求：一圈前不重样）。首访或上次已不在池内
 * （点池调整）从池首开始。单点池恒返回该点（已知限制：其余点与研学鸟种
 * 无库内交集）。持久化到 progress.lastSpot。
 * @param {string} chapterId 章 id
 * @returns {string|null} 本次锚定点名（无点池返回 null）
 */
function resolveAnchor(chapterId) {
  const chapter = CHAPTERS.find(c => c.id === chapterId);
  if (!chapter || !Array.isArray(chapter.spotPool) || chapter.spotPool.length === 0) return null;
  const last = (getProgress().lastSpot || {})[chapterId];
  const lastIdx = chapter.spotPool.indexOf(last);
  const picked = chapter.spotPool[(lastIdx + 1) % chapter.spotPool.length];
  const progress = getProgress();
  progress.lastSpot = { ...(progress.lastSpot || {}), [chapterId]: picked };
  saveProgress(progress);
  return picked;
}

// ============================================================================
// PROGRESS v2 + v1→v2 映射迁移
// ============================================================================

const DEFAULT_PROGRESS = {
  version: 2,
  unlockedLevels: ['prep-1'],
  completedLevels: [],
  scores: {},
  badges: [],
  archived: {}
};

// 旧主题前缀 → 行前关卡（bh 与 ad 并集映射到 prep-3）
function mapOldLevelId(oldId) {
  if (/^eq/.test(oldId)) return 'prep-1';
  if (/^sf/.test(oldId)) return 'prep-2';
  if (/^(bh|ad)/.test(oldId)) return 'prep-3';
  return null;
}

/**
 * v1→v2 进度迁移（纯函数，不触碰存储与积分）。
 * - completedLevels：旧 id 按前缀映射去重，v2 只含新 id（称号刻度不被旧 id 顶爆）
 * - unlockedLevels：按线性链重建（首个未完成关及其全部前驱）
 * - v1 分数/徽章/完成列表原样移入 archived（附 migratedAt），不删
 * - 行前三关全完成时补发 prep-master 徽章条目，但不发积分（历史等价积分已发放）
 * - 幂等：v2 输入原样返回
 * @param {object} stored 存储读出的进度（v1 或 v2）
 * @returns {object} v2 进度
 */
function migrateProgress(stored) {
  if (!stored || typeof stored !== 'object' || stored.version === 2) {
    return stored && stored.version === 2 ? stored : { ...DEFAULT_PROGRESS, archived: {} };
  }

  const completedSet = new Set();
  (stored.completedLevels || []).forEach((oldId) => {
    const mapped = mapOldLevelId(oldId);
    if (mapped) completedSet.add(mapped);
  });
  const completedLevels = LINEAR_CHAIN.filter(id => completedSet.has(id));

  const firstUncompleted = LINEAR_CHAIN.find(id => !completedSet.has(id));
  const unlockedLevels = firstUncompleted
    ? LINEAR_CHAIN.slice(0, LINEAR_CHAIN.indexOf(firstUncompleted) + 1)
    : [...LINEAR_CHAIN];

  const badges = [];
  const prepComplete = ['prep-1', 'prep-2', 'prep-3'].every(id => completedSet.has(id));
  if (prepComplete) badges.push('prep-master'); // 补条目不发积分（历史等价积分已在旧键发放）

  return {
    version: 2,
    unlockedLevels,
    completedLevels,
    scores: {},
    badges,
    archived: {
      completedLevels: stored.completedLevels || [],
      scores: stored.scores || {},
      badges: stored.badges || [],
      migratedAt: new Date().toISOString()
    }
  };
}

// ============================================================================
// TOPICS / LEVELS 查询（签名与旧版一致）
// ============================================================================

function getTopics() {
  const progress = getProgress();
  return CHAPTERS.map(chapter => {
    const chapterLevels = LEVELS.filter(l => l.topicId === chapter.id);
    const completedCount = chapterLevels.filter(l =>
      progress.completedLevels.includes(l.id)
    ).length;

    let status = 'locked';
    if (completedCount === chapterLevels.length) {
      status = 'completed';
    } else if (completedCount > 0 || progress.unlockedLevels.includes(chapterLevels[0]?.id)) {
      status = 'unlocked';
    }

    return {
      ...chapter,
      totalLevels: chapterLevels.length,
      completedLevels: completedCount,
      status: status
    };
  });
}

function getTopicById(topicId) {
  return CHAPTERS.find(t => t.id === topicId) || null;
}

function getLevelsByTopicId(topicId) {
  const progress = getProgress();
  return LEVELS
    .filter(l => l.topicId === topicId)
    .map(level => {
      const base = {
        ...level,
        isUnlocked: progress.unlockedLevels.includes(level.id),
        isCompleted: progress.completedLevels.includes(level.id),
        score: progress.scores[level.id] || null
      };
      const anchor = currentAnchor(level.topicId);
      if (anchor) base.anchorSpot = anchor; // 生境章锚定点轮换：动态覆盖
      return base;
    })
    .sort((a, b) => a.order - b.order);
}

function getLevelById(levelId) {
  const progress = getProgress();
  const level = LEVELS.find(l => l.id === levelId);
  if (!level) return null;

  const result = {
    ...level,
    isUnlocked: progress.unlockedLevels.includes(levelId),
    isCompleted: progress.completedLevels.includes(levelId),
    score: progress.scores[levelId] || null
  };
  const anchor = currentAnchor(level.topicId);
  if (anchor) result.anchorSpot = anchor; // 生境章锚定点轮换：动态覆盖
  return result;
}

function getQuestionsByLevelId(levelId) {
  const level = LEVELS.find(l => l.id === levelId);
  return level ? level.questions : [];
}

function getNextLevel(topicId, currentOrder) {
  const chapterLevels = LEVELS
    .filter(l => l.topicId === topicId)
    .sort((a, b) => a.order - b.order);

  const nextLevel = chapterLevels.find(l => l.order === currentOrder + 1);
  return nextLevel || null;
}

// ============================================================================
// 计分与完成（机制照旧，id 空间换新）
// ============================================================================

/**
 * 按当次抽中的题目数组计分（纯函数，不读存储；页面把 sampleLevelQuestions
 * 的结果传进来，保证展示与计分完全一致）。
 * 填空判分与 quiz-fill 组件同口径：正确答案或 alternatives（trim 后）任一命中即对。
 * 答对一题发 question:<id> +5（终身一次，由 points-system 去重）。
 * @param {Array} questions 当次抽中的题目
 * @param {Array} answers 用户答案（按题目顺序）
 * @returns {number} 答对题数
 */
function calculateScore(questions, answers) {
  const list = Array.isArray(questions) ? questions : [];
  let correctCount = 0;

  list.forEach((question, i) => {
    const userAnswer = answers[i];
    if (userAnswer === undefined || userAnswer === null) return;

    let isCorrect = false;

    switch (question.type) {
      case 'choice': {
        const correctOption = question.options.find(o => o.isCorrect);
        isCorrect = correctOption && correctOption.id === userAnswer;
        break;
      }
      case 'sort':
        isCorrect = JSON.stringify(userAnswer) === JSON.stringify(question.correctOrder);
        break;
      case 'fill': {
        const input = String(userAnswer).trim();
        const accepted = [question.correctAnswer, ...(question.alternatives || [])]
          .map(s => String(s).trim());
        isCorrect = accepted.includes(input);
        break;
      }
    }

    if (isCorrect) {
      correctCount++;
      pointsSystem.addPoints(`question:${question.id}`, 5);
    }
  });

  return correctCount;
}

// ============================================================================
// 题池抽样（近期去重）
// ============================================================================

const RECENT_KEY = 'school-recent-questions';

function fisherYates(list, rng) {
  const arr = [...list];
  for (let i = arr.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

/**
 * 纯抽样：从题池抽 count 题，排除 recentIds（近期出过的题）；
 * 排除后剩余不足 count 时全量回退（宁可重题不空转）。
 * @param {Array} pool 题池（该关 questions）
 * @param {number} [count=3]
 * @param {() => number} [rng=Math.random]
 * @param {string[]} [recentIds=[]] 近期出过的题 id
 * @returns {Array} 浅拷贝题目数组
 */
function sampleQuestions(pool, count = 3, rng = Math.random, recentIds = []) {
  const src = Array.isArray(pool) ? pool : [];
  if (src.length === 0) return [];
  const n = Math.max(1, Math.min(count, src.length));
  const recent = new Set((Array.isArray(recentIds) ? recentIds : []).filter(id => typeof id === 'string'));
  const fresh = src.filter(q => q && !recent.has(q.id));
  const source = fresh.length >= n ? fresh : src;
  return fisherYates(source, rng).slice(0, n);
}

function readRecentMap() {
  try {
    const stored = wx.getStorageSync(RECENT_KEY);
    return stored && typeof stored === 'object' ? stored : {};
  } catch (e) {
    return {};
  }
}

function writeRecentMap(map) {
  try {
    wx.setStorageSync(RECENT_KEY, map);
  } catch (e) {
    // 存储异常静默：仅损失近期去重记忆
  }
}

/**
 * 按关抽样（存储包装层）：读该关题池与近期记录 → 纯抽样 → 写回最近记录。
 * @param {string} levelId 关卡 id
 * @param {number} [count=3]
 * @param {() => number} [rng=Math.random]
 * @returns {Array} 浅拷贝题目数组
 */
function sampleLevelQuestions(levelId, count = 3, rng = Math.random) {
  const level = LEVELS.find(l => l.id === levelId);
  const pool = level ? level.questions : [];
  const recentMap = readRecentMap();
  const recentIds = Array.isArray(recentMap[levelId]) ? recentMap[levelId] : [];

  // 生境章：当前锚定点的观鸟点事实题变体入场 1 道，其余名额给鸟种题池
  const chapter = CHAPTERS.find(c => c.id === (level && level.topicId));
  const spot = chapter && currentAnchor(chapter.id);
  const variants = spot && SPOT_QUESTIONS[chapter.id] && SPOT_QUESTIONS[chapter.id][spot]
    ? SPOT_QUESTIONS[chapter.id][spot] : [];
  const variant = variants.length
    ? variants[Math.floor(rng() * variants.length)]
    : null;
  const poolCount = variant ? Math.max(1, count - 1) : count;

  const drawn = sampleQuestions(pool, poolCount, rng, recentIds);
  const result = variant ? [...drawn, variant] : drawn;
  if (result.length > 0) {
    recentMap[levelId] = result.map(q => q.id).slice(-3);
    writeRecentMap(recentMap);
  }
  return result;
}

function completeLevel(levelId, score) {
  const progress = getProgress();

  if (!progress.completedLevels) progress.completedLevels = [];
  if (!progress.unlockedLevels) progress.unlockedLevels = [];
  if (!progress.scores) progress.scores = {};

  if (!progress.completedLevels.includes(levelId)) {
    progress.completedLevels.push(levelId);
    pointsSystem.addPoints(`level:${levelId}`, 20);
  }

  const currentBest = progress.scores[levelId] || 0;
  if (score > currentBest) {
    progress.scores[levelId] = score;
  }

  const level = LEVELS.find(l => l.id === levelId);
  let nextLevelId = null;

  if (level) {
    const nextLevel = getNextLevel(level.topicId, level.order);
    if (nextLevel && !progress.unlockedLevels.includes(nextLevel.id)) {
      progress.unlockedLevels.push(nextLevel.id);
      nextLevelId = nextLevel.id;
    }

    if (!nextLevel) {
      const currentChapter = CHAPTERS.find(t => t.id === level.topicId);
      if (currentChapter) {
        const nextChapter = CHAPTERS.find(t => t.order === currentChapter.order + 1);
        if (nextChapter && !progress.unlockedLevels.includes(nextChapter.levels[0])) {
          progress.unlockedLevels.push(nextChapter.levels[0]);
          nextLevelId = nextChapter.levels[0];
        }

        const chapterLevels = LEVELS.filter(l => l.topicId === level.topicId);
        const allChapterCompleted = chapterLevels.every(l => progress.completedLevels.includes(l.id));
        if (allChapterCompleted) {
          const badgeKey = `${level.topicId}-master`;
          if (!progress.badges) progress.badges = [];
          if (!progress.badges.includes(badgeKey)) {
            progress.badges.push(badgeKey);
            pointsSystem.addPoints(`badge:${badgeKey}`, 30);
          }
        }
      }
    }
  }

  saveProgress(progress);

  return {
    levelId,
    score,
    isNewBest: score > currentBest,
    nextLevelId,
    completedLevels: progress.completedLevels,
    totalScore: Object.values(progress.scores).reduce((a, b) => a + b, 0),
    badges: progress.badges
  };
}

// ============================================================================
// 进度读写（读时惰性迁移）
// ============================================================================

function getProgress() {
  try {
    const stored = wx.getStorageSync(STORAGE_KEY);
    if (stored) {
      const progress = stored.version === 2 ? stored : migrateProgress(stored);
      if (progress !== stored) saveProgress(progress); // 迁移结果写回
      const scores = progress.scores || {};
      return {
        ...DEFAULT_PROGRESS,
        ...progress,
        totalScore: Object.values(scores).reduce((a, b) => a + b, 0)
      };
    }
  } catch (e) {
    console.error('Error reading school progress:', e);
  }
  return { ...DEFAULT_PROGRESS, totalScore: 0 };
}

function saveProgress(progress) {
  try {
    wx.setStorageSync(STORAGE_KEY, progress);
  } catch (e) {
    console.error('Error saving school progress:', e);
  }
}

/**
 * 按已完成关卡数计算观鸟称号（纯函数，不读存储，供多个页面共用）
 * 阈值：>=13 大师 / >=9 专家 / >=5 学者 / 否则学徒（总关卡 13）
 * @param {number} completedCount - 已完成关卡数
 * @returns {{title: string, level: number, icon: string}} 称号信息
 */
function getRankTitle(completedCount) {
  if (completedCount >= 13) return { title: '观鸟大师', level: 4, icon: '👑' };
  if (completedCount >= 9) return { title: '观鸟专家', level: 3, icon: '🎖️' };
  if (completedCount >= 5) return { title: '观鸟学者', level: 2, icon: '📚' };
  return { title: '观鸟学徒', level: 1, icon: '🎓' };
}

// ============================================================================
// EXPORTS
// ============================================================================

module.exports = {
  TOPICS,
  LEVELS,
  CHAPTERS,
  BIRD_IMAGE_MAP,
  migrateProgress,
  getTopics,
  getTopicById,
  getLevelsByTopicId,
  getLevelById,
  getQuestionsByLevelId,
  getNextLevel,
  calculateScore,
  sampleQuestions,
  sampleLevelQuestions,
  completeLevel,
  getProgress,
  saveProgress,
  getRankTitle,
  SPOT_QUESTIONS,
  resolveAnchor,
  currentAnchor
};
