const { installWxMock, loadModule } = require('../helpers/wx-mock');
let schoolData;
beforeEach(() => { installWxMock(); schoolData = loadModule('miniprogram/utils/school-data'); });

it('getRankTitle 四档阈值（含恰好 4/8/12 的边界）', () => {
  expect(schoolData.getRankTitle(0)).toEqual({ title: '观鸟学徒', level: 1, icon: '🎓' });
  expect(schoolData.getRankTitle(3).title).toBe('观鸟学徒');
  expect(schoolData.getRankTitle(4)).toEqual({ title: '观鸟学者', level: 2, icon: '📚' });
  expect(schoolData.getRankTitle(8)).toEqual({ title: '观鸟专家', level: 3, icon: '🎖️' });
  expect(schoolData.getRankTitle(12)).toEqual({ title: '观鸟大师', level: 4, icon: '👑' });
  expect(schoolData.getRankTitle(20).title).toBe('观鸟大师');
});
