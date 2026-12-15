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

it('生境归属锚点：每区必有代表种，且无跨区错配', () => {
  const has = (name, h) => SIBIAO_BIRDS.find(b => b.name === name).habitats.includes(h);
  // 山地林区：林鸟/猛禽在主，水鸟不在
  expect(has('画眉', '山地林区')).toBe(true);
  expect(has('蛇雕', '山地林区')).toBe(true);
  expect(has('黑脸琵鹭', '山地林区')).toBe(false);
  expect(has('小䴙䴘', '山地林区')).toBe(false);
  // 城市公园绿地：城市鸟 + 公园水景鸟（鹭/翠鸟/黑水鸡）
  expect(has('珠颈斑鸠', '城市公园绿地')).toBe(true);
  expect(has('夜鹭', '城市公园绿地')).toBe(true);
  expect(has('普通翠鸟', '城市公园绿地')).toBe(true);
  expect(has('黑水鸡', '城市公园绿地')).toBe(true);
  expect(has('黑脸琵鹭', '城市公园绿地')).toBe(false);
  expect(has('黄胸鹀', '城市公园绿地')).toBe(false);   // 芦苇湿地过境鸟，不算公园常见
  // 水库湖泊：游禽/涉禽为主，林鸟猛禽不在（鹗除外）
  expect(has('小䴙䴘', '水库湖泊')).toBe(true);
  expect(has('骨顶鸡', '水库湖泊')).toBe(true);
  expect(has('蛇雕', '水库湖泊')).toBe(false);
  // 湿地海岸：鸻鹬/鸭类/鸥类在主，林鸟不在
  expect(has('黑脸琵鹭', '湿地海岸')).toBe(true);
  expect(has('黑翅长脚鹬', '湿地海岸')).toBe(true);
  expect(has('画眉', '湿地海岸')).toBe(false);
  // 红树林：典型潮间带种
  expect(has('黑脸琵鹭', '红树林')).toBe(true);
  expect(has('黑嘴鸥', '红树林')).toBe(true);
  expect(has('树麻雀', '红树林')).toBe(false);
});

it('居留型终审修正：池鹭留鸟，林鹬/红颈滨鹬/翘嘴鹬冬候鸟', () => {
  const pick = (n) => SIBIAO_BIRDS.find(b => b.name === n).residency;
  expect(pick('池鹭')).toBe('留鸟');       // 深圳全年留居
  expect(pick('林鹬')).toBe('冬候鸟');     // 深圳湾稳定越冬
  expect(pick('红颈滨鹬')).toBe('冬候鸟');
  expect(pick('翘嘴鹬')).toBe('冬候鸟');
});

// 2026-12-16 学名审计锚点：采纳 IOC/懂鸟的新分类（依据见审计 commit）
it('学名锚点：黑喉噪鹛 Pterorhinus chinensis、牛背鹭 Ardea coromanda', () => {
  const { SIBIAO_BIRDS } = require('../../miniprogram/utils/shenzhenBirds');
  expect(SIBIAO_BIRDS.find(b => b.name === '黑喉噪鹛').scientificName).toBe('Pterorhinus chinensis');
  expect(SIBIAO_BIRDS.find(b => b.name === '牛背鹭').scientificName).toBe('Ardea coromanda');
});
