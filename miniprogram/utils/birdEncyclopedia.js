/**
 * 深圳鸟类大全纯函数层：区域反查与双维筛选。
 *
 * 区域归属运行时计算（单源原则）：从 birdingSpots.js 六点 special_species
 * 反查构建「种 → 观鸟点列表」映射；不在任何点的种归「全市公园绿地」。
 * 别名归一：白鹭 = 小白鹭（Egretta garzetta 同种两名，数据统一为小白鹭）。
 */
const { SHENZHEN_BIRDING_SPOTS } = require('./birdingSpots');

// 别名 → 规范名（数据侧只用规范名）
const ALIAS = { 白鹭: '小白鹭' };
const CITYWIDE = '全市公园绿地';

// 生境类型（数据侧 habitats 字段的合法枚举，也是区域下拉的生境段选项）
const HABITATS = ['湿地海岸', '红树林', '水库湖泊', '山地林区', '城市公园绿地'];

// 深圳主要山体 / 大型公园 / 水库：按生境类型归类（不编造逐点出现记录，
// 只承诺「该生境类型的鸟在此类地点可遇」）
const PLACE_GROUPS = [
  {
    label: '山体',
    habitat: '山地林区',
    // 深圳前十座山，按海拔序（米）：944 / 869 / 753 / 707 / 683 / 590 / 587 / 430 / 421 / 376；
    // 另含大南山（336）与小南山（约 180，蛇口）
    places: ['梧桐山', '七娘山', '梅沙尖', '排牙山', '田头山', '马峦山', '阳台山', '塘朗山', '银湖山', '凤凰山', '大南山', '小南山']
  },
  {
    label: '大型公园',
    habitat: '城市公园绿地',
    places: ['莲花山公园', '笔架山公园', '中心公园', '洪湖公园', '香蜜公园', '人才公园', '荔枝公园', '中山公园', '大沙河生态长廊', '桂湾公园', '前海石公园']
  },
  {
    label: '水库',
    habitat: '水库湖泊',
    places: ['深圳水库', '西丽水库', '铁岗水库', '石岩水库']
  }
];

// 地点名 → 生境类型
const PLACE_HABITAT = {};
PLACE_GROUPS.forEach((g) => g.places.forEach((p) => { PLACE_HABITAT[p] = g.habitat; }));

/** 区域名归一：具体地点映射为其生境类型；观鸟点名与生境名原样返回 */
function resolveRegion(region) {
  return PLACE_HABITAT[region] || region;
}

function normalizeName(name) {
  return ALIAS[name] || name;
}

/**
 * @param {Array} [spots] 观鸟点列表（默认六点事实源，测试可注入）
 * @returns {{[species: string]: string[]}} 规范种名 → 出现的观鸟点名数组
 */
function buildSpeciesRegions(spots = SHENZHEN_BIRDING_SPOTS) {
  const map = {};
  spots.forEach((spot) => {
    (spot.special_species || []).forEach((raw) => {
      const name = normalizeName(raw);
      if (!map[name]) map[name] = [];
      if (!map[name].includes(spot.name)) {
        map[name].push(spot.name);
      }
    });
  });
  return map;
}

/**
 * 某鸟种的区域列表；不在任何观鸟点的种归「全市公园绿地」。
 */
function regionsOf(name, regionMap) {
  const regions = regionMap && regionMap[normalizeName(name)];
  return regions && regions.length > 0 ? regions : [CITYWIDE];
}

/**
 * 双维筛选（纯过滤，不排序）。region 支持两个维度：
 * 观鸟点名（匹配运行时反查的 regions）或生境类型名（匹配数据集 habitats）。
 * @param {{residency?: string, region?: string}} criteria '全部' 或缺省表示不限
 */
function filterBirds(birds, { residency = '全部', region = '全部' } = {}) {
  const resolved = resolveRegion(region);
  return birds.filter((bird) =>
    (residency === '全部' || bird.residency === residency) &&
    (region === '全部' ||
      (bird.regions || []).includes(region) ||
      (bird.habitats || []).includes(resolved))
  );
}

module.exports = {
  buildSpeciesRegions, regionsOf, filterBirds,
  ALIAS, CITYWIDE, HABITATS, PLACE_GROUPS, resolveRegion
};
