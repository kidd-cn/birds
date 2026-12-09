const { installWxMock, loadModule } = require('../helpers/wx-mock');

describe('points-system', () => {
  let wx;
  let ps;

  beforeEach(() => {
    wx = installWxMock();
    ps = loadModule('miniprogram/utils/points-system');
  });

  test('首次 addPoints 发放积分', () => {
    const r = ps.addPoints('test:1', 5);
    expect(r.awarded).toBe(true);
    expect(r.currentPoints).toBe(5);
    expect(r.totalEarned).toBe(5);
  });

  test('重复 key 不再发放', () => {
    ps.addPoints('test:1', 5);
    const r = ps.addPoints('test:1', 5);
    expect(r.awarded).toBe(false);
    expect(r.currentPoints).toBe(5);
    expect(r.totalEarned).toBe(5);
  });

  test('spendPoints 余额充足时扣减', () => {
    ps.addPoints('test:1', 5);
    const r = ps.spendPoints(3, 'test purchase');
    expect(r.success).toBe(true);
    expect(r.currentPoints).toBe(2);
  });

  test('spendPoints 余额不足时失败且不扣减', () => {
    ps.addPoints('test:1', 5);
    ps.spendPoints(3, 'test purchase');
    const r = ps.spendPoints(100, 'too expensive');
    expect(r.success).toBe(false);
    expect(r.reason).toBe('insufficient_points');
    expect(ps.getCurrentPoints()).toBe(2);
  });

  test('spendPoints 不减少 totalEarned', () => {
    ps.addPoints('test:1', 5);
    ps.spendPoints(3, 'test purchase');
    expect(ps.getTotalEarned()).toBe(5);
  });

  test('addPoints 与 spendPoints 触发 onChange，退订后不再触发', () => {
    ps.reset();
    let changeCount = 0;
    const unsub = ps.onChange(() => { changeCount += 1; });
    ps.addPoints('test:trigger', 1);
    expect(changeCount).toBe(1);
    ps.spendPoints(1, 'test');
    expect(changeCount).toBe(2);
    unsub();
    ps.addPoints('test:after-unsub', 1);
    expect(changeCount).toBe(2);
  });

  test('空 key、负数、NaN 都不发放', () => {
    expect(ps.addPoints('', 5).awarded).toBe(false);
    expect(ps.getCurrentPoints()).toBe(0);
    expect(ps.getTotalEarned()).toBe(0);

    expect(ps.addPoints('valid', -5).awarded).toBe(false);
    expect(ps.getCurrentPoints()).toBe(0);
    expect(ps.getTotalEarned()).toBe(0);

    expect(ps.addPoints('valid', NaN).awarded).toBe(false);
    expect(ps.getCurrentPoints()).toBe(0);
    expect(ps.getTotalEarned()).toBe(0);
  });

  test('spendPoints(NaN) 返回 invalid_amount 且余额不变', () => {
    ps.addPoints('seed', 10);
    const r = ps.spendPoints(NaN, 'test');
    expect(r.success).toBe(false);
    expect(r.reason).toBe('invalid_amount');
    expect(ps.getCurrentPoints()).toBe(10);
  });

  test('onChange 传入非函数时返回可调用的空操作', () => {
    const nonFnUnsub = ps.onChange(null);
    expect(typeof nonFnUnsub).toBe('function');
    expect(() => nonFnUnsub()).not.toThrow();
  });

  test('旧存储缺 totalEarned 时按 currentPoints 兜底', () => {
    wx.__storage.set('points-system', { currentPoints: 120, earnedKeys: {} });
    const fresh = loadModule('miniprogram/utils/points-system');
    expect(fresh.getTotalEarned()).toBe(120);
  });

  test('正常存储的 totalEarned 不被兜底抬高', () => {
    wx.__storage.set('points-system', { totalEarned: 200, currentPoints: 50, earnedKeys: {} });
    const fresh = loadModule('miniprogram/utils/points-system');
    expect(fresh.getTotalEarned()).toBe(200);
    expect(fresh.getCurrentPoints()).toBe(50);
  });
});
