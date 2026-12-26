const { installWxMock, captureComponent, createComponentInstance, loadModule } = require('../../helpers/wx-mock');
let wx, comp, schoolData;
beforeEach(() => {
  wx = installWxMock();
  comp = createComponentInstance(captureComponent('miniprogram/components/quiz-fill/quiz-fill'));
  schoolData = loadModule('miniprogram/utils/school-data');
});
const check = (q, input) => {
  comp.setData({ question: q, inputValue: input, answered: false, isCorrect: false });
  comp.onConfirm();
  return comp.data.isCorrect;
};

it('alternatives 为空数组时仍接受 correctAnswer（终审 Important 4）', () => {
  expect(check({ correctAnswer: '11', alternatives: [] }, '11')).toBe(true);
});

it('correctAnswer 不在 alternatives 内也计对', () => {
  expect(check({ correctAnswer: '翠鸟', alternatives: ['翠鸟2'] }, '翠鸟')).toBe(true);
});

it('alternatives 含空白也能匹配（trim 口径）', () => {
  expect(check({ correctAnswer: 'X', alternatives: [' 12 '] }, '12')).toBe(true);
});

it('与 calculateScore 口径一致（遍历全部填空题：正确答案/各 alternative/错答）', () => {
  const fillQs = schoolData.LEVELS.flatMap(l => schoolData.getQuestionsByLevelId(l.id).filter(q => q.type === 'fill'));
  expect(fillQs.length).toBeGreaterThan(0);
  fillQs.forEach(q => {
    const inputs = [...new Set([q.correctAnswer, ...(q.alternatives || []), '错误答案ZZZ'].map(s => String(s)))];
    inputs.forEach(input => {
      const compResult = check(q, input);
      const calcResult = schoolData.calculateScore([q], [input]) === 1;
      expect(compResult).toBe(calcResult);
    });
  });
});
