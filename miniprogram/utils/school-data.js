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
  { id: "prep-1", topicId: "prep", name: "观鸟装备", order: 1,
    questions: [
      {
            "id": "eq-1-q1",
            "type": "choice",
            "text": "观鸟时，双筒望远镜放大倍率多少合适？",
            "image": null,
            "options": [
                  {
                        "id": "A",
                        "text": "5-8倍",
                        "isCorrect": true
                  },
                  {
                        "id": "B",
                        "text": "20-30倍",
                        "isCorrect": false
                  },
                  {
                        "id": "C",
                        "text": "50倍以上",
                        "isCorrect": false
                  }
            ],
            "explanation": "5-8倍最适合观鸟手持使用，视野大且稳定",
            "source": "prep-legacy"
      },
            {
            "id": "eq-1-q2",
            "type": "sort",
            "text": "将望远镜使用步骤按正确顺序排列",
            "options": [
                  "调整眼罩",
                  "调节焦距",
                  "对准目标",
                  "取下镜头盖"
            ],
            "correctOrder": [
                  "取下镜头盖",
                  "调整眼罩",
                  "对准目标",
                  "调节焦距"
            ],
            "source": "prep-legacy"
      },
            {
            "id": "eq-3-q2",
            "type": "choice",
            "text": "观鸟时，以下哪种装备不是必需的？",
            "image": null,
            "options": [
                  {
                        "id": "A",
                        "text": "望远镜",
                        "isCorrect": false
                  },
                  {
                        "id": "B",
                        "text": "相机",
                        "isCorrect": true
                  },
                  {
                        "id": "C",
                        "text": "鸟类图鉴或App",
                        "isCorrect": false
                  }
            ],
            "explanation": "望远镜是观鸟的核心装备，而相机是可选的记录工具",
            "source": "prep-legacy"
      },
            {
            "id": "eq-2-q1",
            "type": "choice",
            "text": "使用双筒望远镜时，哪种持握方式最稳定？",
            "image": null,
            "options": [
                  {
                        "id": "A",
                        "text": "单手握持",
                        "isCorrect": false
                  },
                  {
                        "id": "B",
                        "text": "双手握持，双臂夹紧身体",
                        "isCorrect": true
                  },
                  {
                        "id": "C",
                        "text": "随意握持",
                        "isCorrect": false
                  }
            ],
            "explanation": "双手握持并将双臂夹紧身体可增加稳定性，减少晃动",
            "source": "prep-legacy"
      },
            {
            "id": "eq-2-q2",
            "type": "sort",
            "text": "单筒望远镜（观鸟镜）使用步骤排序",
            "options": [
                  "安装目镜",
                  "对准目标",
                  "调节焦距",
                  "选择合适位置"
            ],
            "correctOrder": [
                  "选择合适位置",
                  "安装目镜",
                  "对准目标",
                  "调节焦距"
            ],
            "source": "prep-legacy"
      },
            {
            "id": "eq-2-q3",
            "type": "fill",
            "text": "填空：观看远处鸟类时，应该先用手持望远镜___秒适应后再仔细观察",
            "correctAnswer": "30",
            "alternatives": [
                  "10",
                  "20",
                  "30",
                  "60"
            ],
            "source": "prep-legacy"
      },
            {
            "id": "eq-3-q1",
            "type": "choice",
            "text": "观鸟时，以下哪种服装颜色最不合适？",
            "image": null,
            "options": [
                  {
                        "id": "A",
                        "text": "迷彩服",
                        "isCorrect": false
                  },
                  {
                        "id": "B",
                        "text": "红色或亮色衣物",
                        "isCorrect": true
                  },
                  {
                        "id": "C",
                        "text": "深绿色或土灰色",
                        "isCorrect": false
                  }
            ],
            "explanation": "亮色衣物容易惊吓鸟类，应该选择自然色调的服装",
            "source": "prep-legacy"
      },
            {
            "id": "eq-3-q3",
            "type": "fill",
            "text": "填空：携带的鸟类图鉴或App最好选择配有___叫声的版本，便于识别",
            "correctAnswer": "叫声",
            "alternatives": [
                  "图片",
                  "叫声",
                  "视频",
                  "描述"
            ],
            "source": "prep-legacy"
      },
            {
            "id": "eq-new-1",
            "type": "choice",
            "text": "双筒望远镜的调焦轮是用来做什么的？",
            "image": null,
            "options": [
                  {
                        "id": "A",
                        "text": "调节成像清晰度，让目标看得更清楚",
                        "isCorrect": true
                  },
                  {
                        "id": "B",
                        "text": "改变放大倍率",
                        "isCorrect": false
                  },
                  {
                        "id": "C",
                        "text": "切换左右两只眼睛",
                        "isCorrect": false
                  },
                  {
                        "id": "D",
                        "text": "防止镜片起雾",
                        "isCorrect": false
                  }
            ],
            "explanation": "调焦轮用于对焦，把模糊的目标调清晰；放大倍率固定，由望远镜规格决定。",
            "source": "prep-legacy"
      },
            {
            "id": "eq-new-2",
            "type": "choice",
            "text": "关于单筒望远镜（观鸟镜），下列说法正确的是？",
            "image": null,
            "options": [
                  {
                        "id": "A",
                        "text": "适合远距离观察，通常配合支架使用",
                        "isCorrect": true
                  },
                  {
                        "id": "B",
                        "text": "比双筒更适合手持快速找鸟",
                        "isCorrect": false
                  },
                  {
                        "id": "C",
                        "text": "倍率一定比双筒低",
                        "isCorrect": false
                  },
                  {
                        "id": "D",
                        "text": "完全不需要目镜",
                        "isCorrect": false
                  }
            ],
            "explanation": "单筒观鸟镜倍率高、视野稳定，适合远距离观察水鸟，但通常需要支架配合。",
            "source": "prep-legacy"
      },
            {
            "id": "eq-new-3",
            "type": "choice",
            "text": "观鸟时望远镜的合理携带方式是？",
            "image": null,
            "options": [
                  {
                        "id": "A",
                        "text": "挂脖或装入背包，需要时再取用",
                        "isCorrect": true
                  },
                  {
                        "id": "B",
                        "text": "一直单手举在手中",
                        "isCorrect": false
                  },
                  {
                        "id": "C",
                        "text": "随手放在草丛里",
                        "isCorrect": false
                  },
                  {
                        "id": "D",
                        "text": "挂在腰间来回晃动",
                        "isCorrect": false
                  }
            ],
            "explanation": "挂脖或装包既保护设备又腾出双手，行走更安全。",
            "source": "prep-legacy"
      }
    ]
  },
  { id: "prep-2", topicId: "prep", name: "户外与湿地安全", order: 2,
    questions: [
      {
            "id": "sf-1-q1",
            "type": "choice",
            "text": "观鸟时，以下哪种做法不利于安全？",
            "image": null,
            "options": [
                  {
                        "id": "A",
                        "text": "结伴而行",
                        "isCorrect": false
                  },
                  {
                        "id": "B",
                        "text": "单独进入偏远湿地",
                        "isCorrect": true
                  },
                  {
                        "id": "C",
                        "text": "告知家人行程",
                        "isCorrect": false
                  }
            ],
            "explanation": "单独进入偏远地区存在安全风险，应结伴而行并告知行程",
            "source": "prep-legacy"
      },
            {
            "id": "sf-2-q1",
            "type": "choice",
            "text": "在湿地区域观鸟，以下哪种行为最危险？",
            "image": null,
            "options": [
                  {
                        "id": "A",
                        "text": "沿着栈道行走",
                        "isCorrect": false
                  },
                  {
                        "id": "B",
                        "text": "远离水域警戒线",
                        "isCorrect": false
                  },
                  {
                        "id": "C",
                        "text": "为了近距离观鸟越过警戒线",
                        "isCorrect": true
                  }
            ],
            "explanation": "湿地地形复杂，越过警戒线可能陷入危险，应遵守规定",
            "source": "prep-legacy"
      },
            {
            "id": "sf-2-q2",
            "type": "sort",
            "text": "湿地观鸟安全装备准备排序",
            "options": [
                  "穿着防滑鞋",
                  "携带防水袋",
                  "准备防晒用品",
                  "告知行程"
            ],
            "correctOrder": [
                  "告知行程",
                  "穿着防滑鞋",
                  "携带防水袋",
                  "准备防晒用品"
            ],
            "source": "prep-legacy"
      },
            {
            "id": "sf-1-q2",
            "type": "choice",
            "text": "观鸟时遇到恶劣天气，应该怎么做？",
            "image": null,
            "options": [
                  {
                        "id": "A",
                        "text": "继续观鸟",
                        "isCorrect": false
                  },
                  {
                        "id": "B",
                        "text": "立即寻找安全避雨处",
                        "isCorrect": true
                  },
                  {
                        "id": "C",
                        "text": "在树下躲避",
                        "isCorrect": false
                  }
            ],
            "explanation": "遇到恶劣天气应立即寻找安全避雨处，避免在树下或空旷地带停留",
            "source": "prep-legacy"
      },
            {
            "id": "sf-1-q3",
            "type": "fill",
            "text": "填空：观鸟前应告知家人或朋友自己的___和预计返回时间",
            "correctAnswer": "行程",
            "alternatives": [
                  "计划",
                  "行程",
                  "同伴",
                  "地点"
            ],
            "source": "prep-legacy"
      },
            {
            "id": "sf-2-q3",
            "type": "fill",
            "text": "填空：在湿地观察时，深处的水体可能暗藏___，不要轻易涉水",
            "correctAnswer": "陷阱",
            "alternatives": [
                  "鱼类",
                  "陷阱",
                  "水草",
                  "昆虫"
            ],
            "source": "prep-legacy"
      },
            {
            "id": "sf-3-q1",
            "type": "choice",
            "text": "观鸟时遭遇野生动物（如蛇），正确做法是？",
            "image": null,
            "options": [
                  {
                        "id": "A",
                        "text": "快速奔跑离开",
                        "isCorrect": false
                  },
                  {
                        "id": "B",
                        "text": "保持冷静，缓缓后退",
                        "isCorrect": true
                  },
                  {
                        "id": "C",
                        "text": "主动接近观察",
                        "isCorrect": false
                  }
            ],
            "explanation": "遇到野生动物应保持冷静，缓缓后退，不要主动接近或奔跑",
            "source": "prep-legacy"
      },
            {
            "id": "sf-3-q2",
            "type": "choice",
            "text": "夏季观鸟时，最重要的是注意什么？",
            "image": null,
            "options": [
                  {
                        "id": "A",
                        "text": "防晒和防蚊虫叮咬",
                        "isCorrect": true
                  },
                  {
                        "id": "B",
                        "text": "多带几件衣服",
                        "isCorrect": false
                  },
                  {
                        "id": "C",
                        "text": "在阳光下观察",
                        "isCorrect": false
                  }
            ],
            "explanation": "夏季高温，防晒和防蚊虫是户外活动的首要注意事项",
            "source": "prep-legacy"
      },
            {
            "id": "sf-3-q3",
            "type": "fill",
            "text": "填空：观鸟时应随身携带___，以备不时之需",
            "correctAnswer": "急救包",
            "alternatives": [
                  "相机",
                  "急救包",
                  "望远镜",
                  "食物"
            ],
            "source": "prep-legacy"
      },
            {
            "id": "sf-new-1",
            "type": "choice",
            "text": "野外观鸟蚊虫较多，应提前做好什么准备？",
            "image": null,
            "options": [
                  {
                        "id": "A",
                        "text": "涂抹驱蚊用品并穿长袖长裤",
                        "isCorrect": true
                  },
                  {
                        "id": "B",
                        "text": "穿短裤凉鞋更凉快",
                        "isCorrect": false
                  },
                  {
                        "id": "C",
                        "text": "喷香水驱蚊",
                        "isCorrect": false
                  },
                  {
                        "id": "D",
                        "text": "不做任何防护",
                        "isCorrect": false
                  }
            ],
            "explanation": "湿地山林蚊虫多，提前涂抹驱蚊用品、穿长袖长裤是最有效的防护。",
            "source": "prep-legacy"
      },
            {
            "id": "sf-new-2",
            "type": "choice",
            "text": "夏季观鸟防暑，以下哪项做法不合理？",
            "image": null,
            "options": [
                  {
                        "id": "A",
                        "text": "挑正午暴晒时段长时间观察",
                        "isCorrect": true
                  },
                  {
                        "id": "B",
                        "text": "戴帽防晒",
                        "isCorrect": false
                  },
                  {
                        "id": "C",
                        "text": "带足饮水",
                        "isCorrect": false
                  },
                  {
                        "id": "D",
                        "text": "选择清晨出行",
                        "isCorrect": false
                  }
            ],
            "explanation": "夏季应避开正午暴晒，选清晨出行，做好防晒并及时补水。",
            "source": "prep-legacy"
      },
            {
            "id": "sf-new-3",
            "type": "choice",
            "text": "湿地栈道上行走，正确的做法是？",
            "image": null,
            "options": [
                  {
                        "id": "A",
                        "text": "沿栈道有序行走，不越出栈道范围",
                        "isCorrect": true
                  },
                  {
                        "id": "B",
                        "text": "翻越护栏近距离拍鸟",
                        "isCorrect": false
                  },
                  {
                        "id": "C",
                        "text": "在栈道上奔跑追逐同伴",
                        "isCorrect": false
                  },
                  {
                        "id": "D",
                        "text": "离开栈道踩进泥滩",
                        "isCorrect": false
                  }
            ],
            "explanation": "湿地地形复杂，栈道是唯一安全通道，越出既危险也惊扰鸟类。",
            "source": "prep-legacy"
      }
    ]
  },
  { id: "prep-3", topicId: "prep", name: "文明观鸟与记录", order: 3,
    questions: [
      {
            "id": "bh-1-q1",
            "type": "choice",
            "text": "观鸟时，以下哪种行为是正确的？",
            "image": null,
            "options": [
                  {
                        "id": "A",
                        "text": "大声喧哗吸引鸟类注意",
                        "isCorrect": false
                  },
                  {
                        "id": "B",
                        "text": "保持安静，不干扰鸟类正常活动",
                        "isCorrect": true
                  },
                  {
                        "id": "C",
                        "text": "投喂食物吸引鸟类靠近",
                        "isCorrect": false
                  }
            ],
            "explanation": "文明观鸟应保持安静，不干扰鸟类的自然行为和正常活动",
            "source": "prep-legacy"
      },
            {
            "id": "bh-1-q2",
            "type": "sort",
            "text": "观鸟行为准则排序（从重要到次要）",
            "options": [
                  "不投喂食物",
                  "不追逐鸟类",
                  "保持安静",
                  "不破坏栖息地"
            ],
            "correctOrder": [
                  "不破坏栖息地",
                  "不追逐鸟类",
                  "不投喂食物",
                  "保持安静"
            ],
            "source": "prep-legacy"
      },
            {
            "id": "ad-1-q2",
            "type": "choice",
            "text": "记录鸟类观察时，最重要的是记录什么？",
            "image": null,
            "options": [
                  {
                        "id": "A",
                        "text": "鸟类的颜色",
                        "isCorrect": false
                  },
                  {
                        "id": "B",
                        "text": "观察时间、地点和数量",
                        "isCorrect": true
                  },
                  {
                        "id": "C",
                        "text": "鸟类的体重",
                        "isCorrect": false
                  }
            ],
            "explanation": "时间、地点和数量是科学观鸟记录的核心数据",
            "source": "prep-legacy"
      },
            {
            "id": "bh-1-q3",
            "type": "fill",
            "text": "填空：观鸟时应与鸟类保持适当距离，不要___它们的正常生活",
            "correctAnswer": "干扰",
            "alternatives": [
                  "观察",
                  "干扰",
                  "拍摄",
                  "记录"
            ],
            "source": "prep-legacy"
      },
            {
            "id": "bh-2-q1",
            "type": "choice",
            "text": "观鸟时发现垃圾，应该怎么做？",
            "image": null,
            "options": [
                  {
                        "id": "A",
                        "text": "随手丢在垃圾桶",
                        "isCorrect": false
                  },
                  {
                        "id": "B",
                        "text": "带走自己产生的垃圾，并尽量带走看到的垃圾",
                        "isCorrect": true
                  },
                  {
                        "id": "C",
                        "text": "这不是我的责任，不理睬",
                        "isCorrect": false
                  }
            ],
            "explanation": "保护环境是每个观鸟者的责任，应带走垃圾并维护自然环境",
            "source": "prep-legacy"
      },
            {
            "id": "bh-2-q3",
            "type": "fill",
            "text": "填空：观鸟过程中不应采摘或破坏植物，做一个___的观鸟者",
            "correctAnswer": "文明",
            "alternatives": [
                  "文明",
                  "专业",
                  "优秀",
                  "合格"
            ],
            "source": "prep-legacy"
      },
            {
            "id": "bh-3-q1",
            "type": "choice",
            "text": "发现稀有鸟类时，以下哪种行为不妥？",
            "image": null,
            "options": [
                  {
                        "id": "A",
                        "text": "与他人分享观察经验",
                        "isCorrect": false
                  },
                  {
                        "id": "B",
                        "text": "大声呼喊让所有人都来观看",
                        "isCorrect": true
                  },
                  {
                        "id": "C",
                        "text": "轻声告知身旁有兴趣的观鸟者",
                        "isCorrect": false
                  }
            ],
            "explanation": "大声喧哗会惊吓稀有鸟类，应轻声分享或使用App记录",
            "source": "prep-legacy"
      },
            {
            "id": "bh-3-q2",
            "type": "sort",
            "text": "多人观鸟时的行为排序",
            "options": [
                  "轻声交流",
                  "分享发现",
                  "轮流使用望远镜",
                  "保持适当距离"
            ],
            "correctOrder": [
                  "保持适当距离",
                  "轻声交流",
                  "轮流使用望远镜",
                  "分享发现"
            ],
            "source": "prep-legacy"
      },
            {
            "id": "bh-3-q3",
            "type": "fill",
            "text": "填空：多人一起观鸟时，应互相尊重、___，不要独占观察位置",
            "correctAnswer": "分享",
            "alternatives": [
                  "分享",
                  "竞争",
                  "比较",
                  "争论"
            ],
            "source": "prep-legacy"
      },
            {
            "id": "ad-1-q1",
            "type": "choice",
            "text": "以下哪种不是正规的鸟类记录方式？",
            "image": null,
            "options": [
                  {
                        "id": "A",
                        "text": "使用专业鸟类App记录",
                        "isCorrect": false
                  },
                  {
                        "id": "B",
                        "text": "投喂食物引诱鸟类到固定位置便于记录",
                        "isCorrect": true
                  },
                  {
                        "id": "C",
                        "text": "拍照记录特征",
                        "isCorrect": false
                  }
            ],
            "explanation": "投喂诱拍会干扰鸟类自然行为，不是正规的观察和记录方式",
            "source": "prep-legacy"
      },
            {
            "id": "ad-1-q3",
            "type": "fill",
            "text": "填空：使用鸟类App记录时，应开启___定位以便准确记录观察地点",
            "correctAnswer": "GPS",
            "alternatives": [
                  "GPS",
                  "蓝牙",
                  "WiFi",
                  "流量"
            ],
            "source": "prep-legacy"
      },
            {
            "id": "ad-3-q1",
            "type": "choice",
            "text": "通过公民科学项目（如eBird）提交观鸟记录，有什么好处？",
            "image": null,
            "options": [
                  {
                        "id": "A",
                        "text": "没有任何实际意义",
                        "isCorrect": false
                  },
                  {
                        "id": "B",
                        "text": "为鸟类保护和科学研究提供有价值的数据",
                        "isCorrect": true
                  },
                  {
                        "id": "C",
                        "text": "只能自己查看",
                        "isCorrect": false
                  }
            ],
            "explanation": "公民科学项目收集的观鸟数据有助于全球鸟类监测和保护研究",
            "source": "prep-legacy"
      }
    ]
  },
  { id: "hab-wetland-1", topicId: "hab-wetland", name: "深圳湾·冬候鸟的餐桌", order: 1, anchorSpot: "深圳湾公园",
    questions: [
      {
            "id": "hab-wetland-1-q1",
            "type": "choice",
            "bird": "黑脸琵鹭",
            "source": "image-feature",
            "text": "图中水鸟的喙长直扁平、先端膨大呈琵琶状，眼部周围连成一片黑色裸区——它是谁？",
            image: BIRD_IMAGE_MAP['黑脸琵鹭'],
            "options": [
                  {
                        "id": "A",
                        "text": "黑脸琵鹭",
                        "isCorrect": true
                  },
                  {
                        "id": "B",
                        "text": "大白鹭",
                        "isCorrect": false
                  },
                  {
                        "id": "C",
                        "text": "苍鹭",
                        "isCorrect": false
                  },
                  {
                        "id": "D",
                        "text": "反嘴鹬",
                        "isCorrect": false
                  }
            ],
            "explanation": "黑脸琵鹭是全球濒危物种、深圳湾的明星冬候鸟。它喙呈琵琶状、面部黑色裸区连成一体，也因此得名\"黑脸\"。"
      },
            {
            "id": "hab-wetland-1-q2",
            "type": "choice",
            "bird": "反嘴鹬",
            "source": "spot-special",
            "text": "反嘴鹬在浅水中怎样觅食？",
            "image": null,
            "options": [
                  {
                        "id": "A",
                        "text": "用上翘的长嘴在浅水中左右扫动滤食",
                        "isCorrect": true
                  },
                  {
                        "id": "B",
                        "text": "潜入水下追逐鱼群",
                        "isCorrect": false
                  },
                  {
                        "id": "C",
                        "text": "从高空直扎入水中",
                        "isCorrect": false
                  },
                  {
                        "id": "D",
                        "text": "头朝下倒立在水中滤食",
                        "isCorrect": false
                  }
            ],
            "explanation": "反嘴鹬的嘴细长而上翘，觅食时像小扫把一样在浅水中左右扫动，滤食小型甲壳类和水生昆虫。"
      },
            {
            "id": "hab-wetland-1-q3",
            "type": "choice",
            "bird": "红嘴鸥",
            "source": "spot-special",
            "text": "深圳湾上成群盘旋、体形像鸽子的小水鸟，观鸟人俗称它\"水鸽子\"——它是谁？",
            "image": null,
            "options": [
                  {
                        "id": "A",
                        "text": "红嘴鸥",
                        "isCorrect": true
                  },
                  {
                        "id": "B",
                        "text": "针尾鸭",
                        "isCorrect": false
                  },
                  {
                        "id": "C",
                        "text": "黑脸琵鹭",
                        "isCorrect": false
                  },
                  {
                        "id": "D",
                        "text": "苍鹭",
                        "isCorrect": false
                  }
            ],
            "explanation": "红嘴鸥体形和毛色都与鸽子相似，嘴和脚皆呈红色，是深圳湾冬季最热闹的客人。"
      },
            {
            "id": "hab-wetland-1-q4",
            "type": "fill",
            "bird": "黑脸琵鹭",
            "source": "habitat",
            "text": "填空：黑脸琵鹭在深圳属于___，每年秋冬飞来深圳湾越冬",
            "image": null,
            "correctAnswer": "冬候鸟",
            "explanation": "黑脸琵鹭是深圳湾的冬候鸟，每年秋冬飞来越冬，次年春天北归。"
      },
            {
            "id": "hab-wetland-1-q5",
            "type": "choice",
            "bird": "黑脸琵鹭",
            "source": "spot-special",
            "text": "黑脸琵鹭是我国几级保护动物？",
            "image": null,
            "options": [
                  {
                        "id": "A",
                        "text": "一级",
                        "isCorrect": true
                  },
                  {
                        "id": "B",
                        "text": "二级",
                        "isCorrect": false
                  },
                  {
                        "id": "C",
                        "text": "三级",
                        "isCorrect": false
                  },
                  {
                        "id": "D",
                        "text": "无官方保护级别",
                        "isCorrect": false
                  }
            ],
            "explanation": "黑脸琵鹭是国家一级保护动物、全球濒危物种，深圳湾是全球重要越冬地之一。"
      },
            {
            "id": "hab-wetland-1-q6",
            "type": "choice",
            "bird": "反嘴鹬",
            "source": "spot-special",
            "text": "反嘴鹬还有什么别名？",
            "image": null,
            "options": [
                  {
                        "id": "A",
                        "text": "反嘴鸻",
                        "isCorrect": true
                  },
                  {
                        "id": "B",
                        "text": "水鸽子",
                        "isCorrect": false
                  },
                  {
                        "id": "C",
                        "text": "老等",
                        "isCorrect": false
                  },
                  {
                        "id": "D",
                        "text": "雪客",
                        "isCorrect": false
                  }
            ],
            "explanation": "反嘴鹬又名反嘴鸻，上翘的长嘴是它最醒目的标志。"
      },
            {
            "id": "hab-wetland-1-q7",
            "type": "choice",
            "bird": "红嘴鸥",
            "source": "spot-special",
            "text": "红嘴鸥主要以什么为食？",
            "image": null,
            "options": [
                  {
                        "id": "A",
                        "text": "鱼虾昆虫、水生植物，也吃人类丢弃的食物残渣",
                        "isCorrect": true
                  },
                  {
                        "id": "B",
                        "text": "只吃谷物种子",
                        "isCorrect": false
                  },
                  {
                        "id": "C",
                        "text": "只吃花蜜",
                        "isCorrect": false
                  },
                  {
                        "id": "D",
                        "text": "小型鼠类",
                        "isCorrect": false
                  }
            ],
            "explanation": "红嘴鸥食性很广，鱼虾昆虫水生植物都吃，甚至会在景区水面等人投喂。"
      },
            {
            "id": "hab-wetland-1-q8",
            "type": "choice",
            "bird": "反嘴鹬",
            "source": "image-feature",
            "text": "图中鹬鸟羽色黑白分明、喙长而上翘——它是谁？",
            image: BIRD_IMAGE_MAP['反嘴鹬'],
            "options": [
                  {
                        "id": "A",
                        "text": "反嘴鹬",
                        "isCorrect": true
                  },
                  {
                        "id": "B",
                        "text": "黑翅长脚鹬",
                        "isCorrect": false
                  },
                  {
                        "id": "C",
                        "text": "弯嘴滨鹬",
                        "isCorrect": false
                  },
                  {
                        "id": "D",
                        "text": "青脚鹬",
                        "isCorrect": false
                  }
            ],
            "explanation": "反嘴鹬黑白配色的体羽加上独特上翘的长嘴，在滩涂上非常容易辨认。"
      },
            {
            "id": "hab-wetland-1-q9",
            "type": "fill",
            "bird": "红嘴鸥",
            "source": "spot-special",
            "text": "填空：红嘴鸥繁殖期常营巢于湖泊、水塘岸边的___中",
            "image": null,
            "correctAnswer": "苇丛",
            "explanation": "红嘴鸥繁殖期常成群营巢于湖泊水塘岸边的苇丛中，用枯草筑浅碗状巢。"
      },
            {
            "id": "hab-wetland-1-q10",
            "type": "choice",
            "bird": "黑脸琵鹭",
            "source": "spot-special",
            "text": "黑脸琵鹭在浅水滩涂中主要吃什么？",
            "image": null,
            "options": [
                  {
                        "id": "A",
                        "text": "小型鱼、虾、蟹和水中昆虫",
                        "isCorrect": true
                  },
                  {
                        "id": "B",
                        "text": "水草和藻类",
                        "isCorrect": false
                  },
                  {
                        "id": "C",
                        "text": "谷物种子",
                        "isCorrect": false
                  },
                  {
                        "id": "D",
                        "text": "花蜜",
                        "isCorrect": false
                  }
            ],
            "explanation": "黑脸琵鹭把琵琶状的长喙伸进水里来回扫动，捕食小鱼虾蟹和水生昆虫。"
      },
            {
            "id": "hab-wetland-1-q11",
            "type": "choice",
            "bird": "反嘴鹬",
            "source": "spot-special",
            "text": "反嘴鹬主要以什么为食？",
            "image": null,
            "options": [
                  {
                        "id": "A",
                        "text": "小型甲壳类、软体动物和水生昆虫",
                        "isCorrect": true
                  },
                  {
                        "id": "B",
                        "text": "花蜜和果实",
                        "isCorrect": false
                  },
                  {
                        "id": "C",
                        "text": "谷物种子",
                        "isCorrect": false
                  },
                  {
                        "id": "D",
                        "text": "小型鼠类",
                        "isCorrect": false
                  }
            ],
            "explanation": "反嘴鹬滤食小型甲壳类、软体动物和水生昆虫，全在浅水表层解决。"
      },
            {
            "id": "hab-wetland-1-q12",
            "type": "choice",
            "bird": "黑脸琵鹭",
            "source": "spot-special",
            "text": "在深圳湾观鸟，着装上应该注意什么？",
            "image": null,
            "options": [
                  {
                        "id": "A",
                        "text": "穿颜色较暗的衣物，避免惊扰鸟类",
                        "isCorrect": true
                  },
                  {
                        "id": "B",
                        "text": "穿鲜红色衣服方便同伴找到你",
                        "isCorrect": false
                  },
                  {
                        "id": "C",
                        "text": "穿反光材质外套",
                        "isCorrect": false
                  },
                  {
                        "id": "D",
                        "text": "颜色无所谓",
                        "isCorrect": false
                  }
            ],
            "explanation": "深圳湾观鸟贴士：着装颜色较暗可减少对鸟类的惊扰，观察效果更好。"
      }
    ]
  },
  { id: "hab-wetland-2", topicId: "hab-wetland", name: "深圳湾·辨认水鸟", order: 2, anchorSpot: "深圳湾公园",
    questions: [
      {
            "id": "hab-wetland-2-q1",
            "type": "choice",
            "bird": "针尾鸭",
            "source": "image-feature",
            "text": "图中鸭科水鸟的尾羽长而尖、形似针状，它的名字由此而来——它是谁？",
            image: BIRD_IMAGE_MAP['针尾鸭'],
            "options": [
                  {
                        "id": "A",
                        "text": "针尾鸭",
                        "isCorrect": true
                  },
                  {
                        "id": "B",
                        "text": "绿翅鸭",
                        "isCorrect": false
                  },
                  {
                        "id": "C",
                        "text": "琵嘴鸭",
                        "isCorrect": false
                  },
                  {
                        "id": "D",
                        "text": "赤颈鸭",
                        "isCorrect": false
                  }
            ],
            "explanation": "针尾鸭因尾羽长而尖、形似针状而得名，冬季在深圳湾等水域越冬。"
      },
            {
            "id": "hab-wetland-2-q2",
            "type": "choice",
            "bird": "针尾鸭",
            "source": "spot-special",
            "text": "针尾鸭主要以什么为食？",
            "image": null,
            "options": [
                  {
                        "id": "A",
                        "text": "水生植物",
                        "isCorrect": true
                  },
                  {
                        "id": "B",
                        "text": "小型鱼类",
                        "isCorrect": false
                  },
                  {
                        "id": "C",
                        "text": "花蜜和昆虫",
                        "isCorrect": false
                  },
                  {
                        "id": "D",
                        "text": "小型鼠类和鸟蛋",
                        "isCorrect": false
                  }
            ],
            "explanation": "针尾鸭主要以水生植物为食，繁殖期也会取食其他水生动物。"
      },
            {
            "id": "hab-wetland-2-q3",
            "type": "fill",
            "bird": "黑脸琵鹭",
            "source": "spot-special",
            "text": "填空：深圳湾观鸟最佳季节是每年___月至次年3月，低潮位时水鸟集中在滩涂觅食",
            "correctAnswer": "11",
            "alternatives": [
                  "11",
                  "12",
                  "1"
            ],
            "explanation": "深圳湾每年11月至次年3月最佳，低潮位（潮汐1.2米以下）时滩涂视野开阔、水鸟集中。",
            "image": null
      },
            {
            "id": "hab-wetland-2-q4",
            "type": "choice",
            "bird": "红嘴鸥",
            "source": "image-feature",
            "text": "图中水鸟嘴和脚皆呈红色、体形似鸽——它是谁？",
            image: BIRD_IMAGE_MAP['红嘴鸥'],
            "options": [
                  {
                        "id": "A",
                        "text": "红嘴鸥",
                        "isCorrect": true
                  },
                  {
                        "id": "B",
                        "text": "黑嘴鸥",
                        "isCorrect": false
                  },
                  {
                        "id": "C",
                        "text": "针尾鸭",
                        "isCorrect": false
                  },
                  {
                        "id": "D",
                        "text": "反嘴鹬",
                        "isCorrect": false
                  }
            ],
            "explanation": "红嘴鸥嘴脚皆红，是深圳湾冬季最活跃的鸟群。"
      },
            {
            "id": "hab-wetland-2-q5",
            "type": "choice",
            "bird": "针尾鸭",
            "source": "spot-special",
            "text": "针尾鸭冬季一般在哪里越冬？",
            "image": null,
            "options": [
                  {
                        "id": "A",
                        "text": "中国华东、华南地区的开阔水域",
                        "isCorrect": true
                  },
                  {
                        "id": "B",
                        "text": "西伯利亚冻原",
                        "isCorrect": false
                  },
                  {
                        "id": "C",
                        "text": "非洲南部",
                        "isCorrect": false
                  },
                  {
                        "id": "D",
                        "text": "不做迁徙",
                        "isCorrect": false
                  }
            ],
            "explanation": "针尾鸭夏季繁殖于中国北方，冬季南迁到华东、华南的开阔江河湖泊越冬。"
      },
            {
            "id": "hab-wetland-2-q6",
            "type": "choice",
            "bird": "黑脸琵鹭",
            "source": "spot-special",
            "text": "黑脸琵鹭觅食时通常在哪里活动？",
            "image": null,
            "options": [
                  {
                        "id": "A",
                        "text": "湖泊、水塘、河口和沿海滩涂的浅水区",
                        "isCorrect": true
                  },
                  {
                        "id": "B",
                        "text": "高山林线之上",
                        "isCorrect": false
                  },
                  {
                        "id": "C",
                        "text": "茂密阔叶林深处",
                        "isCorrect": false
                  },
                  {
                        "id": "D",
                        "text": "城市高楼天台",
                        "isCorrect": false
                  }
            ],
            "explanation": "黑脸琵鹭栖息于湖泊、水塘、沼泽、河口至沿海滩涂的浅水区，常单独或成小群活动。"
      },
            {
            "id": "hab-wetland-2-q7",
            "type": "choice",
            "bird": "反嘴鹬",
            "source": "spot-special",
            "text": "反嘴鹬通常在哪里营巢？",
            "image": null,
            "options": [
                  {
                        "id": "A",
                        "text": "开阔湖岸或海岸的盐碱地与沙滩上",
                        "isCorrect": true
                  },
                  {
                        "id": "B",
                        "text": "森林高大树木上",
                        "isCorrect": false
                  },
                  {
                        "id": "C",
                        "text": "土崖壁上",
                        "isCorrect": false
                  },
                  {
                        "id": "D",
                        "text": "房屋屋檐下",
                        "isCorrect": false
                  }
            ],
            "explanation": "反嘴鹬繁殖期成群营巢于开阔湖岸或海岸的盐碱地与沙滩上。"
      },
            {
            "id": "hab-wetland-2-q8",
            "type": "choice",
            "bird": "红嘴鸥",
            "source": "spot-special",
            "text": "红嘴鸥的窝卵数通常是几枚？",
            "image": null,
            "options": [
                  {
                        "id": "A",
                        "text": "3 枚",
                        "isCorrect": true
                  },
                  {
                        "id": "B",
                        "text": "8 枚",
                        "isCorrect": false
                  },
                  {
                        "id": "C",
                        "text": "1 枚",
                        "isCorrect": false
                  },
                  {
                        "id": "D",
                        "text": "12 枚",
                        "isCorrect": false
                  }
            ],
            "explanation": "红嘴鸥窝卵数通常 3 枚，卵绿褐色带黑褐斑，由雌雄亲鸟轮流孵化。"
      },
            {
            "id": "hab-wetland-2-q9",
            "type": "choice",
            "bird": "针尾鸭",
            "source": "spot-special",
            "text": "针尾鸭的集群与迁徙有什么特点？",
            "image": null,
            "options": [
                  {
                        "id": "A",
                        "text": "常集群活动，可达数百只，并与其他鸭类混群",
                        "isCorrect": true
                  },
                  {
                        "id": "B",
                        "text": "终生单独活动",
                        "isCorrect": false
                  },
                  {
                        "id": "C",
                        "text": "只与配偶成对活动",
                        "isCorrect": false
                  },
                  {
                        "id": "D",
                        "text": "固定与猛禽混群",
                        "isCorrect": false
                  }
            ],
            "explanation": "针尾鸭常集群活动，数量可达数百只，迁徙季还会与其他鸭类混群。"
      },
            {
            "id": "hab-wetland-2-q10",
            "type": "choice",
            "bird": null,
            "source": "spot-special",
            "text": "内伶仃福田国家级自然保护区观鸟最佳期是什么时候？",
            "image": null,
            "options": [
                  {
                        "id": "A",
                        "text": "每年11月至次年3月，候鸟数量达到峰值",
                        "isCorrect": true
                  },
                  {
                        "id": "B",
                        "text": "每年6至8月",
                        "isCorrect": false
                  },
                  {
                        "id": "C",
                        "text": "仅4至5月",
                        "isCorrect": false
                  },
                  {
                        "id": "D",
                        "text": "全年无差别",
                        "isCorrect": false
                  }
            ],
            "explanation": "内伶仃福田保护区每年11月至次年3月为最佳观鸟期，候鸟数量达到峰值。"
      },
            {
            "id": "hab-wetland-2-q11",
            "type": "choice",
            "bird": "黑脸琵鹭",
            "source": "spot-special",
            "text": "黑脸琵鹭还有什么别名？",
            "image": null,
            "options": [
                  {
                        "id": "A",
                        "text": "黑琵鹭、黑面鹭",
                        "isCorrect": true
                  },
                  {
                        "id": "B",
                        "text": "水鸽子",
                        "isCorrect": false
                  },
                  {
                        "id": "C",
                        "text": "老等",
                        "isCorrect": false
                  },
                  {
                        "id": "D",
                        "text": "高髻冠",
                        "isCorrect": false
                  }
            ],
            "explanation": "黑脸琵鹭因嘴似琵琶又名黑琵鹭，面部黑色裸区让它又被称为黑面鹭。"
      },
            {
            "id": "hab-wetland-2-q12",
            "type": "choice",
            "bird": "黑脸琵鹭",
            "source": "spot-special",
            "text": "深圳湾在黑脸琵鹭保护上有什么特殊地位？",
            "image": null,
            "options": [
                  {
                        "id": "A",
                        "text": "是全球黑脸琵鹭重要的越冬地",
                        "isCorrect": true
                  },
                  {
                        "id": "B",
                        "text": "是其唯一的繁殖地",
                        "isCorrect": false
                  },
                  {
                        "id": "C",
                        "text": "黑脸琵鹭从不到访深圳湾",
                        "isCorrect": false
                  },
                  {
                        "id": "D",
                        "text": "只是短暂的中转站",
                        "isCorrect": false
                  }
            ],
            "explanation": "深圳湾拥有红树林湿地生态系统，是全球黑脸琵鹭最重要的越冬地之一。"
      }
    ]
  },
  { id: "hab-mangrove-1", topicId: "hab-mangrove", name: "福田红树林·保护区的明星", order: 1, anchorSpot: "福田红树林生态公园",
    questions: [
      {
            "id": "hab-mangrove-1-q1",
            "type": "choice",
            "bird": "黄胸鹀",
            "source": "spot-special",
            "text": "在福田红树林生态公园能观察到的黄胸鹀（俗称禾花雀），是国家几级保护动物？",
            "image": null,
            "options": [
                  {
                        "id": "A",
                        "text": "一级",
                        "isCorrect": true
                  },
                  {
                        "id": "B",
                        "text": "二级",
                        "isCorrect": false
                  },
                  {
                        "id": "C",
                        "text": "三级",
                        "isCorrect": false
                  },
                  {
                        "id": "D",
                        "text": "无官方保护级别",
                        "isCorrect": false
                  }
            ],
            "explanation": "黄胸鹀是国家一级保护动物、极危物种，因过度捕捉数量锐减，迁徙季节经停深圳。"
      },
            {
            "id": "hab-mangrove-1-q2",
            "type": "choice",
            "bird": "白肩雕",
            "source": "image-feature",
            "text": "图中大型猛禽肩部带白色羽斑，在森林高大树木上营巢——它是谁？",
            image: BIRD_IMAGE_MAP['白肩雕'],
            "options": [
                  {
                        "id": "A",
                        "text": "白肩雕",
                        "isCorrect": true
                  },
                  {
                        "id": "B",
                        "text": "黑鸢",
                        "isCorrect": false
                  },
                  {
                        "id": "C",
                        "text": "蛇雕",
                        "isCorrect": false
                  },
                  {
                        "id": "D",
                        "text": "赤腹鹰",
                        "isCorrect": false
                  }
            ],
            "explanation": "白肩雕因肩部白色羽斑得名，是国家一级保护动物，冬季在深圳偶有记录。"
      },
            {
            "id": "hab-mangrove-1-q3",
            "type": "choice",
            "bird": "黑翅长脚鹬",
            "source": "spot-special",
            "text": "黑翅长脚鹬两脚特长、喙黑色细长笔直，它的别名是？",
            "image": null,
            "options": [
                  {
                        "id": "A",
                        "text": "红腿娘子",
                        "isCorrect": true
                  },
                  {
                        "id": "B",
                        "text": "水鸽子",
                        "isCorrect": false
                  },
                  {
                        "id": "C",
                        "text": "老等",
                        "isCorrect": false
                  },
                  {
                        "id": "D",
                        "text": "雪客",
                        "isCorrect": false
                  }
            ],
            "explanation": "黑翅长脚鹬别名\"红腿娘子\"、\"高跷鸻\"——红色的长腿像踩高跷一样在浅水中行走。"
      },
            {
            "id": "hab-mangrove-1-q4",
            "type": "choice",
            "bird": "黄胸鹀",
            "source": "spot-special",
            "text": "黄胸鹀还有什么别名？",
            "image": null,
            "options": [
                  {
                        "id": "A",
                        "text": "黄胆、禾花雀",
                        "isCorrect": true
                  },
                  {
                        "id": "B",
                        "text": "水鸽子",
                        "isCorrect": false
                  },
                  {
                        "id": "C",
                        "text": "老等",
                        "isCorrect": false
                  },
                  {
                        "id": "D",
                        "text": "雪客",
                        "isCorrect": false
                  }
            ],
            "explanation": "黄胸鹀别名黄胆、禾花雀——胸前鲜黄的羽毛是它最醒目的特征。"
      },
            {
            "id": "hab-mangrove-1-q5",
            "type": "choice",
            "bird": "黑翅长脚鹬",
            "source": "spot-special",
            "text": "黑翅长脚鹬一窝通常产几枚卵？",
            "image": null,
            "options": [
                  {
                        "id": "A",
                        "text": "4 枚",
                        "isCorrect": true
                  },
                  {
                        "id": "B",
                        "text": "1 枚",
                        "isCorrect": false
                  },
                  {
                        "id": "C",
                        "text": "9 枚",
                        "isCorrect": false
                  },
                  {
                        "id": "D",
                        "text": "12 枚",
                        "isCorrect": false
                  }
            ],
            "explanation": "黑翅长脚鹬窝卵数 4 枚，雌雄亲鸟轮流孵化，孵化期 16-18 天。"
      },
            {
            "id": "hab-mangrove-1-q6",
            "type": "fill",
            "bird": "弯嘴滨鹬",
            "source": "spot-special",
            "text": "填空：弯嘴滨鹬夏羽的头和下体是___色",
            "image": null,
            "correctAnswer": "栗",
            "explanation": "弯嘴滨鹬夏羽头和下体栗色，上体黑色带暗栗色和白色羽缘，繁殖季格外醒目。"
      },
            {
            "id": "hab-mangrove-1-q7",
            "type": "choice",
            "bird": "白肩雕",
            "source": "spot-special",
            "text": "白肩雕的窝卵数通常是几枚？",
            "image": null,
            "options": [
                  {
                        "id": "A",
                        "text": "2-3 枚",
                        "isCorrect": true
                  },
                  {
                        "id": "B",
                        "text": "6-7 枚",
                        "isCorrect": false
                  },
                  {
                        "id": "C",
                        "text": "1 枚",
                        "isCorrect": false
                  },
                  {
                        "id": "D",
                        "text": "9-10 枚",
                        "isCorrect": false
                  }
            ],
            "explanation": "白肩雕窝卵数 2-3 枚，孵化期长达 43-45 天，雌雄亲鸟轮流孵化抚育。"
      },
            {
            "id": "hab-mangrove-1-q8",
            "type": "choice",
            "bird": "黄胸鹀",
            "source": "spot-special",
            "text": "黄胸鹀主要在哪里繁殖？",
            "image": null,
            "options": [
                  {
                        "id": "A",
                        "text": "中国东北及俄罗斯西伯利亚",
                        "isCorrect": true
                  },
                  {
                        "id": "B",
                        "text": "海南岛",
                        "isCorrect": false
                  },
                  {
                        "id": "C",
                        "text": "深圳湾滩涂",
                        "isCorrect": false
                  },
                  {
                        "id": "D",
                        "text": "东南亚群岛",
                        "isCorrect": false
                  }
            ],
            "explanation": "黄胸鹀繁殖于中国东北及俄罗斯西伯利亚，越冬于东南沿海和东南亚。"
      },
            {
            "id": "hab-mangrove-1-q9",
            "type": "fill",
            "bird": "黑翅长脚鹬",
            "source": "spot-special",
            "text": "填空：黑翅长脚鹬营巢于开阔湖边的___地或草地上",
            "image": null,
            "correctAnswer": "沼泽",
            "explanation": "黑翅长脚鹬营巢于开阔湖边的沼泽地或草地上，用苇茎枯草构筑碟状巢。"
      },
            {
            "id": "hab-mangrove-1-q10",
            "type": "choice",
            "bird": null,
            "source": "spot-special",
            "text": "福田红树林生态公园与香港哪个自然保护区一河之隔、同属深圳湾生态核心？",
            "image": null,
            "options": [
                  {
                        "id": "A",
                        "text": "米埔自然保护区",
                        "isCorrect": true
                  },
                  {
                        "id": "B",
                        "text": "大屿山郊野公园",
                        "isCorrect": false
                  },
                  {
                        "id": "C",
                        "text": "西贡郊野公园",
                        "isCorrect": false
                  },
                  {
                        "id": "D",
                        "text": "城门水塘",
                        "isCorrect": false
                  }
            ],
            "explanation": "福田红树林生态公园与香港米埔自然保护区一河之隔，同属深圳湾生态系统核心。"
      },
            {
            "id": "hab-mangrove-1-q11",
            "type": "choice",
            "bird": null,
            "source": "spot-special",
            "text": "福田红树林生态公园的观鸟最佳时期是？",
            "image": null,
            "options": [
                  {
                        "id": "A",
                        "text": "全年皆宜，春秋迁徙季节最佳",
                        "isCorrect": true
                  },
                  {
                        "id": "B",
                        "text": "仅盛夏两周",
                        "isCorrect": false
                  },
                  {
                        "id": "C",
                        "text": "仅寒冬",
                        "isCorrect": false
                  },
                  {
                        "id": "D",
                        "text": "没有规律",
                        "isCorrect": false
                  }
            ],
            "explanation": "福田红树林全年皆宜观鸟，春秋迁徙季节最佳——过境旅鸟和越冬水鸟轮番登场。"
      },
            {
            "id": "hab-mangrove-1-q12",
            "type": "choice",
            "bird": "黑翅长脚鹬",
            "source": "image-feature",
            "text": "图中涉禽喙黑细长笔直、双腿殷红细长如踩高跷——它是谁？",
            image: BIRD_IMAGE_MAP['黑翅长脚鹬'],
            "options": [
                  {
                        "id": "A",
                        "text": "黑翅长脚鹬",
                        "isCorrect": true
                  },
                  {
                        "id": "B",
                        "text": "反嘴鹬",
                        "isCorrect": false
                  },
                  {
                        "id": "C",
                        "text": "弯嘴滨鹬",
                        "isCorrect": false
                  },
                  {
                        "id": "D",
                        "text": "红嘴鸥",
                        "isCorrect": false
                  }
            ],
            "explanation": "黑翅长脚鹬别名红腿娘子，黑色细长翅配殷红长腿，是湿地里最优雅的模特。"
      }
    ]
  },
  { id: "hab-mangrove-2", topicId: "hab-mangrove", name: "福田红树林·过客与留居", order: 2, anchorSpot: "福田红树林生态公园",
    questions: [
      {
            "id": "hab-mangrove-2-q1",
            "type": "choice",
            "bird": "弯嘴滨鹬",
            "source": "image-feature",
            "text": "图中鹬类的喙细长、明显向下弯曲，它是谁？",
            image: BIRD_IMAGE_MAP['弯嘴滨鹬'],
            "options": [
                  {
                        "id": "A",
                        "text": "弯嘴滨鹬",
                        "isCorrect": true
                  },
                  {
                        "id": "B",
                        "text": "反嘴鹬",
                        "isCorrect": false
                  },
                  {
                        "id": "C",
                        "text": "黑翅长脚鹬",
                        "isCorrect": false
                  },
                  {
                        "id": "D",
                        "text": "青脚鹬",
                        "isCorrect": false
                  }
            ],
            "explanation": "弯嘴滨鹬是小型涉禽，喙细长且明显向下弯曲，在深圳多为迁徙过境的旅鸟。"
      },
            {
            "id": "hab-mangrove-2-q2",
            "type": "choice",
            "bird": "白肩雕",
            "source": "spot-special",
            "text": "白肩雕通常在哪里营巢？",
            "image": null,
            "options": [
                  {
                        "id": "A",
                        "text": "森林中高大树木上",
                        "isCorrect": true
                  },
                  {
                        "id": "B",
                        "text": "芦苇丛深处",
                        "isCorrect": false
                  },
                  {
                        "id": "C",
                        "text": "悬崖岩壁缝隙",
                        "isCorrect": false
                  },
                  {
                        "id": "D",
                        "text": "房屋屋檐下",
                        "isCorrect": false
                  }
            ],
            "explanation": "白肩雕繁殖期营巢于森林中高大树木上，窝卵数2-3枚，雌雄亲鸟轮流孵化。"
      },
            {
            "id": "hab-mangrove-2-q3",
            "type": "choice",
            "bird": "黄胸鹀",
            "source": "spot-special",
            "text": "黄胸鹀非繁殖期（迁徙和冬季）的集群有什么特点？",
            "image": null,
            "options": [
                  {
                        "id": "A",
                        "text": "集成数百至数千只大群",
                        "isCorrect": true
                  },
                  {
                        "id": "B",
                        "text": "严格单独活动",
                        "isCorrect": false
                  },
                  {
                        "id": "C",
                        "text": "只以雌雄成对活动",
                        "isCorrect": false
                  },
                  {
                        "id": "D",
                        "text": "固定三只一组",
                        "isCorrect": false
                  }
            ],
            "explanation": "黄胸鹀非繁殖期集成数百至数千只大群，最多可达7000只，迁徙季覆盖华南。"
      },
            {
            "id": "hab-mangrove-2-q4",
            "type": "fill",
            "bird": "弯嘴滨鹬",
            "source": "spot-special",
            "text": "填空：弯嘴滨鹬繁殖于西伯利亚北部，越冬远赴非洲、南亚和___",
            "image": null,
            "correctAnswer": "澳大利亚",
            "explanation": "弯嘴滨鹬繁殖于西伯利亚北部，越冬远赴非洲、南亚和澳大利亚，是长距离旅行家。"
      },
            {
            "id": "hab-mangrove-2-q5",
            "type": "choice",
            "bird": "黑翅长脚鹬",
            "source": "spot-special",
            "text": "黑翅长脚鹬的孵化期大约多少天？",
            "image": null,
            "options": [
                  {
                        "id": "A",
                        "text": "16-18 天",
                        "isCorrect": true
                  },
                  {
                        "id": "B",
                        "text": "43-45 天",
                        "isCorrect": false
                  },
                  {
                        "id": "C",
                        "text": "3 天",
                        "isCorrect": false
                  },
                  {
                        "id": "D",
                        "text": "60 天",
                        "isCorrect": false
                  }
            ],
            "explanation": "黑翅长脚鹬窝卵 4 枚，孵化期 16-18 天，雌雄亲鸟轮流孵卵。"
      },
            {
            "id": "hab-mangrove-2-q6",
            "type": "choice",
            "bird": "白肩雕",
            "source": "spot-special",
            "text": "白肩雕的孵化期大约多少天？",
            "image": null,
            "options": [
                  {
                        "id": "A",
                        "text": "43-45 天",
                        "isCorrect": true
                  },
                  {
                        "id": "B",
                        "text": "10-12 天",
                        "isCorrect": false
                  },
                  {
                        "id": "C",
                        "text": "3-5 天",
                        "isCorrect": false
                  },
                  {
                        "id": "D",
                        "text": "80 天",
                        "isCorrect": false
                  }
            ],
            "explanation": "白肩雕窝卵 2-3 枚，孵化期长达 43-45 天，雏鸟为晚成鸟。"
      },
            {
            "id": "hab-mangrove-2-q7",
            "type": "choice",
            "bird": "黄胸鹀",
            "source": "spot-special",
            "text": "黄胸鹀的食性有什么季节变化？",
            "image": null,
            "options": [
                  {
                        "id": "A",
                        "text": "繁殖期主食昆虫及幼虫，迁徙期以谷物、草籽和果实为主",
                        "isCorrect": true
                  },
                  {
                        "id": "B",
                        "text": "四季都只吃花蜜",
                        "isCorrect": false
                  },
                  {
                        "id": "C",
                        "text": "全年只捕食鱼类",
                        "isCorrect": false
                  },
                  {
                        "id": "D",
                        "text": "没有变化",
                        "isCorrect": false
                  }
            ],
            "explanation": "黄胸鹀繁殖期主食昆虫及幼虫，迁徙期改以谷物、草籽和果实为主。"
      },
            {
            "id": "hab-mangrove-2-q8",
            "type": "choice",
            "bird": "弯嘴滨鹬",
            "source": "spot-special",
            "text": "弯嘴滨鹬的繁殖地在哪里？",
            "image": null,
            "options": [
                  {
                        "id": "A",
                        "text": "西伯利亚北部海岸冻原地带",
                        "isCorrect": true
                  },
                  {
                        "id": "B",
                        "text": "深圳湾滩涂",
                        "isCorrect": false
                  },
                  {
                        "id": "C",
                        "text": "澳大利亚沿海",
                        "isCorrect": false
                  },
                  {
                        "id": "D",
                        "text": "非洲东部",
                        "isCorrect": false
                  }
            ],
            "explanation": "弯嘴滨鹬繁殖期主要栖息于西伯利亚北部海岸冻原，尤其喜欢苔藓湿地。"
      },
            {
            "id": "hab-mangrove-2-q9",
            "type": "choice",
            "bird": "黄胸鹀",
            "source": "image-feature",
            "text": "图中小鸟头顶黑色、胸前鲜黄并带栗色横带——它是谁？",
            image: BIRD_IMAGE_MAP['黄胸鹀'],
            "options": [
                  {
                        "id": "A",
                        "text": "黄胸鹀",
                        "isCorrect": true
                  },
                  {
                        "id": "B",
                        "text": "红耳鹎",
                        "isCorrect": false
                  },
                  {
                        "id": "C",
                        "text": "暗绿绣眼鸟",
                        "isCorrect": false
                  },
                  {
                        "id": "D",
                        "text": "树麻雀",
                        "isCorrect": false
                  }
            ],
            "explanation": "黄胸鹀雄鸟下体鲜黄、胸部具深栗色横带，别名禾花雀，是国家一级保护动物。"
      },
            {
            "id": "hab-mangrove-2-q10",
            "type": "fill",
            "bird": null,
            "source": "spot-special",
            "text": "填空：保护区内鸟类活动最频繁的时段是日出后 2 小时和日落前___小时",
            "image": null,
            "correctAnswer": "2",
            "explanation": "保护区贴士：鸟类活动最频繁的时间是日出后 2 小时和日落前 2 小时。"
      },
            {
            "id": "hab-mangrove-2-q11",
            "type": "choice",
            "bird": null,
            "source": "spot-special",
            "text": "内伶仃福田自然保护区的最佳观鸟期是？",
            "image": null,
            "options": [
                  {
                        "id": "A",
                        "text": "每年11月至次年3月，候鸟数量达到峰值",
                        "isCorrect": true
                  },
                  {
                        "id": "B",
                        "text": "盛夏 7-8 月",
                        "isCorrect": false
                  },
                  {
                        "id": "C",
                        "text": "无固定时间",
                        "isCorrect": false
                  },
                  {
                        "id": "D",
                        "text": "仅梅雨季",
                        "isCorrect": false
                  }
            ],
            "explanation": "内伶仃福田保护区每年11月至次年3月为最佳观鸟期，此时候鸟数量达到峰值。"
      },
            {
            "id": "hab-mangrove-2-q12",
            "type": "choice",
            "bird": null,
            "source": "spot-special",
            "text": "参观福田红树林生态公园，正确的做法是？",
            "image": null,
            "options": [
                  {
                        "id": "A",
                        "text": "提前预约入园，准时到达，保持安静不投喂",
                        "isCorrect": true
                  },
                  {
                        "id": "B",
                        "text": "无需预约，随时大声进入",
                        "isCorrect": false
                  },
                  {
                        "id": "C",
                        "text": "投喂食物吸引鸟类",
                        "isCorrect": false
                  },
                  {
                        "id": "D",
                        "text": "离开指定路径深入滩涂",
                        "isCorrect": false
                  }
            ],
            "explanation": "福田红树林贴士：必须提前预约入园并准时到达；园内保持安静，不投喂鸟类。"
      }
    ]
  },
  { id: "hab-reservoir-1", topicId: "hab-reservoir", name: "西丽湖·水面游泳好手", order: 1, anchorSpot: "西丽湖",
    questions: [
      {
            "id": "hab-reservoir-1-q1",
            "type": "choice",
            "bird": "小䴙䴘",
            "source": "image-feature",
            "text": "图中水鸟体形圆胖、尾短不显，善于潜水，俗称\"水葫芦\"——它是谁？",
            "image": "https://bkimg.cdn.bcebos.com/pic/5d6034a85edf8db1cb13cb110a79ca54564e9258de36?x-bce-process=image/format,f_auto/resize,w_480",
            "options": [
                  {
                        "id": "A",
                        "text": "小䴙䴘",
                        "isCorrect": true
                  },
                  {
                        "id": "B",
                        "text": "凤头䴙䴘",
                        "isCorrect": false
                  },
                  {
                        "id": "C",
                        "text": "白胸苦恶鸟",
                        "isCorrect": false
                  },
                  {
                        "id": "D",
                        "text": "普通翠鸟",
                        "isCorrect": false
                  }
            ],
            "explanation": "小䴙䴘是水库湖泊常见的小型游禽，受惊时会瞬间潜水消失，俗称\"水葫芦\"。"
      },
      {
            "id": "hab-reservoir-1-q2",
            "type": "choice",
            "bird": "夜鹭",
            "source": "spot-special",
            "text": "夜鹭的得名源于什么？",
            "image": null,
            "options": [
                  {
                        "id": "A",
                        "text": "多在晨昏和夜间活动",
                        "isCorrect": true
                  },
                  {
                        "id": "B",
                        "text": "羽毛颜色像夜空",
                        "isCorrect": false
                  },
                  {
                        "id": "C",
                        "text": "来自一首古诗词",
                        "isCorrect": false
                  },
                  {
                        "id": "D",
                        "text": "鸣声像夜莺",
                        "isCorrect": false
                  }
            ],
            "explanation": "夜鹭白天隐蔽休息，晨昏和夜间才出来觅食，\"夜\"字正是它作息的写照。"
      },
      {
            "id": "hab-reservoir-1-q3",
            "type": "choice",
            "bird": "白胸翡翠",
            "source": "spot-special",
            "text": "白胸翡翠还有什么别名？",
            "image": null,
            "options": [
                  {
                        "id": "A",
                        "text": "白喉翠鸟",
                        "isCorrect": true
                  },
                  {
                        "id": "B",
                        "text": "水葫芦",
                        "isCorrect": false
                  },
                  {
                        "id": "C",
                        "text": "红腿娘子",
                        "isCorrect": false
                  },
                  {
                        "id": "D",
                        "text": "长尾山鹊",
                        "isCorrect": false
                  }
            ],
            "explanation": "白胸翡翠别名\"白喉翠鸟\"，胸部纯白，是深圳水域色彩最艳的翡翠之一。"
      },
      {
            "id": "hab-reservoir-1-q4",
            "type": "choice",
            "bird": "夜鹭",
            "source": "spot-special",
            "text": "夜鹭白天通常在哪里休息？",
            "image": null,
            "options": [
                  {
                        "id": "A",
                        "text": "隐蔽在林间休息，晨昏和夜间才出来觅食",
                        "isCorrect": true
                  },
                  {
                        "id": "B",
                        "text": "一直在水面游动",
                        "isCorrect": false
                  },
                  {
                        "id": "C",
                        "text": "站在最显眼的枝头",
                        "isCorrect": false
                  },
                  {
                        "id": "D",
                        "text": "钻进水里睡觉",
                        "isCorrect": false
                  }
            ],
            "explanation": "夜鹭白天隐蔽在林间休息，晨昏和夜间才外出觅食——所以白天见到它多半在打盹。"
      },
      {
            "id": "hab-reservoir-1-q5",
            "type": "choice",
            "bird": "苍鹭",
            "source": "spot-special",
            "text": "苍鹭还有什么别名？",
            "image": null,
            "options": [
                  {
                        "id": "A",
                        "text": "老等、青庄",
                        "isCorrect": true
                  },
                  {
                        "id": "B",
                        "text": "水鸽子",
                        "isCorrect": false
                  },
                  {
                        "id": "C",
                        "text": "高髻冠",
                        "isCorrect": false
                  },
                  {
                        "id": "D",
                        "text": "红腿娘子",
                        "isCorrect": false
                  }
            ],
            "explanation": "苍鹭别名\"老等\"——常静立水边一动不动等鱼游近，\"等\"功了得。"
      },
      {
            "id": "hab-reservoir-1-q6",
            "type": "choice",
            "bird": "大白鹭",
            "source": "spot-special",
            "text": "大白鹭还有什么别名？",
            "image": null,
            "options": [
                  {
                        "id": "A",
                        "text": "白庄、公子、白洼",
                        "isCorrect": true
                  },
                  {
                        "id": "B",
                        "text": "黑面鹭",
                        "isCorrect": false
                  },
                  {
                        "id": "C",
                        "text": "水骆驼",
                        "isCorrect": false
                  },
                  {
                        "id": "D",
                        "text": "燕尾太阳鸟",
                        "isCorrect": false
                  }
            ],
            "explanation": "大白鹭别名白庄、公子、白洼——通体乳白、体态优雅的大中型涉禽。"
      },
      {
            "id": "hab-reservoir-1-q7",
            "type": "choice",
            "bird": "白胸翡翠",
            "source": "image-feature",
            "text": "图中翠鸟胸部纯白、背体蓝色艳丽——它是谁？",
            image: BIRD_IMAGE_MAP['白胸翡翠'],
            "options": [
                  {
                        "id": "A",
                        "text": "白胸翡翠",
                        "isCorrect": true
                  },
                  {
                        "id": "B",
                        "text": "普通翠鸟",
                        "isCorrect": false
                  },
                  {
                        "id": "C",
                        "text": "蓝翡翠",
                        "isCorrect": false
                  },
                  {
                        "id": "D",
                        "text": "暗绿绣眼鸟",
                        "isCorrect": false
                  }
            ],
            "explanation": "白胸翡翠别名白喉翠鸟，颏喉和胸部纯白，与普通翠鸟的小蓝身明显不同。"
      },
      {
            "id": "hab-reservoir-1-q8",
            "type": "choice",
            "bird": "蓝翡翠",
            "source": "spot-special",
            "text": "蓝翡翠主要以什么为食？",
            "image": null,
            "options": [
                  {
                        "id": "A",
                        "text": "小鱼、虾、蟹、水生昆虫，也食小型蛙类和蜥蜴",
                        "isCorrect": true
                  },
                  {
                        "id": "B",
                        "text": "谷物种子",
                        "isCorrect": false
                  },
                  {
                        "id": "C",
                        "text": "花蜜",
                        "isCorrect": false
                  },
                  {
                        "id": "D",
                        "text": "水草",
                        "isCorrect": false
                  }
            ],
            "explanation": "蓝翡翠是肉食性翠鸟，主食小鱼虾蟹，也捕食小型蛙类和蜥蜴。"
      },
      {
            "id": "hab-reservoir-1-q9",
            "type": "choice",
            "bird": "凤头䴙䴘",
            "source": "spot-special",
            "text": "凤头䴙䴘常出现在哪种水域？",
            "image": null,
            "options": [
                  {
                        "id": "A",
                        "text": "湖泊、水塘、沼泽和河口等开阔水面",
                        "isCorrect": true
                  },
                  {
                        "id": "B",
                        "text": "高山雪线附近",
                        "isCorrect": false
                  },
                  {
                        "id": "C",
                        "text": "茂密阔叶林深处",
                        "isCorrect": false
                  },
                  {
                        "id": "D",
                        "text": "城市高楼之间",
                        "isCorrect": false
                  }
            ],
            "explanation": "凤头䴙䴘成对或集成小群活动于开阔水面又长有芦苇水草的湖泊中，极善水性。"
      },
      {
            "id": "hab-reservoir-1-q10",
            "type": "fill",
            "bird": "小白鹭",
            "source": "spot-special",
            "text": "填空：小白鹭繁殖期每次产卵___枚",
            "image": null,
            "correctAnswer": "3-5",
            "explanation": "小白鹭繁殖期集中在3-7月，每次产卵3-5枚，由雌雄轮流孵卵约23天。"
      },
      {
        "id": "hab-reservoir-1-q11",
        "type": "choice",
        "bird": "白胸苦恶鸟",
        "source": "habitat",
        "text": "白胸苦恶鸟在深圳属于哪种居留型？",
        "image": null,
        "options": [
          {
            "id": "A",
            "text": "留鸟",
            "isCorrect": true
          },
          {
            "id": "B",
            "text": "冬候鸟",
            "isCorrect": false
          },
          {
            "id": "C",
            "text": "夏候鸟",
            "isCorrect": false
          },
          {
            "id": "D",
            "text": "旅鸟",
            "isCorrect": false
          }
        ],
        "explanation": "白胸苦恶鸟是深圳的留鸟，栖息于湿地海岸、水库湖泊等生境；在农田活动时主要以农业害虫为食。"
      },
      {
        "id": "hab-reservoir-1-q12",
        "type": "choice",
        "bird": null,
        "source": "spot-special",
        "text": "西丽湖贴士提醒，迁徙季在水边可以留意什么？",
        "image": null,
        "options": [
          {
            "id": "A",
            "text": "林缘过境鸟",
            "isCorrect": true
          },
          {
            "id": "B",
            "text": "高山雪线上的猛禽",
            "isCorrect": false
          },
          {
            "id": "C",
            "text": "深海海鸟",
            "isCorrect": false
          },
          {
            "id": "D",
            "text": "沙漠鸟类",
            "isCorrect": false
          }
        ],
        "explanation": "西丽湖贴士：清晨和冬季水鸟活动较活跃；迁徙季可留意林缘过境鸟。"
      }
    ]
  },
  { id: "hab-reservoir-2", topicId: "hab-reservoir", name: "西丽湖·岸边守望者", order: 2, anchorSpot: "西丽湖",
    questions: [
      {
            "id": "hab-reservoir-2-q1",
            "type": "choice",
            "bird": "夜鹭",
            "source": "spot-special",
            "text": "夜鹭一窝通常产几枚卵？",
            "image": null,
            "options": [
                  {
                        "id": "A",
                        "text": "3-8枚",
                        "isCorrect": true
                  },
                  {
                        "id": "B",
                        "text": "1枚",
                        "isCorrect": false
                  },
                  {
                        "id": "C",
                        "text": "9-10枚",
                        "isCorrect": false
                  },
                  {
                        "id": "D",
                        "text": "12枚以上",
                        "isCorrect": false
                  }
            ],
            "explanation": "夜鹭窝卵数3-8枚，常在近水的树上集群营巢，形成\"鹭巢林\"。"
      },
      {
            "id": "hab-reservoir-2-q2",
            "type": "choice",
            "bird": "夜鹭",
            "source": "spot-special",
            "text": "在西丽湖观鸟，正确的做法是？",
            "image": null,
            "options": [
                  {
                        "id": "A",
                        "text": "仅在开放碧道观鸟，不进入水源保护区",
                        "isCorrect": true
                  },
                  {
                        "id": "B",
                        "text": "进入水源保护区近距离观察",
                        "isCorrect": false
                  },
                  {
                        "id": "C",
                        "text": "划船到湖心看鸟巢",
                        "isCorrect": false
                  },
                  {
                        "id": "D",
                        "text": "夜间带强光灯探湖",
                        "isCorrect": false
                  }
            ],
            "explanation": "西丽湖是水源保护区：观鸟请在开放碧道进行，不进入保护区和管理设施。"
      },
      {
            "id": "hab-reservoir-2-q3",
            "type": "fill",
            "bird": "白胸翡翠",
            "source": "spot-special",
            "text": "填空：白胸翡翠的别名是\"白喉___\"",
            "correctAnswer": "翠鸟",
            "alternatives": [
                  "翠鸟"
            ],
            "explanation": "白胸翡翠别名\"白喉翠鸟\"，颏喉和胸部的纯白色是它的标志。",
            "image": null
      },
      {
            "id": "hab-reservoir-2-q4",
            "type": "fill",
            "bird": "苍鹭",
            "source": "spot-special",
            "text": "填空：苍鹭的窝卵数为___枚，卵呈蓝绿色",
            "image": null,
            "correctAnswer": "3-6",
            "explanation": "苍鹭窝卵数3-6枚，卵蓝绿色，孵化期约25天。"
      },
      {
            "id": "hab-reservoir-2-q5",
            "type": "fill",
            "bird": "大白鹭",
            "source": "spot-special",
            "text": "填空：大白鹭的窝卵数为___枚",
            "image": null,
            "correctAnswer": "3-4",
            "explanation": "大白鹭窝卵数3-4枚，雌雄亲鸟共同孵卵育雏。"
      },
      {
            "id": "hab-reservoir-2-q6",
            "type": "choice",
            "bird": "苍鹭",
            "source": "image-feature",
            "text": "图中大型涉禽灰身白腹、头顶两侧有黑色辫状羽冠——它是谁？",
            image: BIRD_IMAGE_MAP['苍鹭'],
            "options": [
                  {
                        "id": "A",
                        "text": "苍鹭",
                        "isCorrect": true
                  },
                  {
                        "id": "B",
                        "text": "大白鹭",
                        "isCorrect": false
                  },
                  {
                        "id": "C",
                        "text": "夜鹭",
                        "isCorrect": false
                  },
                  {
                        "id": "D",
                        "text": "池鹭",
                        "isCorrect": false
                  }
            ],
            "explanation": "苍鹭过眼纹黑色、黑色羽冠如辫子，是\"守株待兔\"式捕鱼的高手。"
      },
      {
            "id": "hab-reservoir-2-q7",
            "type": "choice",
            "bird": "小白鹭",
            "source": "image-feature",
            "text": "图中白鹭体羽全白、腿黑色、趾黄绿色——它是谁？",
            image: BIRD_IMAGE_MAP['小白鹭'],
            "options": [
                  {
                        "id": "A",
                        "text": "小白鹭",
                        "isCorrect": true
                  },
                  {
                        "id": "B",
                        "text": "大白鹭",
                        "isCorrect": false
                  },
                  {
                        "id": "C",
                        "text": "夜鹭",
                        "isCorrect": false
                  },
                  {
                        "id": "D",
                        "text": "苍鹭",
                        "isCorrect": false
                  }
            ],
            "explanation": "小白鹭通体乳白、黑嘴黑腿黄脚趾，繁殖期还有两条辫状饰羽。"
      },
      {
            "id": "hab-reservoir-2-q8",
            "type": "choice",
            "bird": "小䴙䴘",
            "source": "spot-special",
            "text": "小䴙䴘的巢有什么特别之处？",
            "image": null,
            "options": [
                  {
                        "id": "A",
                        "text": "建造浮巢，材料是水生植物的叶子，能随水位涨落漂起",
                        "isCorrect": true
                  },
                  {
                        "id": "B",
                        "text": "在悬崖峭壁筑巢",
                        "isCorrect": false
                  },
                  {
                        "id": "C",
                        "text": "占用其他鸟的旧巢",
                        "isCorrect": false
                  },
                  {
                        "id": "D",
                        "text": "在沙地上挖浅坑",
                        "isCorrect": false
                  }
            ],
            "explanation": "小䴙䴘建造浮巢，材料是水生植物的叶子，能随水位上涨漂起，帮助卵孵化。"
      },
      {
        "id": "hab-reservoir-2-q9",
        "type": "choice",
        "bird": "白胸苦恶鸟",
        "source": "spot-special",
        "text": "白胸苦恶鸟主要以什么为食？",
        "image": null,
        "options": [
          {
            "id": "A",
            "text": "农业害虫",
            "isCorrect": true
          },
          {
            "id": "B",
            "text": "花蜜",
            "isCorrect": false
          },
          {
            "id": "C",
            "text": "谷物种子",
            "isCorrect": false
          },
          {
            "id": "D",
            "text": "小型鼠类",
            "isCorrect": false
          }
        ],
        "explanation": "「白胸苦恶鸟在农田活动时主要以农业害虫为食，对农业虫害的防治有一定益处。」虽然也取食少量农作物，但所占比例较少。"
      },
      {
        "id": "hab-reservoir-2-q10",
        "type": "choice",
        "bird": null,
        "source": "spot-special",
        "text": "铁岗水库贴士：观鸟时严禁做什么？",
        "image": null,
        "options": [
          {
            "id": "A",
            "text": "进入水库管理区、下水或投喂",
            "isCorrect": true
          },
          {
            "id": "B",
            "text": "在开放公共区域观鸟",
            "isCorrect": false
          },
          {
            "id": "C",
            "text": "用望远镜远距离观察",
            "isCorrect": false
          },
          {
            "id": "D",
            "text": "沿开放步道行走",
            "isCorrect": false
          }
        ],
        "explanation": "铁岗水库贴士：只在开放公共区域观鸟，严禁进入水库管理区、下水或投喂。"
      },
      {
        "id": "hab-reservoir-2-q11",
        "type": "choice",
        "bird": null,
        "source": "spot-special",
        "text": "九围湿地公园贴士：观鸟时应遵循什么？",
        "image": null,
        "options": [
          {
            "id": "A",
            "text": "沿开放栈道观鸟，勿下水、垂钓或进入水源保护区",
            "isCorrect": true
          },
          {
            "id": "B",
            "text": "可随意下水拍照",
            "isCorrect": false
          },
          {
            "id": "C",
            "text": "可进入水源保护区",
            "isCorrect": false
          },
          {
            "id": "D",
            "text": "可在栈道外垂钓",
            "isCorrect": false
          }
        ],
        "explanation": "九围湿地贴士：沿开放栈道观鸟，勿下水、垂钓或进入水源保护区域。"
      },
      {
        "id": "hab-reservoir-2-q12",
        "type": "choice",
        "bird": null,
        "source": "spot-special",
        "text": "东湖公园贴士建议怎样观察鸟类？",
        "image": null,
        "options": [
          {
            "id": "A",
            "text": "沿湖边绿道行走，动静结合观察",
            "isCorrect": true
          },
          {
            "id": "B",
            "text": "翻越围栏到湖心",
            "isCorrect": false
          },
          {
            "id": "C",
            "text": "投喂聚集鸟群",
            "isCorrect": false
          },
          {
            "id": "D",
            "text": "夜间探湖",
            "isCorrect": false
          }
        ],
        "explanation": "东湖贴士：建议沿湖边绿道行走，动静结合观察鸟类；湖区蚊虫较多注意防护。"
      }
    ]
  },
  { id: "hab-forest-1", topicId: "hab-forest", name: "仙湖·林间枝头（上）", order: 1, anchorSpot: "仙湖植物园",
    questions: [
      {
            "id": "hab-forest-1-q1",
            "type": "choice",
            "bird": "叉尾太阳鸟",
            "source": "image-feature",
            "text": "图中雄鸟喉胸绛红、中央尾羽针状延长如燕尾，它是谁？",
            "image": "https://bkimg.cdn.bcebos.com/pic/5366d0160924ab188ffb15e033fae6cd7a890b73?x-bce-process=image/format,f_auto/resize,w_480",
            "options": [
                  {
                        "id": "A",
                        "text": "叉尾太阳鸟",
                        "isCorrect": true
                  },
                  {
                        "id": "B",
                        "text": "暗绿绣眼鸟",
                        "isCorrect": false
                  },
                  {
                        "id": "C",
                        "text": "赤红山椒鸟",
                        "isCorrect": false
                  },
                  {
                        "id": "D",
                        "text": "红耳鹎",
                        "isCorrect": false
                  }
            ],
            "explanation": "叉尾太阳鸟是深圳最小的鸟之一，雄鸟喉胸绛红，中央尾羽延长似燕尾，故别名\"燕尾太阳鸟\"。"
      },
      {
            "id": "hab-forest-1-q2",
            "type": "choice",
            "bird": "叉尾太阳鸟",
            "source": "spot-special",
            "text": "叉尾太阳鸟主要以什么为食？",
            "image": null,
            "options": [
                  {
                        "id": "A",
                        "text": "花蜜和其他植物分泌物",
                        "isCorrect": true
                  },
                  {
                        "id": "B",
                        "text": "小型鱼类",
                        "isCorrect": false
                  },
                  {
                        "id": "C",
                        "text": "谷物种子",
                        "isCorrect": false
                  },
                  {
                        "id": "D",
                        "text": "鼠类和鸟蛋",
                        "isCorrect": false
                  }
            ],
            "explanation": "叉尾太阳鸟主食花蜜，常悬停在花前取食，被称为\"东方蜂鸟\"，兼食昆虫。"
      },
      {
            "id": "hab-forest-1-q3",
            "type": "choice",
            "bird": "赤红山椒鸟",
            "source": "spot-special",
            "text": "哪种林鸟雄鸟腰羽赤红、常成小群在树冠活动，俗名\"红十字鸟\"？",
            "image": null,
            "options": [
                  {
                        "id": "A",
                        "text": "赤红山椒鸟",
                        "isCorrect": true
                  },
                  {
                        "id": "B",
                        "text": "红耳鹎",
                        "isCorrect": false
                  },
                  {
                        "id": "C",
                        "text": "朱背啄花鸟",
                        "isCorrect": false
                  },
                  {
                        "id": "D",
                        "text": "红嘴蓝鹊",
                        "isCorrect": false
                  }
            ],
            "explanation": "赤红山椒鸟雄鸟腰和尾上覆羽赤红色，成群飞行时像树冠间撒落的红色\"山椒\"。"
      },
      {
            "id": "hab-forest-1-q4",
            "type": "choice",
            "bird": "红耳鹎",
            "source": "spot-special",
            "text": "红耳鹎还有什么别名？",
            "image": null,
            "options": [
                  {
                        "id": "A",
                        "text": "高髻冠",
                        "isCorrect": true
                  },
                  {
                        "id": "B",
                        "text": "长尾山鹊",
                        "isCorrect": false
                  },
                  {
                        "id": "C",
                        "text": "绣眼",
                        "isCorrect": false
                  },
                  {
                        "id": "D",
                        "text": "水骆驼",
                        "isCorrect": false
                  }
            ],
            "explanation": "红耳鹎别名\"高髻冠\"——黑色冠羽高高耸起像发髻。"
      },
      {
            "id": "hab-forest-1-q5",
            "type": "choice",
            "bird": "暗绿绣眼鸟",
            "source": "spot-special",
            "text": "暗绿绣眼鸟还有什么别名？",
            "image": null,
            "options": [
                  {
                        "id": "A",
                        "text": "绣眼",
                        "isCorrect": true
                  },
                  {
                        "id": "B",
                        "text": "燕尾太阳鸟",
                        "isCorrect": false
                  },
                  {
                        "id": "C",
                        "text": "高髻冠",
                        "isCorrect": false
                  },
                  {
                        "id": "D",
                        "text": "黑面鹭",
                        "isCorrect": false
                  }
            ],
            "explanation": "暗绿绣眼鸟别名\"绣眼\"——白色眼圈像绣了一圈线。"
      },
      {
            "id": "hab-forest-1-q6",
            "type": "choice",
            "bird": "黑鸢",
            "source": "spot-special",
            "text": "黑鸢主要以什么为食？",
            "image": null,
            "options": [
                  {
                        "id": "A",
                        "text": "食性很广：小鸟、鼠类、蛙、鱼、昆虫甚至动物腐尸",
                        "isCorrect": true
                  },
                  {
                        "id": "B",
                        "text": "只吃花蜜",
                        "isCorrect": false
                  },
                  {
                        "id": "C",
                        "text": "只吃谷物",
                        "isCorrect": false
                  },
                  {
                        "id": "D",
                        "text": "只吃水草",
                        "isCorrect": false
                  }
            ],
            "explanation": "黑鸢是适应性极强的猛禽，食性极广，也常在城市上空盘旋觅食。"
      },
      {
            "id": "hab-forest-1-q7",
            "type": "fill",
            "bird": "池鹭",
            "source": "spot-special",
            "text": "填空：池鹭主要以小鱼、蛙类和___为食",
            "image": null,
            "correctAnswer": "昆虫",
            "options": [
                  {
                        "id": "A",
                        "text": "小鱼、蛙类和昆虫",
                        "isCorrect": true
                  },
                  {
                        "id": "B",
                        "text": "花蜜",
                        "isCorrect": false
                  },
                  {
                        "id": "C",
                        "text": "谷物草籽",
                        "isCorrect": false
                  },
                  {
                        "id": "D",
                        "text": "松果",
                        "isCorrect": false
                  }
            ],
            "explanation": "池鹭常在稻田、池塘边守候，主要以小鱼、蛙类和昆虫为食。"
      },
      {
            "id": "hab-forest-1-q8",
            "type": "choice",
            "bird": "赤红山椒鸟",
            "source": "image-feature",
            "text": "图中雄鸟腰羽赤红、成小群在树冠活动——它是谁？",
            image: BIRD_IMAGE_MAP['赤红山椒鸟'],
            "options": [
                  {
                        "id": "A",
                        "text": "赤红山椒鸟",
                        "isCorrect": true
                  },
                  {
                        "id": "B",
                        "text": "朱背啄花鸟",
                        "isCorrect": false
                  },
                  {
                        "id": "C",
                        "text": "红耳鹎",
                        "isCorrect": false
                  },
                  {
                        "id": "D",
                        "text": "叉尾太阳鸟",
                        "isCorrect": false
                  }
            ],
            "explanation": "赤红山椒鸟雄鸟腰羽赤红色，成群翻飞时如树冠间跳动的\"红色山椒\"。"
      },
      {
            "id": "hab-forest-1-q9",
            "type": "choice",
            "bird": "叉尾太阳鸟",
            "source": "spot-special",
            "text": "叉尾太阳鸟还有什么别名？",
            "image": null,
            "options": [
                  {
                        "id": "A",
                        "text": "燕尾太阳鸟",
                        "isCorrect": true
                  },
                  {
                        "id": "B",
                        "text": "水葫芦",
                        "isCorrect": false
                  },
                  {
                        "id": "C",
                        "text": "老等",
                        "isCorrect": false
                  },
                  {
                        "id": "D",
                        "text": "黑面鹭",
                        "isCorrect": false
                  }
            ],
            "explanation": "叉尾太阳鸟中央尾羽似燕尾，别名\"燕尾太阳鸟\"，也因吸食花蜜被称为\"东方蜂鸟\"。"
      },
      {
            "id": "hab-forest-1-q10",
            "type": "fill",
            "bird": "红嘴蓝鹊",
            "source": "spot-special",
            "text": "填空：红嘴蓝鹊主要以___和植物果实与种子为食",
            "image": null,
            "correctAnswer": "昆虫",
            "options": [
                  {
                        "id": "A",
                        "text": "昆虫和植物果实与种子",
                        "isCorrect": true
                  },
                  {
                        "id": "B",
                        "text": "只吃小鱼",
                        "isCorrect": false
                  },
                  {
                        "id": "C",
                        "text": "只吃花蜜",
                        "isCorrect": false
                  },
                  {
                        "id": "D",
                        "text": "谷物和菜叶",
                        "isCorrect": false
                  }
            ],
            "explanation": "红嘴蓝鹊食性较杂，主要以昆虫和植物果实与种子为食。"
      },
      {
            "id": "hab-forest-1-q11",
            "type": "choice",
            "bird": "池鹭",
            "source": "spot-special",
            "text": "池鹭通常在哪里营巢？",
            "image": null,
            "options": [
                  {
                        "id": "A",
                        "text": "水域附近高大树木的树梢或竹林上",
                        "isCorrect": true
                  },
                  {
                        "id": "B",
                        "text": "沙地浅坑",
                        "isCorrect": false
                  },
                  {
                        "id": "C",
                        "text": "悬崖缝隙",
                        "isCorrect": false
                  },
                  {
                        "id": "D",
                        "text": "屋檐下",
                        "isCorrect": false
                  }
            ],
            "explanation": "池鹭营巢于水域附近高大树木的树梢或竹林上，常成群营巢。"
      },
      {
            "id": "hab-forest-1-q12",
            "type": "choice",
            "bird": "黑鸢",
            "source": "habitat",
            "text": "黑鸢在深圳属于哪种居留型？",
            "image": null,
            "options": [
                  {
                        "id": "A",
                        "text": "留鸟",
                        "isCorrect": true
                  },
                  {
                        "id": "B",
                        "text": "冬候鸟",
                        "isCorrect": false
                  },
                  {
                        "id": "C",
                        "text": "夏候鸟",
                        "isCorrect": false
                  },
                  {
                        "id": "D",
                        "text": "旅鸟",
                        "isCorrect": false
                  }
            ],
            "explanation": "黑鸢是深圳的留鸟，一年四季都能在城市上空见到它盘旋的身影。"
      }
    ]
  },
  { id: "hab-forest-2", topicId: "hab-forest", name: "仙湖·林间枝头（下）", order: 2, anchorSpot: "仙湖植物园",
    questions: [
      {
            "id": "hab-forest-2-q1",
            "type": "choice",
            "bird": "红嘴蓝鹊",
            "source": "spot-special",
            "text": "红嘴蓝鹊还有什么别名？",
            "image": null,
            "options": [
                  {
                        "id": "A",
                        "text": "长尾山鹊",
                        "isCorrect": true
                  },
                  {
                        "id": "B",
                        "text": "水骆驼",
                        "isCorrect": false
                  },
                  {
                        "id": "C",
                        "text": "老等",
                        "isCorrect": false
                  },
                  {
                        "id": "D",
                        "text": "黑面鹭",
                        "isCorrect": false
                  }
            ],
            "explanation": "红嘴蓝鹊别名\"长尾山鹊\"，尾羽极长，飞行姿态飘逸，鸦科中难得的艳色。"
      },
      {
            "id": "hab-forest-2-q2",
            "type": "choice",
            "bird": "朱背啄花鸟",
            "source": "image-feature",
            "text": "图中雄鸟体型小巧，顶冠、背及腰呈猩红色——它是谁？",
            "image": "https://bkimg.cdn.bcebos.com/pic/060828381f30e924fd5860d941086e061c95f75e?x-bce-process=image/format,f_auto/resize,w_480",
            "options": [
                  {
                        "id": "A",
                        "text": "朱背啄花鸟",
                        "isCorrect": true
                  },
                  {
                        "id": "B",
                        "text": "赤红山椒鸟",
                        "isCorrect": false
                  },
                  {
                        "id": "C",
                        "text": "叉尾太阳鸟",
                        "isCorrect": false
                  },
                  {
                        "id": "D",
                        "text": "红耳鹎",
                        "isCorrect": false
                  }
            ],
            "explanation": "朱背啄花鸟体长仅9厘米左右，雄鸟背腰猩红色，常光顾寄生植物丰富的林园。"
      },
      {
            "id": "hab-forest-2-q3",
            "type": "choice",
            "bird": "叉尾太阳鸟",
            "source": "spot-special",
            "text": "仙湖植物园的观鸟贴士建议什么时间观察林鸟？",
            "image": null,
            "options": [
                  {
                        "id": "A",
                        "text": "清晨，鸟鸣最活跃",
                        "isCorrect": true
                  },
                  {
                        "id": "B",
                        "text": "正午烈日下",
                        "isCorrect": false
                  },
                  {
                        "id": "C",
                        "text": "深夜",
                        "isCorrect": false
                  },
                  {
                        "id": "D",
                        "text": "下雨天",
                        "isCorrect": false
                  }
            ],
            "explanation": "仙湖贴士：观察林鸟建议清晨前往，鸟鸣最活跃；山林蚊虫多，记得带驱蚊用品。"
      },
      {
            "id": "hab-forest-2-q4",
            "type": "fill",
            "bird": "池鹭",
            "source": "spot-special",
            "text": "填空：池鹭的繁殖期为每年的___月（填数字区间如3-7）",
            "image": null,
            "correctAnswer": "3-7",
            "explanation": "池鹭繁殖期为每年的3-7月，常成群营巢。"
      },
      {
            "id": "hab-forest-2-q5",
            "type": "choice",
            "bird": "红耳鹎",
            "source": "spot-special",
            "text": "红耳鹎主要以什么为食？",
            "image": null,
            "options": [
                  {
                        "id": "A",
                        "text": "植物性食物",
                        "isCorrect": true
                  },
                  {
                        "id": "B",
                        "text": "小型鱼类",
                        "isCorrect": false
                  },
                  {
                        "id": "C",
                        "text": "螺类",
                        "isCorrect": false
                  },
                  {
                        "id": "D",
                        "text": "鸟蛋",
                        "isCorrect": false
                  }
            ],
            "explanation": "红耳鹎主要以植物性食物为食，也捕食昆虫。"
      },
      {
            "id": "hab-forest-2-q6",
            "type": "choice",
            "bird": "叉尾太阳鸟",
            "source": "spot-special",
            "text": "叉尾太阳鸟喜欢在什么样的树上活动？",
            "image": null,
            "options": [
                  {
                        "id": "A",
                        "text": "开花或有寄生植物的乔木树冠上",
                        "isCorrect": true
                  },
                  {
                        "id": "B",
                        "text": "光秃秃的枯树",
                        "isCorrect": false
                  },
                  {
                        "id": "C",
                        "text": "电线杆上",
                        "isCorrect": false
                  },
                  {
                        "id": "D",
                        "text": "建筑外墙",
                        "isCorrect": false
                  }
            ],
            "explanation": "叉尾太阳鸟活跃于开花或有寄生植物的乔木树冠上，边活动边发出尖细叫声。"
      },
      {
            "id": "hab-forest-2-q7",
            "type": "choice",
            "bird": "朱背啄花鸟",
            "source": "spot-special",
            "text": "朱背啄花鸟频频光顾哪类植物？",
            "image": null,
            "options": [
                  {
                        "id": "A",
                        "text": "寄生植物丰富的林园",
                        "isCorrect": true
                  },
                  {
                        "id": "B",
                        "text": "水生浮萍",
                        "isCorrect": false
                  },
                  {
                        "id": "C",
                        "text": "农田稻谷",
                        "isCorrect": false
                  },
                  {
                        "id": "D",
                        "text": "裸露岩石",
                        "isCorrect": false
                  }
            ],
            "explanation": "朱背啄花鸟性活跃，频频光顾次生林、林园及人工林中的寄生植物。"
      },
      {
            "id": "hab-forest-2-q8",
            "type": "choice",
            "bird": "暗绿绣眼鸟",
            "source": "spot-special",
            "text": "暗绿绣眼鸟主要以什么为食？",
            "image": null,
            "options": [
                  {
                        "id": "A",
                        "text": "昆虫和植物果实与种子",
                        "isCorrect": true
                  },
                  {
                        "id": "B",
                        "text": "小鱼",
                        "isCorrect": false
                  },
                  {
                        "id": "C",
                        "text": "鼠类",
                        "isCorrect": false
                  },
                  {
                        "id": "D",
                        "text": "鸟蛋",
                        "isCorrect": false
                  }
            ],
            "explanation": "暗绿绣眼鸟以昆虫和植物果实与种子为食，常在树冠层小群穿梭。"
      },
      {
            "id": "hab-forest-2-q9",
            "type": "fill",
            "bird": null,
            "source": "spot-special",
            "text": "填空：仙湖植物园秋季（9-11月）候鸟___过境",
            "image": null,
            "correctAnswer": "南迁",
            "explanation": "仙湖贴士：春季3-5月候鸟迁徙经过，秋季9-11月候鸟南迁过境，全年留鸟可见。"
      },
      {
            "id": "hab-forest-2-q10",
            "type": "fill",
            "bird": null,
            "source": "spot-special",
            "text": "填空：爬山观察林鸟时注意安全，穿___鞋",
            "image": null,
            "correctAnswer": "防滑",
            "explanation": "仙湖贴士：爬山时注意安全，穿防滑鞋；山林蚊虫较多，建议携带驱蚊用品。"
      },
      {
            "id": "hab-forest-2-q11",
            "type": "choice",
            "bird": "叉尾太阳鸟",
            "source": "spot-special",
            "text": "叉尾太阳鸟繁殖期有什么行为特点？",
            "image": null,
            "options": [
                  {
                        "id": "A",
                        "text": "善鸣唱，叫声尖细",
                        "isCorrect": true
                  },
                  {
                        "id": "B",
                        "text": "完全静默无声",
                        "isCorrect": false
                  },
                  {
                        "id": "C",
                        "text": "模仿猫叫",
                        "isCorrect": false
                  },
                  {
                        "id": "D",
                        "text": "夜间鸣唱",
                        "isCorrect": false
                  }
            ],
            "explanation": "叉尾太阳鸟常边活动边发出尖细叫声，繁殖期尤其善鸣唱。"
      },
      {
            "id": "hab-forest-2-q12",
            "type": "choice",
            "bird": "黑鸢",
            "source": "habitat",
            "text": "黑鸢常出现在哪类环境？",
            "image": null,
            "options": [
                  {
                        "id": "A",
                        "text": "山地林区、湿地海岸到城市上空都能见到",
                        "isCorrect": true
                  },
                  {
                        "id": "B",
                        "text": "只在高雪山活动",
                        "isCorrect": false
                  },
                  {
                        "id": "C",
                        "text": "只在地洞附近",
                        "isCorrect": false
                  },
                  {
                        "id": "D",
                        "text": "只在内陆沙漠",
                        "isCorrect": false
                  }
            ],
            "explanation": "黑鸢生境适应力强，山地林区、湿地海岸到城市上空都有它盘旋的身影。"
      }
    ]
  },
  { id: "hab-park-1", topicId: "hab-park", name: "洪湖·荷塘边的邻居（上）", order: 1, anchorSpot: "洪湖公园",
    questions: [
      {
            "id": "hab-park-1-q1",
            "type": "choice",
            "bird": "普通翠鸟",
            "source": "image-feature",
            "text": "图中鸟背体蓝绿色，常停在水边枝头伺机捕鱼，它是谁？",
            "image": "https://bkimg.cdn.bcebos.com/pic/bf096b63f6246b600c3351a2b2a10d4c510fd8f904e9?x-bce-process=image/format,f_auto/resize,w_480",
            "options": [
                  {
                        "id": "A",
                        "text": "普通翠鸟",
                        "isCorrect": true
                  },
                  {
                        "id": "B",
                        "text": "白胸翡翠",
                        "isCorrect": false
                  },
                  {
                        "id": "C",
                        "text": "蓝翡翠",
                        "isCorrect": false
                  },
                  {
                        "id": "D",
                        "text": "暗绿绣眼鸟",
                        "isCorrect": false
                  }
            ],
            "explanation": "普通翠鸟是洪湖荷塘的常客，捕鱼时如箭入水，身影一闪就是一道蓝光。"
      },
      {
            "id": "hab-park-1-q2",
            "type": "choice",
            "bird": "普通翠鸟",
            "source": "spot-special",
            "text": "普通翠鸟主要以什么为食？",
            "image": null,
            "options": [
                  {
                        "id": "A",
                        "text": "小鱼",
                        "isCorrect": true
                  },
                  {
                        "id": "B",
                        "text": "水草种子",
                        "isCorrect": false
                  },
                  {
                        "id": "C",
                        "text": "花蜜",
                        "isCorrect": false
                  },
                  {
                        "id": "D",
                        "text": "鼠类和鸟蛋",
                        "isCorrect": false
                  }
            ],
            "explanation": "普通翠鸟是捕鱼高手，主要以小鱼为食，常守定水边枝头，伺机箭式入水。"
      },
      {
            "id": "hab-park-1-q3",
            "type": "choice",
            "bird": "暗绿绣眼鸟",
            "source": "habitat",
            "text": "城市公园绿地里常见的小巧群鸟，眼周有白色眼圈像绣了一圈——它的别名是？",
            "image": null,
            "options": [
                  {
                        "id": "A",
                        "text": "绣眼",
                        "isCorrect": true
                  },
                  {
                        "id": "B",
                        "text": "水葫芦",
                        "isCorrect": false
                  },
                  {
                        "id": "C",
                        "text": "高髻冠",
                        "isCorrect": false
                  },
                  {
                        "id": "D",
                        "text": "燕尾太阳鸟",
                        "isCorrect": false
                  }
            ],
            "explanation": "暗绿绣眼鸟别名\"绣眼\"，白色的眼圈像刺绣一圈，城市公园绿地里成小群活动。"
      },
      {
            "id": "hab-park-1-q4",
            "type": "choice",
            "bird": "红耳鹎",
            "source": "spot-special",
            "text": "红耳鹎通常在哪里营巢？",
            "image": null,
            "options": [
                  {
                        "id": "A",
                        "text": "灌丛、竹林和果树等低矮树上",
                        "isCorrect": true
                  },
                  {
                        "id": "B",
                        "text": "悬崖岩壁缝隙",
                        "isCorrect": false
                  },
                  {
                        "id": "C",
                        "text": "房屋屋檐下",
                        "isCorrect": false
                  },
                  {
                        "id": "D",
                        "text": "树洞中",
                        "isCorrect": false
                  }
            ],
            "explanation": "红耳鹎繁殖期营巢于灌丛、竹林和果树等低矮树上，用草茎、苔藓等编成杯状巢。"
      },
      {
            "id": "hab-park-1-q5",
            "type": "choice",
            "bird": "暗绿绣眼鸟",
            "source": "image-feature",
            "text": "图中小鸟通体橄榄绿、眼周有一圈白色眼圈——它是谁？",
            image: BIRD_IMAGE_MAP['暗绿绣眼鸟'],
            "options": [
                  {
                        "id": "A",
                        "text": "暗绿绣眼鸟",
                        "isCorrect": true
                  },
                  {
                        "id": "B",
                        "text": "红耳鹎",
                        "isCorrect": false
                  },
                  {
                        "id": "C",
                        "text": "白头鹎",
                        "isCorrect": false
                  },
                  {
                        "id": "D",
                        "text": "珠颈斑鸠",
                        "isCorrect": false
                  }
            ],
            "explanation": "暗绿绣眼鸟白色的眼圈像刺绣一圈，体色橄榄绿，是城市公园树冠层的常客。"
      },
      {
            "id": "hab-park-1-q6",
            "type": "choice",
            "bird": "白头鹎",
            "source": "habitat",
            "text": "白头鹎最显著的识别特征是什么？",
            "image": null,
            "options": [
                  {
                        "id": "A",
                        "text": "头顶黑色、枕部白色",
                        "isCorrect": true
                  },
                  {
                        "id": "B",
                        "text": "通体雪白",
                        "isCorrect": false
                  },
                  {
                        "id": "C",
                        "text": "尾羽赤红",
                        "isCorrect": false
                  },
                  {
                        "id": "D",
                        "text": "喙大如琵琶",
                        "isCorrect": false
                  }
            ],
            "explanation": "白头鹎头顶黑色、枕部白色，在深圳的城市绿地中广泛分布，是市民常见的伴生鸟类。"
      },
      {
            "id": "hab-park-1-q7",
            "type": "choice",
            "bird": "普通翠鸟",
            "source": "spot-special",
            "text": "普通翠鸟捕鱼时的典型方式是？",
            "image": null,
            "options": [
                  {
                        "id": "A",
                        "text": "从水边枝头箭式俯冲入水",
                        "isCorrect": true
                  },
                  {
                        "id": "B",
                        "text": "潜入水底追逐鱼群",
                        "isCorrect": false
                  },
                  {
                        "id": "C",
                        "text": "用长嘴在泥中左右扫动",
                        "isCorrect": false
                  },
                  {
                        "id": "D",
                        "text": "高空盘旋后直扎入水",
                        "isCorrect": false
                  }
            ],
            "explanation": "普通翠鸟常停在水边枝头，发现小鱼后箭式俯冲入水捕食。"
      },
      {
            "id": "hab-park-1-q8",
            "type": "fill",
            "bird": "乌鸫",
            "source": "habitat",
            "text": "填空：乌鸫在深圳属于___，一年四季都能见到",
            "image": null,
            "correctAnswer": "留鸟",
            "explanation": "乌鸫是深圳的留鸟，栖息于城市公园绿地与山地林区。"
      },
      {
            "id": "hab-park-1-q9",
            "type": "choice",
            "bird": null,
            "source": "habitat",
            "text": "以下哪种鸟是深圳城市公园绿地的常见鸟？",
            "image": null,
            "options": [
                  {
                        "id": "A",
                        "text": "珠颈斑鸠",
                        "isCorrect": true
                  },
                  {
                        "id": "B",
                        "text": "卷羽鹈鹕",
                        "isCorrect": false
                  },
                  {
                        "id": "C",
                        "text": "东方白鹳",
                        "isCorrect": false
                  },
                  {
                        "id": "D",
                        "text": "黑脸琵鹭",
                        "isCorrect": false
                  }
            ],
            "explanation": "珠颈斑鸠是城市公园绿地的常见留鸟；其余三种主要栖息于湿地海岸。"
      },
      {
            "id": "hab-park-1-q10",
            "type": "choice",
            "bird": "暗绿绣眼鸟",
            "source": "habitat",
            "text": "暗绿绣眼鸟在深圳常见于哪类生境？",
            "image": null,
            "options": [
                  {
                        "id": "A",
                        "text": "城市公园绿地、山地林区",
                        "isCorrect": true
                  },
                  {
                        "id": "B",
                        "text": "深海海面",
                        "isCorrect": false
                  },
                  {
                        "id": "C",
                        "text": "沙漠戈壁",
                        "isCorrect": false
                  },
                  {
                        "id": "D",
                        "text": "高山雪线",
                        "isCorrect": false
                  }
            ],
            "explanation": "暗绿绣眼鸟栖息于城市公园绿地与山地林区，是深圳的常见留鸟。"
      },
      {
            "id": "hab-park-1-q11",
            "type": "fill",
            "bird": "树麻雀",
            "source": "habitat",
            "text": "填空：树麻雀在深圳属于___，常见于城市公园绿地",
            "image": null,
            "correctAnswer": "留鸟",
            "explanation": "树麻雀是深圳的留鸟，是城市公园绿地最常见的伴生鸟类之一。"
      },
      {
            "id": "hab-park-1-q12",
            "type": "choice",
            "bird": "普通翠鸟",
            "source": "habitat",
            "text": "普通翠鸟在深圳可出现在哪些生境？",
            "image": null,
            "options": [
                  {
                        "id": "A",
                        "text": "水库湖泊、湿地海岸、城市公园绿地",
                        "isCorrect": true
                  },
                  {
                        "id": "B",
                        "text": "仅在高山雪线",
                        "isCorrect": false
                  },
                  {
                        "id": "C",
                        "text": "仅在沙漠",
                        "isCorrect": false
                  },
                  {
                        "id": "D",
                        "text": "仅在深海",
                        "isCorrect": false
                  }
            ],
            "explanation": "普通翠鸟是深圳的留鸟，栖息于水库湖泊、湿地海岸与城市公园绿地。"
      }
    ]
  },
  { id: "hab-park-2", topicId: "hab-park", name: "洪湖·荷塘边的邻居（下）", order: 2, anchorSpot: "洪湖公园",
    questions: [
      {
            "id": "hab-park-2-q1",
            "type": "choice",
            "bird": "红耳鹎",
            "source": "image-feature",
            "text": "图中鸟头顶有高耸的黑色冠羽、耳后具红色斑块，它是谁？",
            "image": "https://bkimg.cdn.bcebos.com/pic/34fae6cd7b899e51aac737264aa7d933c8950db2?x-bce-process=image/format,f_auto/resize,w_480",
            "options": [
                  {
                        "id": "A",
                        "text": "红耳鹎",
                        "isCorrect": true
                  },
                  {
                        "id": "B",
                        "text": "白头鹎",
                        "isCorrect": false
                  },
                  {
                        "id": "C",
                        "text": "暗绿绣眼鸟",
                        "isCorrect": false
                  },
                  {
                        "id": "D",
                        "text": "珠颈斑鸠",
                        "isCorrect": false
                  }
            ],
            "explanation": "红耳鹎别名\"高髻冠\"——黑色冠羽像发髻，耳后红斑是其\"红耳\"名称的由来。"
      },
      {
            "id": "hab-park-2-q2",
            "type": "choice",
            "bird": "红耳鹎",
            "source": "habitat",
            "text": "红耳鹎在深圳属于哪种居留型？",
            "image": null,
            "options": [
                  {
                        "id": "A",
                        "text": "留鸟",
                        "isCorrect": true
                  },
                  {
                        "id": "B",
                        "text": "冬候鸟",
                        "isCorrect": false
                  },
                  {
                        "id": "C",
                        "text": "夏候鸟",
                        "isCorrect": false
                  },
                  {
                        "id": "D",
                        "text": "旅鸟",
                        "isCorrect": false
                  }
            ],
            "explanation": "红耳鹎是华南城市绿地的常见留鸟，一年四季都能在公园里见到。"
      },
      {
            "id": "hab-park-2-q3",
            "type": "choice",
            "bird": "普通翠鸟",
            "source": "spot-special",
            "text": "在洪湖公园观鸟，贴士推荐怎么做？",
            "image": null,
            "options": [
                  {
                        "id": "A",
                        "text": "沿湖步道定点静观，水鸟多在荷叶边缘出没",
                        "isCorrect": true
                  },
                  {
                        "id": "B",
                        "text": "投喂食物引鸟靠近",
                        "isCorrect": false
                  },
                  {
                        "id": "C",
                        "text": "下水接近水鸟拍摄",
                        "isCorrect": false
                  },
                  {
                        "id": "D",
                        "text": "夜间用手电照鸟",
                        "isCorrect": false
                  }
            ],
            "explanation": "洪湖贴士：沿湖步道定点静观，夏荷冬鸟各有看点；不投喂，保持湖面清洁。"
      },
      {
            "id": "hab-park-2-q4",
            "type": "choice",
            "bird": null,
            "source": "spot-special",
            "text": "东湖公园的生态特色是什么？",
            "image": null,
            "options": [
                  {
                        "id": "A",
                        "text": "城市湖泊湿地，淡水咸水交汇，芦苇群落",
                        "isCorrect": true
                  },
                  {
                        "id": "B",
                        "text": "高山草甸",
                        "isCorrect": false
                  },
                  {
                        "id": "C",
                        "text": "沙漠绿洲",
                        "isCorrect": false
                  },
                  {
                        "id": "D",
                        "text": "红海滩",
                        "isCorrect": false
                  }
            ],
            "explanation": "东湖公园是城市湖泊湿地，淡水咸水交汇，有芦苇群落，属梧桐山风景区组成部分。"
      },
      {
            "id": "hab-park-2-q5",
            "type": "choice",
            "bird": null,
            "source": "spot-special",
            "text": "平峦山公园的生态特色是什么？",
            "image": null,
            "options": [
                  {
                        "id": "A",
                        "text": "城市近郊山林，邻近铁岗水库",
                        "isCorrect": true
                  },
                  {
                        "id": "B",
                        "text": "滨海红树林",
                        "isCorrect": false
                  },
                  {
                        "id": "C",
                        "text": "沙漠绿洲",
                        "isCorrect": false
                  },
                  {
                        "id": "D",
                        "text": "高山苔原",
                        "isCorrect": false
                  }
            ],
            "explanation": "平峦山公园是城市近郊山林，邻近铁岗水库，适合观察林鸟。"
      },
      {
            "id": "hab-park-2-q6",
            "type": "choice",
            "bird": null,
            "source": "spot-special",
            "text": "尖岗山公园的生态特色是什么？",
            "image": null,
            "options": [
                  {
                        "id": "A",
                        "text": "包含山地林地、生态湿地和登山栈道",
                        "isCorrect": true
                  },
                  {
                        "id": "B",
                        "text": "高山草甸",
                        "isCorrect": false
                  },
                  {
                        "id": "C",
                        "text": "珊瑚礁",
                        "isCorrect": false
                  },
                  {
                        "id": "D",
                        "text": "沙漠绿洲",
                        "isCorrect": false
                  }
            ],
            "explanation": "尖岗山公园包含山地林地、生态湿地和登山栈道，可同时观察林鸟与水鸟。"
      },
      {
            "id": "hab-park-2-q7",
            "type": "choice",
            "bird": "红耳鹎",
            "source": "habitat",
            "text": "红耳鹎在深圳可出现在哪些生境？",
            "image": null,
            "options": [
                  {
                        "id": "A",
                        "text": "城市公园绿地、山地林区",
                        "isCorrect": true
                  },
                  {
                        "id": "B",
                        "text": "深海",
                        "isCorrect": false
                  },
                  {
                        "id": "C",
                        "text": "沙漠",
                        "isCorrect": false
                  },
                  {
                        "id": "D",
                        "text": "高山雪线",
                        "isCorrect": false
                  }
            ],
            "explanation": "红耳鹎栖息于城市公园绿地与山地林区，是深圳的常见留鸟。"
      },
      {
            "id": "hab-park-2-q8",
            "type": "choice",
            "bird": "白头鹎",
            "source": "habitat",
            "text": "白头鹎在深圳属于哪种居留型？",
            "image": null,
            "options": [
                  {
                        "id": "A",
                        "text": "留鸟",
                        "isCorrect": true
                  },
                  {
                        "id": "B",
                        "text": "冬候鸟",
                        "isCorrect": false
                  },
                  {
                        "id": "C",
                        "text": "夏候鸟",
                        "isCorrect": false
                  },
                  {
                        "id": "D",
                        "text": "旅鸟",
                        "isCorrect": false
                  }
            ],
            "explanation": "白头鹎是深圳的留鸟，在城市绿地中广泛分布。"
      },
      {
            "id": "hab-park-2-q9",
            "type": "choice",
            "bird": "乌鸫",
            "source": "habitat",
            "text": "乌鸫在深圳常见于哪些生境？",
            "image": null,
            "options": [
                  {
                        "id": "A",
                        "text": "城市公园绿地、山地林区",
                        "isCorrect": true
                  },
                  {
                        "id": "B",
                        "text": "红树林滩涂",
                        "isCorrect": false
                  },
                  {
                        "id": "C",
                        "text": "深海",
                        "isCorrect": false
                  },
                  {
                        "id": "D",
                        "text": "高山雪线",
                        "isCorrect": false
                  }
            ],
            "explanation": "乌鸫栖息于城市公园绿地与山地林区，是深圳的常见留鸟。"
      },
      {
            "id": "hab-park-2-q10",
            "type": "choice",
            "bird": null,
            "source": "spot-special",
            "text": "洪湖公园的生态特色是什么？",
            "image": null,
            "options": [
                  {
                        "id": "A",
                        "text": "城市荷塘湿地，淡水水鸟经典观测点，夏荷冬鸟各有看点",
                        "isCorrect": true
                  },
                  {
                        "id": "B",
                        "text": "高山草甸",
                        "isCorrect": false
                  },
                  {
                        "id": "C",
                        "text": "沙漠绿洲",
                        "isCorrect": false
                  },
                  {
                        "id": "D",
                        "text": "红海滩",
                        "isCorrect": false
                  }
            ],
            "explanation": "洪湖公园是城市荷塘湿地，淡水水鸟经典观测点，夏荷冬鸟各有看点。"
      },
      {
            "id": "hab-park-2-q11",
            "type": "fill",
            "bird": "暗绿绣眼鸟",
            "source": "habitat",
            "text": "填空：暗绿绣眼鸟因眼周白色___而得名\"绣眼\"",
            "image": null,
            "correctAnswer": "眼圈",
            "explanation": "暗绿绣眼鸟眼周有一圈白色眼圈，像刺绣一圈，因而得名\"绣眼\"。"
      },
      {
            "id": "hab-park-2-q12",
            "type": "fill",
            "bird": "白头鹎",
            "source": "habitat",
            "text": "填空：白头鹎在深圳的城市绿地中___分布，是市民常见的伴生鸟类",
            "image": null,
            "correctAnswer": "广泛",
            "explanation": "白头鹎头顶黑色、枕部白色，在深圳的城市绿地中广泛分布，是市民常见的伴生鸟类。"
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
// 观鸟点事实题变体区（题池化批 1 回填）：{ [chapterId]: { [spotName]: Question[] } }
// 抽样时仅当前锚定点的变体可入场（见 sampleLevelQuestions）
// ============================================================================

const SPOT_QUESTIONS = {
  "hab-wetland": {
    "深圳湾公园": [
      {
        "id": "hab-wetland-spot-szw-1",
        "type": "choice",
        "bird": "深圳湾公园",
        "source": "spot-special",
        "text": "深圳湾公园观鸟的最佳季节是？",
        "image": null,
        "options": [
          {
            "id": "A",
            "text": "每年11月至次年3月",
            "isCorrect": true
          },
          {
            "id": "B",
            "text": "每年6-8月",
            "isCorrect": false
          },
          {
            "id": "C",
            "text": "全年无差别",
            "isCorrect": false
          },
          {
            "id": "D",
            "text": "仅4-5月",
            "isCorrect": false
          }
        ],
        "explanation": "深圳湾每年11月至次年3月最佳，此时冬候鸟齐聚滩涂。",
        "__flavor": "L1"
      },
      {
        "id": "hab-wetland-spot-szw-2",
        "type": "choice",
        "bird": "深圳湾公园",
        "source": "spot-special",
        "text": "在深圳湾观察水鸟，什么时机最佳？",
        "image": null,
        "options": [
          {
            "id": "A",
            "text": "低潮位时，鸟类集中在滩涂觅食",
            "isCorrect": true
          },
          {
            "id": "B",
            "text": "满潮水深时",
            "isCorrect": false
          },
          {
            "id": "C",
            "text": "正午烈日下",
            "isCorrect": false
          },
          {
            "id": "D",
            "text": "大风天气",
            "isCorrect": false
          }
        ],
        "explanation": "深圳湾贴士：潮汐 1.2 米以下的低潮位时，滩涂裸露、水鸟集中觅食，视野开阔。",
        "__flavor": "L2"
      }
    ],
    "华侨城国家湿地公园": [
      {
        "id": "hab-wetland-spot-oct-1",
        "type": "choice",
        "bird": "华侨城国家湿地公园",
        "source": "spot-special",
        "text": "华侨城湿地公园候鸟季鸟类最丰富的时间是？",
        "image": null,
        "options": [
          {
            "id": "A",
            "text": "10月至次年4月",
            "isCorrect": true
          },
          {
            "id": "B",
            "text": "5-9月",
            "isCorrect": false
          },
          {
            "id": "C",
            "text": "仅盛夏",
            "isCorrect": false
          },
          {
            "id": "D",
            "text": "仅深冬",
            "isCorrect": false
          }
        ],
        "explanation": "华侨城湿地全年皆宜，候鸟季（10月至次年4月）鸟类种类和数量最为丰富。",
        "__flavor": "L1"
      },
      {
        "id": "hab-wetland-spot-oct-2",
        "type": "choice",
        "bird": "华侨城国家湿地公园",
        "source": "spot-special",
        "text": "参观华侨城湿地公园，正确的做法是？",
        "image": null,
        "options": [
          {
            "id": "A",
            "text": "提前预约入园，准时到达",
            "isCorrect": true
          },
          {
            "id": "B",
            "text": "无需预约随时进入",
            "isCorrect": false
          },
          {
            "id": "C",
            "text": "离开指定路径深入观察",
            "isCorrect": false
          },
          {
            "id": "D",
            "text": "投喂食物吸引水鸟",
            "isCorrect": false
          }
        ],
        "explanation": "华侨城湿地贴士：必须提前预约入园并准时到达；园内保持安静，不投喂鸟类。",
        "__flavor": "L2"
      }
    ],
    "福田红树林生态公园": [
      {
        "id": "hab-wetland-spot-fn-1",
        "type": "choice",
        "bird": "福田红树林生态公园",
        "source": "spot-special",
        "text": "福田红树林生态公园观鸟的最佳时期是？",
        "image": null,
        "options": [
          {
            "id": "A",
            "text": "全年皆宜，春秋迁徙季节最佳",
            "isCorrect": true
          },
          {
            "id": "B",
            "text": "仅盛夏",
            "isCorrect": false
          },
          {
            "id": "C",
            "text": "仅寒冬",
            "isCorrect": false
          },
          {
            "id": "D",
            "text": "仅夜间",
            "isCorrect": false
          }
        ],
        "explanation": "福田红树林全年皆宜观鸟，春秋迁徙季节最佳。",
        "__flavor": "L1"
      },
      {
        "id": "hab-wetland-spot-fn-2",
        "type": "choice",
        "bird": "福田红树林生态公园",
        "source": "spot-special",
        "text": "在福田红树林生态公园观鸟，贴士建议？",
        "image": null,
        "options": [
          {
            "id": "A",
            "text": "携带望远镜，保持安静，不投喂鸟类",
            "isCorrect": true
          },
          {
            "id": "B",
            "text": "投喂食物近距离观察",
            "isCorrect": false
          },
          {
            "id": "C",
            "text": "大声召唤鸟类",
            "isCorrect": false
          },
          {
            "id": "D",
            "text": "夜间探园",
            "isCorrect": false
          }
        ],
        "explanation": "福田红树林贴士：携带望远镜，保持安静，不投喂鸟类。",
        "__flavor": "L2"
      }
    ],
    "内伶仃福田国家级自然保护区": [
      {
        "id": "hab-wetland-spot-nld-1",
        "type": "choice",
        "bird": "内伶仃福田国家级自然保护区",
        "source": "spot-special",
        "text": "内伶仃福田保护区最佳观鸟期是？",
        "image": null,
        "options": [
          {
            "id": "A",
            "text": "每年11月至次年3月，候鸟数量达到峰值",
            "isCorrect": true
          },
          {
            "id": "B",
            "text": "每年6-8月",
            "isCorrect": false
          },
          {
            "id": "C",
            "text": "全年无差别",
            "isCorrect": false
          },
          {
            "id": "D",
            "text": "仅夜间",
            "isCorrect": false
          }
        ],
        "explanation": "内伶仃福田保护区每年11月至次年3月为最佳观鸟期，候鸟数量达到峰值。",
        "__flavor": "L1"
      },
      {
        "id": "hab-wetland-spot-nld-2",
        "type": "choice",
        "bird": "内伶仃福田国家级自然保护区",
        "source": "spot-special",
        "text": "在内伶仃福田保护区观察黑脸琵鹭，应该？",
        "image": null,
        "options": [
          {
            "id": "A",
            "text": "保持距离，避免干扰",
            "isCorrect": true
          },
          {
            "id": "B",
            "text": "靠近投喂拍照",
            "isCorrect": false
          },
          {
            "id": "C",
            "text": "驱赶它们起飞",
            "isCorrect": false
          },
          {
            "id": "D",
            "text": "播放鸟鸣引诱",
            "isCorrect": false
          }
        ],
        "explanation": "内伶仃福田保护区贴士：观察黑脸琵鹭时请保持距离，避免干扰。",
        "__flavor": "L2"
      }
    ]
  },
  "hab-mangrove": {
    "福田红树林生态公园": [
      {
        "id": "hab-mangrove-spot-fn-1",
        "type": "choice",
        "bird": "福田红树林生态公园",
        "source": "spot-special",
        "text": "福田红树林生态公园的生态特色是什么？",
        "image": null,
        "options": [
          {
            "id": "A",
            "text": "红树林湿地，与香港米埔同属深圳湾生态核心",
            "isCorrect": true
          },
          {
            "id": "B",
            "text": "高山草甸生态系统",
            "isCorrect": false
          },
          {
            "id": "C",
            "text": "沙漠绿洲",
            "isCorrect": false
          },
          {
            "id": "D",
            "text": "城市建成区",
            "isCorrect": false
          }
        ],
        "explanation": "福田红树林是红树林湿地生态系统，与香港米埔自然保护区一河之隔、同属深圳湾生态核心。",
        "__flavor": "L1"
      },
      {
        "id": "hab-mangrove-spot-fn-2",
        "type": "choice",
        "bird": "福田红树林生态公园",
        "source": "spot-special",
        "text": "内伶仃福田保护区内鸟类活动最频繁的时段是？",
        "image": null,
        "options": [
          {
            "id": "A",
            "text": "日出后 2 小时和日落前 2 小时",
            "isCorrect": true
          },
          {
            "id": "B",
            "text": "正午",
            "isCorrect": false
          },
          {
            "id": "C",
            "text": "午夜",
            "isCorrect": false
          },
          {
            "id": "D",
            "text": "与时间无关",
            "isCorrect": false
          }
        ],
        "explanation": "保护区贴士：鸟类活动最频繁的时间是日出后 2 小时和日落前 2 小时。",
        "__flavor": "L2"
      }
    ],
    "内伶仃福田国家级自然保护区": [
      {
        "id": "hab-mangrove-spot-nld-1",
        "type": "choice",
        "bird": "内伶仃福田国家级自然保护区",
        "source": "spot-special",
        "text": "前往内伶仃福田保护区前，特别建议查看什么？",
        "image": null,
        "options": [
          {
            "id": "A",
            "text": "当日潮汐预报，选择合适时间",
            "isCorrect": true
          },
          {
            "id": "B",
            "text": "股票行情",
            "isCorrect": false
          },
          {
            "id": "C",
            "text": "电影排片",
            "isCorrect": false
          },
          {
            "id": "D",
            "text": "无需查看任何信息",
            "isCorrect": false
          }
        ],
        "explanation": "内伶仃福田贴士：注意查看当日潮汐预报，选择合适时间前往。",
        "__flavor": "L1"
      },
      {
        "id": "hab-mangrove-spot-nld-2",
        "type": "choice",
        "bird": "内伶仃福田国家级自然保护区",
        "source": "spot-special",
        "text": "在内伶仃福田保护区，以下哪种行为被严禁？",
        "image": null,
        "options": [
          {
            "id": "A",
            "text": "捕捉、干扰野生鸟类",
            "isCorrect": true
          },
          {
            "id": "B",
            "text": "远距离用望远镜观察",
            "isCorrect": false
          },
          {
            "id": "C",
            "text": "安静记录鸟种",
            "isCorrect": false
          },
          {
            "id": "D",
            "text": "按指定路线行走",
            "isCorrect": false
          }
        ],
        "explanation": "保护区内严禁捕捉、干扰野生鸟类——观察和记录都请保持距离、安静进行。",
        "__flavor": "L2"
      }
    ]
  },
  "hab-reservoir": {
    "西丽湖": [
      {
        "id": "hab-reservoir-spot-xlh-1",
        "type": "choice",
        "bird": null,
        "source": "spot-special",
        "text": "西丽湖观鸟什么时间水鸟较活跃？",
        "image": null,
        "options": [
          {
            "id": "A",
            "text": "清晨和冬季",
            "isCorrect": true
          },
          {
            "id": "B",
            "text": "正午暴晒时",
            "isCorrect": false
          },
          {
            "id": "C",
            "text": "深夜",
            "isCorrect": false
          },
          {
            "id": "D",
            "text": "刮台风时",
            "isCorrect": false
          }
        ],
        "explanation": "西丽湖贴士：清晨和冬季水鸟活动较活跃；迁徙季可留意林缘过境鸟。",
        "__flavor": "L1"
      },
      {
        "id": "hab-reservoir-spot-xlh-2",
        "type": "choice",
        "bird": null,
        "source": "spot-special",
        "text": "在西丽湖观鸟，范围上应注意什么？",
        "image": null,
        "options": [
          {
            "id": "A",
            "text": "仅在开放碧道观鸟",
            "isCorrect": true
          },
          {
            "id": "B",
            "text": "进入水源保护区",
            "isCorrect": false
          },
          {
            "id": "C",
            "text": "划船到湖心",
            "isCorrect": false
          },
          {
            "id": "D",
            "text": "随意穿越围栏",
            "isCorrect": false
          }
        ],
        "explanation": "西丽湖贴士：仅在开放碧道观鸟，不进入水源保护区、管理设施或水面。",
        "__flavor": "L2"
      }
    ],
    "东湖公园": [
      {
        "id": "hab-reservoir-spot-dh-1",
        "type": "choice",
        "bird": null,
        "source": "spot-special",
        "text": "东湖公园观鸟的最佳时间是什么？",
        "image": null,
        "options": [
          {
            "id": "A",
            "text": "冬季候鸟越冬期；清晨和傍晚为觅食高峰",
            "isCorrect": true
          },
          {
            "id": "B",
            "text": "正午",
            "isCorrect": false
          },
          {
            "id": "C",
            "text": "深夜",
            "isCorrect": false
          },
          {
            "id": "D",
            "text": "冬季夜间",
            "isCorrect": false
          }
        ],
        "explanation": "东湖贴士：冬季（11月-次年3月）候鸟越冬期水鸟数量增加；清晨和傍晚为觅食活动高峰。",
        "__flavor": "L1"
      },
      {
        "id": "hab-reservoir-spot-dh-2",
        "type": "choice",
        "bird": null,
        "source": "spot-special",
        "text": "在东湖公园观鸟，贴士建议怎么做？",
        "image": null,
        "options": [
          {
            "id": "A",
            "text": "沿湖边绿道行走，动静结合，注意蚊虫防护",
            "isCorrect": true
          },
          {
            "id": "B",
            "text": "翻越围栏下水",
            "isCorrect": false
          },
          {
            "id": "C",
            "text": "投喂聚集鸟群",
            "isCorrect": false
          },
          {
            "id": "D",
            "text": "夜间探湖",
            "isCorrect": false
          }
        ],
        "explanation": "东湖贴士：建议沿湖边绿道行走；湖区蚊虫较多，注意防护；保持湖水清洁。",
        "__flavor": "L2"
      }
    ],
    "铁岗水库": [
      {
        "id": "hab-reservoir-spot-tg-1",
        "type": "choice",
        "bird": null,
        "source": "spot-special",
        "text": "铁岗水库观鸟什么时间合适？",
        "image": null,
        "options": [
          {
            "id": "A",
            "text": "冬季水鸟较多；清晨适合观察岸边活动的鸟类",
            "isCorrect": true
          },
          {
            "id": "B",
            "text": "正午",
            "isCorrect": false
          },
          {
            "id": "C",
            "text": "深夜",
            "isCorrect": false
          },
          {
            "id": "D",
            "text": "雨季夜间",
            "isCorrect": false
          }
        ],
        "explanation": "铁岗水库贴士：冬季水鸟较多；清晨适合观察岸边活动的鸟类。",
        "__flavor": "L1"
      },
      {
        "id": "hab-reservoir-spot-tg-2",
        "type": "choice",
        "bird": null,
        "source": "spot-special",
        "text": "在铁岗水库观鸟，正确的做法是？",
        "image": null,
        "options": [
          {
            "id": "A",
            "text": "只在开放公共区域观鸟，严禁进入管理区、下水或投喂",
            "isCorrect": true
          },
          {
            "id": "B",
            "text": "进入管理区近距离观察",
            "isCorrect": false
          },
          {
            "id": "C",
            "text": "下水游泳接近水鸟",
            "isCorrect": false
          },
          {
            "id": "D",
            "text": "投喂吸引水鸟",
            "isCorrect": false
          }
        ],
        "explanation": "铁岗水库贴士：只在开放公共区域观鸟，严禁进入水库管理区、下水或投喂。",
        "__flavor": "L2"
      }
    ],
    "九围湿地公园": [
      {
        "id": "hab-reservoir-spot-jw-1",
        "type": "choice",
        "bird": null,
        "source": "spot-special",
        "text": "九围湿地公园观鸟什么时间合适？",
        "image": null,
        "options": [
          {
            "id": "A",
            "text": "秋冬季水鸟较多；清晨适合在观鸟屋静候",
            "isCorrect": true
          },
          {
            "id": "B",
            "text": "正午",
            "isCorrect": false
          },
          {
            "id": "C",
            "text": "深夜",
            "isCorrect": false
          },
          {
            "id": "D",
            "text": "暴雨天",
            "isCorrect": false
          }
        ],
        "explanation": "九围湿地贴士：秋冬季水鸟较多；清晨适合在观鸟屋静候。",
        "__flavor": "L1"
      },
      {
        "id": "hab-reservoir-spot-jw-2",
        "type": "choice",
        "bird": null,
        "source": "spot-special",
        "text": "在九围湿地公园观鸟的正确方式是？",
        "image": null,
        "options": [
          {
            "id": "A",
            "text": "沿开放栈道观鸟，勿下水、垂钓或进入水源保护区",
            "isCorrect": true
          },
          {
            "id": "B",
            "text": "下水接近水鸟",
            "isCorrect": false
          },
          {
            "id": "C",
            "text": "夜间垂钓观鸟",
            "isCorrect": false
          },
          {
            "id": "D",
            "text": "进入水源保护区",
            "isCorrect": false
          }
        ],
        "explanation": "九围湿地贴士：沿开放栈道观鸟，勿下水、垂钓或进入水源保护区域。",
        "__flavor": "L2"
      }
    ],
    "石岩湿地公园": [
      {
        "id": "hab-reservoir-spot-sy-1",
        "type": "choice",
        "bird": null,
        "source": "spot-special",
        "text": "石岩湿地公园秋季可以留意什么？",
        "image": null,
        "options": [
          {
            "id": "A",
            "text": "迁徙季的涉禽和林缘过境鸟",
            "isCorrect": true
          },
          {
            "id": "B",
            "text": "只有留鸟",
            "isCorrect": false
          },
          {
            "id": "C",
            "text": "只有猛禽",
            "isCorrect": false
          },
          {
            "id": "D",
            "text": "没有鸟类",
            "isCorrect": false
          }
        ],
        "explanation": "石岩湿地贴士：秋冬季水鸟较多；迁徙季可留意涉禽和林缘过境鸟。",
        "__flavor": "L1"
      },
      {
        "id": "hab-reservoir-spot-sy-2",
        "type": "choice",
        "bird": null,
        "source": "spot-special",
        "text": "在石岩湿地公园观鸟的正确做法是？",
        "image": null,
        "options": [
          {
            "id": "A",
            "text": "沿开放步道观察，不进入水源保护或生态保育区域；勿投喂",
            "isCorrect": true
          },
          {
            "id": "B",
            "text": "投喂吸引水鸟",
            "isCorrect": false
          },
          {
            "id": "C",
            "text": "进入生态保育区",
            "isCorrect": false
          },
          {
            "id": "D",
            "text": "驱赶水鸟起飞",
            "isCorrect": false
          }
        ],
        "explanation": "石岩湿地贴士：沿开放步道观察，不进入水源保护或生态保育区域；勿投喂或惊扰鸟类。",
        "__flavor": "L2"
      }
    ]
  },
  "hab-forest": {
    "仙湖植物园": [
      {
        "id": "hab-forest-spot-xh-1",
        "type": "choice",
        "bird": null,
        "source": "spot-special",
        "text": "仙湖植物园春季可以看到什么候鸟现象？",
        "image": null,
        "options": [
          {
            "id": "A",
            "text": "3-5月候鸟迁徙经过，林鸟繁殖期活跃",
            "isCorrect": true
          },
          {
            "id": "B",
            "text": "没有候鸟",
            "isCorrect": false
          },
          {
            "id": "C",
            "text": "只有冬候鸟",
            "isCorrect": false
          },
          {
            "id": "D",
            "text": "只有海洋鸟类",
            "isCorrect": false
          }
        ],
        "explanation": "仙湖贴士：春季3-5月候鸟迁徙经过，林鸟繁殖期活跃；秋季9-11月候鸟南迁过境；全年留鸟可见。",
        "__flavor": "L1"
      },
      {
        "id": "hab-forest-spot-xh-2",
        "type": "choice",
        "bird": null,
        "source": "spot-special",
        "text": "仙湖植物园观察林鸟的贴士是什么？",
        "image": null,
        "options": [
          {
            "id": "A",
            "text": "清晨前往，鸟鸣最活跃；注意防滑并携带驱蚊用品",
            "isCorrect": true
          },
          {
            "id": "B",
            "text": "正午前往",
            "isCorrect": false
          },
          {
            "id": "C",
            "text": "深夜前往",
            "isCorrect": false
          },
          {
            "id": "D",
            "text": "雨天前往",
            "isCorrect": false
          }
        ],
        "explanation": "仙湖贴士：观察林鸟建议清晨前往，鸟鸣最活跃；注意防滑并携带驱蚊用品。",
        "__flavor": "L2"
      }
    ]
  },
  "hab-park": {
    "洪湖公园": [
      {
        "id": "hab-park-spot-hh-1",
        "type": "choice",
        "bird": null,
        "source": "spot-special",
        "text": "洪湖公园观鸟的最佳时间是什么？",
        "image": null,
        "options": [
          {
            "id": "A",
            "text": "清晨最佳",
            "isCorrect": true
          },
          {
            "id": "B",
            "text": "正午暴晒时",
            "isCorrect": false
          },
          {
            "id": "C",
            "text": "深夜",
            "isCorrect": false
          },
          {
            "id": "D",
            "text": "暴雨天气",
            "isCorrect": false
          }
        ],
        "explanation": "洪湖贴士：全年可观，夏季荷塘水鸟活跃，冬季候鸟增加；清晨最佳。"
      },
      {
        "id": "hab-park-spot-hh-2",
        "type": "choice",
        "bird": null,
        "source": "spot-special",
        "text": "洪湖公园观鸟的贴士是什么？",
        "image": null,
        "options": [
          {
            "id": "A",
            "text": "沿湖步道定点静观，水鸟多在荷叶边缘出没，不投喂",
            "isCorrect": true
          },
          {
            "id": "B",
            "text": "投喂食物吸引水鸟",
            "isCorrect": false
          },
          {
            "id": "C",
            "text": "下水接近水鸟",
            "isCorrect": false
          },
          {
            "id": "D",
            "text": "大声喧哗召唤鸟类",
            "isCorrect": false
          }
        ],
        "explanation": "洪湖贴士：沿湖步道定点静观；水鸟多在荷叶边缘出没；不投喂，保持湖面清洁。"
      }
    ],
    "东湖公园": [
      {
        "id": "hab-park-spot-dh-1",
        "type": "choice",
        "bird": null,
        "source": "spot-special",
        "text": "东湖公园什么时候观鸟最佳？",
        "image": null,
        "options": [
          {
            "id": "A",
            "text": "冬季候鸟越冬期，清晨和傍晚为觅食高峰",
            "isCorrect": true
          },
          {
            "id": "B",
            "text": "正午",
            "isCorrect": false
          },
          {
            "id": "C",
            "text": "深夜",
            "isCorrect": false
          },
          {
            "id": "D",
            "text": "暴雨天",
            "isCorrect": false
          }
        ],
        "explanation": "东湖贴士：冬季（11月-次年3月）候鸟越冬期水鸟数量增加；清晨和傍晚为觅食活动高峰期。"
      },
      {
        "id": "hab-park-spot-dh-2",
        "type": "choice",
        "bird": null,
        "source": "spot-special",
        "text": "东湖公园观鸟的贴士是什么？",
        "image": null,
        "options": [
          {
            "id": "A",
            "text": "沿湖边绿道行走，注意蚊虫防护，保持湖水清洁",
            "isCorrect": true
          },
          {
            "id": "B",
            "text": "翻越围栏下水",
            "isCorrect": false
          },
          {
            "id": "C",
            "text": "投喂聚集鸟群",
            "isCorrect": false
          },
          {
            "id": "D",
            "text": "夜间探湖",
            "isCorrect": false
          }
        ],
        "explanation": "东湖贴士：建议沿湖边绿道行走，动静结合；湖区蚊虫较多注意防护；保持湖水清洁。"
      }
    ],
    "平峦山公园": [
      {
        "id": "hab-park-spot-pls-1",
        "type": "choice",
        "bird": null,
        "source": "spot-special",
        "text": "平峦山公园什么时候观鸟更合适？",
        "image": null,
        "options": [
          {
            "id": "A",
            "text": "春秋迁徙季和清晨",
            "isCorrect": true
          },
          {
            "id": "B",
            "text": "正午",
            "isCorrect": false
          },
          {
            "id": "C",
            "text": "深夜",
            "isCorrect": false
          },
          {
            "id": "D",
            "text": "暴雨天",
            "isCorrect": false
          }
        ],
        "explanation": "平峦山贴士：全年可观察留鸟；春秋迁徙季和清晨更适合观鸟。"
      },
      {
        "id": "hab-park-spot-pls-2",
        "type": "choice",
        "bird": null,
        "source": "spot-special",
        "text": "平峦山公园观鸟的贴士是什么？",
        "image": null,
        "options": [
          {
            "id": "A",
            "text": "沿开放步道慢行，山脊注意防晒，不播放鸟鸣引鸟",
            "isCorrect": true
          },
          {
            "id": "B",
            "text": "播放鸟鸣引鸟靠近",
            "isCorrect": false
          },
          {
            "id": "C",
            "text": "翻越步道深入山林",
            "isCorrect": false
          },
          {
            "id": "D",
            "text": "正午在山脊暴晒观察",
            "isCorrect": false
          }
        ],
        "explanation": "平峦山贴士：沿开放步道慢行，山脊处注意防晒；不要播放鸟鸣引鸟。"
      }
    ],
    "尖岗山公园": [
      {
        "id": "hab-park-spot-jgs-1",
        "type": "choice",
        "bird": null,
        "source": "spot-special",
        "text": "尖岗山公园什么时候林鸟活动较活跃？",
        "image": null,
        "options": [
          {
            "id": "A",
            "text": "清晨；冬季可留意湿地水鸟",
            "isCorrect": true
          },
          {
            "id": "B",
            "text": "正午",
            "isCorrect": false
          },
          {
            "id": "C",
            "text": "深夜",
            "isCorrect": false
          },
          {
            "id": "D",
            "text": "暴雨天",
            "isCorrect": false
          }
        ],
        "explanation": "尖岗山贴士：清晨林鸟活动较活跃；冬季可留意湿地水鸟。"
      },
      {
        "id": "hab-park-spot-jgs-2",
        "type": "choice",
        "bird": null,
        "source": "spot-special",
        "text": "尖岗山公园观鸟的贴士是什么？",
        "image": null,
        "options": [
          {
            "id": "A",
            "text": "沿开放步道观鸟，避免靠近鸟巢或湿地浅滩，保持安静",
            "isCorrect": true
          },
          {
            "id": "B",
            "text": "靠近鸟巢拍雏鸟",
            "isCorrect": false
          },
          {
            "id": "C",
            "text": "进入湿地浅滩",
            "isCorrect": false
          },
          {
            "id": "D",
            "text": "大声喧哗",
            "isCorrect": false
          }
        ],
        "explanation": "尖岗山贴士：沿开放步道观鸟，避免靠近鸟巢或湿地浅滩；保持安静。"
      }
    ]
  }
};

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
