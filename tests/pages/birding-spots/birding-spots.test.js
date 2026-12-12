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

it('选中东湖公园后点前往地图，写入 selectedSpot 并 redirectTo 地图页', () => {
  page.selectSpot({ currentTarget: { dataset: { index: 5 } } });
  page.goToMap();
  expect(wx.__storage.get('selectedSpot')).toEqual({ name: '东湖公园', coordinates: { latitude: 22.559, longitude: 114.148 } });
  expect(wx.redirectTo).toHaveBeenCalledWith({
    url: `../index/index?latitude=22.559&longitude=114.148&spotName=${encodeURIComponent('东湖公园')}`
  });
});

it('未选观鸟点时点前往地图给出提示，不跳转', () => {
  page.goToMap();
  expect(wx.showToast).toHaveBeenCalledWith({ title: '请选择一个观鸟点', icon: 'none' });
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
