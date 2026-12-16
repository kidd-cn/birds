const ORIGINAL_TZ = process.env.TZ; process.env.TZ = 'Asia/Shanghai';
const { installWxMock, capturePage, createPageInstance, loadModule } = require('../../helpers/wx-mock');
let wx, page, ps;
afterAll(() => { if (ORIGINAL_TZ === undefined) delete process.env.TZ; else process.env.TZ = ORIGINAL_TZ; });

beforeEach(() => {
  wx = installWxMock();
  page = buildPage();
  // ps 必须在 buildPage() 之后加载:capturePage 内部会 resetModules(同 navigation.test 约定)
  ps = loadModule('miniprogram/utils/points-system');
});
function buildPage() { return createPageInstance(capturePage('miniprogram/pages/me/me')); }

it('onShow 后 hero 数据就位:称号/图标/积分', () => {
  page.onShow();
  expect(page.data.rankTitle).toBe('观鸟学徒');
  expect(page.data.rankIcon).toBe('🎓');
  expect(page.data.currentPoints).toBe(0);
});

it('积分变化后 onShow 刷新 currentPoints', () => {
  ps.addPoints('test:x', 15);
  page.onShow();
  expect(page.data.currentPoints).toBe(15);
});

it('四个聚合行均 navigateTo 且目标非 tab 页', () => {
  page.goAchievements();
  page.goActivityCenter();
  page.goSchool();
  page.goAvatarShop();
  expect(wx.navigateTo).toHaveBeenCalledWith({ url: '/pages/achievements/achievements' });
  expect(wx.navigateTo).toHaveBeenCalledWith({ url: '/pages/activities/activity-center' });
  expect(wx.navigateTo).toHaveBeenCalledWith({ url: '/pages/birding-school/school-home/school-home' });
  expect(wx.navigateTo).toHaveBeenCalledWith({ url: '/pages/avatar-shop/avatar-shop' });
});

it('终审:hero 头像点击直达头像商店(规格:头像→商店)', () => {
  const fs = require('fs'), path = require('path');
  const wxml = fs.readFileSync(path.join(__dirname, '../../../miniprogram/pages/me/me.wxml'), 'utf8');
  expect(wxml).toContain('bindtap="goAvatarShop"');
});
