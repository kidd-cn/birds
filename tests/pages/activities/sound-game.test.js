const ORIGINAL_TZ = process.env.TZ; process.env.TZ = 'Asia/Shanghai';
const { installWxMock, capturePage, createPageInstance } = require('../../helpers/wx-mock');
let wx, page, audio;
const BEIJING_0015 = new Date('2026-12-15T16:15:00Z'); // 北京时间 2026-12-16 00:15
const currentQuestion = () => page.data.gameBirds[page.data.currentQuestion];
const correctOpt = () => page.data.options.find(o => o.species === currentQuestion().species);
const wrongOpt = () => page.data.options.find(o => o.species !== currentQuestion().species);
const pick = (opt) => page.selectAnswer({ currentTarget: { dataset: { id: opt.optionId } } });
const freshAudio = () => wx.createInnerAudioContext.mock.results[0].value;

beforeEach(() => {
  jest.useFakeTimers(); jest.setSystemTime(BEIJING_0015);
  wx = installWxMock();
  require('../../../miniprogram/utils/birdAudio')._reset();
  global.getApp = () => ({ globalData: {} });
  page = createPageInstance(capturePage('miniprogram/pages/activities/sound-game'));
  page.onLoad({});
  audio = freshAudio();
});
afterEach(() => { delete global.getApp; jest.useRealTimers(); });

it('开局抽 4 题并自动播放第一题叫声', () => {
  expect(page.data.gameBirds.length).toBe(4);
  expect(new Set(page.data.gameBirds.map(b => b.id)).size).toBe(4);
  expect(audio.src).toBe(currentQuestion().sound.url);
  expect(audio.startTime).toBe(currentQuestion().sound.startTime || 0);
  expect(audio.play).toHaveBeenCalled();
  expect(page.data.isSoundPlaying).toBe(true);
});

it('重播按钮：toggle 一次停止、再 toggle 重播', () => {
  page.toggleSound();
  expect(audio.stop).toHaveBeenCalled();
  expect(page.data.isSoundPlaying).toBe(false);
  page.toggleSound();
  expect(audio.play.mock.calls.length).toBeGreaterThanOrEqual(2);
  expect(audio.src).toBe(currentQuestion().sound.url);
  expect(page.data.isSoundPlaying).toBe(true);
});

it('作答即停声；答对加分并揭示正确鸟照片', () => {
  const opt = correctOpt();
  pick(opt);
  expect(audio.stop).toHaveBeenCalled();
  expect(page.data.questionResults[0].isCorrect).toBe(true);
  expect(page.data.score).toBe(1);
  expect(page.data.showResult).toBe(true);
  expect(page.data.currentBird.imageUrl).not.toMatch(/webp/i);
  // 无实拍图为空串（占位块）；有则必须是该鸟自己的照片，绝不冒用别种
  expect(page.data.currentBird.imageUrl === '' || page.data.currentBird.imageUrl !== '/images/default-bird.jpg').toBe(true);
  expect(wx.__storage.get('points-system').earnedKeys).toHaveProperty(`game-q:sound:${currentQuestion().id}`);
  jest.advanceTimersByTime(20000);
  expect(page.data.currentQuestion).toBe(1);
});

it('1500ms 推进窗口内连点只记一题', () => {
  pick(correctOpt()); pick(correctOpt());
  expect(page.data.score).toBe(1);
  expect(page.data.questionResults.length).toBe(1);
});

it('答完 4 题结算，完赛积分 key 使用本地日期', () => {
  for (let i = 0; i < 4; i++) { pick(correctOpt()); jest.advanceTimersByTime(20000); }
  expect(page.data.gameCompleted).toBe(true);
  expect(page.data.score).toBe(4);
  expect(wx.__storage.get('points-system').earnedKeys).toHaveProperty('game-finish:sound:2026-12-16');
});

it('onHide 停声并挂起推进，onShow 回来立即续上不卡死', () => {
  pick(correctOpt());
  page.onHide();
  expect(audio.stop).toHaveBeenCalled();
  jest.advanceTimersByTime(21000);
  expect(page.data.currentQuestion).toBe(0);   // 藏匿期间定时器不跑
  page.onShow();
  expect(page.data.currentQuestion).toBe(1);   // 回来立即推进，不丢题
});

it('onUnload 停声且清理定时器', () => {
  pick(correctOpt());
  page.onUnload();
  expect(audio.stop).toHaveBeenCalled();
  jest.advanceTimersByTime(21000);
  expect(page.data.currentQuestion).toBe(0);
});

it('restartGame 重开并重新自动播放', () => {
  pick(wrongOpt());
  page.restartGame();
  jest.advanceTimersByTime(21000);
  expect(page.data.currentQuestion).toBe(0);
  expect(page.data.score).toBe(0);
  expect(freshAudio().play).toHaveBeenCalled();
});

it('完赛分享 payload：全对 4/4 带「全对」且落到活动中心', () => {
  for (let i = 0; i < 4; i++) { pick(correctOpt()); jest.advanceTimersByTime(20000); }
  const share = page.onShareAppMessage();
  expect(share.title).toContain('4/4');
  expect(share.title).toContain('全对');
  expect(share.path).toBe('/pages/activities/activity-center');
});

it('未完赛分享不带「全对」', () => {
  const share = page.onShareAppMessage();
  expect(share.title).not.toContain('全对');
});

it('播放失败时 toast 提示重播且状态复位', () => {
  expect(page.data.isSoundPlaying).toBe(true);
  audio._fireError();
  expect(wx.showToast).toHaveBeenCalledWith(expect.objectContaining({ icon: 'none' }));
  expect(page.data.isSoundPlaying).toBe(false);
});

it('揭示期点按可立即推进，未揭示时点按无效', () => {
  page.onRevealTap();
  expect(page.data.currentQuestion).toBe(0);   // 未作答时点按无效
  pick(correctOpt());
  expect(page.data.showResult).toBe(true);
  page.onRevealTap();
  expect(page.data.currentQuestion).toBe(1);   // 揭示期点按立即推进
  jest.advanceTimersByTime(21000);
  expect(page.data.currentQuestion).toBe(1);   // 原定时器已清，不双跳
});

it('onUnload 清掉 error 监听：离开后播放失败不再弹本页 toast', () => {
  wx.showToast.mockClear();
  page.onUnload();
  freshAudio()._fireError();
  expect(wx.showToast).not.toHaveBeenCalled();
});

it('页面栈只有本页时（分享卡冷启动）「返回」reLaunch 到活动中心', () => {
  global.wx.getCurrentPages = jest.fn(() => [{}]);
  page.exitGame();
  expect(wx.reLaunch).toHaveBeenCalledWith({ url: '/pages/activities/activity-center' });
  global.wx.getCurrentPages = jest.fn(() => [{}, {}]);
  page.exitGame();
  expect(wx.navigateBack).toHaveBeenCalled();
});

// ---- 揭示图百度百科补图（与地图页/大全页同一链路，2026-12-16 真机反馈）----

/** 固定当前题为无实拍图鸟种并作答 */
const answerNoPhotoQuestion = () => {
  const noPhoto = page._pool.find(q => !q.imageUrl);
  const others = page._pool.filter(q => q !== noPhoto);
  page.setData({ gameBirds: [noPhoto, ...others] });
  page.data.currentQuestion = 0;
  page.nextQuestion();
  const opt = page.data.options.find(o => o.species === noPhoto.species);
  page.selectAnswer({ currentTarget: { dataset: { id: opt.optionId } } });
  return noPhoto;
};

it('无实拍图鸟种作答：云开时走 getBirdEncyclopedia 百科补图并标注来源', () => {
  const config = require('../../../miniprogram/utils/config');
  config.CONFIG.cloudEnabled = true; config.CONFIG.cloudEnvId = 'env-1';
  wx.cloud.callFunction.mockImplementation((opts) => {
    if (opts && opts.name === 'getBirdEncyclopedia' && opts.success) {
      opts.success({ result: { found: true, imageUrl: 'https://example.com/baike.jpg', title: '普通鸬鹚' } });
    }
  });
  const noPhoto = answerNoPhotoQuestion();
  expect(wx.cloud.callFunction).toHaveBeenCalledWith(expect.objectContaining({
    name: 'getBirdEncyclopedia', data: { name: noPhoto.species }
  }));
  expect(page.data.currentBird.imageUrl).toBe('https://example.com/baike.jpg');
  expect(page.data.currentBird.imageFromBaike).toBe(true);
});

it('云关闭时无实拍图作答不调云（占位块兜底）', () => {
  const config = require('../../../miniprogram/utils/config');
  config.CONFIG.cloudEnabled = false; config.CONFIG.cloudEnvId = '';
  wx.cloud.callFunction.mockClear();
  answerNoPhotoQuestion();
  expect(wx.cloud.callFunction).not.toHaveBeenCalled();
});

it('揭示已推进后百科结果才返回：不回填旧题（防串图）', () => {
  const config = require('../../../miniprogram/utils/config');
  config.CONFIG.cloudEnabled = true; config.CONFIG.cloudEnvId = 'env-1';
  let pending = null;
  wx.cloud.callFunction.mockImplementation((opts) => { pending = opts; });
  answerNoPhotoQuestion();
  page.onRevealTap();   // 立即推进到下一题
  pending.success({ result: { found: true, imageUrl: 'https://example.com/late.jpg' } });
  expect(page.data.currentBird.imageUrl).not.toBe('https://example.com/late.jpg');
});

it('揭示区渲染「图片来自百度百科」来源标注（wxml 门控）', () => {
  const fs = require('fs'), path = require('path');
  const wxml = fs.readFileSync(path.join(__dirname, '../../../miniprogram/pages/activities/sound-game.wxml'), 'utf8');
  expect(wxml).toContain('photo-source-hint');
  expect(wxml).toContain('imageFromBaike');
});

it('揭示期为 20 秒：3 秒不推进、20 秒到点推进；点按仍可提前', () => {
  pick(correctOpt());
  jest.advanceTimersByTime(3000);
  expect(page.data.currentQuestion).toBe(0);        // 3 秒（旧时长）不再推进
  jest.advanceTimersByTime(17000);
  expect(page.data.currentQuestion).toBe(1);        // 20 秒到点
  pick(correctOpt());
  page.onRevealTap();
  expect(page.data.currentQuestion).toBe(2);        // 点按提前仍可用
});
