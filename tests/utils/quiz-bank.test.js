// tests/utils/quiz-bank.test.js
const { SIBIAO_BIRDS } = require('../../miniprogram/utils/shenzhenBirds');
const { QUIZ_QUESTIONS } = require('../../miniprogram/utils/quiz-bank');
const spotVerified = SIBIAO_BIRDS.filter((b) => b.tier === 'spot-verified').map((b) => b.name);

it('37 种 spot-verified 种种有题（红灯信息点名缺题种，Review Focus 2）', () => {
  const covered = new Set(QUIZ_QUESTIONS.map((q) => q.bird));
  const missing = spotVerified.filter((name) => !covered.has(name));
  if (missing.length) throw new Error('缺题鸟种: ' + missing.join('、'));
});

it('每题结构：4 选项无重复、correct ∈ options、explanation 含「」且 ≥30 字、sourceUrl https', () => {
  QUIZ_QUESTIONS.forEach((q) => {
    expect(Array.isArray(q.options)).toBe(true);
    expect(q.options).toHaveLength(4);
    expect(new Set(q.options).size).toBe(4);
    expect(q.options).toContain(q.correctAnswer);
    expect(String(q.explanation).length).toBeGreaterThanOrEqual(30);
    expect(String(q.explanation)).toContain('「');
    expect(String(q.sourceUrl)).toMatch(/^https:\/\//);
    expect('imageUrl' in q).toBe(true);
    expect(q.imageUrl === '' || /^https:\/\//.test(q.imageUrl)).toBe(true);
  });
});

it('题干无重复、id 唯一且匹配 /^\\S+-\\d+$/、总数 ≥50', () => {
  const stems = new Set(QUIZ_QUESTIONS.map((q) => q.question));
  expect(stems.size).toBe(QUIZ_QUESTIONS.length);
  const ids = new Set(QUIZ_QUESTIONS.map((q) => q.id));
  expect(ids.size).toBe(QUIZ_QUESTIONS.length);
  QUIZ_QUESTIONS.forEach((q) => expect(q.id).toMatch(/^\S+-\d+$/));
  expect(QUIZ_QUESTIONS.length).toBeGreaterThanOrEqual(50);
});

it('无属性背书题干：不含「属于哪种居留型」「属于哪个科」', () => {
  QUIZ_QUESTIONS.forEach((q) => {
    expect(q.question).not.toContain('属于哪种居留型');
    expect(q.question).not.toContain('属于哪个科');
  });
});
