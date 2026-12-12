// initBirdDatabase 单测：wx-server-sdk 本地未安装（云端部署时才装真依赖），用虚拟 mock 拦截。
// mock 刻意不含 db.listCollections——真实 wx-server-sdk 无此 API（曾致本函数永远 success:false，
// 集合播种从未成功过），测试即对该故障面建模
const mockDb = { collection: jest.fn() };
jest.mock('wx-server-sdk', () => ({
  init: jest.fn(),
  DYNAMIC_CURRENT_ENV: Symbol('DYNAMIC_CURRENT_ENV'),
  getWXContext: () => ({ OPENID: 'o-test', APPID: 'wx-test', UNIONID: 'u-test' }),
  database: () => mockDb,
}), { virtual: true });

const { main } = require('../../cloudfunctions/initBirdDatabase/index.js');

// 链式 mock：collection('bird_observations') → where({...}).count() / add({data})
function mockCollection({ total = 0, fail = null } = {}) {
  const add = jest.fn(async () => ({ _id: 'x' }));
  const count = jest.fn(async () => { if (fail) throw fail; return { total }; });
  const where = jest.fn(() => ({ count }));
  mockDb.collection.mockImplementation(() => ({ where, add }));
  return { add, count, where };
}

describe('initBirdDatabase', () => {
  beforeEach(() => mockDb.collection.mockReset());

  test('空集合播种 10 条真实记录且全部 verified', async () => {
    const m = mockCollection({ total: 0 });
    const result = await main({});
    expect(result.success).toBe(true);
    expect(result.message).toContain('新增 10 条');
    expect(m.add).toHaveBeenCalledTimes(10);
    // getFeaturedBirdingSpots 只查 verified:true 的记录，播种数据必须全带此标记
    m.add.mock.calls.forEach(([arg]) => expect(arg.data.verified).toBe(true));
  });

  test('幂等：已存在的记录不重复插入', async () => {
    const m = mockCollection({ total: 1 });
    const result = await main({});
    expect(result.success).toBe(true);
    expect(result.message).toContain('新增 0 条');
    expect(m.add).not.toHaveBeenCalled();
  });

  test('数据库异常时返回 success:false 与错误信息', async () => {
    mockCollection({ fail: new Error('db down') });
    const result = await main({});
    expect(result.success).toBe(false);
    expect(result.error).toContain('db down');
  });
});
