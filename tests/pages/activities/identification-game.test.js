const ORIGINAL_TZ = process.env.TZ; process.env.TZ = 'Asia/Shanghai';
const fs = require('fs'), path = require('path');
const { installWxMock, capturePage, createPageInstance } = require('../../helpers/wx-mock');
const BEIJING_0030 = new Date('2026-12-08T16:30:00Z');
let wx, page;
const correctOpt = () => page.data.options.find(o => o.originalId === page.data.currentBird.id);
const wrongOpt = () => page.data.options.find(o => o.originalId !== page.data.currentBird.id);
const pick = (opt) => page.selectAnswer({ currentTarget: { dataset: { id: opt.optionId } } });
beforeEach(() => {
  jest.useFakeTimers(); jest.setSystemTime(BEIJING_0030);
  wx = installWxMock();
  global.getApp = () => ({ globalData: {} });
  page = createPageInstance(capturePage('miniprogram/pages/activities/identification-game'));
  page.onLoad({});
});
afterEach(() => { delete global.getApp; jest.useRealTimers(); });

it('每局抽 4 道不重复鸟种，每题 4 个不重复选项，均含唯一正确项且无 WebP', () => {
  expect(page.data.gameBirds.length).toBe(4);
  expect(new Set(page.data.gameBirds.map(b => b.species)).size).toBe(4);
  page.data.gameBirds.forEach(b => expect(b.imageUrl).not.toMatch(/webp/i));
  expect(page.data.options.length).toBe(4);
  expect(new Set(page.data.options.map(o => o.commonName)).size).toBe(4);
  expect(correctOpt()).toBeDefined();
});

it('1500ms 延迟内连点两次只记一题分数、只推进一题', () => {
  const c = correctOpt();
  pick(c); pick(c);
  expect(page.data.score).toBe(1);
  expect(page.data.questionResults.length).toBe(1);
  jest.advanceTimersByTime(1500);
  expect(page.data.currentQuestion).toBe(1);
});

it('答完 4 题结算，完赛积分 key 使用本地日期', () => {
  for (let i = 0; i < 4; i++) { pick(correctOpt()); jest.advanceTimersByTime(1500); }
  expect(page.data.gameCompleted).toBe(true);
  expect(page.data.score).toBe(4);
  expect(wx.__storage.get('points-system').earnedKeys).toHaveProperty('game-finish:identification:2026-12-09');
});

it('restartGame 清掉未触发的定时器，并重新随机抽题', () => {
  pick(wrongOpt());   // 挂起 1500ms 定时器
  page.restartGame();
  jest.advanceTimersByTime(2000);
  expect(page.data.currentQuestion).toBe(0);
  const firstRun = page.data.gameBirds.map(b => b.id).join(',');
  let changed = false;
  for (let i = 0; i < 20 && !changed; i++) { page.restartGame(); changed = page.data.gameBirds.map(b => b.id).join(',') !== firstRun; }
  expect(changed).toBe(true);   // 8 选 4 共 70 种组合，20 次全相同的概率可忽略
});

it('onUnload 清理未触发的定时器，离开后不再改页面状态', () => {
  pick(correctOpt());
  page.onUnload();
  jest.advanceTimersByTime(2000);
  expect(page.data.currentQuestion).toBe(0);
});

it('图片加载失败时回退默认图，已是默认图时不再重复 setData', () => {
  page.setData.mockClear();
  page.onImageError();
  expect(page.data.currentBird.imageUrl).toBe('/images/default-bird.jpg');
  page.setData.mockClear();
  page.onImageError();
  expect(page.setData).not.toHaveBeenCalled();
});

it('completeBirdData.js 已删除且源码无残留引用', () => {
  const root = path.resolve(__dirname, '../../..');
  expect(fs.existsSync(path.join(root, 'miniprogram/utils/completeBirdData.js'))).toBe(false);
  expect(fs.readFileSync(path.join(root, 'miniprogram/pages/activities/identification-game.js'), 'utf8')).not.toContain('completeBirdData');
});

afterAll(() => { if (ORIGINAL_TZ === undefined) delete process.env.TZ; else process.env.TZ = ORIGINAL_TZ; });

it('完赛态分享战绩卡落到活动中心；未完赛分享游戏入口', () => {
  page.onShareAppMessage();
  const before = page.onShareAppMessage();
  expect(before.path).toBe('/pages/activities/identification-game');
  for (let i = 0; i < 4; i++) { pick(correctOpt()); jest.advanceTimersByTime(1500); }
  const share = page.onShareAppMessage();
  expect(share.title).toContain('答对 4/4');
  expect(share.title).toContain('全对');
  expect(share.path).toBe('/pages/activities/activity-center');
});
