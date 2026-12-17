// 116 种全覆盖守卫(2026-12-17 观鸟点扩容,见 docs/superpowers/specs/2026-12-17-spot-expansion-design.md)
const { SHENZHEN_BIRDING_SPOTS, findSpotByName } = require('../../miniprogram/utils/birdingSpots');
const { SIBIAO_BIRDS } = require('../../miniprogram/utils/shenzhenBirds');

// 冲突让步豁免白名单:确实找不到有真实分布依据落点的种,逐条写原因。
// 形态:[{ name: '鸟名', reason: '为什么豁免' }];为空数组表示全覆盖。
const COVERAGE_EXEMPTS = [];

it('23 点 special_species 并集覆盖 116 名录(豁免白名单外缺一即红)', () => {
  expect(SHENZHEN_BIRDING_SPOTS.length).toBe(23);
  const names = SIBIAO_BIRDS.map(b => b.name);
  const union = new Set(SHENZHEN_BIRDING_SPOTS.flatMap(s => s.special_species));
  const missing = names.filter(n => !union.has(n) && !COVERAGE_EXEMPTS.some(e => e.name === n));
  expect(missing).toEqual([]);
});

it('反向防漂移:每个 special_species 名都存在于 116 名录(错字/异体字即红)', () => {
  const names = new Set(SIBIAO_BIRDS.map(b => b.name));
  const drift = SHENZHEN_BIRDING_SPOTS.flatMap(s => s.special_species).filter(n => !names.has(n));
  expect(drift).toEqual([]);
});

it('名称回环:23 点 findSpotByName(自身名) 均命中自身(子串误匹配即红)', () => {
  SHENZHEN_BIRDING_SPOTS.forEach(s => {
    expect(findSpotByName(s.name).name).toBe(s.name);
  });
  // 显式钉住已知歧义:「南山」按数组顺序命中大南山公园(id 12 先于小南山 id 13)
  expect(findSpotByName('南山').name).toBe('大南山公园');
});

it('radius 上限:所有点 radius ≤ 2.0(过大致「最近观鸟点」误判)', () => {
  SHENZHEN_BIRDING_SPOTS.forEach(s => expect(s.radius).toBeLessThanOrEqual(2.0));
});
