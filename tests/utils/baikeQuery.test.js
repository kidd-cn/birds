// 百科查询别名：单字鸟名（如「鹗」）在百科首命中是汉字词条，
// 用别名（鱼鹰）查询才命中鸟类词条。
const { toBaikeQuery } = require('../../miniprogram/utils/baikeQuery');

it('鹗 查询别名映射为 鱼鹰（命中鹰形目鹗科词条）', () => {
  expect(toBaikeQuery('鹗')).toBe('鱼鹰');
});

it('未配置别名的鸟名原样返回', () => {
  expect(toBaikeQuery('珠颈斑鸠')).toBe('珠颈斑鸠');
  expect(toBaikeQuery('')).toBe('');
});
