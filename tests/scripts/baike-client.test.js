// tests/scripts/baike-client.test.js
const { buildBaikeUrl, normalizeBaikePayload } = require('../../scripts/lib/baike-client');

it('buildBaikeUrl 拼接编码后的固定串', () => {
  expect(buildBaikeUrl('黑脸琵鹭'))
    .toBe('https://baike.baidu.com/api/openapi/BaikeLemmaCardApi?scope=103&format=json&appid=379020&bk_key=' + encodeURIComponent('黑脸琵鹭') + '&bk_length=600');
});

it('命中词条：剥 HTML、提学名（m76_nameE card）、带 sourceUrl', () => {
  const raw = { id: 123, title: '<i>黑脸琵鹭</i>', abstract: '黑脸琵鹭<sup>[1]</sup>是鹈形目鹮科琵鹭属动物。',
    card: [{ key: 'm76_nameE', value: ['<i>Platalea minor</i>'] }] };
  const n = normalizeBaikePayload(raw, '黑脸琵鹭');
  expect(n).toMatchObject({ found: true, title: '黑脸琵鹭', abstract: '黑脸琵鹭是鹈形目鹮科琵鹭属动物。', scientificName: 'Platalea minor' });
  expect(n.sourceUrl).toBe('https://baike.baidu.com/item/' + encodeURIComponent('黑脸琵鹭'));
});

it('守卫：id 非正数 / 缺失 / 非对象 / desc=汉语文字 一律 found:false', () => {
  expect(normalizeBaikePayload(null, 'x')).toEqual({ found: false });
  expect(normalizeBaikePayload({ id: -1 }, 'x')).toEqual({ found: false });
  expect(normalizeBaikePayload({ id: 5, desc: '汉语文字', title: '鹗' }, '鹗')).toEqual({ found: false });
});
