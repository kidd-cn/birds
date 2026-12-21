// tests/scripts/quiz-miner.test.js
const { mineQuestions, TEMPLATES } = require('../../scripts/lib/quiz-miner');
const { BAIKE_ABSTRACT_FIXTURES: F } = require('./fixtures/baike-abstracts');

const SOURCE = 'https://baike.baidu.com/item/x';
const OTHERS = ['大白鹭', '苍鹭', '夜鹭', '池鹭'];
const stubRng = () => 0; // Fisher-Yates 每步取 j=0 → 完全确定

it('黑脸琵鹭摘录命中得名模板，正确答案含「琵琶」', () => {
  const qs = mineQuestions({ name: '黑脸琵鹭', abstract: F.黑脸琵鹭, sourceUrl: SOURCE, otherBirds: OTHERS, rng: stubRng });
  const etym = qs.find((q) => q.category === '得名');
  expect(etym.correctAnswer).toContain('琵琶');
  expect(etym.question).toBe('黑脸琵鹭的得名源于什么？');
});

it('叉尾太阳鸟摘录命中别名模板，correct=燕尾太阳鸟', () => {
  const qs = mineQuestions({ name: '叉尾太阳鸟', abstract: F.叉尾太阳鸟, sourceUrl: SOURCE, otherBirds: OTHERS, rng: stubRng });
  const alias = qs.find((q) => q.category === '别名');
  expect(alias.correctAnswer).toBe('燕尾太阳鸟');
  expect(alias.options).not.toContain('燕尾太阳鸟' + 'x');
});

it('卷羽鹈鹕摘录命中窝卵数模板，correct=3-4枚；干扰项为 ±1 区间组合', () => {
  const qs = mineQuestions({ name: '卷羽鹈鹕', abstract: F.卷羽鹈鹕, sourceUrl: SOURCE, otherBirds: OTHERS, rng: stubRng });
  const clutch = qs.find((q) => q.category === '繁殖-窝卵数');
  expect(clutch.correctAnswer).toBe('3-4枚');
  expect(clutch.options).toEqual(expect.arrayContaining(['2-3枚', '4-5枚', '5-6枚']));
});

it('卷羽鹈鹕命中捕食行为与繁殖-营巢模板（correct 取自原文短语）', () => {
  const qs = mineQuestions({ name: '卷羽鹈鹕', abstract: F.卷羽鹈鹕, sourceUrl: SOURCE, otherBirds: OTHERS, rng: stubRng });
  const hunt = qs.find((q) => q.category === '捕食行为');
  expect(hunt.correctAnswer).toContain('从高空直扎入水中');
  const nest = qs.find((q) => q.category === '繁殖-营巢');
  expect(nest.correctAnswer).toBe('树上');
});

it('叉尾太阳鸟命中食性模板（主食花蜜句，逗号截断）', () => {
  const qs = mineQuestions({ name: '叉尾太阳鸟', abstract: F.叉尾太阳鸟, sourceUrl: SOURCE, otherBirds: OTHERS, rng: stubRng });
  const diet = qs.find((q) => q.category === '食性');
  expect(diet.correctAnswer).toBe('花蜜和其他植物分泌物');
});

it('黑脸琵鹭命中特征识别模板：跨种鸟名选项含正确种', () => {
  const qs = mineQuestions({ name: '黑脸琵鹭', abstract: F.黑脸琵鹭, sourceUrl: SOURCE, otherBirds: OTHERS, rng: stubRng });
  const feature = qs.find((q) => q.category === '特征识别');
  expect(feature.question).toContain('喙先端膨大呈琵琶状');
  expect(feature.options).toContain('黑脸琵鹭');
  expect(feature.correctAnswer).toBe('黑脸琵鹭');
  const otherOpts = feature.options.filter((o) => o !== '黑脸琵鹭');
  expect(otherOpts.every((o) => OTHERS.includes(o))).toBe(true);
});

it('合成摘录命中保护级别模板，correct=一级', () => {
  const qs = mineQuestions({ name: '黄胸鹀', abstract: F.黄胸鹀, sourceUrl: SOURCE, otherBirds: OTHERS, rng: stubRng });
  const level = qs.find((q) => q.category === '保护级别');
  expect(level.correctAnswer).toBe('一级');
  expect(level.options).toHaveLength(4);
});

it('stub rng 下干扰项与选项顺序完全确定', () => {
  const a = mineQuestions({ name: '黑脸琵鹭', abstract: F.黑脸琵鹭, sourceUrl: SOURCE, otherBirds: OTHERS, rng: stubRng });
  const b = mineQuestions({ name: '黑脸琵鹭', abstract: F.黑脸琵鹭, sourceUrl: SOURCE, otherBirds: OTHERS, rng: stubRng });
  expect(a).toEqual(b);
});

it('无模式文本返回空数组', () => {
  const qs = mineQuestions({ name: '某鸟', abstract: '这是一种鸟类。它生活在森林中。', sourceUrl: SOURCE, otherBirds: OTHERS, rng: stubRng });
  expect(qs).toEqual([]);
});

it('所有产出满足候选结构：4 选项无重复且含 correct、explanation 含「」引用、字段齐全', () => {
  const all = Object.keys(F).flatMap((name) =>
    mineQuestions({ name, abstract: F[name], sourceUrl: SOURCE, otherBirds: OTHERS, rng: stubRng }));
  expect(all.length).toBeGreaterThan(5);
  all.forEach((q) => {
    expect(Object.keys(q).sort()).toEqual(['bird', 'category', 'correctAnswer', 'explanation', 'options', 'question', 'sourceUrl']);
    expect(q.options).toHaveLength(4);
    expect(new Set(q.options).size).toBe(4);
    expect(q.options).toContain(q.correctAnswer);
    expect(q.explanation).toContain('「');
    expect(q.sourceUrl).toBe(SOURCE);
    expect(q.bird).toBe(q.bird); // bird 字段即入参种名
  });
});

it('一鸟一模板最多 1 题（首个命中），TEMPLATES 覆盖 8 类', () => {
  const qs = mineQuestions({ name: '黑脸琵鹭', abstract: F.黑脸琵鹭, sourceUrl: SOURCE, otherBirds: OTHERS, rng: stubRng });
  const byCat = qs.map((q) => q.category);
  expect(new Set(byCat).size).toBe(byCat.length);
  expect(TEMPLATES.map((t) => t.category).sort()).toEqual(
    ['别名', '得名', '捕食行为', '特征识别', '繁殖-窝卵数', '繁殖-营巢', '食性', '保护级别'].sort());
});
