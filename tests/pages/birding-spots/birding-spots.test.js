const fs = require('fs'), path = require('path');
const { installWxMock, capturePage, createPageInstance } = require('../../helpers/wx-mock');
let wx, page;
beforeEach(() => { wx = installWxMock(); page = createPageInstance(capturePage('miniprogram/pages/birding-spots/birding-spots')); page.onLoad(); });

it('加载统一的 6 个观鸟点，且每个点的详情都匹配到至少 1 种鸟', () => {
  expect(page.data.birdingSpots.length).toBe(6);
  page.data.birdingSpots.forEach((_, index) => {
    page.viewSpotDetail({ currentTarget: { dataset: { index } } });
    expect(page.data.showParkDetails).toBe(true);
    expect(page.data.selectedSpot.birds.length).toBeGreaterThan(0);
  });
});

it('选中东湖公园后点前往地图，写入 selectedSpot 并 redirectTo 地图页（不写 pendingBirdSpecies）', () => {
  page.selectSpot({ currentTarget: { dataset: { index: 5 } } });
  // WXML bindtap 会把点击事件对象作为 goToMap 首参传入，必须被忽略不写入 key
  page.goToMap({ type: 'tap', currentTarget: {} });
  expect(wx.__storage.get('selectedSpot')).toEqual({ name: '东湖公园', coordinates: { latitude: 22.559, longitude: 114.148 } });
  expect(wx.__storage.has('pendingBirdSpecies')).toBe(false);
  expect(wx.redirectTo).toHaveBeenCalledWith({
    url: `../index/index?latitude=22.559&longitude=114.148&spotName=${encodeURIComponent('东湖公园')}`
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
  expect(spot.specialSpeciesChips.find(chip => chip.name === '白鹭'))
    .toEqual({ name: '白鹭', hasRecord: false, recordId: null });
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

it('点击无记录的特色鸟种 chip：与有记录同款写入 pendingBirdSpecies=白鹭 并前往地图，不复制链接', () => {
  const xianhuIndex = page.data.birdingSpots.findIndex(spot => spot.name === '仙湖植物园');
  page.viewSpotDetail({ currentTarget: { dataset: { index: xianhuIndex } } });
  const chipIndex = page.data.selectedSpot.specialSpeciesChips.findIndex(chip => chip.name === '白鹭');
  page.tapSpeciesChip({ currentTarget: { dataset: { index: chipIndex } } });
  expect(wx.__storage.get('pendingBirdSpecies')).toBe('白鹭');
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
