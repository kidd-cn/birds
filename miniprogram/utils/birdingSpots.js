/**
 * 深圳观鸟点统一数据源（地图、列表、徽章、云查询共用）。
 *
 * 每个条目合并两处来源：
 * - 公园详情（location / description / area / openingHours / transportation /
 *   features / bestBirdingTime / hotspots / observationTips / rating / ecology）
 *   来自 pages/birding-spots 页面 onLoad 里的富内容列表，原样搬入；
 * - coordinates / habitat / special_species / radius 取自原 utils/birdingSpots.js
 *   与云函数中同名观鸟点的现成值。
 *
 * 顺序即列表展示顺序，勿随意调整。
 */
const SHENZHEN_BIRDING_SPOTS = [
  {
    id: 1,
    name: '深圳湾公园',
    aliases: [],
    location: '深圳市南山区望海路1408号',
    coordinates: { latitude: 22.518986, longitude: 113.963039 },
    radius: 1.5,
    area: '128.74公顷',
    openingHours: '6:00-23:00',
    transportation: '地铁9号线深圳湾公园站C/D出口，出站即达南侧滩涂；低潮位时观赏效果最佳。',
    habitat: '滨海湿地',
    description: '深圳湾公园位于深圳市南山区，沿深圳湾海岸线而建，总面积约128.74公顷，是深圳最著名的滨海生态公园。拥有独特的红树林湿地生态系统，与福田红树林自然保护区连成一体，面向碧波荡漾的深圳湾。这里记录鸟类超过200种，是全球极度濒危鸟类黑脸琵鹭的重要越冬地，每年约有375只黑脸琵鹭在此过冬，占全球总数的近1/10。',
    features: '沿海湿地，红树林生态系统，全球黑脸琵鹭重要越冬地',
    bestBirdingTime: '每年11月至次年3月最佳，低潮位时（潮汐1.2米以下）是观察水鸟的最佳时机',
    hotspots: '红树林海滨生态公园南侧滩涂、深圳湾地铁站南侧滩涂、沙河入海口滩涂',
    observationTips: '携带望远镜，着装颜色较暗避免惊扰鸟类。低潮位时鸟类集中在滩涂觅食，视野开阔观察效果最佳。注意保护环境，不投喂鸟类。',
    rating: 5,
    special_species: ['黑脸琵鹭', '大白鹭', '苍鹭', '普通鸬鹚', '反嘴鹬', '红嘴鸥', '琵嘴鸭', '赤颈鸭', '针尾鸭', '绿翅鸭', '黑翅长脚鹬', '凤头䴙䴘'],
    ecology: {
      habitat: '滨海红树林湿地生态系统',
      vegetation: '红树林群落、沿海滩涂植被',
      seasonalFeatures: '冬季候鸟天堂，11月至次年3月鸟类最为丰富',
      conservationStatus: '全球黑脸琵鹭重要越冬地，占全球总数近1/10'
    }
  },
  {
    id: 2,
    name: '福田红树林生态公园',
    aliases: [],
    location: '深圳市福田区',
    coordinates: { latitude: 22.509273, longitude: 114.039644 },
    radius: 1.2,
    area: '',
    openingHours: '',
    transportation: '地铁3号线益田站D出口 / 7号线沙尾站B出口',
    habitat: '红树林湿地',
    description: '与香港米埔自然保护区一河之隔，同属深圳湾生态系统核心。红雨湖的生态浮岛是秋季观鸟的好地方，吸引大量水鸟在此栖息。',
    features: '红树林湿地，与香港米埔自然保护区一河之隔，同属深圳湾生态系统核心',
    bestBirdingTime: '全年，春秋迁徙季节最佳',
    hotspots: '红雨湖生态浮岛',
    observationTips: '携带望远镜，保持安静，不投喂鸟类。',
    rating: 5,
    special_species: ['黑脸琵鹭', '黄胸鹀', '白肩雕', '反嘴鹬', '弯嘴滨鹬', '黑尾塍鹬', '黑翅长脚鹬', '红嘴鸥', '普通鸬鹚', '大白鹭', '小白鹭', '苍鹭'],
    ecology: {
      habitat: '红树林湿地',
      vegetation: '红树林',
      seasonalFeatures: '秋季观鸟的好地方，吸引大量水鸟栖息',
      conservationStatus: '与香港米埔自然保护区一河之隔，同属深圳湾生态系统核心'
    }
  },
  {
    id: 3,
    name: '华侨城国家湿地公园',
    aliases: ['华侨城湿地公园'],
    location: '深圳市南山区白石路东8号',
    coordinates: { latitude: 22.526312, longitude: 113.981088 },
    radius: 1.0,
    area: '现有面积（修复后相比2007年提升超一倍）',
    openingHours: '9:00-17:00（周一闭馆）',
    transportation: '地铁1号线侨城东站B出口，步行约10分钟。需提前预约入园（每日限流400人），可通过官网或微信公众号预约。',
    habitat: '淡水湿地',
    description: '华侨城湿地公园位于深圳市南山区，是中国唯一地处现代化大都市腹地的滨海红树林湿地。公园保留了原始海岸线的原貌及原生红树林群落，践行\'还自然一个自然的状态\'的创新管理理念。公园共记录鸟类171种、植被320种，平均每年记录鸟类超1万只次，2018年底还记录到豹猫种群的繁育，印证了湿地生态系统已日趋稳定。',
    features: '城市腹地红树林湿地，创新生态管理理念，预约限流参观',
    bestBirdingTime: '全年皆宜，候鸟季（10月至次年4月）鸟类种类和数量最为丰富，非候鸟季以留鸟为主',
    hotspots: '湿地生境维护区、生态浮岛周边、公园内多处观鸟点',
    observationTips: '必须提前预约入园，准时到达。园内保持安静，不大声喧哗。不投喂鸟类，不离开指定路径，注意保护自然环境。观察水鸟时建议携带望远镜。',
    rating: 5,
    special_species: ['黑脸琵鹭', '苍鹭', '普通鸬鹚', '凤头潜鸭', '针尾鸭', '绿翅鸭', '琵嘴鸭', '红嘴鸥', '反嘴鹬', '凤头䴙䴘', '蓝翡翠', '黑翅长脚鹬'],
    ecology: {
      habitat: '城市滨海红树林湿地生态系统',
      vegetation: '原生红树林群落、多样化生态植被',
      seasonalFeatures: '全年适宜观鸟，候鸟季与留鸟季节各具特色',
      conservationStatus: '践行\'无痕湿地\'理念，生态系统日趋稳定'
    }
  },
  {
    id: 4,
    name: '内伶仃福田国家级自然保护区',
    aliases: ['福田红树林自然保护区', '内伶仃福田自然保护区'],
    location: '深圳市福田区红树林路1号',
    coordinates: { latitude: 22.516000, longitude: 114.019000 },
    radius: 2.0,
    area: '国家级自然保护区核心区域',
    openingHours: '9:00-17:00',
    transportation: '地铁9号线侨城东站B出口，步行约15分钟。可与深圳湾公园联程游览。',
    habitat: '红树林生态系统',
    description: '福田红树林自然保护区与深圳湾公园、福田红树林湿地公园连成一体，是国家级自然保护区。拥有完整的红树林生态系统，是深圳湾湿地的重要组成部分。这里是东亚-澳大利西亚候鸟迁徙通道上的重要驿站，记录鸟类约200种，其中23种为国家重点保护鸟类。每年有超过10万只的候鸟在深圳湾歇脚或过冬。',
    features: '国家级自然保护区，东亚-澳大利西亚候鸟迁徙重要驿站，全球黑脸琵鹭重要栖息地',
    bestBirdingTime: '每年11月至次年3月为最佳观鸟期，此时候鸟数量达到峰值',
    hotspots: '红树林海滨生态公园南侧、深圳湾地铁站南侧滩涂、沙河入海口滩涂',
    observationTips: '鸟类活动最频繁的时间是日出后2小时和日落前2小时。观察黑脸琵鹭时请保持距离，避免干扰。注意查看当日潮汐预报，选择合适时间前往。严禁捕捉、干扰野生鸟类。',
    rating: 5,
    special_species: ['黑脸琵鹭', '黑嘴鸥', '卷羽鹈鹕', '白肩雕', '东方白鹳', '普通鸬鹚', '反嘴鹬', '黑翅长脚鹬', '红嘴鸥', '绿翅鸭', '赤腹鹰', '蛇雕'],
    ecology: {
      habitat: '国家级红树林湿地生态系统',
      vegetation: '完整红树林群落，近海与海岸湿地植被',
      seasonalFeatures: '冬季候鸟高峰，11月至次年3月鸟类最为密集',
      conservationStatus: '国家重要湿地，全球黑脸琵鹭重要栖息地（占全球总量8.6%）'
    }
  },
  {
    id: 5,
    name: '仙湖植物园',
    aliases: [],
    location: '深圳市罗湖区莲塘仙湖路160号',
    coordinates: { latitude: 22.577514, longitude: 114.182141 },
    radius: 1.8,
    area: '668公顷',
    openingHours: '8:00-18:00',
    transportation: '梧桐山假日专线1号、M445路公交车仙湖植物园站。节假日可能拥堵，建议错峰出行。',
    habitat: '山林湿地',
    description: '仙湖植物园位于深圳市罗湖区梧桐山脚下，是梧桐山风景区的重要组成部分。植物园依山傍水，拥有丰富的亚热带常绿阔叶林植被，生态环境优越。根据梧桐山风景区的调查，共记录鸟类3目14科19种，其中鹰形目1种，蜀形目2种，雀形目16种，以林鸟为主。',
    features: '山地森林生态系统，亚热带常绿阔叶林，林鸟栖息地',
    bestBirdingTime: '春季（3-5月）候鸟迁徙经过，林鸟繁殖期活跃；秋季（9-11月）候鸟南迁过境；全年留鸟可见',
    hotspots: '湖区周边（水鸟和林鸟交汇地带）、山林步道（观察林鸟和猛禽）、棕榈园和苏铁园等专类园',
    observationTips: '观察林鸟建议清晨前往，鸟鸣最活跃。爬山时注意安全，穿防滑鞋。可关注植物园微信公众号了解特别展览和鸟类活动信息。山林中蚊虫较多，建议携带驱蚊用品。',
    rating: 4,
    special_species: ['夜鹭', '小白鹭', '池鹭', '赤红山椒鸟', '朱背啄花鸟', '叉尾太阳鸟', '普通翠鸟', '白胸翡翠', '黑鸢', '红嘴蓝鹊', '暗绿绣眼鸟', '红耳鹎'],
    ecology: {
      habitat: '亚热带山地森林生态系统',
      vegetation: '亚热带常绿阔叶林，苏铁、竹类、蕨类及多种乔灌木',
      seasonalFeatures: '春秋季候鸟迁徙，全年留鸟栖息，四季鸟种不同',
      conservationStatus: '梧桐山风景区鸟类栖息地重要组成部分'
    }
  },
  {
    id: 6,
    name: '东湖公园',
    aliases: ['深圳东湖公园'],
    location: '深圳市罗湖区爱国路4006号',
    coordinates: { latitude: 22.562453, longitude: 114.152312 },
    radius: 1.5,
    area: '深圳市最早建立的市政公园之一',
    openingHours: '6:00-22:00',
    transportation: '地铁14号线黄木岗站A出口，步行约10分钟。附近停车位紧张，建议公共交通前往。',
    habitat: '城市湖泊湿地',
    description: '深圳东湖公园位于深圳市罗湖区，始建于1961年，是深圳市最早建立的市政公园之一。公园属于深圳东湖地方级湿地自然公园，是梧桐山风景区的组成部分。公园以湖泊湿地为主，水生生物丰富，拥有广阔的湿地面积，湖中成片生长的芦苇群落，是水鸟觅食与栖息的理想场所。根据区域评价报告，东湖公园共记录鸟类7目16科24种。',
    features: '城市湖泊湿地，淡水咸水交汇，芦苇群落，梧桐山风景区组成部分',
    bestBirdingTime: '冬季（11月-次年3月）候鸟越冬期水鸟数量增加；春季（3-5月）留鸟繁殖期鸣声活跃；清晨和傍晚为鸟类觅食活动高峰期',
    hotspots: '湖区沿岸（观察鹭类、黑水鸡等水鸟）、芦苇湿地（观察鹬类、秧鸡等）、竹林和树林（观察林鸟和猛禽）、东湖绿道（沿湖观鸟步道）',
    observationTips: '清晨和傍晚是观察鸟类最佳时间。观鸟时建议沿着湖边绿道行走，动静结合观察鸟类。湖区蚊虫较多，建议做好防护措施。注意保持湖水清洁，不要乱丢垃圾。',
    rating: 4,
    special_species: ['夜鹭', '池鹭', '小白鹭', '大白鹭', '普通翠鸟', '白胸翡翠', '小䴙䴘', '白胸苦恶鸟', '黑鸢', '红耳鹎', '暗绿绣眼鸟', '红嘴蓝鹊'],
    ecology: {
      habitat: '城市淡水湖泊湿地生态系统',
      vegetation: '芦苇群落、麻竹群落、湖滨植物、绿化带树木',
      seasonalFeatures: '冬季候鸟越冬，春季留鸟繁殖，留鸟为主，春秋有少量迁徙鸟',
      conservationStatus: '深圳市早期建立的鸟类栖息地，城市生态绿肺'
    }
  },
  // ---- 2026-12-17 观鸟点扩容:山林郊野 7 点(id 7-13),坐标 GCJ-02 公开资料,TODO-真机核对 ----
  {
    id: 7,
    name: '梧桐山风景区',
    aliases: ['梧桐山', '梧桐山国家森林公园'],
    location: '深圳市罗湖区、盐田区交界',
    coordinates: { latitude: 22.576903, longitude: 114.184542 },   // 高德 POI(2026-12-18 采集,茂仔村137号)
    radius: 2.0,
    area: '',
    openingHours: '',
    transportation: '',
    habitat: '山地森林',
    description: '梧桐山是深圳第一高峰（大梧桐海拔943.7米），横跨罗湖、盐田两区，拥有大面积南亚热带常绿阔叶林和沟谷溪流。山体林相保存完好，是深圳山林鸟种最丰富的区域之一，也是春秋季猛禽迁徙过境的重要观测点，凤头鹰、普通鵟等沿山脊气流盘旋过境。',
    features: '深圳第一高峰，原生常绿阔叶林，猛禽迁徙过境观测点',
    bestBirdingTime: '清晨林鸟鸣唱最活跃；秋季（9-11月）猛禽过境高峰；冬季北红尾鸲等冬候鸟抵达',
    hotspots: '泰山涧溪流步道、好汉坡山脊线、大梧桐顶（猛禽观测）',
    observationTips: '观林鸟宜清晨上山，沿溪谷步道缓行静听鸟鸣；猛禽季在山顶仰观需防晒；山路陡峭，备足饮水，注意防蚊蚁。',
    rating: 4,
    special_species: ['山斑鸠', '大山雀', '灰树鹊', '画眉', '黑喉噪鹛', '白喉扇尾鹟', '凤头鹰', '黑卷尾', '黑冠鹃隼', '紫啸鸫', '黄眉柳莺', '白腹蓝鹟', '北灰鹟', '红胁蓝尾鸲', '普通鵟', '燕隼'],
    ecology: {
      habitat: '亚热带常绿阔叶林与沟谷溪流生态系统',
      vegetation: '常绿阔叶林、溪流灌丛',
      seasonalFeatures: '春秋猛禽过境，四季林鸟栖息',
      conservationStatus: '深圳山林鸟类核心栖息地，省级风景名胜区'
    }
  },
  {
    id: 8,
    name: '塘朗山郊野公园',
    aliases: ['塘朗山'],
    location: '深圳市南山区龙珠大道北侧',
    coordinates: { latitude: 22.571633, longitude: 113.982150 },   // 高德 POI(2026-12-18 采集,龙珠六路尽头)
    radius: 1.8,
    area: '',
    openingHours: '',
    transportation: '',
    habitat: '低山林地',
    description: '塘朗山位于南山区中部，主峰海拔430米，是城市中心区边缘的低山郊野公园，龙珠门至山顶步道穿行于次生林与灌丛之间。这里离市区最近，是观察城郊林鸟、过境柳莺与猛禽的便捷去处，冬季北红尾鸲等偶见于步道灌丛。',
    features: '城市近郊低山林地，步道成熟，观鸟便利',
    bestBirdingTime: '全年留鸟可见；清晨为鸟鸣高峰；迁徙季（3-5月、9-11月）柳莺鹟类过境',
    hotspots: '龙珠门登山道、塘朗山顶观景台、极目阁',
    observationTips: '清晨人流少、鸟况好；步道较陡，穿防滑鞋；保持安静，不投喂、不播放鸟鸣引鸟。',
    rating: 3,
    special_species: ['大山雀', '白喉扇尾鹟', '凤头鹰', '黄眉柳莺', '褐柳莺', '北红尾鸲', '白腹蓝鹟', '红胁蓝尾鸲'],
    ecology: {
      habitat: '城郊低山次生林生态系统',
      vegetation: '次生常绿阔叶林、灌丛',
      seasonalFeatures: '春秋迁徙季过境鸟丰富',
      conservationStatus: '城市生态廊道重要节点'
    }
  },
  {
    id: 9,
    name: '马峦山郊野公园',
    aliases: ['马峦山'],
    location: '深圳市坪山区',
    coordinates: { latitude: 22.639049, longitude: 114.292425 },   // 高德 POI(2026-12-18 采集,坪马线公路)
    radius: 2.0,
    area: '',
    openingHours: '',
    transportation: '',
    habitat: '山地溪流林地',
    description: '马峦山位于坪山区，主峰海拔590余米，拥有深圳少有的天然瀑布与山溪生境，植被以常绿阔叶林和溪谷林为主。溪流环境吸引紫啸鸫等溪流鸟类在溪石间觅食，山林间可见鸦鹃、鹃隼等，是深圳东部山林观鸟的代表区域。',
    features: '天然瀑布溪流生境，深圳东部山林代表，溪流鸟种特色',
    bestBirdingTime: '全年留鸟可见，夏季溪流鸟活跃；春秋迁徙季过境林鸟丰富',
    hotspots: '马峦山瀑布群沿线溪谷、山顶环线步道',
    observationTips: '溪谷湿滑注意防滑；夏季蚊虫多做好防护；沿溪静观可见紫啸鸫在溪石间觅食，勿惊扰。',
    rating: 4,
    special_species: ['山斑鸠', '小鸦鹃', '灰树鹊', '白喉扇尾鹟', '黑卷尾', '黑冠鹃隼', '紫啸鸫', '褐柳莺', '普通鵟'],
    ecology: {
      habitat: '山地溪流森林生态系统',
      vegetation: '常绿阔叶林、溪谷湿生植被',
      seasonalFeatures: '夏季溪流鸟活跃，春秋过境鸟丰富',
      conservationStatus: '深圳东部生态保育区'
    }
  },
  {
    id: 10,
    name: '七娘山',
    aliases: ['大鹏半岛国家地质公园', '七娘山登山道'],
    location: '深圳市大鹏新区',
    coordinates: { latitude: 22.521806, longitude: 114.571021 },   // 高德 POI(2026-12-18 采集,七娘山)
    radius: 2.0,
    area: '',
    openingHours: '',
    transportation: '',
    habitat: '原生山地森林',
    description: '七娘山位于大鹏半岛国家地质公园内，主峰海拔869米，是深圳第二高峰，保存有大面积原生性较强的山地森林。山深林密，人为干扰少，是画眉、黑喉噪鹛等深层林鸟的可靠栖息地，也是东部猛禽过境与海边崖石鸟类的观测点。',
    features: '深圳第二高峰，原生山地森林，深层林鸟可靠落点',
    bestBirdingTime: '全年留鸟可见；春秋猛禽过境期山顶可观鹰隼盘旋',
    hotspots: '地质公园登山道、七娘山顶、崖岩观海段',
    observationTips: '山高路远，登顶往返需大半天，备足饮水补给；深林鸟害羞难见，以听声辨位为主；注意天气突变。',
    rating: 4,
    special_species: ['灰树鹊', '画眉', '黑喉噪鹛', '凤头鹰', '紫啸鸫', '蓝矶鸫', '普通鵟', '游隼', '鹗'],
    ecology: {
      habitat: '大鹏半岛原生山地森林生态系统',
      vegetation: '原生常绿阔叶林、山顶矮林',
      seasonalFeatures: '全年林鸟栖息，春秋猛禽过境',
      conservationStatus: '国家地质公园核心保护区'
    }
  },
  {
    id: 11,
    name: '凤凰山森林公园',
    aliases: ['凤凰山'],
    location: '深圳市宝安区福永街道',
    coordinates: { latitude: 22.672840, longitude: 113.849049 },   // 高德 POI(2026-12-18 采集,凤凰山大道)
    radius: 1.5,
    area: '',
    openingHours: '',
    transportation: '',
    habitat: '低山林地',
    description: '凤凰山位于宝安区福永街道，主峰海拔376米，山林与庙宇园林相融。山体次生林茂密，画眉等灌丛鸟类在林缘灌丛活跃，山顶开阔处可观察红隼、鹗等猛禽借风盘旋，是宝安片区林鸟观测的主要落点。',
    features: '宝安最大山林公园，林缘灌丛鸟种丰富，猛禽观测点',
    bestBirdingTime: '清晨林鸟活跃；秋季猛禽过境；全年留鸟可见',
    hotspots: '凤凰山登山道、望烟楼山顶、林缘灌丛带',
    observationTips: '节假日香客游人多，宜清晨前往；观画眉耐心守候林缘灌丛；保持安静，不使用鸟鸣播放器。',
    rating: 3,
    special_species: ['画眉', '凤头鹰', '大山雀', '白喉扇尾鹟', '红隼', '鹗'],
    ecology: {
      habitat: '宝安低山次生林生态系统',
      vegetation: '次生阔叶林、林缘灌丛',
      seasonalFeatures: '全年留鸟，秋季猛禽过境',
      conservationStatus: '宝安城市绿肺与山林栖息地'
    }
  },
  {
    id: 12,
    name: '大南山公园',
    aliases: ['大南山'],
    location: '深圳市南山区蛇口',
    coordinates: { latitude: 22.493576, longitude: 113.907112 },   // 高德 POI(2026-12-18 采集,南山公园主点)
    radius: 1.2,
    area: '',
    openingHours: '',
    transportation: '',
    habitat: '丘陵林地',
    description: '大南山位于南山区蛇口，主峰海拔336米，山体三面临城一面向海，荔枝林与次生林覆盖山坡。林鸟以珠颈斑鸠、鹊鸲等城郊常见种为主，山顶与临海崖石可远眺深圳湾，蓝矶鸫偶见于岩石坡面，是蛇口片区便捷的日常观鸟点。',
    features: '蛇口城郊山体，荔林次生林，临海崖石观测',
    bestBirdingTime: '全年留鸟可见，清晨与傍晚最佳；秋冬崖石鸟种偶现',
    hotspots: '大南山登山道、山顶观景平台、南坡荔枝林',
    observationTips: '市民晨练人多，宜早到；观鸟可结合山顶远眺深圳湾；注意山路台阶湿滑。',
    rating: 3,
    special_species: ['珠颈斑鸠', '鹊鸲', '蓝矶鸫', '红隼', '白头鹎', '暗绿绣眼鸟'],
    ecology: {
      habitat: '城郊丘陵荔林生态系统',
      vegetation: '荔枝林、次生阔叶林',
      seasonalFeatures: '全年留鸟栖息',
      conservationStatus: '蛇口片区山林生态绿肺'
    }
  },
  {
    id: 13,
    name: '小南山公园',
    aliases: ['小南山'],
    location: '深圳市南山区赤湾',
    coordinates: { latitude: 22.485673, longitude: 113.881275 },   // 高德 POI(2026-12-18 采集,小南山公园)
    radius: 1.0,
    area: '',
    openingHours: '',
    transportation: '',
    habitat: '丘陵林地',
    description: '小南山位于南山区赤湾，海拔约130米，毗邻妈湾港与伶仃洋海面，是山体紧凑的丘陵公园。山脚林带以白头鹎、红耳鹎等鹎类为主，山顶可俯瞰赤湾港海面，蓝矶鸫等岩栖鸟类偶见于山石与护坡，是蛇口南部的滨海眺望观鸟点。',
    features: '赤湾滨海丘陵，鹎类集中，山海观测结合',
    bestBirdingTime: '全年留鸟可见，清晨最佳',
    hotspots: '小南山登山步道、山顶观海平台、山脚林带',
    observationTips: '山体小、线路短，可与赤湾左炮台等古迹联程游览；临海风大注意保暖；不惊扰林带停歇的候鸟。',
    rating: 3,
    special_species: ['白头鹎', '鹊鸲', '蓝矶鸫', '红耳鹎', '暗绿绣眼鸟'],
    ecology: {
      habitat: '滨海丘陵林地生态系统',
      vegetation: '常绿阔叶林、灌丛',
      seasonalFeatures: '全年留鸟栖息',
      conservationStatus: '蛇口南部滨海生态节点'
    }
  },
  // ---- 2026-12-17 观鸟点扩容:城市公园 5 点(id 14-18),坐标 GCJ-02 公开资料,TODO-真机核对 ----
  {
    id: 14,
    name: '笔架山公园',
    aliases: [],
    location: '深圳市福田区梅岗路',
    coordinates: { latitude: 22.561948, longitude: 114.077470 },   // 高德 POI(2026-12-18 采集,笔架山公园)
    radius: 1.2,
    area: '',
    openingHours: '',
    transportation: '',
    habitat: '城市公园',
    description: '笔架山公园位于福田区梅岗路，北依笔架山三峰，园内丘陵林地与草坪湖塘相间，是福田中心区的城市绿肺。林缘与灌丛常见树麻雀、珠颈斑鸠、乌鸫等留鸟，迁徙季黄眉柳莺、黄腰柳莺、北灰鹟等过境林鸟穿梭林间，冬季北红尾鸲、红胁蓝尾鸲等冬候鸟现身。',
    features: '福田中心区城市山林公园，过境林鸟观测便利',
    bestBirdingTime: '全年留鸟可见；迁徙季（3-5月、9-11月）过境林鸟丰富；冬季冬候鸟抵达',
    hotspots: '笔冠峰登山道、双湖园区林缘、草坪灌丛带',
    observationTips: '清晨人少鸟多；林间缓步静观；不投喂、不播放鸟鸣引鸟。',
    rating: 3,
    special_species: ['树麻雀', '珠颈斑鸠', '乌鸫', '白头鹎', '白喉红臀鹎', '大山雀', '北红尾鸲', '红胁蓝尾鸲', '黄眉柳莺', '黄腰柳莺', '灰背鸫', '北灰鹟'],
    ecology: {
      habitat: '城市丘陵林地生态系统',
      vegetation: '常绿阔叶林、草坪灌丛',
      seasonalFeatures: '春秋过境林鸟丰富，冬季冬候鸟',
      conservationStatus: '福田中心区生态绿肺'
    }
  },
  {
    id: 15,
    name: '中心公园',
    aliases: ['福田中心公园'],
    location: '深圳市福田区华富路',
    coordinates: { latitude: 22.542744, longitude: 114.076724 },   // 高德 POI(2026-12-18 采集,深圳中心公园)
    radius: 1.2,
    area: '',
    openingHours: '',
    transportation: '',
    habitat: '城市公园',
    description: '中心公园位于福田区华富路，沿福田河延展，是贯穿市中心的城市绿带公园。河岸绿地与乔灌木层次丰富，树麻雀、鹊鸲、八哥、黑领椋鸟等常见留鸟密度高，长尾缝叶莺在灌丛织巢，白鹡鸰沿河觅食，冬季树鹨、黄腰柳莺等在林间草坪活动。',
    features: '福田河城市绿带，常见留鸟密度高，缝叶莺织巢可观',
    bestBirdingTime: '全年，清晨与傍晚最佳；冬季河岸鹡鸰鹨类活跃',
    hotspots: '福田河沿岸步道、南区草坪灌丛、北区乔灌木林带',
    observationTips: '沿河步道缓行观鸟；缝叶莺巢位勿围观久留；文明观鸟不惊扰。',
    rating: 3,
    special_species: ['树麻雀', '乌鸫', '鹊鸲', '黑领椋鸟', '八哥', '白头鹎', '长尾缝叶莺', '斑文鸟', '棕背伯劳', '白鹡鸰', '树鹨', '北红尾鸲', '黄腰柳莺'],
    ecology: {
      habitat: '城市河岸绿带生态系统',
      vegetation: '乔灌木林带、河岸草坪',
      seasonalFeatures: '全年留鸟，冬季冬候鸟草坪觅食',
      conservationStatus: '福田河生态廊道'
    }
  },
  {
    id: 16,
    name: '洪湖公园',
    aliases: [],
    location: '深圳市罗湖区文锦北路',
    coordinates: { latitude: 22.565811, longitude: 114.120393 },   // 高德 POI(2026-12-18 采集,洪湖公园)
    radius: 1.2,
    area: '',
    openingHours: '',
    transportation: '',
    habitat: '城市湖泊湿地',
    description: '洪湖公园位于罗湖区文锦北路，以荷塘水景著称，夏季荷花开时也是水鸟活跃期。黑水鸡在荷叶间游弋觅食，小䴙䴘潜水捕鱼，普通翠鸟立于枝头伺机入水，冬季骨顶鸡、白腰草鹬等加入，是市区观察淡水水鸟的经典地点。',
    features: '城市荷塘湿地，淡水水鸟经典观测点，夏荷冬鸟各有看点',
    bestBirdingTime: '全年；夏季荷塘水鸟活跃，冬季候鸟增加；清晨最佳',
    hotspots: '洪湖主湖荷塘沿岸、东湖连通水域、芦苇灌丛带',
    observationTips: '沿湖步道定点静观；水鸟多在荷叶边缘出没；不投喂，保持湖面清洁。',
    rating: 4,
    special_species: ['乌鸫', '白头鹎', '长尾缝叶莺', '白腰文鸟', '斑文鸟', '白鹡鸰', '灰鹡鸰', '黑水鸡', '骨顶鸡', '白腰草鹬', '矶鹬', '小䴙䴘', '普通翠鸟'],
    ecology: {
      habitat: '城市淡水湖泊荷塘湿地',
      vegetation: '荷塘、芦苇、湖滨绿树',
      seasonalFeatures: '夏季水鸟活跃，冬季候鸟增加',
      conservationStatus: '罗湖城市湿地生态节点'
    }
  },
  {
    id: 17,
    name: '人才公园',
    aliases: ['深圳人才公园'],
    location: '深圳市南山区后海',
    coordinates: { latitude: 22.511353, longitude: 113.946958 },   // 高德 POI(2026-12-18 采集,深圳人才公园)
    radius: 1.0,
    area: '',
    openingHours: '',
    transportation: '',
    habitat: '滨海城市公园',
    description: '人才公园位于南山区后海，临深圳湾内湾，草坪疏林与滨海步道相接。灌丛中长尾缝叶莺、黄腹山鹪莺活跃，冬季斑嘴鸭在水面停歇，金斑鸻、黑尾鸥等沿湾岸出现，是南山滨海片区兼顾留鸟与水鸟的便捷观鸟点。',
    features: '后海滨海城市公园，草坪疏林与内湾水鸟结合',
    bestBirdingTime: '全年留鸟；冬季（11月-次年3月）水鸟丰富；涨潮时湾内水鸟近岸',
    hotspots: '滨湖步道、栈桥观景平台、滨海草坪灌丛',
    observationTips: '傍晚人多宜清晨前往；观水鸟可结合潮汐时段；不投喂海鸥与水鸟。',
    rating: 3,
    special_species: ['白头鹎', '长尾缝叶莺', '黄腹山鹪莺', '褐头鹪莺', '棕背伯劳', '斑嘴鸭', '金斑鸻', '黑尾鸥', '白额燕鸥'],
    ecology: {
      habitat: '滨海城市公园绿地与内湾水域',
      vegetation: '草坪疏林、滨海灌丛',
      seasonalFeatures: '冬季水鸟丰富',
      conservationStatus: '后海滨海生态公共空间'
    }
  },
  {
    id: 18,
    name: '中山公园',
    aliases: ['深圳中山公园', '南头中山公园'],
    location: '深圳市南山区南山大道',
    coordinates: { latitude: 22.547851, longitude: 113.918976 },   // 高德 POI(2026-12-18 采集,中山公园)
    radius: 1.0,
    area: '',
    openingHours: '',
    transportation: '',
    habitat: '城市公园',
    description: '中山公园位于南山区南山大道，建于1925年，是深圳历史最悠久的公园，古榕成荫、草地开阔。乔灌木与草坪生境养育了树麻雀、八哥、黑领椋鸟、灰椋鸟等鸟类种群，冬季树鹨、小鹀在草坪觅食，灰背鸫在林下翻叶觅食。',
    features: '深圳最悠久公园，古树林地，越冬地栖鸟种丰富',
    bestBirdingTime: '全年留鸟；冬季（11月-次年2月）草坪觅食鸟种最丰富',
    hotspots: '古榕林区、中心草坪、南门乔灌木带',
    observationTips: '冬季清晨草坪觅食鸟最活跃；缓步慢行减少惊扰；文明观鸟不投喂。',
    rating: 3,
    special_species: ['树麻雀', '珠颈斑鸠', '鹊鸲', '黑领椋鸟', '八哥', '白喉红臀鹎', '白腰文鸟', '树鹨', '红胁蓝尾鸲', '灰椋鸟', '灰背鸫', '小鹀', '黑尾蜡嘴雀'],
    ecology: {
      habitat: '城市历史公园乔灌木草坪生境',
      vegetation: '古榕等大树、开阔草坪',
      seasonalFeatures: '冬季地栖冬候鸟丰富',
      conservationStatus: '南山历史园林与城市林地'
    }
  },
  // ---- 2026-12-17 观鸟点扩容:前海西部湿地 3 点 + 东部海岸 2 点(id 19-23),坐标 GCJ-02 公开资料,TODO-真机核对 ----
  {
    id: 19,
    name: '桂湾公园',
    aliases: [],
    location: '深圳市南山区前海桂湾片区',
    coordinates: { latitude: 22.524969, longitude: 113.898685 },   // 高德 POI(2026-12-18 采集,桂湾公园)
    radius: 1.2,
    area: '',
    openingHours: '',
    transportation: '',
    habitat: '淡水湿地',
    description: '桂湾公园位于前海桂湾片区，是前海水廊道公园之一，淡水性河道湿地贯穿园区，水岸植被层次丰富。鹭类沿水边觅食，黑水鸡、骨顶鸡在水面活动，迁徙季林鹬、青脚鹬等在浅滩停歇，是前海片区观察淡水湿地鸟类的代表地点。',
    features: '前海水廊道淡水湿地，水岸植被丰富，迁徙涉禽停歇点',
    bestBirdingTime: '全年留鸟；迁徙季（3-5月、9-11月）涉禽过境；冬季鸭类骨顶鸡增加',
    hotspots: '水廊道主河道沿岸、湿地公园栈道、浅滩生境段',
    observationTips: '沿栈道定点静观水鸟；浅滩涉禽胆小勿近；不投喂，保持水岸清洁。',
    rating: 3,
    special_species: ['中白鹭', '牛背鹭', '斑嘴鸭', '绿头鸭', '黑水鸡', '骨顶鸡', '白鹡鸰', '灰鹡鸰', '白腰草鹬', '矶鹬', '林鹬', '青脚鹬', '红脚鹬', '普通翠鸟'],
    ecology: {
      habitat: '前海淡水水廊道湿地生态系统',
      vegetation: '水岸乔灌木、湿生草本、浅滩植被',
      seasonalFeatures: '迁徙季涉禽停歇，冬季鸭类增加',
      conservationStatus: '前海生态水廊道'
    }
  },
  {
    id: 20,
    name: '前海湾滨海公园',
    aliases: ['前湾公园', '前海湾公园'],
    location: '深圳市前海滨海休闲带',
    coordinates: { latitude: 22.527869, longitude: 113.890342 },   // 高德 POI(2026-12-18):滨海休闲带无独立公园 POI,取岸带前海石公园段为锚
    radius: 1.8,
    area: '',
    openingHours: '',
    transportation: '',
    habitat: '滨海滩涂',
    description: '前海湾滨海公园是前海湾滨海休闲带的核心段，面向深圳湾西侧滩涂与开阔海面。潮间带滩涂是鸻鹬类的觅食场所，金眶鸻、环颈鸻、黑腹滨鹬等依潮汐活动，鸥类停歇于水面，冬季偶见白琵鹭（种群里主体仍在深圳湾福田侧）。',
    features: '前海湾滨海滩涂，鸻鹬鸥类依潮汐活动，深圳湾西侧观鸟点',
    bestBirdingTime: '冬季（11月-次年3月）水鸟最多；低潮位滩涂裸露时涉禽活跃',
    hotspots: '滨海休闲带滩涂段、观海平台、河口浅滩',
    observationTips: '结合潮汐前往，低潮位观涉禽；滩涂鸟距离远，建议携带望远镜；不下海、不惊扰滩涂鸟群。',
    rating: 3,
    special_species: ['中白鹭', '牛背鹭', '白琵鹭', '金眶鸻', '环颈鸻', '灰斑鸻', '金斑鸻', '青脚鹬', '泽鹬', '鹤鹬', '白腰杓鹬', '黑腹滨鹬', '红颈滨鹬', '翘嘴鹬', '大杓鹬', '黑尾鸥', '红嘴巨鸥'],
    ecology: {
      habitat: '深圳湾西侧滨海滩涂生态系统',
      vegetation: '滨海休闲带绿化、潮间带滩涂',
      seasonalFeatures: '冬季水鸟高峰，低潮位涉禽活跃',
      conservationStatus: '深圳湾湾体西岸候鸟栖息带'
    }
  },
  {
    id: 21,
    name: '西湾红树林湿地公园',
    aliases: ['西湾公园', '西湾红树林公园'],
    location: '深圳市宝安区西乡海岸',
    coordinates: { latitude: 22.593516, longitude: 113.833999 },   // 高德 POI(2026-12-18 采集,金湾大道西海堤)
    radius: 1.8,
    area: '',
    openingHours: '',
    transportation: '',
    habitat: '滨海红树林',
    description: '西湾红树林湿地公园位于宝安区西乡海岸，是前海湾北侧的红树林修复岸线，红树林群落与滩涂相接。鹭类在林缘滩涂觅食，褐翅鸦鹃在红树林灌丛出没，黑翅鸢悬停于开阔滩涂上空，鸻鹬类随潮汐在滩涂聚集，是宝安片区滨海观鸟的主要落点。',
    features: '宝安红树林修复岸线，鸦鹃与猛禽同现，滩涂鸻鹬丰富',
    bestBirdingTime: '全年；冬季候鸟最多；低潮位滩涂裸露时涉禽最活跃',
    hotspots: '红树林栈道、滩涂观鸟段、入海口浅滩',
    observationTips: '沿栈道观鸟勿入滩涂；鸦鹃机警，静候林缘；黄昏可见黑翅鸢悬停觅食。',
    rating: 4,
    special_species: ['八哥', '灰椋鸟', '黄腹山鹪莺', '褐头鹪莺', '棕背伯劳', '褐翅鸦鹃', '黑翅鸢', '中白鹭', '牛背鹭', '青脚鹬', '红脚鹬', '泽鹬', '鹤鹬', '翘嘴鹬', '大杓鹬', '扇尾沙锥', '灰头麦鸡'],
    ecology: {
      habitat: '前海湾红树林滩涂生态系统',
      vegetation: '红树林群落、滩涂湿生植被',
      seasonalFeatures: '冬季候鸟高峰，低潮位涉禽聚集',
      conservationStatus: '宝安滨海湿地修复区'
    }
  },
  {
    id: 22,
    name: '西涌海滩',
    aliases: ['西涌', '西涌沙滩'],
    location: '深圳市大鹏新区南澳西涌',
    coordinates: { latitude: 22.472576, longitude: 114.534248 },   // 高德 POI(2026-12-18 采集,西涌沙滩)
    radius: 2.0,
    area: '',
    openingHours: '',
    transportation: '',
    habitat: '沙岸海滩',
    description: '西涌位于大鹏半岛南端，拥有深圳最长的天然沙滩，背靠山地林地，面向开阔南海。沙岸与河口生境吸引金眶鸻、环颈鸻等在滩线活动，燕鸥类夏秋季近海捕鱼；每年9-11月是深圳著名的猛禽迁徙过境观测点，隼类、鹗、普通鵟借海风盘旋南迁。',
    features: '深圳最长天然沙滩，秋季猛禽大过境观测点，滨海与林鸟兼备',
    bestBirdingTime: '秋季（9-11月）猛禽过境高峰；夏季燕鸥活跃；冬季滩线鸻鹬觅食',
    hotspots: '西涌沙滩滩线与河口、观测山脊点、后山林地',
    observationTips: '猛禽季晴天上午可观鹰隼盘旋，备防晒与望远镜；观鸟与泳季人流错峰；不惊扰滩线停歇鸟群。',
    rating: 4,
    special_species: ['金眶鸻', '环颈鸻', '金斑鸻', '白额燕鸥', '红嘴巨鸥', '理氏鹨', '红尾伯劳', '蓝矶鸫', '黑喉石䳭', '灰头鹀', '小鹀', '红隼', '游隼', '燕隼', '鹗'],
    ecology: {
      habitat: '大鹏沙岸海滩与山地林缘生态系统',
      vegetation: '滨海沙生植被、后山常绿林',
      seasonalFeatures: '秋季猛禽大过境，夏季燕鸥近海',
      conservationStatus: '大鹏半岛滨海生态保育区'
    }
  },
  {
    id: 23,
    name: '坝光银叶树湿地园',
    aliases: ['坝光', '银叶树湿地园', '坝光湿地公园'],
    location: '深圳市大鹏新区坝光',
    coordinates: { latitude: 22.646644, longitude: 114.518702 },   // 高德 POI(2026-12-18 采集,深圳坝光银叶树湿地园)
    radius: 1.5,
    area: '',
    openingHours: '',
    transportation: '',
    habitat: '红树林湿地',
    description: '坝光银叶树湿地园位于大鹏新区坝光片区，保存有世界上迄今发现的最大天然银叶树种群，红树林与滨海湿地生境完整。白胸翡翠、普通翠鸟在水道捕鱼，褐翅鸦鹃、小鸦鹃在湿地灌丛出没，鸻鹬类在滩涂觅食，是深圳东部红树林湿地观鸟的代表地点。',
    features: '世界最大天然银叶树种群，红树林湿地生境完整，翠鸟与鸦鹃特色',
    bestBirdingTime: '全年留鸟；迁徙季（3-5月、9-11月）过境涉禽；冬季湿地水鸟增加',
    hotspots: '银叶树保护区栈道、湿地水道观鸟段、滩涂浅滩',
    observationTips: '银叶树为核心保护植物，勿越栈道；湿地蚊虫多备防护；清晨翠鸟捕鱼最活跃。',
    rating: 4,
    special_species: ['白喉红臀鹎', '黄腹山鹪莺', '褐头鹪莺', '白腰文鸟', '褐翅鸦鹃', '小鸦鹃', '黑翅鸢', '黑卷尾', '理氏鹨', '红尾伯劳', '黑喉石䳭', '灰头鹀', '扇尾沙锥', '林鹬', '灰头麦鸡', '白胸翡翠'],
    ecology: {
      habitat: '大鹏红树林银叶树湿地生态系统',
      vegetation: '银叶树林、红树林群落、湿地灌丛',
      seasonalFeatures: '迁徙季涉禽过境，冬季水鸟增加',
      conservationStatus: '坝光滨海湿地保育区，银叶树重要栖息地'
    }
  },
  // ---- 2026-12-18 宝安/南山西部观鸟点扩容 11 点(id 24-34),坐标以 GCJ-02 地图 POI/公开坐标系转换锚定 ----
  {
    id: 24,
    name: '海上田园',
    aliases: ['深圳海上田园', '海上田园旅游区'],
    location: '深圳市宝安区沙井街道民主大道',
    coordinates: { latitude: 22.727047, longitude: 113.770726 }, // 高德 POI: 海上田园
    radius: 1.5,
    area: '滨海生态文化景区',
    openingHours: '',
    transportation: '地铁12号线海上田园东站或海上田园南站，按开放入口选择接驳路线。',
    habitat: '滨海湿地',
    description: '海上田园位于宝安区沙井西部，园内有红树林、湖泊、河涌和基塘田园等湿地生境，可观察鹭类、鸥类及林缘鸟。',
    features: '红树林、湖泊与河涌交织的滨海湿地景区',
    bestBirdingTime: '秋冬候鸟季水鸟较多；清晨人少、鸟类活动较活跃。',
    hotspots: '红树林湿地、园内湖泊和河涌岸线',
    observationTips: '以开放步道观鸟，避免进入封闭或水源保护区域；携带望远镜并保持安静。',
    rating: 4,
    special_species: ['大白鹭', '小白鹭', '苍鹭', '夜鹭', '普通翠鸟', '白胸翡翠', '黑水鸡', '斑嘴鸭', '红嘴鸥'],
    ecology: { habitat: '滨海淡水湿地与红树林', vegetation: '红树林、挺水植物、湿地林地', seasonalFeatures: '秋冬水鸟增加，全年可见留鸟', conservationStatus: '滨海湿地生态景区' }
  },
  {
    id: 25,
    name: '铁岗水库',
    aliases: ['铁岗水库湿地', '铁岗水库环湖'],
    location: '深圳市宝安区西乡街道铁岗水库',
    coordinates: { latitude: 22.628469, longitude: 113.883998 }, // 水库研究区公开坐标 WGS-84 转 GCJ-02
    radius: 2.0,
    area: '大型水库及周边水源涵养林',
    openingHours: '',
    transportation: '可导航至铁岗水库周边公共道路；水库水源保护区部分区域不对公众开放。',
    habitat: '水库湿地',
    description: '铁岗水库是宝安区重要饮用水源地，水域和周边山林为水鸟、林鸟提供栖息环境。水库管理范围及一级水源保护区有严格管控。',
    features: '深圳重要饮用水源水库，山林与库湾相连',
    bestBirdingTime: '冬季水鸟较多；清晨适合观察岸边活动的鸟类。',
    hotspots: '允许公众到达的库岸道路及外围观景点',
    observationTips: '只在开放公共区域观鸟，严禁进入水库管理区、下水或投喂。',
    rating: 4,
    special_species: ['大白鹭', '小白鹭', '苍鹭', '夜鹭', '普通翠鸟', '白胸翡翠', '小䴙䴘', '黑水鸡', '凤头䴙䴘'],
    ecology: { habitat: '淡水水库与水源涵养林', vegetation: '库岸乔灌木、湿生草本、周边常绿林', seasonalFeatures: '秋冬水鸟较丰富，林鸟全年可见', conservationStatus: '饮用水水源保护区域，须遵守管控规定' }
  },
  {
    id: 26,
    name: '平峦山公园',
    aliases: ['平峦山郊野公园', '平峦山'],
    location: '深圳市宝安区西乡街道前进二路与宝田三路交叉口附近',
    coordinates: { latitude: 22.608322, longitude: 113.876462 }, // 高德 POI: 平峦山公园
    radius: 1.5,
    area: '约219公顷',
    openingHours: '6:00-22:00',
    transportation: '地铁12号线平峦山站附近，按园区入口步行进入。',
    habitat: '低山林地',
    description: '平峦山公园位于宝安区西乡，园内有山林、林缘和水库景观，是城市边缘观察林鸟及常见猛禽的地点。',
    features: '城市近郊山林，邻近铁岗水库',
    bestBirdingTime: '全年可观察留鸟；春秋迁徙季和清晨更适合观鸟。',
    hotspots: '登山步道、山脊林缘和临水观景处',
    observationTips: '沿开放步道慢行，山脊处注意防晒；不要播放鸟鸣引鸟。',
    rating: 3,
    special_species: ['白头鹎', '红耳鹎', '暗绿绣眼鸟', '大山雀', '普通翠鸟', '黑鸢', '凤头鹰'],
    ecology: { habitat: '低山次生林与城市林地', vegetation: '常绿阔叶林、灌丛、草地', seasonalFeatures: '春秋迁徙季林鸟种类增加', conservationStatus: '城市生态林地' }
  },
  {
    id: 27,
    name: '阳台山森林公园',
    aliases: ['阳台山', '羊台山', '羊台山森林公园'],
    location: '深圳市宝安区石岩街道龙腾路龙眼山村南',
    coordinates: { latitude: 22.651479, longitude: 113.965105 }, // 高德 POI: 阳台山森林公园
    radius: 2.0,
    area: '约28.57平方公里',
    openingHours: '登山道6:00-18:00；广场6:00-22:00',
    transportation: '可从石岩、龙华大浪等登山口进入，出发前确认对应入口开放情况。',
    habitat: '山地森林',
    description: '阳台山森林公园横跨宝安、龙华和南山，山地森林、溪流和水库构成多样生境，可观察林鸟及迁徙季过境猛禽。',
    features: '跨区山地森林公园，森林、溪流和水库生境丰富',
    bestBirdingTime: '清晨林鸟活动较活跃；春秋季可留意迁徙鸟和猛禽。',
    hotspots: '石岩登山道、龙华大浪登山道及沿线林缘',
    observationTips: '选择开放登山道，备足饮水并注意天气；不进入水源保护区或封闭山径。',
    rating: 4,
    special_species: ['画眉', '黑喉噪鹛', '大山雀', '白喉扇尾鹟', '凤头鹰', '黑鸢', '普通翠鸟', '白胸翡翠'],
    ecology: { habitat: '亚热带山地森林与溪流水库', vegetation: '常绿阔叶林、溪谷灌丛', seasonalFeatures: '春秋迁徙季过境鸟增加', conservationStatus: '山地生态保育与水源涵养区域' }
  },
  {
    id: 28,
    name: '大雁山森林公园',
    aliases: ['大雁山', '大雁山公园'],
    location: '深圳市光明区玉塘街道长凤路与长锦巷附近',
    coordinates: { latitude: 22.713020, longitude: 113.918763 }, // 高德 POI: 大雁山森林公园
    radius: 1.5,
    area: '约1.61平方公里',
    openingHours: '6:00-20:00',
    transportation: '可导航至长凤路大雁山森林公园入口，按现场开放指引进入。',
    habitat: '山地林地',
    description: '大雁山森林公园位于光明区南部，园内有环山园路、登山步道和郊野径，适合观察林鸟及林缘鸟。',
    features: '低干扰郊野森林公园，设有环山园路和登山步道',
    bestBirdingTime: '清晨鸟鸣活动较多；春秋迁徙季可观察过境林鸟。',
    hotspots: '环山园路、郊野径和临水林缘',
    observationTips: '沿园路观鸟，雨后留意湿滑路段；保持安静并避免惊扰鸟群。',
    rating: 3,
    special_species: ['白头鹎', '红耳鹎', '暗绿绣眼鸟', '大山雀', '黑卷尾', '黑鸢'],
    ecology: { habitat: '山地次生林与林缘', vegetation: '常绿乔木、灌丛和溪谷植被', seasonalFeatures: '春秋迁徙季林鸟较丰富', conservationStatus: '光明区郊野生态空间' }
  },
  {
    id: 29,
    name: '西丽湖',
    aliases: ['西丽水库', '西沥水库'],
    location: '深圳市南山区西丽街道环西丽湖碧道一带',
    coordinates: { latitude: 22.606699, longitude: 113.938054 }, // 高德 POI: 环西丽湖碧道（岸线导航锚点）
    radius: 1.5,
    area: '中型水库及环湖生态空间',
    openingHours: '',
    transportation: '可导航至环西丽湖碧道开放入口；水库管理区不对公众开放。',
    habitat: '水库湖泊湿地',
    description: '西丽湖即西丽水库，周边林地和岸线构成水鸟、林鸟交汇的生态空间。点位采用开放碧道岸线锚点，避免把标记放在水库水面或封闭管理区域。',
    features: '水库湖岸与林地相邻，岸线有开放碧道',
    bestBirdingTime: '清晨和冬季水鸟活动较活跃；迁徙季可留意林缘过境鸟。',
    hotspots: '环西丽湖碧道开放岸线、林缘和入水口附近',
    observationTips: '仅在开放碧道观鸟，不进入水源保护区、管理设施或水面。',
    rating: 4,
    special_species: ['大白鹭', '小白鹭', '苍鹭', '夜鹭', '普通翠鸟', '白胸翡翠', '小䴙䴘', '黑水鸡'],
    ecology: { habitat: '淡水水库与环湖林地', vegetation: '库岸乔灌木、湿生植被', seasonalFeatures: '冬季水鸟增加，全年可见留鸟', conservationStatus: '饮用水水源保护区域，须遵守管理规定' }
  },
  {
    id: 30,
    name: '九围湿地公园',
    aliases: ['九围湖湿地公园', '九围生态库'],
    location: '深圳市宝安区航城街道九围彩绘路附近',
    coordinates: { latitude: 22.641200, longitude: 113.872900 }, // 公开地图湿地范围落点转换至 GCJ-02；高德暂无独立 POI
    radius: 1.5,
    area: '约43万平方米',
    openingHours: '以现场公告为准',
    transportation: '可导航至洲石彩绘路口或九围湿地公园入口，按现场开放指引步行进入。',
    habitat: '淡水湿地',
    description: '九围湿地公园位于铁岗水库库尾，包含湖面、湿地植被和落羽杉林，设有观鸟屋，是观察白鹭等水鸟的地点。',
    features: '湿地、湖面和落羽杉林相连，设有观鸟屋',
    bestBirdingTime: '秋冬季水鸟较多；清晨适合在观鸟屋静候。',
    hotspots: '湖滨栈道、观鸟屋及湿地林缘',
    observationTips: '沿开放栈道观鸟；勿下水、垂钓或进入水源保护区域，开放路段以现场公告为准。',
    rating: 4,
    special_species: ['大白鹭', '小白鹭', '苍鹭', '夜鹭', '普通翠鸟', '白胸翡翠', '黑水鸡', '小䴙䴘', '斑嘴鸭'],
    ecology: { habitat: '水库库尾淡水湿地', vegetation: '落羽杉、湿地草本和岸边灌丛', seasonalFeatures: '秋冬水鸟增加，落羽杉季节变化明显', conservationStatus: '铁岗—石岩水库水源保护生态空间' }
  },
  {
    id: 31,
    name: '铁仔山公园',
    aliases: ['铁仔山'],
    location: '深圳市宝安区西乡立交西北侧',
    coordinates: { latitude: 22.592327, longitude: 113.863621 }, // 高德 POI: 铁仔山公园
    radius: 1.5,
    area: '约127公顷',
    openingHours: '6:00-19:00',
    transportation: '可导航至西乡立交西北侧公园入口，按现场指引进入。',
    habitat: '滨海丘陵林地',
    description: '铁仔山公园位于宝安区西乡，山林、林缘与城市绿地相接，可观察常见林鸟及迁徙季过境鸟。',
    features: '宝安西部丘陵公园，山林植被覆盖较好',
    bestBirdingTime: '清晨林鸟较活跃；春秋迁徙季留意林缘鸟类。',
    hotspots: '山间步道、林缘和观景平台周边',
    observationTips: '沿开放步道慢行，登山注意防滑；不播放鸟鸣引鸟。',
    rating: 3,
    special_species: ['白头鹎', '红耳鹎', '暗绿绣眼鸟', '棕背伯劳', '黑卷尾', '黑鸢'],
    ecology: { habitat: '丘陵林地与城市边缘绿地', vegetation: '常绿乔木、灌丛和草地', seasonalFeatures: '春秋迁徙季过境鸟增加', conservationStatus: '城市生态公园' }
  },
  {
    id: 32,
    name: '尖岗山公园',
    aliases: ['尖岗山'],
    location: '深圳市宝安区新安街道宝石路西侧',
    coordinates: { latitude: 22.590397, longitude: 113.914738 }, // 高德 POI: 尖岗山公园
    radius: 1.2,
    area: '约57公顷',
    openingHours: '6:00-22:00',
    transportation: '可导航至宝石路西侧公园入口；步道入口以现场指引为准。',
    habitat: '低山林地与湿地',
    description: '尖岗山公园位于宝安区新安街道，园内有山地步道、生态湿地和林缘草地，适合观察林鸟及常见水鸟。',
    features: '包含山地林地、生态湿地和登山栈道',
    bestBirdingTime: '清晨林鸟活动较活跃；冬季可留意湿地水鸟。',
    hotspots: '主入口生态湿地、山脊步道和山顶观景环廊',
    observationTips: '沿开放步道观鸟，避免靠近鸟巢或湿地浅滩；保持安静。',
    rating: 3,
    special_species: ['大白鹭', '小白鹭', '夜鹭', '普通翠鸟', '白头鹎', '红耳鹎', '黑鸢'],
    ecology: { habitat: '低山林地与城市湿地', vegetation: '常绿林、灌丛、湿地草本', seasonalFeatures: '冬季水鸟增加，全年有城市留鸟', conservationStatus: '城市生态公园' }
  },
  {
    id: 33,
    name: '洪田火山公园',
    aliases: ['洪田火山郊野公园', '洪田火山'],
    location: '深圳市宝安区新桥街道洪田路139号',
    coordinates: { latitude: 22.700501, longitude: 113.856494 }, // 高德 POI: 洪田火山公园
    radius: 1.5,
    area: '约138公顷',
    openingHours: '6:00-23:00',
    transportation: '可导航至洪田路139号公园入口，按现场指引进入。',
    habitat: '丘陵林地',
    description: '洪田火山公园位于宝安区新桥街道，园内有山林、步道和开阔林缘，可观察常见林鸟及过境鸟。',
    features: '郊野山林与社区绿地相连，步道适合缓行观察',
    bestBirdingTime: '清晨鸟类活动较活跃；春秋迁徙季适合观察林缘鸟。',
    hotspots: '登山步道、林缘开阔处和山顶周边',
    observationTips: '尊重园内宗教及纪念设施秩序；沿开放步道活动，不惊扰野生动物。',
    rating: 3,
    special_species: ['白头鹎', '红耳鹎', '暗绿绣眼鸟', '棕背伯劳', '黑卷尾', '黑鸢'],
    ecology: { habitat: '丘陵次生林与林缘', vegetation: '常绿乔木、灌丛和草地', seasonalFeatures: '春秋迁徙季过境鸟增加', conservationStatus: '郊野公园生态空间' }
  },
  {
    id: 34,
    name: '石岩湿地公园',
    aliases: ['铁岗石岩湿地公园', '石岩湿地'],
    location: '深圳市宝安区石岩街道松白路与洲石路交汇处附近',
    coordinates: { latitude: 22.690966, longitude: 113.911201 }, // 高德 POI: 石岩湿地公园
    radius: 2.0,
    area: '约155.39公顷',
    openingHours: '',
    transportation: '可导航至松白路与洲石路交汇处附近的公园入口，按现场开放指引进入。',
    habitat: '淡水湿地',
    description: '石岩湿地公园位于宝安区石岩街道，水域、湿地草甸、林地与石岩河相连，为迁徙鸟类提供停歇和觅食生境。',
    features: '水域与湿地草甸相连，是区域湿地生态网络节点',
    bestBirdingTime: '秋冬季水鸟较多；迁徙季可留意涉禽和林缘过境鸟。',
    hotspots: '湿地草甸、木栈道、石岩河沿岸和观景桥附近',
    observationTips: '沿开放步道观察，不进入水源保护或生态保育区域；勿投喂或惊扰鸟类。',
    rating: 4,
    special_species: ['大白鹭', '小白鹭', '苍鹭', '夜鹭', '普通翠鸟', '白胸翡翠', '黑水鸡', '小䴙䴘', '黑翅长脚鹬'],
    ecology: { habitat: '淡水湿地与河流生态系统', vegetation: '湿地草甸、岸边乔灌木和水生植物', seasonalFeatures: '迁徙季停歇鸟增加，冬季水鸟较多', conservationStatus: '区域湿地生态网络重要节点' }
  }
];

function isNonEmptyString(value) {
  return typeof value === 'string' && value.length > 0;
}

/** 按数组顺序返回第一个满足条件的观鸟点，找不到返回 undefined。 */
function findFirst(predicate) {
  for (let i = 0; i < SHENZHEN_BIRDING_SPOTS.length; i += 1) {
    if (predicate(SHENZHEN_BIRDING_SPOTS[i])) return SHENZHEN_BIRDING_SPOTS[i];
  }
  return undefined;
}

/**
 * 按名称找观鸟点：依次尝试「name 精确相等」「aliases 中精确相等」
 * 「name / aliases 与入参互为子串」，每种方式内按数组顺序取第一个。
 * 入参不是非空字符串时返回 null。
 */
function findSpotByName(spotName) {
  if (!isNonEmptyString(spotName)) return null;

  const byName = findFirst(spot => spot.name === spotName);
  if (byName) return byName;

  const byAlias = findFirst(spot => spot.aliases.includes(spotName));
  if (byAlias) return byAlias;

  const bySubstring = findFirst(spot => spot.name.includes(spotName) || spotName.includes(spot.name)
    || spot.aliases.some(alias => alias.includes(spotName) || spotName.includes(alias)));
  return bySubstring || null;
}

/**
 * 判断记录地点名是否指向某个观鸟点。spotOrName 可直接传观鸟点对象，
 * 也可传名称字符串（内部走 findSpotByName，找不到返回 false）。
 * locationName 与该点的 name 或任一 alias 相等、或互为子串即视为匹配。
 */
function matchesSpot(locationName, spotOrName) {
  if (!isNonEmptyString(locationName)) return false;

  let spot = null;
  if (spotOrName !== null && typeof spotOrName === 'object') {
    spot = spotOrName;
  } else {
    spot = findSpotByName(spotOrName);
  }
  if (!spot) return false;

  const candidates = [spot.name].concat(spot.aliases || []);
  return candidates.some(candidate => candidate === locationName
    || candidate.includes(locationName)
    || locationName.includes(candidate));
}

/** 返回列表的浅拷贝，元素亦为浅拷贝，修改副本不影响源数据。 */
function getAllSpots() {
  return SHENZHEN_BIRDING_SPOTS.map(spot => Object.assign({}, spot));
}

module.exports = {
  SHENZHEN_BIRDING_SPOTS,
  getAllSpots,
  findSpotByName,
  matchesSpot
};
