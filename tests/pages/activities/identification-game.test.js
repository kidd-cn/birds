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

it('题库扩展为 116 种全集：不限本地实拍记录，无实拍图为空串（不冒用别种照片）', () => {
  expect(page.data.fullBirds.length).toBe(116);
  const draws = new Set();
  for (let i = 0; i < 40; i++) { page.restartGame(); page.data.gameBirds.forEach(b => draws.add(b.species)); }
  expect(draws.size).toBeGreaterThan(10);   // 远超旧本地实拍记录数（~10），抽到过无实拍图鸟种
  page.data.fullBirds.forEach(b => {
    expect(b.imageUrl !== '/images/default-bird.jpg').toBe(true);
  });
});

it('揭示期窗口内连点两次只记一题分数、只推进一题', () => {
  const c = correctOpt();
  pick(c); pick(c);
  expect(page.data.score).toBe(1);
  expect(page.data.questionResults.length).toBe(1);
  jest.advanceTimersByTime(20000);
  expect(page.data.currentQuestion).toBe(1);
});

it('答完 4 题结算，完赛积分 key 使用本地日期', () => {
  for (let i = 0; i < 4; i++) { pick(correctOpt()); jest.advanceTimersByTime(20000); }
  expect(page.data.gameCompleted).toBe(true);
  expect(page.data.score).toBe(4);
  expect(wx.__storage.get('points-system').earnedKeys).toHaveProperty('game-finish:identification:2026-12-09');
});

it('restartGame 清掉未触发的定时器，并重新随机抽题', () => {
  pick(wrongOpt());   // 挂起 1500ms 定时器
  page.restartGame();
  jest.advanceTimersByTime(21000);
  expect(page.data.currentQuestion).toBe(0);
  const firstRun = page.data.gameBirds.map(b => b.id).join(',');
  let changed = false;
  for (let i = 0; i < 20 && !changed; i++) { page.restartGame(); changed = page.data.gameBirds.map(b => b.id).join(',') !== firstRun; }
  expect(changed).toBe(true);   // 8 选 4 共 70 种组合，20 次全相同的概率可忽略
});

it('onUnload 清理未触发的定时器，离开后不再改页面状态', () => {
  pick(correctOpt());
  page.onUnload();
  jest.advanceTimersByTime(21000);
  expect(page.data.currentQuestion).toBe(0);
});

it('图片加载失败时清空走占位块（不冒用别种照片），已为空串时不再重复 setData', () => {
  page.setData.mockClear();
  page.onImageError();
  expect(page.data.currentBird.imageUrl).toBe('');
  page.setData.mockClear();
  page.onImageError();
  expect(page.setData).not.toHaveBeenCalled();
});

// ---- 题库 116 种 + 百度百科补图（2026-12-16）----

/** 固定当前题为无实拍图鸟种 */
const gotoNoPhotoQuestion = () => {
  const noPhoto = page.data.fullBirds.find(b => !b.imageUrl);
  // 后续题固定为有图种：确保只有一次补图调用，串图守卫断言不被二次调用污染
  const others = page.data.fullBirds.filter(b => b !== noPhoto && b.imageUrl);
  page.setData({ gameBirds: [noPhoto, ...others] });
  page.data.currentQuestion = 0;
  page.nextQuestion();
  return noPhoto;
};

it('无实拍图鸟种出题：云开时走 getBirdEncyclopedia 百科补图并标注来源', () => {
  const config = require('../../../miniprogram/utils/config');
  config.CONFIG.cloudEnabled = true; config.CONFIG.cloudEnvId = 'env-1';
  wx.cloud.callFunction.mockImplementation((opts) => {
    if (opts && opts.name === 'getBirdEncyclopedia' && opts.success) {
      opts.success({ result: { found: true, imageUrl: 'https://example.com/baike.jpg', title: '普通鸬鹚' } });
    }
  });
  const noPhoto = gotoNoPhotoQuestion();
  expect(wx.cloud.callFunction).toHaveBeenCalledWith(expect.objectContaining({
    name: 'getBirdEncyclopedia', data: { name: noPhoto.species }
  }));
  expect(page.data.currentBird.imageUrl).toBe('https://example.com/baike.jpg');
  expect(page.data.currentBird.imageFromBaike).toBe(true);
});

it('云关闭时无实拍图出题不调云（占位块兜底）', () => {
  const config = require('../../../miniprogram/utils/config');
  config.CONFIG.cloudEnabled = false; config.CONFIG.cloudEnvId = '';
  wx.cloud.callFunction.mockClear();
  gotoNoPhotoQuestion();
  expect(wx.cloud.callFunction).not.toHaveBeenCalled();
});

it('推进到下一题后百科结果才返回：不回填旧题（防串图）', () => {
  const config = require('../../../miniprogram/utils/config');
  config.CONFIG.cloudEnabled = true; config.CONFIG.cloudEnvId = 'env-1';
  let pending = null;
  wx.cloud.callFunction.mockImplementation((opts) => { pending = opts; });
  gotoNoPhotoQuestion();
  pick(correctOpt());                      // 作答后才有 1500ms 推进定时器
  jest.advanceTimersByTime(20000);          // 推进到下一题（有图种，不触发二次补图）
  pending.success({ result: { found: true, imageUrl: 'https://example.com/late.jpg' } });
  expect(page.data.currentBird.imageUrl).not.toBe('https://example.com/late.jpg');
});

it('wxml 无 default-bird.jpg 兜底，占位块与百科来源标注就位', () => {
  const wxml = fs.readFileSync(path.join(__dirname, '../../../miniprogram/pages/activities/identification-game.wxml'), 'utf8');
  expect(wxml).not.toContain('default-bird');
  expect(wxml).toContain('image-placeholder');
  expect(wxml).toContain('imageFromBaike');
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
  for (let i = 0; i < 4; i++) { pick(correctOpt()); jest.advanceTimersByTime(20000); }
  const share = page.onShareAppMessage();
  expect(share.title).toContain('答对 4/4');
  expect(share.title).toContain('全对');
  expect(share.path).toBe('/pages/activities/activity-center');
});

it('揭示期为 20 秒：3 秒不推进、20 秒到点推进；点按可提前', () => {
  pick(correctOpt());
  jest.advanceTimersByTime(3000);
  expect(page.data.currentQuestion).toBe(0);        // 旧时长 1500ms 已不再适用
  jest.advanceTimersByTime(17000);
  expect(page.data.currentQuestion).toBe(1);        // 20 秒到点
  pick(correctOpt());
  page.onRevealTap();
  expect(page.data.currentQuestion).toBe(2);        // 点按提前仍可用
});
