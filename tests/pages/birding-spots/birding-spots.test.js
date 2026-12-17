const fs = require('fs'), path = require('path');
const { installWxMock, capturePage, createPageInstance, loadModule } = require('../../helpers/wx-mock');
let wx, page;
beforeEach(() => { wx = installWxMock(); page = createPageInstance(capturePage('miniprogram/pages/birding-spots/birding-spots')); page.onLoad(); });

it('加载统一的全部观鸟点（数量随数据源自动跟随），每个点至少 1 个特色鸟种；有观察记录的点详情含鸟单', () => {
  expect(page.data.birdingSpots.length)
    .toBe(loadModule('miniprogram/utils/birdingSpots').SHENZHEN_BIRDING_SPOTS.length);
  page.data.birdingSpots.forEach((_, index) => {
    page.viewSpotDetail({ currentTarget: { dataset: { index } } });
    expect(page.data.showParkDetails).toBe(true);
    // 页面鸟单由特色鸟种驱动;观察记录只对有点位的点非空(新扩容点无种子记录)
    expect(page.data.selectedSpot.specialSpeciesCount).toBeGreaterThan(0);
    expect(Array.isArray(page.data.selectedSpot.birds)).toBe(true);
  });
});

it('选中东湖公园后点前往地图，写入 selectedSpot 并 redirectTo 地图页（不写 pendingBirdSpecies）', () => {
  page.selectSpot({ currentTarget: { dataset: { index: 5 } } });
  // WXML bindtap 会把点击事件对象作为 goToMap 首参传入，必须被忽略不写入 key
  page.goToMap({ type: 'tap', currentTarget: {} });
  expect(wx.__storage.get('selectedSpot')).toEqual({ name: '东湖公园', coordinates: { latitude: 22.562453, longitude: 114.152312 } });
  expect(wx.__storage.has('pendingBirdSpecies')).toBe(false);
  expect(wx.redirectTo).toHaveBeenCalledWith({
    url: `../index/index?latitude=22.562453&longitude=114.152312&spotName=${encodeURIComponent('东湖公园')}`
  });
});

it('未选观鸟点时点前往地图给出提示，不跳转', () => {
  page.goToMap();
  expect(wx.showToast).toHaveBeenCalledWith({ title: '请选择一个观鸟点', icon: 'none' });
  expect(wx.redirectTo).not.toHaveBeenCalled();
});

it('特色鸟种标签墙：仙湖植物园 12 个 chip，夜鹭有记录 id=5，白鹭无记录，观鸟记录不受影响', () => {
  const xianhuIndex = page.data.birdingSpots.findIndex(spot => spot.name === '仙湖植物园');
  expect(page.data.birdingSpots[xianhuIndex].specialSpeciesCount).toBe(12);
  page.viewSpotDetail({ currentTarget: { dataset: { index: xianhuIndex } } });
  const spot = page.data.selectedSpot;
  expect(spot.specialSpeciesChips.length).toBe(page.data.birdingSpots[xianhuIndex].special_species.length);
  expect(spot.specialSpeciesChips.length).toBe(12);
  expect(spot.specialSpeciesCount).toBe(12);
  expect(spot.specialSpeciesChips.find(chip => chip.name === '夜鹭'))
    .toEqual({ name: '夜鹭', hasRecord: true, recordId: 5 });
  expect(spot.specialSpeciesChips.find(chip => chip.name === '小白鹭'))
    .toEqual({ name: '小白鹭', hasRecord: false, recordId: null });
  expect(spot.birds.some(bird => bird.species === '夜鹭')).toBe(true);
});

it('special_species 缺失的观鸟点：chips 为空数组、计数为 0，不抛错', () => {
  const spot = { ...page.data.birdingSpots[0] };
  delete spot.special_species;
  const details = page.buildParkDetails(spot);
  expect(details.specialSpeciesChips).toEqual([]);
  expect(details.specialSpeciesCount).toBe(0);
});

it('点击有记录的特色鸟种 chip：写入 pendingBirdSpecies=夜鹭 并前往地图，不写旧 id 契约 key', () => {
  const xianhuIndex = page.data.birdingSpots.findIndex(spot => spot.name === '仙湖植物园');
  page.viewSpotDetail({ currentTarget: { dataset: { index: xianhuIndex } } });
  const chipIndex = page.data.selectedSpot.specialSpeciesChips.findIndex(chip => chip.name === '夜鹭');
  page.tapSpeciesChip({ currentTarget: { dataset: { index: chipIndex } } });
  expect(wx.__storage.get('pendingBirdSpecies')).toBe('夜鹭');
  expect(wx.__storage.has('pendingBirdId')).toBe(false);
  expect(wx.redirectTo).toHaveBeenCalled();
});

it('点击无记录的特色鸟种 chip：与有记录同款写入 pendingBirdSpecies=小白鹭 并前往地图，不复制链接', () => {
  const xianhuIndex = page.data.birdingSpots.findIndex(spot => spot.name === '仙湖植物园');
  page.viewSpotDetail({ currentTarget: { dataset: { index: xianhuIndex } } });
  const chipIndex = page.data.selectedSpot.specialSpeciesChips.findIndex(chip => chip.name === '小白鹭');
  page.tapSpeciesChip({ currentTarget: { dataset: { index: chipIndex } } });
  expect(wx.__storage.get('pendingBirdSpecies')).toBe('小白鹭');
  expect(wx.redirectTo).toHaveBeenCalled();
  expect(wx.setClipboardData).not.toHaveBeenCalled();
});

it('chip 越界（!chip）：仅提示不写 key 不跳转', () => {
  const xianhuIndex = page.data.birdingSpots.findIndex(spot => spot.name === '仙湖植物园');
  page.viewSpotDetail({ currentTarget: { dataset: { index: xianhuIndex } } });
  expect(() => page.tapSpeciesChip({ currentTarget: { dataset: { index: 99 } } })).not.toThrow();
  expect(wx.showToast).toHaveBeenCalledWith({ title: '暂无观鸟记录，去现场遇见它', icon: 'none' });
  expect(wx.__storage.has('pendingBirdSpecies')).toBe(false);
  expect(wx.redirectTo).not.toHaveBeenCalled();
});

it('旧详情模态框已移除，WXML 无「未 provide」错字', () => {
  const dir = path.resolve(__dirname, '../../../miniprogram/pages/birding-spots');
  const wxml = fs.readFileSync(path.join(dir, 'birding-spots.wxml'), 'utf8');
  const js = fs.readFileSync(path.join(dir, 'birding-spots.js'), 'utf8');
  expect(wxml).not.toContain('未 provide');
  expect(wxml).not.toContain('showDetailModal');
  expect(js).not.toContain('showDetailModal');
  expect(js).not.toContain('closeDetailModal');
});

// ---- 动态分享与 spot 深链（2026-12-16）----

it('选中观鸟点时分享「{点名}观鸟指南」带 spot 深链；未选中保持原文案', () => {
  page.onShareAppMessage();
  const before = page.onShareAppMessage();
  expect(before.title).toBe('深圳观鸟点推荐');
  expect(before.path).toBe('/pages/birding-spots/birding-spots');
  page.selectSpot({ currentTarget: { dataset: { index: 0 } } });
  const share = page.onShareAppMessage();
  expect(share.title).toBe('深圳湾公园观鸟指南');
  expect(share.path).toBe(`/pages/birding-spots/birding-spots?spot=${encodeURIComponent('深圳湾公园')}`);
});

it('深链 spot 白名单命中时直接选中该点', () => {
  page.onLoad({ spot: encodeURIComponent('深圳湾公园') });
  expect(page.data.selectedSpot.name).toBe('深圳湾公园');
  expect(typeof page.data.selectedSpot.rating).toBe('number');
});

it('深链 spot 白名单外不选中', () => {
  page.onLoad({ spot: encodeURIComponent('不存在的公园') });
  expect(page.data.selectedSpot).toBe(null);
});

it('真机反馈:首页/深链带 spot 进入 = 「查看详情」后的形态(面板开、特色鸟种 chips 与手动路径统一)', () => {
  page.onLoad({ spot: '深圳湾公园' });
  expect(page.data.selectedSpot.name).toBe('深圳湾公园');
  expect(page.data.showParkDetails).toBe(true);
  expect(page.data.activeTab).toBe('overview');
  // 与手动「查看详情」同一 buildParkDetails 链路:特色鸟种 chips 非空
  expect(Array.isArray(page.data.selectedSpot.specialSpeciesChips)).toBe(true);
  expect(page.data.selectedSpot.specialSpeciesChips.length).toBeGreaterThan(0);
});

it('终审修复:列表卡交通指南为空时显示「未提供」兜底,不留悬空标签(扩容后 17 点无交通文案)', () => {
  const wxml = fs.readFileSync(path.join(__dirname, '../../../miniprogram/pages/birding-spots/birding-spots.wxml'), 'utf8');
  expect(wxml).toContain("{{item.transportation || '未提供'}}");
});
