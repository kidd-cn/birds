const fs = require('fs'), path = require('path');
const { installWxMock, capturePage, createPageInstance } = require('../../helpers/wx-mock');
let wx, levelPage, homePage;
beforeEach(() => {
  jest.useFakeTimers(); wx = installWxMock();
  levelPage = createPageInstance(capturePage('miniprogram/pages/birding-school/level-detail/level-detail'));
  homePage = createPageInstance(capturePage('miniprogram/pages/birding-school/school-home/school-home'));
});
afterEach(() => jest.useRealTimers());

it('无效 levelId 时提示并返回，不抛错', () => {
  expect(() => levelPage.onLoad({ levelId: 'no-such-level' })).not.toThrow();
  expect(wx.showToast).toHaveBeenCalledWith(expect.objectContaining({ icon: 'none' }));
  expect(wx.navigateBack).toHaveBeenCalled();
});

it('800ms 切题延迟内重复收到 answer 事件只推进一题；onUnload 清理定时器', () => {
  levelPage.onLoad({ levelId: 'eq-1' });
  levelPage.onQuestionAnswer({ detail: { answer: 'A' } });
  levelPage.onQuestionAnswer({ detail: { answer: 'B' } });
  jest.advanceTimersByTime(800);
  expect(levelPage.data.currentQuestionIndex).toBe(1);
  expect(levelPage.data.answers[0]).toBe('A');
  levelPage.onQuestionAnswer({ detail: { answer: ['a'] } });
  levelPage.onUnload();
  jest.advanceTimersByTime(1000);
  expect(levelPage.data.currentQuestionIndex).toBe(1);
});

it('level-detail 定义 onImageError，题图加载失败时隐藏该图而不是换成鸟类照片', () => {
  levelPage.onLoad({ levelId: 'eq-1' });
  levelPage.setData({ 'questions[0].image': '/images/broken.jpg' });
  expect(typeof levelPage.onImageError).toBe('function');
  levelPage.onImageError();
  expect(levelPage.data.questions[0].image).toBeNull();
});

it('school-home：只在 onShow 加载，不与 onLoad 重复；提示文案为「观鸟大师」', () => {
  const spy = jest.spyOn(homePage, 'loadTopics');
  homePage.onLoad(); homePage.onShow();
  expect(spy).toHaveBeenCalledTimes(1);
  const wxml = fs.readFileSync(path.resolve(__dirname, '../../../miniprogram/pages/birding-school/school-home/school-home.wxml'), 'utf8');
  expect(wxml).toContain('完成全部 12 关可解锁「观鸟大师」称号');
  expect(wxml).not.toContain('观鸟学者');
});
