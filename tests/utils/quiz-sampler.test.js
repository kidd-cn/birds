// tests/utils/quiz-sampler.test.js
const { drawRoundQuestions } = require('../../miniprogram/utils/quiz-sampler');

function pool(n) {
  return Array.from({ length: n }, (_, i) => ({ id: `鸟-${i + 1}`, question: `题${i + 1}` }));
}

const stubRng = () => 0;

it('排除 recentIds 后抽样', () => {
  const questions = pool(10);
  const recent = ['鸟-1', '鸟-2', '鸟-3'];
  const drawn = drawRoundQuestions(questions, recent, 5, stubRng);
  expect(drawn).toHaveLength(5);
  drawn.forEach((q) => expect(recent).not.toContain(q.id));
});

it('剩余不足 count 回退全池（不返回 <count）', () => {
  const questions = pool(6);
  const recent = ['鸟-1', '鸟-2', '鸟-3', '鸟-4']; // 仅剩 2 个非近期
  const drawn = drawRoundQuestions(questions, recent, 5, stubRng);
  expect(drawn).toHaveLength(5);
});

it('recentIds 非数组/含非字符串 → 视为空，不抛错（Review Focus 5）', () => {
  const questions = pool(10);
  expect(() => drawRoundQuestions(questions, null, 5, stubRng)).not.toThrow();
  expect(drawRoundQuestions(questions, null, 5, stubRng)).toHaveLength(5);
  expect(() => drawRoundQuestions(questions, '鸟-1', 5, stubRng)).not.toThrow();
  expect(() => drawRoundQuestions(questions, [1, 2, {}], 5, stubRng)).not.toThrow();
  expect(drawRoundQuestions(questions, [1, 2, {}], 5, stubRng)).toHaveLength(5);
});

it('stub rng 下结果确定，且不改写传入数组', () => {
  const questions = pool(10);
  const snapshot = JSON.stringify(questions);
  const a = drawRoundQuestions(questions, [], 5, stubRng);
  const b = drawRoundQuestions(questions, [], 5, stubRng);
  expect(a).toEqual(b);
  expect(JSON.stringify(questions)).toBe(snapshot);
  // 浅拷贝：改返回数组元素属性不触及源对象
  a[0].question = '改写';
  expect(questions[0].question).not.toBe('改写');
});

it('返回数量 = min(count, 池大小)', () => {
  expect(drawRoundQuestions(pool(3), [], 5, stubRng)).toHaveLength(3);
  expect(drawRoundQuestions(pool(3), [], 2, stubRng)).toHaveLength(2);
  expect(drawRoundQuestions(pool(3), [], 5)).toHaveLength(3); // rng 默认参数
});
