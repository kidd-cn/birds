const fs = require('fs'), path = require('path');
const { installWxMock, capturePage, createPageInstance, loadModule } = require('../../helpers/wx-mock');
let wx, page;
const REPO = path.resolve(__dirname, '../../..');
beforeEach(() => {
  wx = installWxMock();
  page = createPageInstance(capturePage('miniprogram/pages/navigation/navigation'));
});
const spots = loadModule('miniprogram/utils/birdingSpots');
const BIRDING_SPOTS = spots.SHENZHEN_BIRDING_SPOTS;

it('时令问候:1-12 月全覆盖非空,12 月含「冬候鸟」', () => {
  for (let m = 1; m <= 12; m++) {
    expect(page.greetingFor(m)).toBeTruthy();
  }
  expect(page.greetingFor(12)).toContain('冬候鸟');
});

it('onLoad 装配头部:statusBarHeight 缺失兜底 44,有值则用真值(px)', () => {
  page.onLoad();
  expect(page.data.headerPadTop).toBe(44);   // wx-mock getWindowInfo 无 statusBarHeight → 兜底
  global.wx.getWindowInfo = () => ({ statusBarHeight: 47, windowWidth: 375, windowHeight: 667, pixelRatio: 2 });
  page.loadHeaderPad();
  expect(page.data.headerPadTop).toBe(47);
});

it('快速宫格四活动:navigateTo 直达且目标均非 tab 页', () => {
  page.goSoundGame();
  page.goIdentification();
  page.goCheckIn();
  page.goQuiz();
  expect(wx.navigateTo).toHaveBeenCalledWith({ url: '/pages/activities/sound-game' });
  expect(wx.navigateTo).toHaveBeenCalledWith({ url: '/pages/activities/identification-game' });
  expect(wx.navigateTo).toHaveBeenCalledWith({ url: '/pages/activities/check-in' });
  expect(wx.navigateTo).toHaveBeenCalledWith({ url: '/pages/activities/knowledge-quiz' });
});

it('观鸟点速览:取前 2 点装配名称,「全部 N 处」= 点位总数', () => {
  page.onLoad();
  expect(page.data.spotPreview.length).toBe(2);
  page.data.spotPreview.forEach((s, i) => expect(s.name).toBe(BIRDING_SPOTS[i].name));
  page.data.spotPreview.forEach((s) => {
    expect(s.specialCount).toBe(12);
    expect(s.specialName).toBeTruthy();
  });
  expect(page.data.spotTotal).toBe(BIRDING_SPOTS.length);
  page.goSpots();
  expect(wx.navigateTo).toHaveBeenCalledWith({ url: '/pages/birding-spots/birding-spots' });
});

it('入口清零:鸟类大全移交图鉴 tab,页面不再含 goToBirdEncyclopedia', () => {
  expect(page.goToBirdEncyclopedia).toBeUndefined();
  const wxml = fs.readFileSync(path.join(REPO, 'miniprogram/pages/navigation/navigation.wxml'), 'utf8');
  expect(wxml).not.toContain('goToBirdEncyclopedia');
});

it('结构守卫:瓷砖数据/宫格/速览/关于卡齐备,wxml 含「特色鸟种」尾标', () => {
  const wxml = fs.readFileSync(path.join(REPO, 'miniprogram/pages/navigation/navigation.wxml'), 'utf8');
  expect(wxml).toContain('spotPreview');
  expect(wxml).toContain('特色鸟种');
  expect(wxml).toContain('quick-grid');
  expect(wxml).toContain('stat-tiles');
  expect(wxml).toContain('关于深圳鸟类');
});

// ---- 终审修复(2026-12-17 审查)----

it('终审:首页保留 onShareAppMessage(无处理器则转发菜单消失)', () => {
  const share = page.onShareAppMessage();
  expect(share.path).toBe('/pages/navigation/navigation');
  expect(share.title).toBeTruthy();
});

it('终审:getWindowInfo 不可用时兜底 44 不抛错', () => {
  global.wx.getWindowInfo = undefined;
  expect(() => page.loadHeaderPad()).not.toThrow();
  expect(page.data.headerPadTop).toBe(44);
});

it('终审:首页不再保留死方法 goMap(地图入口已移交图鉴 tab)', () => {
  expect(page.goMap).toBeUndefined();
});

it('真机反馈:速览区用真地图缩略图(原生 map + 6 点标记),不再用 CSS 假图', () => {
  page.onLoad();
  expect(page.data.spotMarkers.length).toBe(BIRDING_SPOTS.length);
  page.data.spotMarkers.forEach((m, i) => {
    expect(m.latitude).toBe(BIRDING_SPOTS[i].coordinates.latitude);
    expect(m.longitude).toBe(BIRDING_SPOTS[i].coordinates.longitude);
    expect(m.label.content).toBe(BIRDING_SPOTS[i].name.charAt(0));
  });
  const wxml = fs.readFileSync(path.join(REPO, 'miniprogram/pages/navigation/navigation.wxml'), 'utf8');
  expect(wxml).toContain('<map');
  expect(wxml).toContain('markers="{{spotMarkers}}"');
  expect(wxml).not.toContain('map-pin');   // CSS 假针脚移除
});

it('真机反馈:地图缩略图撑满首页剩余高度,底部不留白(flex 填充)', () => {
  const wxss = fs.readFileSync(path.join(REPO, 'miniprogram/pages/navigation/navigation.wxss'), 'utf8');
  expect(wxss).toMatch(/\.container\s*\{[^}]*display:\s*flex[^}]*flex-direction:\s*column/);
  expect(wxss).toMatch(/\.spot-section\s*\{[^}]*flex:\s*1/);
  expect(wxss).toMatch(/\.mini-map\s*\{[^}]*flex:\s*1/);
});
