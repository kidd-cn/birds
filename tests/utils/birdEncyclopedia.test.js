// 鸟类大全纯函数层：区域反查（含白鹭→小白鹭别名归一）与双维筛选。
const { buildSpeciesRegions, regionsOf, filterBirds } = require('../../miniprogram/utils/birdEncyclopedia');
const { SIBIAO_BIRDS } = require('../../miniprogram/utils/shenzhenBirds');

it('区域反查：白鹭别名归入小白鹭（福田+仙湖+东湖三点）', () => {
  const map = buildSpeciesRegions();
  expect(map['小白鹭']).toEqual(expect.arrayContaining(['福田红树林生态公园', '仙湖植物园', '东湖公园']));
  expect(map['白鹭']).toBeUndefined();   // 别名键不得单独存在
});

it('无点归属种归全市公园绿地;有点归属种直接挂点名(扩容后珠颈斑鸠落大南山公园)', () => {
  const map = buildSpeciesRegions();
  expect(regionsOf('珠颈斑鸠', map)).toContain('大南山公园');
  expect(regionsOf('黑脸琵鹭', map)).toContain('深圳湾公园');
});

it('双维筛选：冬候鸟×深圳湾 与 全部 档行为', () => {
  const map = buildSpeciesRegions();
  const birds = SIBIAO_BIRDS.map(b => ({ ...b, regions: regionsOf(b.name, map) }));
  const winter = filterBirds(birds, { residency: '冬候鸟', region: '深圳湾公园' });
  expect(winter.length).toBeGreaterThan(0);
  expect(winter.every(b => b.residency === '冬候鸟' && b.regions.includes('深圳湾公园'))).toBe(true);
  expect(filterBirds(birds, {}).length).toBe(birds.length);
});

it('区域筛选支持生境维度（山/绿地/水库/湿地）', () => {
  const map = buildSpeciesRegions();
  const birds = SIBIAO_BIRDS.map(b => ({ ...b, regions: regionsOf(b.name, map) }));
  const mountain = filterBirds(birds, { region: '山地林区' });
  expect(mountain.length).toBeGreaterThan(0);
  expect(mountain.every(b => b.habitats.includes('山地林区'))).toBe(true);
  const reservoir = filterBirds(birds, { region: '水库湖泊' });
  expect(reservoir.some(b => b.name === '小䴙䴘')).toBe(true);
  // 观鸟点维度不受影响
  expect(filterBirds(birds, { region: '深圳湾公园' }).every(b => b.regions.includes('深圳湾公园'))).toBe(true);
});

it('具体山体/大型公园/水库按生境归类匹配', () => {
  const map = buildSpeciesRegions();
  const birds = SIBIAO_BIRDS.map(b => ({ ...b, regions: regionsOf(b.name, map) }));
  const wutong = filterBirds(birds, { region: '梧桐山' });
  expect(wutong.length).toBeGreaterThan(0);
  expect(wutong.every(b => b.habitats.includes('山地林区'))).toBe(true);
  const lianhua = filterBirds(birds, { region: '莲花山公园' });
  expect(lianhua.every(b => b.habitats.includes('城市公园绿地'))).toBe(true);
  const szReservoir = filterBirds(birds, { region: '深圳水库' });
  expect(szReservoir.some(b => b.name === '小䴙䴘')).toBe(true);
});

it('山体分组含深圳前十座山与大小南山（按海拔序）', () => {
  const { PLACE_GROUPS } = require('../../miniprogram/utils/birdEncyclopedia');
  const mountain = PLACE_GROUPS.find(g => g.label === '山体');
  expect(mountain.places).toEqual([
    '梧桐山', '七娘山', '梅沙尖', '排牙山', '田头山',
    '马峦山', '阳台山', '塘朗山', '银湖山', '凤凰山',
    '大南山', '小南山'
  ]);
});

it('大型公园分组含桂湾公园与前海石公园', () => {
  const { PLACE_GROUPS } = require('../../miniprogram/utils/birdEncyclopedia');
  const parks = PLACE_GROUPS.find(g => g.label === '大型公园').places;
  expect(parks).toContain('桂湾公园');
  expect(parks).toContain('前海石公园');
});
