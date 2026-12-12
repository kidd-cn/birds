// 深圳鸟类大全数据集守护测试。
// 语义准确性（名/学名/居留型）靠逐条自查与用户抽查；这里钉住形态与覆盖：
// 条数下限、无重复、枚举合法、学名非空、六点并集全覆盖（别名归一）、锚点种居留型。
const { SIBIAO_BIRDS } = require('../../miniprogram/utils/shenzhenBirds');
const { SHENZHEN_BIRDING_SPOTS } = require('../../miniprogram/utils/birdingSpots');

const ENUM = ['留鸟', '冬候鸟', '夏候鸟', '旅鸟'];
const HABITATS = ['湿地海岸', '红树林', '水库湖泊', '山地林区', '城市公园绿地'];

it('数据集形态完整：≥100 条、无重复种名、枚举合法、学名非空', () => {
  expect(SIBIAO_BIRDS.length).toBeGreaterThanOrEqual(100);
  const names = SIBIAO_BIRDS.map(b => b.name);
  expect(new Set(names).size).toBe(names.length);
  SIBIAO_BIRDS.forEach(b => {
    expect(ENUM).toContain(b.residency);
    expect(['spot-verified', 'common']).toContain(b.tier);
    expect(b.scientificName.trim().length).toBeGreaterThan(3);
    // 生境标签：非空数组且枚举合法（区域细分维度）
    expect(Array.isArray(b.habitats) && b.habitats.length > 0).toBe(true);
    b.habitats.forEach(h => expect(HABITATS).toContain(h));
  });
});

it('六点特色鸟种并集（别名归一后）全部收录', () => {
  const normalize = (n) => (n === '白鹭' ? '小白鹭' : n);
  const union = new Set();
  SHENZHEN_BIRDING_SPOTS.forEach(s => s.special_species.forEach(n => union.add(normalize(n))));
  const names = new Set(SIBIAO_BIRDS.map(b => b.name));
  const missing = [...union].filter(n => !names.has(n));
  expect(missing).toEqual([]);
});

it('锚点种居留型正确（答辩口径）', () => {
  const pick = (n) => SIBIAO_BIRDS.find(b => b.name === n);
  expect(pick('黑脸琵鹭').residency).toBe('冬候鸟');
  expect(pick('小白鹭').residency).toBe('留鸟');
  expect(pick('赤腹鹰').residency).toBe('夏候鸟');
  expect(pick('黄胸鹀').residency).toBe('旅鸟');
});
