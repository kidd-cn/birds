// 云函数入口文件 - 获取特定观鸟点的鸟类数据
const cloud = require('wx-server-sdk');

cloud.init({
  env: cloud.DYNAMIC_CURRENT_ENV
});

const db = cloud.database();
const _ = db.command;

// 深圳代表性观鸟地点列表（与 miniprogram/utils/birdingSpots.js 事实源保持一致）
const SHENZHEN_BIRDING_SPOTS = [
  {
    name: "深圳湾公园",
    aliases: [],
    coordinates: { latitude: 22.518986, longitude: 113.963039 },
    radius: 1.5, // 1.5km范围
    habitat: "滨海湿地",
    special_species: ["黑脸琵鹭", "大白鹭", "苍鹭", "普通鸬鹚", "反嘴鹬", "红嘴鸥", "琵嘴鸭", "赤颈鸭", "针尾鸭", "绿翅鸭", "黑翅长脚鹬", "凤头䴙䴘"]
  },
  {
    name: "福田红树林生态公园",
    aliases: [],
    coordinates: { latitude: 22.509273, longitude: 114.039644 },
    radius: 1.2, // 1.2km范围
    habitat: "红树林湿地",
    special_species: ["黑脸琵鹭", "黄胸鹀", "白肩雕", "反嘴鹬", "弯嘴滨鹬", "黑尾塍鹬", "黑翅长脚鹬", "红嘴鸥", "普通鸬鹚", "大白鹭", "小白鹭", "苍鹭"]
  },
  {
    name: "华侨城国家湿地公园",
    aliases: ["华侨城湿地公园"],
    coordinates: { latitude: 22.526312, longitude: 113.981088 },
    radius: 1.0, // 1km范围
    habitat: "淡水湿地",
    special_species: ["黑脸琵鹭", "苍鹭", "普通鸬鹚", "凤头潜鸭", "针尾鸭", "绿翅鸭", "琵嘴鸭", "红嘴鸥", "反嘴鹬", "凤头䴙䴘", "蓝翡翠", "黑翅长脚鹬"]
  },
  {
    name: "内伶仃福田国家级自然保护区",
    aliases: ["福田红树林自然保护区", "内伶仃福田自然保护区"],
    coordinates: { latitude: 22.516700, longitude: 114.005000 },
    radius: 2.0, // 2km范围
    habitat: "红树林生态系统",
    special_species: ["黑脸琵鹭", "黑嘴鸥", "卷羽鹈鹕", "白肩雕", "东方白鹳", "普通鸬鹚", "反嘴鹬", "黑翅长脚鹬", "红嘴鸥", "绿翅鸭", "赤腹鹰", "蛇雕"]
  },
  {
    name: "仙湖植物园",
    aliases: [],
    coordinates: { latitude: 22.577514, longitude: 114.182141 },
    radius: 1.8, // 1.8km范围
    habitat: "山林湿地",
    special_species: ["夜鹭", "白鹭", "池鹭", "赤红山椒鸟", "朱背啄花鸟", "叉尾太阳鸟", "普通翠鸟", "白胸翡翠", "黑鸢", "红嘴蓝鹊", "暗绿绣眼鸟", "红耳鹎"]
  },
  {
    name: "东湖公园",
    aliases: ["深圳东湖公园"],
    coordinates: { latitude: 22.565600, longitude: 114.149600 },
    radius: 1.5, // 1.5km范围
    habitat: "城市湖泊湿地",
    special_species: ["夜鹭", "池鹭", "小白鹭", "大白鹭", "普通翠鸟", "白胸翡翠", "小䴙䴘", "白胸苦恶鸟", "黑鸢", "红耳鹎", "暗绿绣眼鸟", "红嘴蓝鹊"]
  }
];

// 主函数
exports.main = async (event, context) => {
  const wxContext = cloud.getWXContext();

  try {
    // 从事件参数中获取查询条件
    const {
      spotName = null,      // 特定观鸟点名称
      includeNearby = false, // 是否包含周边数据
      limit = 50            // 返回记录数量限制
    } = event;

    let queryConditions = {};
    let selectedSpot = null;

    if (spotName) {
      // 如果指定了特定观鸟点：与本地事实源相同的三层匹配顺序
      // （name 精确 → aliases 精确 → 双向子串），每层按数组顺序取第一个
      selectedSpot = SHENZHEN_BIRDING_SPOTS.find(s => s.name === spotName);

      if (!selectedSpot) {
        selectedSpot = SHENZHEN_BIRDING_SPOTS.find(s => s.aliases.includes(spotName));
      }

      if (!selectedSpot) {
        selectedSpot = SHENZHEN_BIRDING_SPOTS.find(s =>
          s.name.includes(spotName) || spotName.includes(s.name) ||
          s.aliases.some(alias => alias.includes(spotName) || spotName.includes(alias))
        );
      }

      if (!selectedSpot) {
        throw new Error(`未找到名为 ${spotName} 的观鸟点`);
      }

      // 计算经纬度范围（粗略计算）
      const latRange = selectedSpot.radius / 111.0;
      const lngRange = selectedSpot.radius / (111.0 * Math.cos(selectedSpot.coordinates.latitude * Math.PI / 180));

      queryConditions = {
        'location.latitude': _.gte(selectedSpot.coordinates.latitude - latRange)
                              .lte(selectedSpot.coordinates.latitude + latRange),
        'location.longitude': _.gte(selectedSpot.coordinates.longitude - lngRange)
                               .lte(selectedSpot.coordinates.longitude + lngRange),
        verified: true // 只返回已验证的数据
      };
    } else {
      // 如果没有指定特定观鸟点，返回所有代表性观鸟点的数据
      const locationNames = SHENZHEN_BIRDING_SPOTS.map(spot => spot.name);
      queryConditions = {
        locationName: _.in(locationNames),
        verified: true
      };
    }

    // 查询符合条件的鸟类观察数据
    const result = await db.collection('bird_observations')
      .where(queryConditions)
      .limit(limit)
      .orderBy('createdAt', 'desc') // 按创建时间倒序排列
      .get();

    // 添加观鸟点信息
    const enrichedData = result.data.map(observation => {
      const spot = SHENZHEN_BIRDING_SPOTS.find(s =>
        observation.locationName.includes(s.name) || s.name.includes(observation.locationName)
      );

      return {
        ...observation,
        spotInfo: spot ? {
          habitat: spot.habitat,
          special_species: spot.special_species
        } : null
      };
    });

    return {
      success: true,
      data: enrichedData,
      count: enrichedData.length,
      selectedSpot: selectedSpot,
      totalSpots: SHENZHEN_BIRDING_SPOTS.length,
      spotsList: SHENZHEN_BIRDING_SPOTS.map(spot => ({
        name: spot.name,
        habitat: spot.habitat,
        special_species: spot.special_species
      })),
      openid: wxContext.OPENID,
      appid: wxContext.APPID,
      unionid: wxContext.UNIONID,
    };
  } catch (error) {
    console.error('获取特定观鸟点鸟类数据失败:', error);
    return {
      success: false,
      error: error.message
    };
  }
};