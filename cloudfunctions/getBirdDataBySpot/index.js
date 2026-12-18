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
    coordinates: { latitude: 22.516000, longitude: 114.019000 },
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
    special_species: ["夜鹭", "小白鹭", "池鹭", "赤红山椒鸟", "朱背啄花鸟", "叉尾太阳鸟", "普通翠鸟", "白胸翡翠", "黑鸢", "红嘴蓝鹊", "暗绿绣眼鸟", "红耳鹎"]
  },
  {
    name: "东湖公园",
    aliases: ["深圳东湖公园"],
    coordinates: { latitude: 22.562453, longitude: 114.152312 },
    radius: 1.5, // 1.5km范围
    habitat: "城市湖泊湿地",
    special_species: ["夜鹭", "池鹭", "小白鹭", "大白鹭", "普通翠鸟", "白胸翡翠", "小䴙䴘", "白胸苦恶鸟", "黑鸢", "红耳鹎", "暗绿绣眼鸟", "红嘴蓝鹊"]
  },
  // ---- 2026-12-17 观鸟点扩容:山林郊野 7 点(id 7-13),与 birdingSpots.js 逐字一致,TODO-真机核对 ----
  {
    name: "梧桐山风景区",
    aliases: ["梧桐山", "梧桐山国家森林公园"],
    coordinates: { latitude: 22.576903, longitude: 114.184542 },
    radius: 2.0, // 2.0km范围
    habitat: "山地森林",
    special_species: ["山斑鸠", "大山雀", "灰树鹊", "画眉", "黑喉噪鹛", "白喉扇尾鹟", "凤头鹰", "黑卷尾", "黑冠鹃隼", "紫啸鸫", "黄眉柳莺", "白腹蓝鹟", "北灰鹟", "红胁蓝尾鸲", "普通鵟", "燕隼"]
  },
  {
    name: "塘朗山郊野公园",
    aliases: ["塘朗山"],
    coordinates: { latitude: 22.571633, longitude: 113.982150 },
    radius: 1.8, // 1.8km范围
    habitat: "低山林地",
    special_species: ["大山雀", "白喉扇尾鹟", "凤头鹰", "黄眉柳莺", "褐柳莺", "北红尾鸲", "白腹蓝鹟", "红胁蓝尾鸲"]
  },
  {
    name: "马峦山郊野公园",
    aliases: ["马峦山"],
    coordinates: { latitude: 22.639049, longitude: 114.292425 },
    radius: 2.0, // 2.0km范围
    habitat: "山地溪流林地",
    special_species: ["山斑鸠", "小鸦鹃", "灰树鹊", "白喉扇尾鹟", "黑卷尾", "黑冠鹃隼", "紫啸鸫", "褐柳莺", "普通鵟"]
  },
  {
    name: "七娘山",
    aliases: ["大鹏半岛国家地质公园", "七娘山登山道"],
    coordinates: { latitude: 22.521806, longitude: 114.571021 },
    radius: 2.0, // 2.0km范围
    habitat: "原生山地森林",
    special_species: ["灰树鹊", "画眉", "黑喉噪鹛", "凤头鹰", "紫啸鸫", "蓝矶鸫", "普通鵟", "游隼", "鹗"]
  },
  {
    name: "凤凰山森林公园",
    aliases: ["凤凰山"],
    coordinates: { latitude: 22.672840, longitude: 113.849049 },
    radius: 1.5, // 1.5km范围
    habitat: "低山林地",
    special_species: ["画眉", "凤头鹰", "大山雀", "白喉扇尾鹟", "红隼", "鹗"]
  },
  {
    name: "大南山公园",
    aliases: ["大南山"],
    coordinates: { latitude: 22.493576, longitude: 113.907112 },
    radius: 1.2, // 1.2km范围
    habitat: "丘陵林地",
    special_species: ["珠颈斑鸠", "鹊鸲", "蓝矶鸫", "红隼", "白头鹎", "暗绿绣眼鸟"]
  },
  {
    name: "小南山公园",
    aliases: ["小南山"],
    coordinates: { latitude: 22.485673, longitude: 113.881275 },
    radius: 1.0, // 1.0km范围
    habitat: "丘陵林地",
    special_species: ["白头鹎", "鹊鸲", "蓝矶鸫", "红耳鹎", "暗绿绣眼鸟"]
  },
  // ---- 2026-12-17 观鸟点扩容:城市公园 5 点(id 14-18),与 birdingSpots.js 逐字一致,TODO-真机核对 ----
  {
    name: "笔架山公园",
    aliases: [],
    coordinates: { latitude: 22.561948, longitude: 114.077470 },
    radius: 1.2, // 1.2km范围
    habitat: "城市公园",
    special_species: ["树麻雀", "珠颈斑鸠", "乌鸫", "白头鹎", "白喉红臀鹎", "大山雀", "北红尾鸲", "红胁蓝尾鸲", "黄眉柳莺", "黄腰柳莺", "灰背鸫", "北灰鹟"]
  },
  {
    name: "中心公园",
    aliases: ["福田中心公园"],
    coordinates: { latitude: 22.542744, longitude: 114.076724 },
    radius: 1.2, // 1.2km范围
    habitat: "城市公园",
    special_species: ["树麻雀", "乌鸫", "鹊鸲", "黑领椋鸟", "八哥", "白头鹎", "长尾缝叶莺", "斑文鸟", "棕背伯劳", "白鹡鸰", "树鹨", "北红尾鸲", "黄腰柳莺"]
  },
  {
    name: "洪湖公园",
    aliases: [],
    coordinates: { latitude: 22.565811, longitude: 114.120393 },
    radius: 1.2, // 1.2km范围
    habitat: "城市湖泊湿地",
    special_species: ["乌鸫", "白头鹎", "长尾缝叶莺", "白腰文鸟", "斑文鸟", "白鹡鸰", "灰鹡鸰", "黑水鸡", "骨顶鸡", "白腰草鹬", "矶鹬", "小䴙䴘", "普通翠鸟"]
  },
  {
    name: "人才公园",
    aliases: ["深圳人才公园"],
    coordinates: { latitude: 22.511353, longitude: 113.946958 },
    radius: 1.0, // 1.0km范围
    habitat: "滨海城市公园",
    special_species: ["白头鹎", "长尾缝叶莺", "黄腹山鹪莺", "褐头鹪莺", "棕背伯劳", "斑嘴鸭", "金斑鸻", "黑尾鸥", "白额燕鸥"]
  },
  {
    name: "中山公园",
    aliases: ["深圳中山公园", "南头中山公园"],
    coordinates: { latitude: 22.547851, longitude: 113.918976 },
    radius: 1.0, // 1.0km范围
    habitat: "城市公园",
    special_species: ["树麻雀", "珠颈斑鸠", "鹊鸲", "黑领椋鸟", "八哥", "白喉红臀鹎", "白腰文鸟", "树鹨", "红胁蓝尾鸲", "灰椋鸟", "灰背鸫", "小鹀", "黑尾蜡嘴雀"]
  },
  // ---- 2026-12-17 观鸟点扩容:前海西部湿地 3 点 + 东部海岸 2 点(id 19-23),与 birdingSpots.js 逐字一致,TODO-真机核对 ----
  {
    name: "桂湾公园",
    aliases: [],
    coordinates: { latitude: 22.524969, longitude: 113.898685 },
    radius: 1.2, // 1.2km范围
    habitat: "淡水湿地",
    special_species: ["中白鹭", "牛背鹭", "斑嘴鸭", "绿头鸭", "黑水鸡", "骨顶鸡", "白鹡鸰", "灰鹡鸰", "白腰草鹬", "矶鹬", "林鹬", "青脚鹬", "红脚鹬", "普通翠鸟"]
  },
  {
    name: "前海湾滨海公园",
    aliases: ["前湾公园", "前海湾公园"],
    coordinates: { latitude: 22.527869, longitude: 113.890342 },
    radius: 1.8, // 1.8km范围
    habitat: "滨海滩涂",
    special_species: ["中白鹭", "牛背鹭", "白琵鹭", "金眶鸻", "环颈鸻", "灰斑鸻", "金斑鸻", "青脚鹬", "泽鹬", "鹤鹬", "白腰杓鹬", "黑腹滨鹬", "红颈滨鹬", "翘嘴鹬", "大杓鹬", "黑尾鸥", "红嘴巨鸥"]
  },
  {
    name: "西湾红树林湿地公园",
    aliases: ["西湾公园", "西湾红树林公园"],
    coordinates: { latitude: 22.593516, longitude: 113.833999 },
    radius: 1.8, // 1.8km范围
    habitat: "滨海红树林",
    special_species: ["八哥", "灰椋鸟", "黄腹山鹪莺", "褐头鹪莺", "棕背伯劳", "褐翅鸦鹃", "黑翅鸢", "中白鹭", "牛背鹭", "青脚鹬", "红脚鹬", "泽鹬", "鹤鹬", "翘嘴鹬", "大杓鹬", "扇尾沙锥", "灰头麦鸡"]
  },
  {
    name: "西涌海滩",
    aliases: ["西涌", "西涌沙滩"],
    coordinates: { latitude: 22.472576, longitude: 114.534248 },
    radius: 2.0, // 2.0km范围
    habitat: "沙岸海滩",
    special_species: ["金眶鸻", "环颈鸻", "金斑鸻", "白额燕鸥", "红嘴巨鸥", "理氏鹨", "红尾伯劳", "蓝矶鸫", "黑喉石䳭", "灰头鹀", "小鹀", "红隼", "游隼", "燕隼", "鹗"]
  },
  {
    name: "坝光银叶树湿地园",
    aliases: ["坝光", "银叶树湿地园", "坝光湿地公园"],
    coordinates: { latitude: 22.646644, longitude: 114.518702 },
    radius: 1.5, // 1.5km范围
    habitat: "红树林湿地",
    special_species: ["白喉红臀鹎", "黄腹山鹪莺", "褐头鹪莺", "白腰文鸟", "褐翅鸦鹃", "小鸦鹃", "黑翅鸢", "黑卷尾", "理氏鹨", "红尾伯劳", "黑喉石䳭", "灰头鹀", "扇尾沙锥", "林鹬", "灰头麦鸡", "白胸翡翠"]
  },
  {
    name: "海上田园",
    aliases: ["深圳海上田园", "海上田园旅游区"],
    coordinates: { latitude: 22.727047, longitude: 113.770726 },
    radius: 1.5, // 1.5km范围
    habitat: "滨海湿地",
    special_species: ["大白鹭", "小白鹭", "苍鹭", "夜鹭", "普通翠鸟", "白胸翡翠", "黑水鸡", "斑嘴鸭", "红嘴鸥"]
  },
  {
    name: "铁岗水库",
    aliases: ["铁岗水库湿地", "铁岗水库环湖"],
    coordinates: { latitude: 22.628469, longitude: 113.883998 },
    radius: 2.0, // 2.0km范围
    habitat: "水库湿地",
    special_species: ["大白鹭", "小白鹭", "苍鹭", "夜鹭", "普通翠鸟", "白胸翡翠", "小䴙䴘", "黑水鸡", "凤头䴙䴘"]
  },
  {
    name: "平峦山公园",
    aliases: ["平峦山郊野公园", "平峦山"],
    coordinates: { latitude: 22.608322, longitude: 113.876462 },
    radius: 1.5, // 1.5km范围
    habitat: "低山林地",
    special_species: ["白头鹎", "红耳鹎", "暗绿绣眼鸟", "大山雀", "普通翠鸟", "黑鸢", "凤头鹰"]
  },
  {
    name: "阳台山森林公园",
    aliases: ["阳台山", "羊台山", "羊台山森林公园"],
    coordinates: { latitude: 22.651479, longitude: 113.965105 },
    radius: 2.0, // 2.0km范围
    habitat: "山地森林",
    special_species: ["画眉", "黑喉噪鹛", "大山雀", "白喉扇尾鹟", "凤头鹰", "黑鸢", "普通翠鸟", "白胸翡翠"]
  },
  {
    name: "大雁山森林公园",
    aliases: ["大雁山", "大雁山公园"],
    coordinates: { latitude: 22.713020, longitude: 113.918763 },
    radius: 1.5, // 1.5km范围
    habitat: "山地林地",
    special_species: ["白头鹎", "红耳鹎", "暗绿绣眼鸟", "大山雀", "黑卷尾", "黑鸢"]
  },
  {
    name: "西丽湖",
    aliases: ["西丽水库", "西沥水库"],
    coordinates: { latitude: 22.606699, longitude: 113.938054 },
    radius: 1.5, // 1.5km范围
    habitat: "水库湖泊湿地",
    special_species: ["大白鹭", "小白鹭", "苍鹭", "夜鹭", "普通翠鸟", "白胸翡翠", "小䴙䴘", "黑水鸡"]
  },
  {
    name: "九围湿地公园",
    aliases: ["九围湖湿地公园", "九围生态库"],
    coordinates: { latitude: 22.641200, longitude: 113.872900 },
    radius: 1.5, // 1.5km范围
    habitat: "淡水湿地",
    special_species: ["大白鹭", "小白鹭", "苍鹭", "夜鹭", "普通翠鸟", "白胸翡翠", "黑水鸡", "小䴙䴘", "斑嘴鸭"]
  },
  {
    name: "铁仔山公园",
    aliases: ["铁仔山"],
    coordinates: { latitude: 22.592327, longitude: 113.863621 },
    radius: 1.5, // 1.5km范围
    habitat: "滨海丘陵林地",
    special_species: ["白头鹎", "红耳鹎", "暗绿绣眼鸟", "棕背伯劳", "黑卷尾", "黑鸢"]
  },
  {
    name: "尖岗山公园",
    aliases: ["尖岗山"],
    coordinates: { latitude: 22.590397, longitude: 113.914738 },
    radius: 1.2, // 1.2km范围
    habitat: "低山林地与湿地",
    special_species: ["大白鹭", "小白鹭", "夜鹭", "普通翠鸟", "白头鹎", "红耳鹎", "黑鸢"]
  },
  {
    name: "洪田火山公园",
    aliases: ["洪田火山郊野公园", "洪田火山"],
    coordinates: { latitude: 22.700501, longitude: 113.856494 },
    radius: 1.5, // 1.5km范围
    habitat: "丘陵林地",
    special_species: ["白头鹎", "红耳鹎", "暗绿绣眼鸟", "棕背伯劳", "黑卷尾", "黑鸢"]
  },
  {
    name: "石岩湿地公园",
    aliases: ["铁岗石岩湿地公园", "石岩湿地"],
    coordinates: { latitude: 22.690966, longitude: 113.911201 },
    radius: 2.0, // 2.0km范围
    habitat: "淡水湿地",
    special_species: ["大白鹭", "小白鹭", "苍鹭", "夜鹭", "普通翠鸟", "白胸翡翠", "黑水鸡", "小䴙䴘", "黑翅长脚鹬"]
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