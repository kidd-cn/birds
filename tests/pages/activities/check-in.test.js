const ORIGINAL_TZ = process.env.TZ; process.env.TZ = 'Asia/Shanghai';
const fs = require('fs'), path = require('path');
const { installWxMock, capturePage, createPageInstance } = require('../../helpers/wx-mock');
const BEIJING_0030 = new Date('2026-12-08T16:30:00Z');
let wx, page;
const checkInData = () => wx.__storage.get('checkInData');
const earned = () => wx.__storage.get('points-system');
beforeEach(() => {
  jest.useFakeTimers(); jest.setSystemTime(BEIJING_0030);
  wx = installWxMock(); page = createPageInstance(capturePage('miniprogram/pages/activities/check-in'));
});
afterEach(() => jest.useRealTimers());

it('凌晨 00:30 签到记为北京时间当天，而不是 UTC 的前一天', () => {
  page.checkIn();
  expect(checkInData().lastCheckInDate).toBe('2026-12-09');
  expect(earned().earnedKeys).toHaveProperty('check-in:2026-12-09');
  expect(earned().totalEarned).toBe(10);
});

it('同一天重复或连点签到只记一次', () => {
  page.checkIn(); page.checkIn();
  expect(checkInData().totalCheckIns).toBe(1);
  expect(earned().totalEarned).toBe(10);
  expect(wx.showToast).toHaveBeenLastCalledWith({ title: '今天已签到', icon: 'none' });
});

it('昨天签到过则连续天数加一', () => {
  wx.__storage.set('checkInData', { lastCheckInDate: '2026-12-08', consecutiveDays: 3, totalCheckIns: 3, checkInDates: ['2026-12-08'] });
  page.checkIn();
  expect(checkInData().consecutiveDays).toBe(4);
});

it('断签后再次签到从 1 开始', () => {
  wx.__storage.set('checkInData', { lastCheckInDate: '2026-12-01', consecutiveDays: 5, totalCheckIns: 5, checkInDates: ['2026-12-01'] });
  page.checkIn();
  expect(checkInData().consecutiveDays).toBe(1);
});

it('打开页面时，断签的连续天数显示为 0', () => {
  wx.__storage.set('checkInData', { lastCheckInDate: '2026-12-01', consecutiveDays: 5, totalCheckIns: 5, checkInDates: ['2026-12-01'] });
  page.onLoad();
  expect(page.data.consecutiveDays).toBe(0);
  expect(page.data.streakMessage).toBe('开始连续签到吧！');
});

it('跨零点回到页面时 onShow 重新加载状态', () => {
  wx.__storage.set('checkInData', { lastCheckInDate: '2026-12-09', consecutiveDays: 1, totalCheckIns: 1, checkInDates: ['2026-12-09'] });
  expect(page.data.todayCheckedIn).toBe(false);
  page.onShow();
  expect(page.data.todayCheckedIn).toBe(true);
});

it('checkInData 存储损坏时回退默认值，不抛错', () => {
  wx.__storage.set('checkInData', 'garbage');
  expect(() => page.onLoad()).not.toThrow();
  expect(page.data.totalCheckIns).toBe(0);
  page.checkIn();
  expect(checkInData().totalCheckIns).toBe(1);
});

it('不再依赖 school-data，提示文案与实际激励一致', () => {
  const dir = path.resolve(__dirname, '../../../miniprogram/pages/activities');
  expect(fs.readFileSync(path.join(dir, 'check-in.js'), 'utf8')).not.toContain('school-data');
  const wxml = fs.readFileSync(path.join(dir, 'check-in.wxml'), 'utf8');
  expect(wxml).toContain('每日签到 +10 积分');
  expect(wxml).toContain('头像商店兑换专属鸟类头像');
  expect(wxml).not.toContain('连续签到可获得徽章奖励');
});

afterAll(() => { if (ORIGINAL_TZ === undefined) delete process.env.TZ; else process.env.TZ = ORIGINAL_TZ; });
