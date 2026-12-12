const fs = require('fs'), path = require('path');
const { installWxMock, capturePage, createPageInstance, loadModule } = require('../../helpers/wx-mock');
let wx, page, config;
const buildPage = () => createPageInstance(capturePage('miniprogram/pages/index/index'));
// config 必须在 buildPage() 之后加载：capturePage 内部会 resetModules，
// 先加载 config 会拿到与 index.js 所绑实例不同的另一份模块
beforeEach(() => { wx = installWxMock(); page = buildPage(); config = loadModule('miniprogram/utils/config'); });

it('本地模式下跳过云函数，不重复加载（onLoad 后紧跟 onShow）', () => {
  const spy = jest.spyOn(page, 'loadLocalBirdData');
  page.onLoad({}); page.onShow();
  expect(wx.cloud.callFunction).not.toHaveBeenCalled();
  expect(spy).toHaveBeenCalledTimes(1);
  expect(page.data.birdData.length).toBe(10);
});

it('带观鸟点参数进入时用别名匹配，onShow 不重复加载', () => {
  const spy = jest.spyOn(page, 'loadLocalBirdData');
  page.onLoad({ latitude: '22.483', longitude: '113.945', spotName: encodeURIComponent('福田红树林自然保护区') });
  page.onShow();
  expect(spy).toHaveBeenCalledTimes(1);
  expect(page.data.birdData.length).toBe(1);
  expect(page.data.birdData.every(b => b.locationName === '内伶仃福田国家级自然保护区')).toBe(true);
  expect(page.data.latitude).toBeCloseTo(22.483);
  // 单记录点的 include-points 必须带安全边距（退化单点矩形在真机上会导致标记不可见）
  expect(page.data.mapIncludePoints.length).toBe(2);
  expect(page.data.mapIncludePoints[0]).not.toEqual(page.data.mapIncludePoints[1]);
});

it('清除 selectedSpot 后回到页面，onShow 重新加载全深圳数据', () => {
  page.onLoad({ latitude: '22.539', longitude: '114.103', spotName: encodeURIComponent('东湖公园') });
  expect(page.data.birdData.length).toBe(1);
  wx.removeStorageSync('selectedSpot');
  page.onShow();
  expect(page.data.birdData.length).toBe(10);
});

it('非法 URL 参数不抛错，坐标非法时不写入坏的 selectedSpot', () => {
  expect(() => page.onLoad({ latitude: 'abc', longitude: '114', spotName: 'ABC' })).not.toThrow();
  expect(wx.__storage.has('selectedSpot')).toBe(false);
  expect(page.data.birdData.length).toBe(10);
  expect(() => page.onLoad({ latitude: '22.5', longitude: '113.9', spotName: '%E0%A4%A' })).not.toThrow();
  expect(wx.__storage.get('selectedSpot').name).toBe('%E0%A4%A');   // 解码失败时退回原串
});

it('storage 里的 selectedSpot 缺少坐标时不抛错，保持默认中心并按名过滤', () => {
  wx.__storage.set('selectedSpot', { name: '东湖公园' });
  expect(() => page.onLoad({})).not.toThrow();
  expect(page.data.latitude).toBeCloseTo(22.547);
  expect(page.data.birdData.length).toBe(1);
});

it('筛选无匹配记录时给提示、保持观鸟点中心并兜底展示全部记录', () => {
  page.onLoad({ latitude: '22.6', longitude: '114.2', spotName: encodeURIComponent('未知湿地公园') });
  expect(wx.showToast).toHaveBeenCalledWith(expect.objectContaining({ title: '该观鸟点暂无详细记录，已展示周边/全部记录', icon: 'none' }));
  expect(page.data.latitude).toBeCloseTo(22.6);
  expect(page.data.birdData.length).toBe(10);
});

it('云端启用后调用云函数，失败或 success:false 时回退本地数据', async () => {
  config.CONFIG.cloudEnabled = true; config.CONFIG.cloudEnvId = 'env-1';
  wx.cloud.callFunction.mockRejectedValueOnce(new Error('network'));
  await page.loadBirdData();
  expect(wx.cloud.callFunction).toHaveBeenCalledWith(expect.objectContaining({ name: 'getFeaturedBirdingSpots' }));
  expect(page.data.birdData.length).toBe(10);

  wx.cloud.callFunction.mockResolvedValueOnce({ result: { success: false } });
  await page.loadBirdData();
  expect(page.data.birdData.length).toBe(10);
});

it('大图预览：本地图开内置弹层，外链图走 wx.previewImage', () => {
  page.setData({ currentBird: { commonName: '大白鹭', imageUrl: '/images/alba.jpg' } });
  page.previewBirdImage();
  expect(page.data.showImagePreview).toBe(true);
  expect(wx.previewImage).not.toHaveBeenCalled();
  page.closeImagePreview();
  expect(page.data.showImagePreview).toBe(false);

  page.setData({ currentBird: { commonName: '外链', imageUrl: 'https://example.com/a.jpg' } });
  page.previewBirdImage();
  expect(wx.previewImage).toHaveBeenCalledWith({ urls: ['https://example.com/a.jpg'], current: 'https://example.com/a.jpg' });
});

it('首页一次性消费 pendingBirdSpecies：命中 birdData 即弹出对应详情并清除 key', () => {
  // birding-spots 页特色鸟种 chip 跳转时写入的鸟种名（深圳湾公园有记录：大白鹭 id=2）
  wx.__storage.set('pendingBirdSpecies', '大白鹭');
  page.onLoad({ latitude: '22.52', longitude: '113.993', spotName: encodeURIComponent('深圳湾公园') });
  expect(page.data.showDetail).toBe(true);
  expect(page.data.currentBird.species).toBe('大白鹭');
  expect(page.data.currentBird.commonName).toBe('大白鹭');
  expect(wx.__storage.has('pendingBirdSpecies')).toBe(false);
});

it('pendingBirdSpecies 为不存在的鸟种：不弹层、仍清除 key、不抛错', () => {
  wx.__storage.set('pendingBirdSpecies', '不存在的鸟');
  expect(() => page.onLoad({})).not.toThrow();
  expect(page.data.showDetail).toBe(false);
  expect(page.data.currentBird).toEqual({});
  expect(wx.__storage.has('pendingBirdSpecies')).toBe(false);
});

it('onImageError 回退默认图，已是默认图时不再 setData', () => {
  page.setData({ currentBird: { imageUrl: '/images/broken.jpg' } });
  page.setData.mockClear();
  page.onImageError();
  expect(page.data.currentBird.imageUrl).toBe('/images/default-bird.jpg');
  page.setData.mockClear();
  page.onImageError();
  expect(page.setData).not.toHaveBeenCalled();
});

it('index.json 仅注册两个在用组件，index.js 无遗留死方法且无 WebP 字面量', () => {
  const dir = path.resolve(__dirname, '../../../miniprogram/pages/index');
  const json = JSON.parse(fs.readFileSync(path.join(dir, 'index.json'), 'utf8'));
  expect(Object.keys(json.usingComponents).sort()).toEqual(['activity-panel', 'avatar-display']);
  const js = fs.readFileSync(path.join(dir, 'index.js'), 'utf8');
  expect(js).not.toMatch(/webp/i);
  ['selectActivity', 'setGameDifficulty', 'startIdentificationGame', 'startKnowledgeQuiz', 'startCheckInActivity', 'goToSchool'].forEach(dead => {
    expect(page[dead]).toBeUndefined();
  });
});
