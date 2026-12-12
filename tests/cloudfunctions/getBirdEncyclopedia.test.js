const fs = require('fs'), path = require('path');
// wx-server-sdk 本地未安装（云上部署时由 package.json 安装真依赖）：
// virtual mock 按模块名拦截（无需真实模块存在），使 index.js 可在本仓库 require
jest.mock('wx-server-sdk', () => ({
  init: jest.fn(),
  DYNAMIC_CURRENT_ENV: Symbol('DYNAMIC_CURRENT_ENV'),
}), { virtual: true });

// 本文件位于 tests/cloudfunctions/ 子目录（比 tests/ 根深一层）：仓库根为上两级目录
const { _normalizeBaikePayload, main } = require('../../cloudfunctions/getBirdEncyclopedia/index.js');

// 真实成功响应 fixture：2026-12-12 用线上接口（黑脸琵鹭）实抓存档
const FIXTURE = JSON.parse(
  fs.readFileSync(path.join(__dirname, 'fixtures', 'baike-spoonbill.json'), 'utf8')
);

// 查无词条合成响应：真实接口命中失败时 id 为 -1 并附带错误字段，整形函数只需认定 id 非正数即未命中
const NOT_FOUND_PAYLOAD = { id: -1, errno: 40001, error_code: '40001', reason: '查无此词条' };

describe('getBirdEncyclopedia _normalizeBaikePayload', () => {
  test('真实线上响应整形为全字段契约对象（只含 6 个字段）', () => {
    const result = _normalizeBaikePayload(FIXTURE, '黑脸琵鹭');
    expect(result).toEqual({
      found: true,
      title: FIXTURE.title,
      abstract: FIXTURE.abstract,
      // 线上 image 已带查询参数（x-bce-process=image/format,f_auto）→ 原样保留，不重复追加 resize
      imageUrl: FIXTURE.image,
      // 真实值为 <i>Platalea minor</i><sup>6</sup><a name="ref_6"></a>：
      // <sup> 引用角标整块剥除（含数字 6），其余标签剥标签留文本
      scientificName: 'Platalea minor',
      sourceUrl: 'https://baike.baidu.com/item/%E9%BB%91%E8%84%B8%E7%90%B5%E9%B9%AD',
    });
    expect(result.found).toBe(true);
  });

  test('拉丁学名剥 HTML：前置确认 fixture 原始值含 <i>/<sup> 标签，输出无任何标签残留', () => {
    const entry = FIXTURE.card.find((item) => item.key === 'm76_nameE');
    expect(entry).toBeTruthy();
    expect(entry.value[0]).toContain('<i>');
    expect(entry.value[0]).toContain('<sup>');
    const result = _normalizeBaikePayload(FIXTURE, '黑脸琵鹭');
    expect(result.scientificName).toBe('Platalea minor');
    expect(result.scientificName).not.toMatch(/[<>]/);
  });

  test('imageUrl 缩放规则：无查询参数追加 resize，已有查询参数原样，空/缺失置空串', () => {
    const noQuery = _normalizeBaikePayload(
      { id: 17729, title: '白鹭', abstract: '摘要', image: 'https://bkimg.cdn.bcebos.com/pic/abc' },
      '白鹭'
    );
    expect(noQuery.imageUrl).toBe('https://bkimg.cdn.bcebos.com/pic/abc?x-bce-process=image/resize,w_480');

    const hasQuery = _normalizeBaikePayload(
      { id: 1, title: 'x', abstract: 'y', image: 'https://bkimg.cdn.bcebos.com/pic/abc?x-bce-process=image/format,f_auto' },
      'x'
    );
    expect(hasQuery.imageUrl).toBe('https://bkimg.cdn.bcebos.com/pic/abc?x-bce-process=image/format,f_auto');

    expect(_normalizeBaikePayload({ id: 1, title: 'x', abstract: 'y', image: '' }, 'x').imageUrl).toBe('');
    expect(_normalizeBaikePayload({ id: 1, title: 'x', abstract: 'y' }, 'x').imageUrl).toBe('');
  });

  test('title/abstract 富文本残留剥标签 + trim（弹层不得出现标签串）', () => {
    const result = _normalizeBaikePayload(
      { id: 9, title: '<b>八声杜鹃</b>', abstract: ' 简介文本<br/>第二行 ', image: '' },
      '八声杜鹃'
    );
    expect(result.title).toBe('八声杜鹃');
    expect(result.abstract).toBe('简介文本第二行');
  });

  test('查无词条（id 非正数）→ { found: false }', () => {
    expect(_normalizeBaikePayload(NOT_FOUND_PAYLOAD, '不存在的鸟')).toEqual({ found: false });
    expect(_normalizeBaikePayload({ title: 'x', abstract: 'y' }, 'x')).toEqual({ found: false });
    expect(_normalizeBaikePayload({ id: 0, title: 'x', abstract: 'y' }, 'x')).toEqual({ found: false });
  });

  test('null / 抛错输入 / 非对象 → { found: false } 且不抛异常', () => {
    expect(_normalizeBaikePayload(null, '黑脸琵鹭')).toEqual({ found: false });
    expect(_normalizeBaikePayload(undefined, '黑脸琵鹭')).toEqual({ found: false });
    expect(_normalizeBaikePayload(42, 'x')).toEqual({ found: false });
    expect(_normalizeBaikePayload('garbage', 'x')).toEqual({ found: false });
    const throwing = { get id() { throw new Error('boom'); } };
    expect(_normalizeBaikePayload(throwing, 'x')).toEqual({ found: false });
  });

  test('命中词条但无 m76_nameE card → found:true，scientificName 为空串', () => {
    const result = _normalizeBaikePayload({ id: 5, title: 'x', abstract: 'y', card: [] }, 'x');
    expect(result.found).toBe(true);
    expect(result.scientificName).toBe('');
  });
});

describe('getBirdEncyclopedia main（入参校验路径，不触网）', () => {
  test('name 缺失 / 空串 / 纯空白 / 非字符串 / event 非对象 → { found: false }', async () => {
    expect(await main({})).toEqual({ found: false });
    expect(await main({ name: '' })).toEqual({ found: false });
    expect(await main({ name: '   ' })).toEqual({ found: false });
    expect(await main({ name: 42 })).toEqual({ found: false });
    expect(await main(null)).toEqual({ found: false });
  });
});
