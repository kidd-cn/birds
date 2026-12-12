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
