// tests/scripts/bake-quiz-images.test.js
const os = require('os');
const fs = require('fs');
const path = require('path');
const { runBakeImages } = require('../../scripts/bake-quiz-images');

function tmpDir() {
  return fs.mkdtempSync(path.join(os.tmpdir(), 'bake-test-'));
}

function candidatesDoc() {
  return {
    generatedAt: '2026-12-23T00:00:00.000Z',
    questions: [
      { id: '黑脸琵鹭-1', bird: '黑脸琵鹭', category: '得名', question: '黑脸琵鹭的得名源于什么？', options: ['A', 'B', 'C', 'D'], correctAnswer: 'A', explanation: '「黑脸琵鹭因其扁平而长的嘴形似琵琶而得名，故名黑脸琵鹭。」该特征为其最重要识别点。', sourceUrl: 'https://baike.baidu.com/item/x', imageUrl: '' },
      { id: '黑脸琵鹭-2', bird: '黑脸琵鹭', category: '食性', question: '黑脸琵鹭主要以什么为食？', options: ['小鱼虾蟹', 'B', 'C', 'D'], correctAnswer: '小鱼虾蟹', explanation: '「黑脸琵鹭主要以小型鱼、虾、蟹、软体动物、水生昆虫等为食。」描述其典型食性构成。', sourceUrl: 'https://baike.baidu.com/item/x', imageUrl: '' },
      { id: '苍鹭-1', bird: '苍鹭', category: '别名', question: '苍鹭还有什么别名？', options: ['老等', 'B', 'C', 'D'], correctAnswer: '老等', explanation: '「苍鹭（拉丁学名：Ardea cinerea），别名老等、青庄、捞鱼鹳等，属鹭科大型涉禽。」别名随地域多有差异。', sourceUrl: 'https://baike.baidu.com/item/y', imageUrl: '' }
    ],
    flagged: []
  };
}

function payloadFor(name) {
  const withImage = name === '黑脸琵鹭';
  return {
    id: 1,
    title: name,
    abstract: `${name}是鹭科或鹮科水鸟，栖息于湖泊沼泽。${name}主食小鱼和甲壳类动物，营巢于树上。`,
    ...(withImage ? { image: 'http://bkimg.cdn.bcebos.com/' + encodeURIComponent(name) + '.jpg' } : {}),
    card: []
  };
}

it('有图种：该鸟所有题 imageUrl 为 https 且含 resize,w_480；无图种为空串（Review Focus 2）', async () => {
  const dir = tmpDir();
  const candidatesPath = path.join(dir, 'candidates.json');
  fs.writeFileSync(candidatesPath, JSON.stringify(candidatesDoc()));
  const fetchJsonImpl = jest.fn(async (url) => payloadFor(decodeURIComponent(url.match(/bk_key=([^&]+)/)[1])));
  const { report } = await runBakeImages({ candidatesPath, fetchJsonImpl, sleepImpl: async () => {}, cacheDir: path.join(dir, 'cache') });
  const saved = JSON.parse(fs.readFileSync(candidatesPath, 'utf8'));
  const spoon = saved.questions.filter((q) => q.bird === '黑脸琵鹭');
  expect(spoon).toHaveLength(2);
  spoon.forEach((q) => {
    expect(q.imageUrl.startsWith('https://')).toBe(true);
    expect(q.imageUrl).toContain('resize,w_480');
  });
  const heron = saved.questions.find((q) => q.bird === '苍鹭');
  expect(heron.imageUrl).toBe('');
  expect(report.withImage).toEqual(['黑脸琵鹭']);
  expect(report.withoutImage).toEqual(['苍鹭']);
});

it('found:false → 字段缺失（首烤）补空串；已有值保留（防瞬时失败误清）', async () => {
  const dir = tmpDir();
  const candidatesPath = path.join(dir, 'candidates.json');
  const doc = candidatesDoc();
  doc.questions[2].imageUrl = 'https://bkimg/keep.jpg?x-bce-process=image/resize,w_480'; // 苍鹭已有真图
  fs.writeFileSync(candidatesPath, JSON.stringify(doc));
  const fetchJsonImpl = jest.fn(async (url) => {
    const name = decodeURIComponent(url.match(/bk_key=([^&]+)/)[1]);
    if (name === '黑脸琵鹭') return { id: -1 }; // 查无词条
    return payloadFor(name);
  });
  const { report } = await runBakeImages({ candidatesPath, fetchJsonImpl, sleepImpl: async () => {}, cacheDir: path.join(dir, 'cache') });
  const saved = JSON.parse(fs.readFileSync(candidatesPath, 'utf8'));
  saved.questions.filter((q) => q.bird === '黑脸琵鹭').forEach((q) => expect(q.imageUrl).toBe(''));
  expect(saved.questions.find((q) => q.bird === '苍鹭').imageUrl).toBe('https://bkimg/keep.jpg?x-bce-process=image/resize,w_480');
  expect(report.notFound).toEqual(['黑脸琵鹭']);
});

it('烤图只写 imageUrl：其余字段逐字节不变', async () => {
  const dir = tmpDir();
  const candidatesPath = path.join(dir, 'candidates.json');
  const before = candidatesDoc();
  fs.writeFileSync(candidatesPath, JSON.stringify(before));
  const fetchJsonImpl = jest.fn(async (url) => payloadFor(decodeURIComponent(url.match(/bk_key=([^&]+)/)[1])));
  await runBakeImages({ candidatesPath, fetchJsonImpl, sleepImpl: async () => {}, cacheDir: path.join(dir, 'cache') });
  expect(fetchJsonImpl.mock.calls.length).toBeGreaterThan(0); // 必须真走到注入 fetch（漏 cacheDir 会被仓库真缓存 cache-hit 假通过）
  const after = JSON.parse(fs.readFileSync(candidatesPath, 'utf8'));
  expect(after.questions).toHaveLength(before.questions.length);
  after.questions.forEach((q, i) => {
    const beforeQ = before.questions[i];
    Object.keys(beforeQ).forEach((k) => {
      if (k === 'imageUrl') return;
      expect(JSON.stringify(q[k])).toBe(JSON.stringify(beforeQ[k]));
    });
  });
});

it('缓存命中时不发请求（第二次运行 fetch 调用数为 0）', async () => {
  const dir = tmpDir();
  const candidatesPath = path.join(dir, 'candidates.json');
  fs.writeFileSync(candidatesPath, JSON.stringify(candidatesDoc()));
  const fetchJsonImpl = jest.fn(async (url) => payloadFor(decodeURIComponent(url.match(/bk_key=([^&]+)/)[1])));
  const opts = { candidatesPath, fetchJsonImpl, sleepImpl: async () => {}, cacheDir: path.join(dir, 'cache') };
  await runBakeImages(opts);
  const callsAfterFirst = fetchJsonImpl.mock.calls.length;
  await runBakeImages(opts);
  expect(fetchJsonImpl.mock.calls.length).toBe(callsAfterFirst);
});
