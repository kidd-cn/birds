const ORIGINAL_TZ = process.env.TZ; process.env.TZ = 'Asia/Shanghai';
const { installWxMock, loadModule } = require('../helpers/wx-mock');
const BEIJING_0030 = new Date('2026-12-08T16:30:00Z');   // 北京时间 2026-12-09 00:30
let formatLocalDate, getRelativeLocalDate, getEffectiveStreak;
beforeEach(() => {
  installWxMock();
  ({ formatLocalDate, getRelativeLocalDate, getEffectiveStreak } = loadModule('miniprogram/utils/date-utils'));
});

it('formatLocalDate 按本地时区取日期，凌晨 00:30 不会记成前一天', () => {
  expect(BEIJING_0030.toISOString().split('T')[0]).toBe('2026-12-08');   // 旧写法得到的结果
  expect(formatLocalDate(BEIJING_0030)).toBe('2026-12-09');
  expect(formatLocalDate(new Date('2027-01-05T02:00:00Z'))).toBe('2027-01-05');
});

it('formatLocalDate 不传参数时取当前时间', () => {
  jest.useFakeTimers(); jest.setSystemTime(BEIJING_0030);
  expect(formatLocalDate()).toBe('2026-12-09');
  jest.useRealTimers();
});

it('getRelativeLocalDate(-1) 正确跨月、跨年，且不修改传入的 Date', () => {
  const base = new Date('2026-03-01T10:00:00Z');
  expect(getRelativeLocalDate(-1, base)).toBe('2026-02-28');
  expect(getRelativeLocalDate(-1, new Date('2026-01-01T02:00:00Z'))).toBe('2025-12-31');
  expect(base.getTime()).toBe(new Date('2026-03-01T10:00:00Z').getTime());
});

it('getEffectiveStreak：今天或昨天签到过则保留连续天数', () => {
  expect(getEffectiveStreak('2026-12-09', 5, BEIJING_0030)).toBe(5);
  expect(getEffectiveStreak('2026-12-08', 5, BEIJING_0030)).toBe(5);
});

it('getEffectiveStreak：断签超过一天、从未签到或天数为 0 时归零', () => {
  expect(getEffectiveStreak('2026-12-06', 5, BEIJING_0030)).toBe(0);
  expect(getEffectiveStreak('', 5, BEIJING_0030)).toBe(0);
  expect(getEffectiveStreak('2026-12-09', 0, BEIJING_0030)).toBe(0);
});

afterAll(() => { if (ORIGINAL_TZ === undefined) delete process.env.TZ; else process.env.TZ = ORIGINAL_TZ; });
