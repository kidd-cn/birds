const { installWxMock, loadModule } = require('../helpers/wx-mock');
let spots;
beforeEach(() => { installWxMock(); spots = loadModule('miniprogram/utils/birdingSpots'); });

const SPOT_NAMES = ['深圳湾公园', '福田红树林生态公园', '华侨城国家湿地公园', '内伶仃福田国家级自然保护区', '仙湖植物园', '东湖公园'];
const REQUIRED_KEYS = ['id', 'name', 'aliases', 'location', 'coordinates', 'radius', 'area', 'openingHours', 'transportation',
  'habitat', 'description', 'features', 'bestBirdingTime', 'hotspots', 'observationTips', 'rating', 'special_species', 'ecology'];
const STRING_KEYS = ['name', 'location', 'area', 'openingHours', 'transportation', 'habitat', 'description', 'features',
  'bestBirdingTime', 'hotspots', 'observationTips'];

it('统一维护观鸟点：原 6 点名称与顺序固定，id 从 1 连续递增（扩容点依序追加）', () => {
  expect(spots.SHENZHEN_BIRDING_SPOTS.slice(0, 6).map(s => s.name)).toEqual(SPOT_NAMES);
  expect(spots.SHENZHEN_BIRDING_SPOTS.map(s => s.id))
    .toEqual(spots.SHENZHEN_BIRDING_SPOTS.map((_, i) => i + 1));
});

it('每个观鸟点字段完整、类型正确', () => {
  spots.SHENZHEN_BIRDING_SPOTS.forEach(s => {
    expect(Object.keys(s).sort()).toEqual([...REQUIRED_KEYS].sort());
    STRING_KEYS.forEach(k => expect(typeof s[k]).toBe('string'));
    expect(Array.isArray(s.aliases)).toBe(true);
    expect(Number.isFinite(s.coordinates.latitude) && Number.isFinite(s.coordinates.longitude)).toBe(true);
    expect(typeof s.rating).toBe('number');
    expect(s.special_species.length).toBeGreaterThan(0);
    expect(Object.keys(s.ecology).sort()).toEqual(['conservationStatus', 'habitat', 'seasonalFeatures', 'vegetation']);
  });
});

it('公园详情挂在正确的观鸟点上', () => {
  expect(spots.SHENZHEN_BIRDING_SPOTS[3].location).toBe('深圳市福田区红树林路1号');   // id 4 取自页面里「福田红树林自然保护区」那一项
  expect(spots.SHENZHEN_BIRDING_SPOTS[1].rating).toBe(5);                             // id 2 由页面默认列表整理而来
  expect(spots.SHENZHEN_BIRDING_SPOTS[1].transportation).toBe('地铁3号线益田站D出口 / 7号线沙尾站B出口');
});

it('findSpotByName：规范名、别名、子串、未知', () => {
  expect(spots.findSpotByName('深圳湾公园').id).toBe(1);
  expect(spots.findSpotByName('福田红树林生态公园').id).toBe(2);
  expect(spots.findSpotByName('福田红树林自然保护区').id).toBe(4);   // 国家级保护区的通俗简称
  expect(spots.findSpotByName('华侨城湿地').id).toBe(3);               // 子串兜底
  expect(spots.findSpotByName('不存在公园')).toBeNull();
  expect(spots.findSpotByName('')).toBeNull();
});

it('matchesSpot：生态公园与国家级保护区是两个地点，互不匹配', () => {
  expect(spots.matchesSpot('福田红树林生态公园', '福田红树林生态公园')).toBe(true);
  expect(spots.matchesSpot('福田红树林生态公园', '福田红树林自然保护区')).toBe(false);
  expect(spots.matchesSpot('内伶仃福田国家级自然保护区', '福田红树林自然保护区')).toBe(true);
  expect(spots.matchesSpot('深圳湾公园地铁站南侧滩涂', '深圳湾公园')).toBe(true);    // 记录地点名包含观鸟点名
  expect(spots.matchesSpot('深圳湾公园', spots.SHENZHEN_BIRDING_SPOTS[0])).toBe(true); // 支持传对象
  expect(spots.matchesSpot('莲花山公园', '深圳湾公园')).toBe(false);
  expect(spots.matchesSpot('深圳湾公园', '不存在公园')).toBe(false);
});

it('深圳湾公园 special_species 为扩充后的精选名录（≥10 种且含明星鸟种）', () => {
  const szw = spots.SHENZHEN_BIRDING_SPOTS.find(s => s.name === '深圳湾公园');
  expect(szw.special_species.length).toBeGreaterThanOrEqual(10);
  for (const name of ['黑脸琵鹭', '大白鹭', '反嘴鹬', '红嘴鸥', '普通鸬鹚']) {
    expect(szw.special_species).toContain(name);
  }
});

it('福田生态公园与内伶仃保护区的 special_species 为扩充后的精选名录（≥10 种且含各自代表鸟种）', () => {
  const ft = spots.SHENZHEN_BIRDING_SPOTS.find(s => s.name === '福田红树林生态公园');
  expect(ft.special_species.length).toBeGreaterThanOrEqual(10);
  for (const name of ['黑脸琵鹭', '黄胸鹀', '白肩雕', '反嘴鹬']) {
    expect(ft.special_species).toContain(name);
  }
  const xianhu = spots.SHENZHEN_BIRDING_SPOTS.find(s => s.name === '仙湖植物园');
  expect(xianhu.special_species.length).toBeGreaterThanOrEqual(10);
  for (const name of ['夜鹭', '赤红山椒鸟', '朱背啄花鸟', '叉尾太阳鸟']) {
    expect(xianhu.special_species).toContain(name);
  }
  const donghu = spots.SHENZHEN_BIRDING_SPOTS.find(s => s.name === '东湖公园');
  expect(donghu.special_species.length).toBeGreaterThanOrEqual(10);
  for (const name of ['池鹭', '小白鹭', '普通翠鸟', '白胸苦恶鸟']) {
    expect(donghu.special_species).toContain(name);
  }
  const ocz = spots.SHENZHEN_BIRDING_SPOTS.find(s => s.name === '华侨城国家湿地公园');
  expect(ocz.special_species.length).toBeGreaterThanOrEqual(10);
  for (const name of ['黑脸琵鹭', '凤头潜鸭', '蓝翡翠', '凤头䴙䴘']) {
    expect(ocz.special_species).toContain(name);
  }
  const nld = spots.SHENZHEN_BIRDING_SPOTS.find(s => s.name === '内伶仃福田国家级自然保护区');
  expect(nld.special_species.length).toBeGreaterThanOrEqual(10);
  for (const name of ['黑脸琵鹭', '黑嘴鸥', '卷羽鹈鹕', '东方白鹳', '赤腹鹰']) {
    expect(nld.special_species).toContain(name);
  }
});

it('getAllSpots 返回副本，修改不影响源数据', () => {
  spots.getAllSpots()[0].name = '被改掉的名称';
  expect(spots.SHENZHEN_BIRDING_SPOTS[0].name).toBe('深圳湾公园');
});

// ---- 2026-12-17 真机反馈:六点坐标核实修正(高德/维基/文献,GCJ-02)----

it('坐标锚点:六点坐标与权威来源一致', () => {
  const { SHENZHEN_BIRDING_SPOTS } = loadModule('miniprogram/utils/birdingSpots');
  const expected = {
    '深圳湾公园': [22.518986, 113.963039],                   // 高德·北湾鹭港点(GCJ-02;维基值是 WGS-84,勿混用)
    '福田红树林生态公园': [22.509273, 114.039644],           // 高德(新洲路福荣路口)
    '华侨城国家湿地公园': [22.526312, 113.981088],           // 高德(白石路欢乐海岸)
    '内伶仃福田国家级自然保护区': [22.516000, 114.019000],   // 岸线中点估计(用户拍板):西端海滨生态公园×东端新洲河口之间滩涂带
    '仙湖植物园': [22.577514, 114.182141],                   // 高德·弘法寺点(GCJ-02;维基值是 WGS-84,勿混用)
    '东湖公园': [22.562453, 114.152312]                      // 高德 POI 全精度(爱国路4006号)
  };
  SHENZHEN_BIRDING_SPOTS.slice(0, 6).forEach((spot) => {   // 仅锚原六点;扩容点坐标见各批锚点用例
    const [lat, lng] = expected[spot.name];
    expect([spot.coordinates.latitude, spot.coordinates.longitude]).toEqual([lat, lng]);
  });
});

// ---- 2026-12-17 观鸟点扩容:山林郊野 7 点(id 7-13)----

it('山林扩容锚点:id 7-13 坐标/半径/生境(GCJ-02 公开资料,TODO-真机核对)', () => {
  const pins = {
    '梧桐山风景区':   { lat: 22.576903, lng: 114.184542, r: 2.0, hab: '山地森林' },
    '塘朗山郊野公园': { lat: 22.571633, lng: 113.98215, r: 1.8, hab: '低山林地' },
    '马峦山郊野公园': { lat: 22.639049, lng: 114.292425, r: 2.0, hab: '山地溪流林地' },
    '七娘山':         { lat: 22.521806, lng: 114.571021, r: 2.0, hab: '原生山地森林' },
    '凤凰山森林公园': { lat: 22.672840, lng: 113.849049, r: 1.5, hab: '低山林地' },
    '大南山公园':     { lat: 22.493576, lng: 113.907112, r: 1.2, hab: '丘陵林地' },
    '小南山公园':     { lat: 22.485673, lng: 113.881275, r: 1.0, hab: '丘陵林地' },
  };
  Object.entries(pins).forEach(([name, p]) => {
    const s = spots.SHENZHEN_BIRDING_SPOTS.find(x => x.name === name);
    expect(s).toBeTruthy();
    expect(s.coordinates.latitude).toBe(p.lat);
    expect(s.coordinates.longitude).toBe(p.lng);
    expect(s.radius).toBe(p.r);
    expect(s.habitat).toBe(p.hab);
  });
});

// ---- 2026-12-17 观鸟点扩容:城市公园 5 点(id 14-18)----

it('城市公园扩容锚点:id 14-18 坐标/半径/生境(GCJ-02 公开资料,TODO-真机核对)', () => {
  const pins = {
    '笔架山公园': { lat: 22.561948, lng: 114.077470, r: 1.2, hab: '城市公园' },
    '中心公园':   { lat: 22.542744, lng: 114.076724, r: 1.2, hab: '城市公园' },
    '洪湖公园':   { lat: 22.565811, lng: 114.120393, r: 1.2, hab: '城市湖泊湿地' },
    '人才公园':   { lat: 22.511353, lng: 113.946958, r: 1.0, hab: '滨海城市公园' },
    '中山公园':   { lat: 22.547851, lng: 113.918976, r: 1.0, hab: '城市公园' },
  };
  Object.entries(pins).forEach(([name, p]) => {
    const s = spots.SHENZHEN_BIRDING_SPOTS.find(x => x.name === name);
    expect(s).toBeTruthy();
    expect(s.coordinates.latitude).toBe(p.lat);
    expect(s.coordinates.longitude).toBe(p.lng);
    expect(s.radius).toBe(p.r);
    expect(s.habitat).toBe(p.hab);
  });
});

// ---- 2026-12-17 观鸟点扩容:前海西部湿地 3 点 + 东部海岸 2 点(id 19-23)----

it('前海/东部扩容锚点:id 19-23 坐标/半径/生境(GCJ-02 公开资料,TODO-真机核对)', () => {
  const pins = {
    '桂湾公园':         { lat: 22.524969, lng: 113.898685, r: 1.2, hab: '淡水湿地' },
    '前海湾滨海公园':   { lat: 22.527869, lng: 113.890342, r: 1.8, hab: '滨海滩涂' },
    '西湾红树林湿地公园': { lat: 22.593516, lng: 113.833999, r: 1.8, hab: '滨海红树林' },
    '西涌海滩':         { lat: 22.472576, lng: 114.534248, r: 2.0, hab: '沙岸海滩' },
    '坝光银叶树湿地园': { lat: 22.646644, lng: 114.518702, r: 1.5, hab: '红树林湿地' },
  };
  Object.entries(pins).forEach(([name, p]) => {
    const s = spots.SHENZHEN_BIRDING_SPOTS.find(x => x.name === name);
    expect(s).toBeTruthy();
    expect(s.coordinates.latitude).toBe(p.lat);
    expect(s.coordinates.longitude).toBe(p.lng);
    expect(s.radius).toBe(p.r);
    expect(s.habitat).toBe(p.hab);
  });
});
