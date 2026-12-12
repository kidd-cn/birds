// 云函数入口文件 - 初始化鸟类观察数据库
const cloud = require('wx-server-sdk');

cloud.init({
  env: cloud.DYNAMIC_CURRENT_ENV
});

const db = cloud.database();

// 鸟类观察数据的标准结构
const birdObservationSchema = {
  species: String,           // 物种名称
  scientificName: String,    // 学名
  commonName: String,        // 通用名
  location: Object,          // 位置信息 {latitude, longitude}
  locationName: String,      // 位置名称
  date: String,              // 观察日期
  time: String,              // 观察时间
  habitat: String,           // 栖息地类型
  season: String,            // 季节
  description: String,       // 描述
  imageUrl: String,          // 图片URL
  audioUrl: String,          // 音频URL（可选）
  observer: String,          // 观察者
  confidence: Number,        // 观察可信度（0-1）
  verified: Boolean,         // 是否已验证
  region: String,            // 区域（固定为"深圳"）
  _openid: String,           // 提交用户ID
  createdAt: Date,           // 创建时间
  updatedAt: Date,           // 更新时间
};

// 播种数据：与 miniprogram/utils/birdData.js 的 realBirdObservations 保持同一事实源
// （tests/cloud-functions-sync.test.js 守护同步；本地展示层的 id / hasDistinctPhoto 不入集合）。
// 观察记录均经核实，直接以 verified: true 入库
const SEED_OBSERVATIONS = [
  {
    species: "黑脸琵鹭",
    scientificName: "Platalea minor",
    commonName: "黑脸琵鹭",
    location: {
      latitude: 22.518500,
      longitude: 114.003000
    },
    locationName: "福田红树林生态公园",
    date: "2026-05-20",
    time: "07:30",
    habitat: "红树林湿地",
    season: "夏季",
    description: "国家一级保护动物，全球极度濒危物种，在深圳湾越冬，约占全球总数的十分之一。常在浅水区觅食，嘴部呈勺状，适合滤食水中的小鱼虾。",
    imageUrl: "/images/Black_faced_spoonbill.jpeg",
    observer: "红树林自然保护区",
    confidence: 0.99,
    verified: true,
    region: "深圳"
  },
  {
    species: "大白鹭",
    scientificName: "Ardea alba",
    commonName: "大白鹭",
    location: {
      latitude: 22.520000,
      longitude: 113.993000
    },
    locationName: "深圳湾公园",
    date: "2026-05-20",
    time: "08:15",
    habitat: "滨海湿地",
    season: "夏季",
    description: "大型涉禽，全身洁白，嘴和腿黑色，趾黄色。在深圳湾湿地常见，主要在浅水区觅食鱼虾。是深圳湾的标志性鸟类之一。",
    imageUrl: "/images/alba.jpg",
    observer: "深圳观鸟协会",
    confidence: 0.95,
    verified: true,
    region: "深圳"
  },
  {
    species: "苍鹭",
    scientificName: "Ardea cinerea",
    commonName: "苍鹭",
    location: {
      latitude: 22.527000,
      longitude: 113.983000
    },
    locationName: "华侨城国家湿地公园",
    date: "2026-05-20",
    time: "06:45",
    habitat: "淡水湿地",
    season: "夏季",
    description: "大型涉禽，灰褐色，具有黑色贯眼纹和眉纹，颈部白色。性情机警，常单独站在水边或浅水中捕鱼。",
    imageUrl: "/images/Ardea_cinerea.jpg",
    observer: "华侨城湿地管理员",
    confidence: 0.90,
    verified: true,
    region: "深圳"
  },
  {
    species: "反嘴鹬",
    scientificName: "Recurvirostra avosetta",
    commonName: "反嘴鹬",
    location: {
      latitude: 22.520600,
      longitude: 113.993500
    },
    locationName: "深圳湾公园",
    date: "2026-05-20",
    time: "10:30",
    habitat: "泥质滩涂",
    season: "夏季",
    description: "中型涉禽，羽毛白色，具有独特的向上弯曲的长嘴。在深圳湾浅滩常见，利用弯曲的嘴部在浅水中扫荡觅食小型无脊椎动物。",
    imageUrl: "/images/Recurvirostra_avosetta.jpg",
    observer: "市民观察记录",
    confidence: 0.88,
    verified: true,
    region: "深圳"
  },
  {
    species: "夜鹭",
    scientificName: "Nycticorax nycticorax",
    commonName: "夜鹭",
    location: {
      latitude: 22.586000,
      longitude: 114.175000
    },
    locationName: "仙湖植物园",
    date: "2026-05-20",
    time: "18:20",
    habitat: "淡水湖泊",
    season: "夏季",
    description: "中型鹭类，头、颈灰色，枕部具两枚白色尖形羽冠，背部呈灰色。主要在黄昏和夜间活动觅食，白天隐蔽在林间休息。",
    imageUrl: "/images/crowned_Night_Heron.jpg",
    observer: "仙湖植物园工作人员",
    confidence: 0.92,
    verified: true,
    region: "深圳"
  },
  {
    species: "赤腹鹰",
    scientificName: "Accipiter soloensis",
    commonName: "赤腹鹰",
    location: {
      latitude: 22.525000,
      longitude: 114.005000
    },
    locationName: "内伶仃福田国家级自然保护区",
    date: "2026-05-20",
    time: "14:45",
    habitat: "红树林",
    season: "夏季",
    description: "小型猛禽，雄鸟体色青蓝，胸腹锈色，雌鸟褐色纵纹。迁徙途中在深圳停歇觅食，是观鸟的明星物种之一。",
    imageUrl: "/images/Accipiter_soloensis.jpg",
    observer: "自然保护区研究人员",
    confidence: 0.94,
    verified: true,
    region: "深圳"
  },
  {
    species: "白头鹎",
    scientificName: "Pycnonotus sinensis",
    commonName: "白头鹎",
    location: {
      latitude: 22.550000,
      longitude: 114.055947
    },
    locationName: "莲花山公园",
    date: "2026-05-20",
    time: "09:30",
    habitat: "城市公园",
    season: "夏季",
    description: "华南地区常见鸟类，头顶黑色，枕部白色，是中国特有鸟种。在深圳的城市绿地中广泛分布，是市民常见的伴生鸟类。",
    imageUrl: "/images/Chinese_Bubul.jpeg",
    observer: "本地观鸟小组",
    confidence: 0.96,
    verified: true,
    region: "深圳"
  },
  {
    species: "黄胸鹀",
    scientificName: "Emberiza aureola",
    commonName: "黄胸鹀",
    location: {
      latitude: 22.519100,
      longitude: 114.003600
    },
    locationName: "福田红树林生态公园",
    date: "2026-05-20",
    time: "11:15",
    habitat: "芦苇沼泽",
    season: "夏季",
    description: "国家一级保护动物，极危物种，繁殖于北方，迁徙经华南地区。雄鸟胸部鲜黄色，头部黑色，侧面具栗色块斑。因过度捕捉导致数量急剧下降。",
    imageUrl: "/images/Emberiza_aureola.jpg",
    observer: "观鸟爱好者协会",
    confidence: 0.98,
    verified: true,
    region: "深圳"
  },
  {
    species: "画眉",
    scientificName: "Garrulax canorus",
    commonName: "画眉",
    location: {
      latitude: 22.650000,
      longitude: 113.833000
    },
    locationName: "凤凰山森林公园",
    date: "2026-05-20",
    time: "07:00",
    habitat: "山林",
    season: "春季",
    description: "中型林鸟，体羽棕褐色，最具辨识度的特征是白色眼圈并向后延伸成白色眉纹。善鸣，声音洪亮婉转，多栖息于山地灌丛与次生林中，在深圳山林公园常见。",
    imageUrl: "/images/default-bird.jpg",
    observer: "凤凰山森林公园管理员",
    confidence: 0.93,
    verified: true,
    region: "深圳"
  },
  {
    species: "苍鹭",
    scientificName: "Ardea cinerea",
    commonName: "苍鹭",
    location: {
      latitude: 22.559000,
      longitude: 114.148000
    },
    locationName: "东湖公园",
    date: "2026-05-20",
    time: "07:15",
    habitat: "城市湖泊湿地",
    season: "冬季及春秋",
    description: "大型涉禽，常在东湖公园湖岸浅水区与芦苇湿地边静立守候，捕食鱼虾与水生小动物。",
    imageUrl: "/images/Ardea_cinerea.jpg",
    observer: "深圳观鸟爱好者",
    confidence: 0.90,
    verified: true,
    region: "深圳"
  }
];

// 主函数
exports.main = async (event, context) => {
  const wxContext = cloud.getWXContext();

  try {
    // 检查并创建集合
    const collections = await db.listCollections();
    const collectionExists = collections.collections.some(
      collection => collection.name === 'bird_observations'
    );

    if (!collectionExists) {
      // 如果集合不存在，输出提示信息
      // 注意：在云开发中，写入数据时会自动创建集合
      console.log('bird_observations 集合将自动创建');
    }

    // 批量插入播种数据（按 species+坐标+date 去重，幂等可重复执行）
    let inserted = 0;
    for (const obs of SEED_OBSERVATIONS) {
      const exists = await db.collection('bird_observations')
        .where({
          species: obs.species,
          'location.latitude': obs.location.latitude,
          'location.longitude': obs.location.longitude,
          date: obs.date
        })
        .count();

      if (exists.total === 0) {
        await db.collection('bird_observations').add({
          data: {
            ...obs,
            _openid: wxContext.OPENID,
            createdAt: new Date(),
            updatedAt: new Date()
          }
        });
        inserted += 1;
      }
    }

    return {
      success: true,
      message: `数据库初始化完成，新增 ${inserted} 条（共 ${SEED_OBSERVATIONS.length} 条播种数据）`,
      collections: collections.collections.map(c => c.name),
      openid: wxContext.OPENID,
      appid: wxContext.APPID,
      unionid: wxContext.UNIONID,
    };
  } catch (error) {
    console.error('数据库初始化失败:', error);
    return {
      success: false,
      error: error.message
    };
  }
};