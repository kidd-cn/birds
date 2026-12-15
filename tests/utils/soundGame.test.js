// 听声辨鸟题库 util 行为测试
const { buildQuestionPool, drawRound, buildOptions } = require('../../miniprogram/utils/soundGame');
const { SIBIAO_BIRDS } = require('../../miniprogram/utils/shenzhenBirds');
const { BIRD_SOUNDS } = require('../../miniprogram/utils/birdSounds');

it('题池 116 条，与鸟种全集一一对应，字段完整', () => {
  const pool = buildQuestionPool();
  expect(pool.length).toBe(SIBIAO_BIRDS.length);
  expect(pool.length).toBe(Object.keys(BIRD_SOUNDS).length);
  expect(new Set(pool.map(q => q.id)).size).toBe(pool.length);
  pool.forEach(q => {
    expect(q.sound.url).toBeTruthy();
    expect(q.scientificName).toBe(SIBIAO_BIRDS.find(b => b.name === q.species).scientificName);
  });
});

it('imageUrl 无 WebP；无实拍图回退空串走占位块（不冒用别种照片，张冠李戴守卫）', () => {
  buildQuestionPool().forEach(q => {
    expect(q.imageUrl).not.toMatch(/webp/i);
  });
  // 有本地实拍图的种揭示其真实照片
  expect(buildQuestionPool().find(q => q.species === '大白鹭').imageUrl).toBe('/images/alba.jpg');
  // 无本地记录的种保持空串（渲染层占位），绝不落到 default-bird.jpg 冒名
  expect(buildQuestionPool().find(q => q.species === '普通鸬鹚').imageUrl).toBe('');
  expect(buildQuestionPool().every(q => q.imageUrl !== '/images/default-bird.jpg')).toBe(true);
});

it('drawRound 抽 count 条不重复且与池内条目全等', () => {
  const pool = buildQuestionPool();
  const round = drawRound(pool, 4);
  expect(round.length).toBe(4);
  expect(new Set(round.map(q => q.id)).size).toBe(4);
  round.forEach(q => expect(pool.find(p => p.id === q.id)).toBe(q));
});

it('buildOptions 恒 4 项、含唯一正确项、洗过牌', () => {
  const pool = buildQuestionPool();
  const q = pool[0];
  let sawDifferentOrder = false;
  const first = buildOptions(pool, q).map(o => o.species).join(',');
  for (let i = 0; i < 30 && !sawDifferentOrder; i++) {
    sawDifferentOrder = buildOptions(pool, q).map(o => o.species).join(',') !== first;
  }
  expect(sawDifferentOrder).toBe(true);
  const opts = buildOptions(pool, q);
  expect(opts.length).toBe(4);
  expect(new Set(opts.map(o => o.species)).size).toBe(4);
  expect(opts.filter(o => o.species === q.species).length).toBe(1);
  expect(new Set(opts.map(o => o.optionId))).toEqual(new Set(['option-0', 'option-1', 'option-2', 'option-3']));
});
