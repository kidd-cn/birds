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

// 生境类型（数据侧 habitats 字段的合法枚举，也是区域下拉的第二段选项）
const HABITATS = ['湿地海岸', '红树林', '水库湖泊', '山地林区', '城市公园绿地'];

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
  return birds.filter((bird) =>
    (residency === '全部' || bird.residency === residency) &&
    (region === '全部' ||
      (bird.regions || []).includes(region) ||
      (bird.habitats || []).includes(region))
  );
}

module.exports = { buildSpeciesRegions, regionsOf, filterBirds, ALIAS, CITYWIDE, HABITATS };
