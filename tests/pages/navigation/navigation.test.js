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

it('json 注册 avatar-display，观鸟点文案数据驱动且积分入口指向成就页', () => {
  const json = JSON.parse(fs.readFileSync(path.join(REPO, 'miniprogram/pages/navigation/navigation.json'), 'utf8'));
  expect(json.usingComponents['avatar-display']).toBe('/components/avatar-display/avatar-display');
  const wxml = fs.readFileSync(path.join(REPO, 'miniprogram/pages/navigation/navigation.wxml'), 'utf8');
  expect(wxml).toContain('{{spotCount}}大代表性观鸟地点');
  expect(wxml).not.toContain('6大代表性观鸟地点');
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

it('鸟类大全入口跳转:tabBar 注册后为 tab 页,只能 switchTab 且不许 navigateTo', () => {
  page.goToBirdEncyclopedia();
  expect(wx.switchTab).toHaveBeenCalledWith({ url: '/pages/bird-encyclopedia/bird-encyclopedia' });
  expect(wx.navigateTo).not.toHaveBeenCalledWith(expect.objectContaining({ url: expect.stringContaining('bird-encyclopedia') }));
});

it('关于深圳鸟类卡可点,进深圳鸟类概览页(navigateTo 非 tab 页)', () => {
  page.goBirdIntro();
  expect(wx.navigateTo).toHaveBeenCalledWith({ url: '/pages/bird-intro/bird-intro' });
  const wxml = fs.readFileSync(path.join(REPO, 'miniprogram/pages/navigation/navigation.wxml'), 'utf8');
  expect(wxml).toMatch(/class="intro-card"[^>]*bindtap="goBirdIntro"/);
});

it('推荐观鸟点卡片描述用动态点位数,不再写死 6', () => {
  page.onLoad();
  const { SHENZHEN_BIRDING_SPOTS } = loadModule('miniprogram/utils/birdingSpots');
  expect(page.data.spotCount).toBe(SHENZHEN_BIRDING_SPOTS.length);
});

it('tab 页导航色与图鉴/我的一致(绿底白字),不再用沉浸式自定义头', () => {
  const json = JSON.parse(fs.readFileSync(path.join(REPO, 'miniprogram/pages/navigation/navigation.json'), 'utf8'));
  expect(json.navigationBarBackgroundColor).toBe('#1e6b45');
  expect(json.navigationBarTextStyle).toBe('white');
  expect(json.navigationStyle).toBeUndefined();   // 回滚后恢复原生导航条
});
