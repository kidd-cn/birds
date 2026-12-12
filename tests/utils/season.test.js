const { matchSeason } = require('../../miniprogram/utils/season');

it('matchSeason 季节匹配规则', () => {
  expect(matchSeason('夏季', '夏季')).toBe(true);
  expect(matchSeason('夏季', '全部')).toBe(true);
  expect(matchSeason('冬季及春秋', '冬季')).toBe(true);
  expect(matchSeason('春季', '冬季')).toBe(false);
  expect(matchSeason('全年', '冬季')).toBe(true);
  expect(matchSeason('全年', '夏季')).toBe(true);
  expect(matchSeason('春季', '全部')).toBe(true);
});

it('四季选项卡：春/秋档显式匹配，错季记录不得漏入', () => {
  expect(matchSeason('春季', '春季')).toBe(true);
  expect(matchSeason('春季', '秋季')).toBe(false);
  expect(matchSeason('秋季', '秋季')).toBe(true);
  expect(matchSeason('夏季', '春季')).toBe(false);   // 兜底真值回归：错季必须为假
  expect(matchSeason('冬季及春秋', '春季')).toBe(true);   // 含关键字即命中
  expect(matchSeason('冬季及春秋', '秋季')).toBe(true);
});
