const ORIGINAL_TZ = process.env.TZ; process.env.TZ = 'Asia/Shanghai';
const fs = require('fs'), path = require('path');
const { installWxMock, capturePage, createPageInstance } = require('../../helpers/wx-mock');
const BEIJING_0030 = new Date('2026-12-08T16:30:00Z');
let wx, page;
const answerRight = () => page.selectAnswer({ currentTarget: { dataset: { answer: page.data.currentQuestionData.correctAnswer } } });
beforeEach(() => {
  jest.useFakeTimers(); jest.setSystemTime(BEIJING_0030);
  wx = installWxMock(); page = createPageInstance(capturePage('miniprogram/pages/activities/knowledge-quiz'));
  page.onLoad({});
});
afterEach(() => jest.useRealTimers());

it('2000ms 延迟内连点只计一次分、只推进一题', () => {
  answerRight(); answerRight();
  expect(page.data.score).toBe(1);
  jest.advanceTimersByTime(2000);
  expect(page.data.currentQuestion).toBe(1);
});

it('答完所有题后完赛积分使用本地日期', () => {
  const total = page.data.questions.length;
  for (let i = 0; i < total; i++) { answerRight(); jest.advanceTimersByTime(2000); }
  expect(page.data.quizCompleted).toBe(true);
  expect(page.data.score).toBe(total);
  expect(wx.__storage.get('points-system').earnedKeys).toHaveProperty('game-finish:quiz:2026-12-09');
});

it('restartQuiz 与 onUnload 清理挂起的定时器', () => {
  answerRight(); page.restartQuiz(); jest.advanceTimersByTime(2500);
  expect(page.data.currentQuestion).toBe(0);
  answerRight(); page.onUnload(); jest.advanceTimersByTime(2500);
  expect(page.data.currentQuestion).toBe(0);
});

it('进度文案在第 1 题显示 1/N，完成态显示 N/N', () => {
  const wxml = fs.readFileSync(path.resolve(__dirname, '../../../miniprogram/pages/activities/knowledge-quiz.wxml'), 'utf8');
  expect(wxml).toContain('{{quizCompleted ? questions.length : currentQuestion + 1}} / {{questions.length}}');
  expect(wxml).toContain('percent="{{quizCompleted ? 100 : (currentQuestion / questions.length) * 100}}"');
  expect(wxml).not.toContain('>{{currentQuestion}} / {{questions.length}}<');
});

afterAll(() => { if (ORIGINAL_TZ === undefined) delete process.env.TZ; else process.env.TZ = ORIGINAL_TZ; });
