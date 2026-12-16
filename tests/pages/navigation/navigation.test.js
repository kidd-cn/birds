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

it('真机反馈:整页锁 100vh 无滚动,地图包在 flex 容器内以百分比撑满剩余空间', () => {
  const wxss = fs.readFileSync(path.join(REPO, 'miniprogram/pages/navigation/navigation.wxss'), 'utf8');
  expect(wxss).toMatch(/\.container\s*\{[^}]*height:\s*100vh[^}]*display:\s*flex[^}]*flex-direction:\s*column/);
  expect(wxss).toMatch(/\.spot-section\s*\{[^}]*flex:\s*1[^}]*min-height:\s*0/);
  expect(wxss).toMatch(/\.mini-map-wrap\s*\{[^}]*flex:\s*1/);
  expect(wxss).toMatch(/\.mini-map\s*\{[^}]*height:\s*100%/);
  expect(wxss).not.toMatch(/\.mini-map\s*\{[^}]*height:\s*\d+rpx/);
});

it('真机反馈:地图是活的——显式高度可见、可缩放平移、点标记跳对应观鸟点', () => {
  page.onLoad();
  const wxml = fs.readFileSync(path.join(REPO, 'miniprogram/pages/navigation/navigation.wxml'), 'utf8');
  expect(wxml).toContain('enable-zoom="{{true}}"');
  expect(wxml).toContain('enable-scroll="{{true}}"');
  expect(wxml).toContain('bindmarkertap="onMarkerTap"');
  const wxss = fs.readFileSync(path.join(REPO, 'miniprogram/pages/navigation/navigation.wxss'), 'utf8');
  // 地图高度由 .mini-map-wrap(flex:1)决定,自身 height:100%(见视口适配守卫)
  expect(wxss).toMatch(/\.mini-map-wrap\s*\{[^}]*flex:\s*1/);
  // 点标记 → 带 spot 参数直达该观鸟点详情
  page.onMarkerTap({ detail: { markerId: 2 } });
  expect(wx.navigateTo).toHaveBeenCalledWith({ url: `/pages/birding-spots/birding-spots?spot=${encodeURIComponent(BIRDING_SPOTS[1].name)}` });
});

it('真机反馈:默认视野显示全部观鸟点(中心=六点质心,scale 放宽)', () => {
  page.onLoad();
  const lat = BIRDING_SPOTS.reduce((a, s) => a + s.coordinates.latitude, 0) / BIRDING_SPOTS.length;
  const lng = BIRDING_SPOTS.reduce((a, s) => a + s.coordinates.longitude, 0) / BIRDING_SPOTS.length;
  expect(page.data.mapCenter.latitude).toBeCloseTo(lat, 5);
  expect(page.data.mapCenter.longitude).toBeCloseTo(lng, 5);
  const wxml = fs.readFileSync(path.join(REPO, 'miniprogram/pages/navigation/navigation.wxml'), 'utf8');
  expect(wxml).toContain('latitude="{{mapCenter.latitude}}"');
  expect(wxml).toContain('longitude="{{mapCenter.longitude}}"');
  expect(wxml).toMatch(/scale="1[01]"/);
});

it('真机反馈:速览区观鸟点行直达该点详情(与地图标记同一链路)', () => {
  page.onLoad();
  page.onSpotTap({ currentTarget: { dataset: { name: BIRDING_SPOTS[0].name } } });
  page.onSpotTap({ currentTarget: { dataset: { name: BIRDING_SPOTS[1].name } } });
  expect(wx.navigateTo).toHaveBeenCalledWith({ url: `/pages/birding-spots/birding-spots?spot=${encodeURIComponent(BIRDING_SPOTS[0].name)}` });
  expect(wx.navigateTo).toHaveBeenCalledWith({ url: `/pages/birding-spots/birding-spots?spot=${encodeURIComponent(BIRDING_SPOTS[1].name)}` });
});

it('真机反馈:统计瓷砖显示图鉴全量鸟种数(取数据源长度,名录变化自动跟随),点瓷砖 switchTab 进图鉴', () => {
  const { SIBIAO_BIRDS } = loadModule('miniprogram/utils/shenzhenBirds');
  page.onLoad();
  expect(page.data.totalSpeciesCount).toBe(SIBIAO_BIRDS.length);
  expect(SIBIAO_BIRDS.length).toBe(116);   // 现存全量;名录增减时瓷砖自动跟随,无需改码
  page.goGuide();
  expect(wx.switchTab).toHaveBeenCalledWith({ url: '/pages/bird-encyclopedia/bird-encyclopedia' });
  const wxml = fs.readFileSync(path.join(REPO, 'miniprogram/pages/navigation/navigation.wxml'), 'utf8');
  expect(wxml).toContain('bindtap="goGuide"');
  expect(wxml).toContain('{{totalSpeciesCount}}');
  expect(wxml).not.toContain('180+');
});

it('真机反馈:重点区域瓷砖同款改造——数据源长度动态取值,点按进观鸟点页', () => {
  page.onLoad();
  expect(page.data.totalSpotCount).toBe(BIRDING_SPOTS.length);
  expect(BIRDING_SPOTS.length).toBe(6);   // 现存 6 点;增减时瓷砖自动跟随
  page.goSpots();
  expect(wx.navigateTo).toHaveBeenCalledWith({ url: '/pages/birding-spots/birding-spots' });
  const wxml = fs.readFileSync(path.join(REPO, 'miniprogram/pages/navigation/navigation.wxml'), 'utf8');
  expect(wxml).toContain('bindtap="goSpots"');
  expect(wxml).toContain('{{totalSpotCount}}');
});

it('概览页入口:50万+ 瓷砖 navigateTo 进深圳鸟类概览(非 tab 页)', () => {
  page.goBirdIntro();
  expect(wx.navigateTo).toHaveBeenCalledWith({ url: '/pages/bird-intro/bird-intro' });
  const wxml = fs.readFileSync(path.join(REPO, 'miniprogram/pages/navigation/navigation.wxml'), 'utf8');
  expect(wxml).toContain('bindtap="goBirdIntro"');
});

it('关于深圳鸟类卡同跳概览页', () => {
  const wxml = fs.readFileSync(path.join(REPO, 'miniprogram/pages/navigation/navigation.wxml'), 'utf8');
  expect(wxml).toMatch(/about-card[^>]*>/);
  expect(wxml).toMatch(/class="about-card"[\s\S]{0,120}bindtap="goBirdIntro"|bindtap="goBirdIntro"[\s\S]{0,120}class="about-card"/);
});

it('立体感守卫:瓷砖/宫格走键帽 token,交互元素带按压态,头部与地图有分层投影', () => {
  const app = fs.readFileSync(path.join(REPO, 'miniprogram/app.wxss'), 'utf8');
  ['--shadow-tile:', '--shadow-tile-green:', '--shadow-tile-press:', '--shadow-tile-green-press:', '--shadow-row:', '--shadow-row-press:', '--shadow-float:', '--shadow-head:', '--shadow-inset-ico:'].forEach((t) => {
    expect(app).toContain(t);
  });
  const wxss = fs.readFileSync(path.join(REPO, 'miniprogram/pages/navigation/navigation.wxss'), 'utf8');
  expect(wxss).toMatch(/\.stat-tile\s*\{[^}]*var\(--shadow-tile\)/);
  expect(wxss).toMatch(/\.quick-cell\s*\{[^}]*var\(--shadow-tile\)/);
  expect(wxss).toMatch(/\.spot-row\s*\{[^}]*var\(--shadow-row\)/);
  expect(wxss).toMatch(/\.mini-map-wrap\s*\{[^}]*var\(--shadow-float\)/);
  expect(wxss).toMatch(/\.head\s*\{[^}]*box-shadow/);
  const wxml = fs.readFileSync(path.join(REPO, 'miniprogram/pages/navigation/navigation.wxml'), 'utf8');
  expect(wxml).toContain('hover-class="key-press"');
  expect(wxml).not.toContain('stat-tile-primary');   // 绿面主键弃用:与沉浸头同色不协调,三格统一白面键
});
