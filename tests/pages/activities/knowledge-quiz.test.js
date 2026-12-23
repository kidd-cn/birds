const ORIGINAL_TZ = process.env.TZ; process.env.TZ = 'Asia/Shanghai';
const fs = require('fs'), path = require('path');
const { installWxMock, capturePage, createPageInstance } = require('../../helpers/wx-mock');
const BEIJING_0030 = new Date('2026-12-08T16:30:00Z');
const REVEAL_MS = 12000;
let wx, page;
const answerRight = () => page.selectAnswer({ currentTarget: { dataset: { answer: page.data.currentQuestionData.correctAnswer } } });
beforeEach(() => {
  jest.useFakeTimers(); jest.setSystemTime(BEIJING_0030);
  wx = installWxMock(); page = createPageInstance(capturePage('miniprogram/pages/activities/knowledge-quiz'));
  page.onLoad({});
});
afterEach(() => jest.useRealTimers());

it('揭示期 12000ms：2000ms 不推进、12000ms 自动推进、期内连点只计一次', () => {
  answerRight(); answerRight();
  expect(page.data.score).toBe(1);
  jest.advanceTimersByTime(2000);
  expect(page.data.currentQuestion).toBe(0);
  jest.advanceTimersByTime(10000);
  expect(page.data.currentQuestion).toBe(1);
});

it('答对积分键为 game-q:quiz:<id>:<本地日期>，同题同日只发一次', () => {
  const id = page.data.currentQuestionData.id;
  answerRight();
  const keys = Object.keys(wx.__storage.get('points-system').earnedKeys);
  expect(keys).toContain('game-q:quiz:' + id + ':2026-12-09');
  answerRight();
  const correctKeys = keys.filter((k) => k.startsWith('game-q:quiz:')).length;
  expect(correctKeys).toBe(1);
});

it('skipReveal 点按立即进入下一题（不等到揭示期结束）', () => {
  answerRight();
  page.skipReveal();
  expect(page.data.currentQuestion).toBe(1);
  jest.advanceTimersByTime(REVEAL_MS);
  expect(page.data.currentQuestion).toBe(1);
});

it('出题后写入 quiz-recent-question-ids（≤20），每轮 5 题', () => {
  expect(page.data.questions).toHaveLength(5);
  const recent = wx.__storage.get('quiz-recent-question-ids');
  expect(Array.isArray(recent)).toBe(true);
  expect(recent).toHaveLength(5);
  recent.forEach((id) => expect(typeof id).toBe('string'));
});

it('连续多轮不重题（近期 20 题去重），超长截断至 20', () => {
  const seen = [];
  for (let round = 0; round < 5; round += 1) {
    const ids = page.data.questions.map((q) => q.id);
    ids.forEach((id) => expect(seen).not.toContain(id));
    seen.push(...ids);
    for (let i = 0; i < 5; i += 1) {
      answerRight(); jest.advanceTimersByTime(REVEAL_MS);
    }
    expect(wx.__storage.get('quiz-recent-question-ids').length).toBeLessThanOrEqual(20);
    if (round < 4) page.restartQuiz();
  }
});

it('答完所有题后完赛积分使用本地日期', () => {
  const total = page.data.questions.length;
  for (let i = 0; i < total; i += 1) { answerRight(); jest.advanceTimersByTime(REVEAL_MS); }
  expect(page.data.quizCompleted).toBe(true);
  expect(page.data.score).toBe(total);
  expect(wx.__storage.get('points-system').earnedKeys).toHaveProperty('game-finish:quiz:2026-12-09');
});

it('restartQuiz 与 onUnload 清理挂起的定时器', () => {
  answerRight(); page.restartQuiz(); jest.advanceTimersByTime(REVEAL_MS);
  expect(page.data.currentQuestion).toBe(0);
  answerRight(); page.onUnload(); jest.advanceTimersByTime(REVEAL_MS);
  expect(page.data.currentQuestion).toBe(0);
});

it('解析区展示 explanation、出处复制行与下一题按钮', () => {
  answerRight();
  const wxml = fs.readFileSync(path.resolve(__dirname, '../../../miniprogram/pages/activities/knowledge-quiz.wxml'), 'utf8');
  expect(wxml).toContain('currentQuestionData.explanation');
  expect(wxml).toContain('bindtap="copySource"');
  expect(wxml).toContain('bindtap="skipReveal"');
  expect(wxml).toContain('wx:if="{{showResult && !quizCompleted}}"');
});

it('图片加载失败置 birdImageFailed，换题后重置（Review Focus 4）', () => {
  expect(page.data.currentQuestionData.imageUrl.startsWith('https://')).toBe(true);
  answerRight();
  page.onBirdImageError();
  expect(page.data.birdImageFailed).toBe(true);
  page.skipReveal(); // 进入下一题，loadQuestion 重置
  expect(page.data.birdImageFailed).toBe(false);
});

it('wxml 图片区：有图且未失败才渲染，binderror 接 onBirdImageError', () => {
  const wxml = fs.readFileSync(path.resolve(__dirname, '../../../miniprogram/pages/activities/knowledge-quiz.wxml'), 'utf8');
  expect(wxml).toContain('currentQuestionData.imageUrl && !birdImageFailed');
  expect(wxml).toContain('binderror="onBirdImageError"');
  expect(wxml).toContain('class="bird-image"');
});

it('进度文案在第 1 题显示 1/N，完成态显示 N/N', () => {
  const wxml = fs.readFileSync(path.resolve(__dirname, '../../../miniprogram/pages/activities/knowledge-quiz.wxml'), 'utf8');
  expect(wxml).toContain('{{quizCompleted ? questions.length : currentQuestion + 1}} / {{questions.length}}');
  expect(wxml).toContain('percent="{{quizCompleted ? 100 : (currentQuestion / questions.length) * 100}}"');
  expect(wxml).not.toContain('>{{currentQuestion}} / {{questions.length}}<');
});

afterAll(() => { if (ORIGINAL_TZ === undefined) delete process.env.TZ; else process.env.TZ = ORIGINAL_TZ; });
