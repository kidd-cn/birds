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
      // 线上 image 已带处理链（x-bce-process=image/format,f_auto）→ resize 并入链尾
      imageUrl: `${FIXTURE.image}/resize,w_480`,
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

  test('imageUrl 缩放规则：统一带 w_480（无处理链新增参数，已有处理链并入链尾，已含 resize 原样）', () => {
    const normalize = (image) =>
      _normalizeBaikePayload({ id: 1, title: 'x', abstract: 'y', image }, 'x').imageUrl;

    // 无查询参数 → 追加 ?x-bce-process=image/resize,w_480
    expect(normalize('https://bkimg.cdn.bcebos.com/pic/abc'))
      .toBe('https://bkimg.cdn.bcebos.com/pic/abc?x-bce-process=image/resize,w_480');

    // 有查询参数但无 x-bce-process → & 追加
    expect(normalize('https://bkimg.cdn.bcebos.com/pic/abc?tokenId=xyz'))
      .toBe('https://bkimg.cdn.bcebos.com/pic/abc?tokenId=xyz&x-bce-process=image/resize,w_480');

    // 已有处理链（无 resize）→ 并入链尾（BOS 链式操作以 / 分隔）
    expect(normalize('https://bkimg.cdn.bcebos.com/pic/abc?x-bce-process=image/format,f_auto'))
      .toBe('https://bkimg.cdn.bcebos.com/pic/abc?x-bce-process=image/format,f_auto/resize,w_480');

    // 处理链已含 resize → 原样（含纯 resize 与 f_auto+resize 组合）
    expect(normalize('https://bkimg.cdn.bcebos.com/pic/abc?x-bce-process=image/resize,w_480'))
      .toBe('https://bkimg.cdn.bcebos.com/pic/abc?x-bce-process=image/resize,w_480');
    expect(normalize('https://bkimg.cdn.bcebos.com/pic/abc?x-bce-process=image/format,f_auto/resize,w_480'))
      .toBe('https://bkimg.cdn.bcebos.com/pic/abc?x-bce-process=image/format,f_auto/resize,w_480');

    // 空 / 缺失 → 空串
    expect(normalize('')).toBe('');
    expect(normalize(undefined)).toBe('');
  });

  test('imageUrl 缩放规则：x-bce-process 非最后一个查询参数时并入链尾而非尾追 URL', () => {
    const normalize = (image) =>
      _normalizeBaikePayload({ id: 1, title: 'x', abstract: 'y', image }, 'x').imageUrl;

    // resize 必须插在 x-bce-process 链尾之后、后续参数之前（尾追会把 /resize 拼进别的参数值）
    expect(normalize('https://bkimg.cdn.bcebos.com/pic/abc?x-bce-process=image/format,f_auto&sig=x'))
      .toBe('https://bkimg.cdn.bcebos.com/pic/abc?x-bce-process=image/format,f_auto/resize,w_480&sig=x');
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

  test('汉字词条（desc=汉语文字）→ { found: false }（鹗=拼音/部首词条，不是鸟类词条）', () => {
    const hanzi = { id: 27609, title: '鹗', desc: '汉语文字',
      card: [{ key: 'm99_pinyin', name: '拼音', value: ['è'] }] };
    expect(_normalizeBaikePayload(hanzi, '鹗')).toEqual({ found: false });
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
