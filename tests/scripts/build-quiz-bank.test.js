// tests/scripts/build-quiz-bank.test.js
const os = require('os');
const fs = require('fs');
const path = require('path');
const { runFetch, runEmit } = require('../../scripts/build-quiz-bank');

function tmpDir() {
  return fs.mkdtempSync(path.join(os.tmpdir(), 'qbank-test-'));
}

const FAKE_SPECIES = [
  { name: '黑脸琵鹭', tier: 'spot-verified' },
  { name: '叉尾太阳鸟', tier: 'spot-verified' },
  { name: '苍鹭', tier: 'spot-verified' }
];

function okPayload(name, title) {
  return {
    id: 1,
    title: title || name,
    abstract: `${name}因其扁平而长的嘴形似琵琶而得名。${name}主食小鱼和甲壳类动物，也捕食水生昆虫，常在浅水区和沼泽地带觅食活动。${name}繁殖期为4-6月，营巢于树上，窝卵数为3-4枚，雌雄亲鸟轮流孵化。${name}栖息于湖泊、水塘、沼泽、河口至沿海滩涂的芦苇沼泽地，常单独或成小群活动，性机警避于人，冬季结小群越冬于南方水域。`,
    card: []
  };
}

function baseOpts(overrides = {}) {
  const dir = tmpDir();
  return {
    speciesList: FAKE_SPECIES,
    cacheDir: path.join(dir, 'cache'),
    candidatesPath: path.join(dir, 'candidates.json'),
    ...overrides
  };
}

it('全量拉取：产出候选、逐鸟报告、无缺题', async () => {
  const fetchJsonImpl = jest.fn(async (url) => {
    const name = decodeURIComponent(url.match(/bk_key=([^&]+)/)[1]);
    return okPayload(name);
  });
  const opts = baseOpts({ fetchJsonImpl, sleepImpl: async () => {} });
  const { report } = await runFetch(opts);
  expect(Object.keys(report.perBird).sort()).toEqual([...FAKE_SPECIES.map((s) => s.name)].sort());
  FAKE_SPECIES.forEach((s) => expect(report.perBird[s.name]).toBeGreaterThan(0));
  expect(report.missing).toEqual([]);
  expect(report.flagged).toEqual([]);
  const saved = JSON.parse(fs.readFileSync(opts.candidatesPath, 'utf8'));
  expect(saved.questions.length).toBeGreaterThan(3);
  expect(saved.questions[0].id).toMatch(/^\S+-\d+$/);
});

it('缓存命中时不发请求（第二次运行 fetch 调用数为 0）', async () => {
  const fetchJsonImpl = jest.fn(async (url) => {
    const name = decodeURIComponent(url.match(/bk_key=([^&]+)/)[1]);
    return okPayload(name);
  });
  const opts = baseOpts({ fetchJsonImpl, sleepImpl: async () => {} });
  await runFetch(opts);
  const callsAfterFirst = fetchJsonImpl.mock.calls.length;
  const { report: report2 } = await runFetch(opts);
  expect(fetchJsonImpl.mock.calls.length).toBe(callsAfterFirst);
  expect(report2.missing).toEqual([]);
});

it('desc=汉语文字 的响应记入 flagged 且不出题', async () => {
  const fetchJsonImpl = jest.fn(async (url) => {
    const name = decodeURIComponent(url.match(/bk_key=([^&]+)/)[1]);
    if (name === '苍鹭') return { id: 9, title: '苍', desc: '汉语文字', abstract: '苍：汉字，部首艹。', card: [] };
    return okPayload(name);
  });
  const { report } = await runFetch({ ...baseOpts(), fetchJsonImpl, sleepImpl: async () => {} });
  expect(report.flagged).toEqual([expect.objectContaining({ bird: '苍鹭' })]);
  expect(report.perBird['苍鹭']).toBe(0);
});

it('title 与请求名不一致记 flagged reason=title-mismatch 且不出题', async () => {
  const fetchJsonImpl = jest.fn(async (url) => {
    const name = decodeURIComponent(url.match(/bk_key=([^&]+)/)[1]);
    if (name === '黑脸琵鹭') return okPayload('黑脸琵鹭', '琵鹭属（消歧义）');
    return okPayload(name);
  });
  const { report } = await runFetch({ ...baseOpts(), fetchJsonImpl, sleepImpl: async () => {} });
  expect(report.flagged).toEqual([expect.objectContaining({ bird: '黑脸琵鹭', reason: 'title-mismatch' })]);
  expect(report.perBird['黑脸琵鹭']).toBe(0);
});

it('网络失败重试 1 次：同一鸟种 fetch 共 2 次，成功后正常出题', async () => {
  const perName = {};
  const fetchJsonImpl = jest.fn(async (url) => {
    const name = decodeURIComponent(url.match(/bk_key=([^&]+)/)[1]);
    perName[name] = (perName[name] || 0) + 1;
    if (name === '苍鹭' && perName[name] === 1) throw new Error('HTTP 503');
    return okPayload(name);
  });
  const { report } = await runFetch({ ...baseOpts(), fetchJsonImpl, sleepImpl: async () => {} });
  expect(perName['苍鹭']).toBe(2);
  expect(report.perBird['苍鹭']).toBeGreaterThan(0);
});

it('请求间隔默认 1500ms：全量未命中时 sleep 次数 = 鸟种数 - 1 且间隔 ≥1500', async () => {
  const fetchJsonImpl = jest.fn(async (url) => okPayload(decodeURIComponent(url.match(/bk_key=([^&]+)/)[1])));
  const slept = [];
  await runFetch({ ...baseOpts(), fetchJsonImpl, sleepImpl: async (ms) => { slept.push(ms); } });
  expect(slept.length).toBe(FAKE_SPECIES.length - 1);
  slept.forEach((ms) => expect(ms).toBeGreaterThanOrEqual(1500));
});

it('--emit-bank：候选→题库文件，两次生成字节全等（稳定 id）', async () => {
  const dir = tmpDir();
  const candidatesPath = path.join(dir, 'candidates.json');
  const outPath = path.join(dir, 'quiz-bank.js');
  const candidates = {
    generatedAt: '2026-12-21T00:00:00.000Z',
    questions: [
      { id: '黑脸琵鹭-1', bird: '黑脸琵鹭', category: '得名', question: '黑脸琵鹭的得名源于什么？', options: ['其嘴形似琵琶', '尾羽似剪刀', '鸣声如吹哨', '翅上具白色翼镜'], correctAnswer: '其嘴形似琵琶', explanation: '「黑脸琵鹭因其扁平而长的嘴形似琵琶而得名，故名黑脸琵鹭。」该特征为其最重要识别点。', sourceUrl: 'https://baike.baidu.com/item/%E9%BB%91%E8%84%B8%E7%90%B5%E9%B9%AD', imageUrl: 'https://bkimg/a.jpg?x-bce-process=image/resize,w_480' },
      { id: '叉尾太阳鸟-1', bird: '叉尾太阳鸟', category: '别名', question: '叉尾太阳鸟还有什么别名？', options: ['燕尾太阳鸟', '水骆驼', '雪客', '红鹤'], correctAnswer: '燕尾太阳鸟', explanation: '「因其中央的两根尾羽很像燕子，所以也被人称之为燕尾太阳鸟。」中央尾羽针状延长是识别要点。', sourceUrl: 'https://baike.baidu.com/item/%E5%8F%89%E5%B0%BE%E5%A4%AA%E9%98%B3%E9%B8%9F', imageUrl: '' }
    ],
    flagged: []
  };
  fs.writeFileSync(candidatesPath, JSON.stringify(candidates));
  const r1 = await runEmit({ candidatesPath, outPath });
  const out1 = fs.readFileSync(outPath, 'utf8');
  const r2 = await runEmit({ candidatesPath, outPath });
  const out2 = fs.readFileSync(outPath, 'utf8');
  expect(r1.ok).toBe(true);
  expect(r2.ok).toBe(true);
  expect(out1).toBe(out2);
  // eslint-disable-next-line no-eval
  const mod = { exports: {} };
  new Function('module', out1)(mod);
  expect(mod.exports.QUIZ_QUESTIONS).toHaveLength(2);
  expect(mod.exports.QUIZ_QUESTIONS.map((q) => q.id)).toEqual(['黑脸琵鹭-1', '叉尾太阳鸟-1']);
});

it('--emit-bank 拒绝非法候选（正确答案不在选项中）且不写输出文件', async () => {
  const dir = tmpDir();
  const candidatesPath = path.join(dir, 'candidates.json');
  const outPath = path.join(dir, 'quiz-bank.js');
  const candidates = {
    generatedAt: '2026-12-21T00:00:00.000Z',
    questions: [
      { id: '坏题-1', bird: '坏题', category: '得名', question: '坏题的得名源于什么？', options: ['A理由', 'B理由', 'C理由', 'D理由'], correctAnswer: 'E理由', explanation: '「这是一句足够长的原文引用，包含句号。」还有第二句补充说明。', sourceUrl: 'https://baike.baidu.com/item/x' }
    ],
    flagged: []
  };
  fs.writeFileSync(candidatesPath, JSON.stringify(candidates));
  const result = await runEmit({ candidatesPath, outPath });
  expect(result.ok).toBe(false);
  expect(result.errors.join('')).toContain('坏题-1');
  expect(fs.existsSync(outPath)).toBe(false);
});

it('候选去重校验：选项重复也拒绝', async () => {
  const dir = tmpDir();
  const candidatesPath = path.join(dir, 'candidates.json');
  const outPath = path.join(dir, 'quiz-bank.js');
  const candidates = {
    generatedAt: '2026-12-21T00:00:00.000Z',
    questions: [
      { id: '坏题-1', bird: '坏题', category: '食性', question: '坏题主要以什么为食？', options: ['小鱼', '小鱼', '螺类', '水草'], correctAnswer: '小鱼', explanation: '「坏题主食小鱼和甲壳类动物，常在浅水区觅食。」描述其典型食性。', sourceUrl: 'https://baike.baidu.com/item/x' }
    ],
    flagged: []
  };
  fs.writeFileSync(candidatesPath, JSON.stringify(candidates));
  const result = await runEmit({ candidatesPath, outPath });
  expect(result.ok).toBe(false);
  expect(fs.existsSync(outPath)).toBe(false);
});

function twoQuestionCandidates() {
  return {
    generatedAt: '2026-12-21T00:00:00.000Z',
    questions: [
      { id: '黑脸琵鹭-1', bird: '黑脸琵鹭', category: '得名', question: '黑脸琵鹭的得名源于什么？', options: ['其嘴形似琵琶', '尾羽似剪刀', '鸣声如吹哨', '翅上具白色翼镜'], correctAnswer: '其嘴形似琵琶', explanation: '「黑脸琵鹭因其扁平而长的嘴形似琵琶而得名，故名黑脸琵鹭。」该特征为其最重要识别点。', sourceUrl: 'https://baike.baidu.com/item/%E9%BB%91%E8%84%B8%E7%90%B5%E9%B9%AD', imageUrl: 'https://bkimg/a.jpg?x-bce-process=image/resize,w_480' },
      { id: '叉尾太阳鸟-1', bird: '叉尾太阳鸟', category: '别名', question: '叉尾太阳鸟还有什么别名？', options: ['燕尾太阳鸟', '水骆驼', '雪客', '红鹤'], correctAnswer: '燕尾太阳鸟', explanation: '「因其中央的两根尾羽很像燕子，所以也被人称之为燕尾太阳鸟。」中央尾羽针状延长是识别要点。', sourceUrl: 'https://baike.baidu.com/item/%E5%8F%89%E5%B0%BE%E5%A4%AA%E9%98%B3%E9%B8%9F', imageUrl: '' }
    ],
    flagged: []
  };
}

it('emit 漂移守卫：既有 id 内容变化 → 拒绝；--allow-drift 显式放行（Review Focus 3 的刷新保护）', async () => {
  const dir = tmpDir();
  const candidatesPath = path.join(dir, 'candidates.json');
  const outPath = path.join(dir, 'quiz-bank.js');
  fs.writeFileSync(candidatesPath, JSON.stringify(twoQuestionCandidates()));
  expect((await runEmit({ candidatesPath, outPath })).ok).toBe(true);

  const doc = JSON.parse(fs.readFileSync(candidatesPath, 'utf8'));
  doc.questions[0].question = '被重挖改掉的题干？';
  fs.writeFileSync(candidatesPath, JSON.stringify(doc));

  const refused = await runEmit({ candidatesPath, outPath });
  expect(refused.ok).toBe(false);
  expect(refused.errors.join('')).toContain('漂移');
  expect(fs.readFileSync(outPath, 'utf8')).toContain('黑脸琵鹭的得名源于什么？'); // 未被覆盖

  const allowed = await runEmit({ candidatesPath, outPath, allowDrift: true });
  expect(allowed.ok).toBe(true);
  expect(fs.readFileSync(outPath, 'utf8')).toContain('被重挖改掉的题干？');
});

it('emit 漂移守卫：仅 imageUrl 变化 → 无需 --allow-drift 即放行；内容字段变化才拒绝（终审 Important 3 回归钉）', async () => {
  const dir = tmpDir();
  const candidatesPath = path.join(dir, 'candidates.json');
  const outPath = path.join(dir, 'quiz-bank.js');
  fs.writeFileSync(candidatesPath, JSON.stringify(twoQuestionCandidates()));
  expect((await runEmit({ candidatesPath, outPath })).ok).toBe(true);

  const doc = JSON.parse(fs.readFileSync(candidatesPath, 'utf8'));
  doc.questions[0].imageUrl = 'https://bkimg/换图.jpg?x-bce-process=image/resize,w_480'; // 仅图变
  fs.writeFileSync(candidatesPath, JSON.stringify(doc));
  const imageOnly = await runEmit({ candidatesPath, outPath });
  expect(imageOnly.ok).toBe(true); // 守卫章程=积分键内容稳定，imageUrl 是可降级装饰，不触发

  doc.questions[0].question = '题干也被改了？'; // 内容漂移仍须拒绝
  fs.writeFileSync(candidatesPath, JSON.stringify(doc));
  const refused = await runEmit({ candidatesPath, outPath });
  expect(refused.ok).toBe(false);
});

it('emit 漂移守卫：既有 id 被删除 → 拒绝；纯新增 id → 放行', async () => {
  const dir = tmpDir();
  const candidatesPath = path.join(dir, 'candidates.json');
  const outPath = path.join(dir, 'quiz-bank.js');
  fs.writeFileSync(candidatesPath, JSON.stringify(twoQuestionCandidates()));
  await runEmit({ candidatesPath, outPath });

  const doc = JSON.parse(fs.readFileSync(candidatesPath, 'utf8'));
  const removed = doc.questions.shift(); // 既有 id 消失
  fs.writeFileSync(candidatesPath, JSON.stringify(doc));
  const refused = await runEmit({ candidatesPath, outPath });
  expect(refused.ok).toBe(false);
  expect(refused.errors.join('')).toContain(removed.id);

  doc.questions = twoQuestionCandidates().questions.concat([ // 纯新增：既有 id 原样保留
    { id: '新种-1', bird: '新种', category: '食性', question: '新种主要以什么为食？', options: ['小鱼', '螺类', '水草', '昆虫'], correctAnswer: '小鱼', explanation: '「新种主要以小鱼和螺类为食。」这一食性描述来自摘要原文引用。', sourceUrl: 'https://baike.baidu.com/item/z', imageUrl: '' }
  ]);
  fs.writeFileSync(candidatesPath, JSON.stringify(doc));
  const added = await runEmit({ candidatesPath, outPath });
  expect(added.ok).toBe(true);
});

it('validateQuestions imageUrl 规则：缺失/http/异常值报错，https 与空串放行', async () => {
  const dir = tmpDir();
  const candidatesPath = path.join(dir, 'candidates.json');
  const outPath = path.join(dir, 'quiz-bank.js');
  const mk = (imageUrl) => ({
    generatedAt: 'x', flagged: [], questions: [
      { id: '黑脸琵鹭-1', bird: '黑脸琵鹭', category: '得名', question: '黑脸琵鹭的得名源于什么？', options: ['A', 'B', 'C', 'D'], correctAnswer: 'A', explanation: '「这是一句足够长的原文引用，包含句号。」还有第二句补充说明。', sourceUrl: 'https://baike.baidu.com/item/x', imageUrl }
    ]
  });
  const cases = [
    [undefined, '缺失'],
    ['http://bkimg/a.jpg', 'http 开头'],
    ['bkimg/a.jpg', '相对路径']
  ];
  for (const [val, label] of cases) {
    fs.writeFileSync(candidatesPath, JSON.stringify(mk(val)));
    const r = await runEmit({ candidatesPath, outPath });
    expect(r.ok).toBe(false);
    expect(r.errors.join('')).toContain('imageUrl');
  }
  fs.writeFileSync(candidatesPath, JSON.stringify(mk('')));
  expect((await runEmit({ candidatesPath, outPath })).ok).toBe(true);
  fs.writeFileSync(candidatesPath, JSON.stringify(mk('https://bkimg/a.jpg?x-bce-process=image/resize,w_480')));
  expect((await runEmit({ candidatesPath, outPath })).ok).toBe(true);
});

it('runFetch：found:true 但无图 → 候选 imageUrl 为空串（终审 Important 1，防刷新管道自卡）', async () => {
  const fetchJsonImpl = jest.fn(async (url) => {
    const name = decodeURIComponent(url.match(/bk_key=([^&]+)/)[1]);
    return okPayload(name); // 无 image 字段
  });
  const opts = baseOpts({ fetchJsonImpl, sleepImpl: async () => {} });
  const { report } = await runFetch(opts);
  expect(report.missing).toEqual([]);
  const saved = JSON.parse(fs.readFileSync(opts.candidatesPath, 'utf8'));
  expect(saved.questions.length).toBeGreaterThan(0);
  saved.questions.forEach((q) => expect(q.imageUrl).toBe(''));
});

it('runFetch 把 http 图片源归一为 https 并附缩放参数（Review Focus 1）', async () => {
  const fetchJsonImpl = jest.fn(async (url) => {
    const name = decodeURIComponent(url.match(/bk_key=([^&]+)/)[1]);
    return { ...okPayload(name), image: 'http://bkimg.cdn.bcebos.com/' + encodeURIComponent(name) + '.jpg' };
  });
  const opts = baseOpts({ fetchJsonImpl, sleepImpl: async () => {} });
  await runFetch(opts);
  const saved = JSON.parse(fs.readFileSync(opts.candidatesPath, 'utf8'));
  expect(saved.questions.length).toBeGreaterThan(0);
  saved.questions.forEach((q) => {
    expect(q.imageUrl.startsWith('https://')).toBe(true);
    expect(q.imageUrl).toContain('resize,w_480');
  });
});
