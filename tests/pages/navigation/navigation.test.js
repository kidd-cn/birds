const fs = require('fs'), path = require('path');
const { installWxMock, capturePage, createPageInstance, loadModule } = require('../../helpers/wx-mock');
let wx, page, ps;
const REPO = path.resolve(__dirname, '../../..');
beforeEach(() => {
  wx = installWxMock();
  page = createPageInstance(capturePage('miniprogram/pages/navigation/navigation'));
  // 先 capturePage 再 loadModule：页面 require 的 points-system 已进缓存，
  // loadModule 拿到同一实例，addPoints 的 notify 才能被页面侧感知
  ps = loadModule('miniprogram/utils/points-system');
  ps.reset();
});

it('状态条显示当前积分与称号，onShow 刷新，onUnload 退订', () => {
  ps.addPoints('seed', 30);
  page.onShow();
  expect(page.data.currentPoints).toBe(30);
  expect(page.data.rankTitle).toBe('观鸟学徒');
  ps.addPoints('seed2', 10);
  page.onShow();
  expect(page.data.currentPoints).toBe(40);
  page.onUnload();
});

it('json 注册 avatar-display，文案为 6 大观鸟点且积分入口指向成就页', () => {
  const json = JSON.parse(fs.readFileSync(path.join(REPO, 'miniprogram/pages/navigation/navigation.json'), 'utf8'));
  expect(json.usingComponents['avatar-display']).toBe('/components/avatar-display/avatar-display');
  const wxml = fs.readFileSync(path.join(REPO, 'miniprogram/pages/navigation/navigation.wxml'), 'utf8');
  expect(wxml).toContain('6大代表性观鸟地点');
  expect(wxml).not.toContain('5大代表性观鸟地点');
  expect(wxml).toContain('goToAchievements');
  expect(wxml).toContain('goToAvatarShop');
  expect(wxml).toContain('user-status-bar');
});

it('onLoad 订阅 onChange 实时刷新积分，onUnload 退订后不再刷新', () => {
  page.onLoad();
  ps.addPoints('live', 5);
  expect(page.data.currentPoints).toBe(5);      // onChange → refreshStatusBar，无需 onShow
  page.onUnload();
  ps.addPoints('live2', 5);
  expect(page.data.currentPoints).toBe(5);      // 退订后不再刷新
});

it('鸟类大全入口跳转', () => {
  page.goToBirdEncyclopedia();
  expect(wx.navigateTo).toHaveBeenCalledWith({ url: '../bird-encyclopedia/bird-encyclopedia' });
});
