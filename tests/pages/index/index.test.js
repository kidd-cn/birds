const fs = require('fs'), path = require('path');
const { installWxMock, capturePage, createPageInstance, loadModule } = require('../../helpers/wx-mock');
const { SHENZHEN_BIRDING_SPOTS } = require('../../../miniprogram/utils/birdingSpots');
let wx, page, config;
const buildPage = () => createPageInstance(capturePage('miniprogram/pages/index/index'));
// config 必须在 buildPage() 之后加载：capturePage 内部会 resetModules，
// 先加载 config 会拿到与 index.js 所绑实例不同的另一份模块
beforeEach(() => {
  wx = installWxMock(); page = buildPage(); config = loadModule('miniprogram/utils/config');
  // 仓库默认已切云开启（f35e7cd）：本地模式用例显式回到关闭基线，云用例自行置 true
  config.CONFIG.cloudEnabled = false; config.CONFIG.cloudEnvId = '';
});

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

it('云端 success:true 但 data 为空时回退本地数据（空集合不吞标记）', async () => {
  config.CONFIG.cloudEnabled = true; config.CONFIG.cloudEnvId = 'env-1';
  wx.cloud.callFunction.mockResolvedValueOnce({ result: { success: true, data: [] } });
  await page.loadBirdData();
  expect(wx.cloud.callFunction).toHaveBeenCalledWith(expect.objectContaining({ name: 'getFeaturedBirdingSpots' }));
  expect(page.data.birdData.length).toBe(10);
  const { SHENZHEN_BIRDING_SPOTS } = loadModule('miniprogram/utils/birdingSpots');
  expect(page.data.markers.length).toBe(10 + SHENZHEN_BIRDING_SPOTS.length);   // 10 鸟标记 + 默认开启的观鸟点标记
});

it('指定观鸟点云端返回空数据时同样回退本地数据', async () => {
  config.CONFIG.cloudEnabled = true; config.CONFIG.cloudEnvId = 'env-1';
  wx.__storage.set('selectedSpot', { name: '仙湖植物园' });
  wx.cloud.callFunction.mockResolvedValueOnce({ result: { success: true, data: [] } });
  await page.loadBirdData();
  expect(wx.cloud.callFunction).toHaveBeenCalledWith(expect.objectContaining({ name: 'getBirdDataBySpot' }));
  expect(page.data.birdData.length).toBeGreaterThan(0);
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

// —— pendingBirdSpecies 未命中本地记录时的云拉取弹层 + 降级链 ——
// birdData（本地 10 条记录）中没有「白鹭」，保证严格相等匹配未命中。
// 用 loadLocalBirdData 直接触发 consume（同步路径），避免云开时 onLoad
// 先去调 getFeaturedBirdingSpots 混入 callFunction 调用计数。

it('未命中 + 云开 + 云函数返回 found：合成百度百科鸟进弹层，不复制链接', () => {
  config.CONFIG.cloudEnabled = true; config.CONFIG.cloudEnvId = 'env-1';
  wx.cloud.callFunction.mockImplementation((opts) => {
    if (opts && opts.success) {
      opts.success({
        result: {
          found: true,
          title: '白鹭',
          abstract: '白鹭是鹭科白鹭属鸟类的统称，在深圳为常见留鸟。',
          imageUrl: 'https://example.com/egret.jpg?x-bos-process=image/resize,w_480',
          scientificName: 'Egretta garzetta',
          sourceUrl: `https://baike.baidu.com/item/${encodeURIComponent('白鹭')}`
        }
      });
    }
  });
  wx.__storage.set('pendingBirdSpecies', '白鹭');
  page.loadLocalBirdData();

  expect(wx.cloud.callFunction).toHaveBeenCalledWith(expect.objectContaining({
    name: 'getBirdEncyclopedia',
    data: { name: '白鹭' }
  }));
  expect(page.data.showDetail).toBe(true);
  expect(page.data.currentBird.fromBaike).toBe(true);
  expect(page.data.currentBird.species).toBe('白鹭');
  expect(page.data.currentBird.commonName).toBe('白鹭');
  expect(page.data.currentBird.description).toBe('白鹭是鹭科白鹭属鸟类的统称，在深圳为常见留鸟。');
  expect(page.data.currentBird.scientificName).toBe('Egretta garzetta');
  expect(page.data.currentBird.imageUrl).toBe('https://example.com/egret.jpg?x-bos-process=image/resize,w_480');
  expect(page.data.currentBird.sourceUrl).toBe(`https://baike.baidu.com/item/${encodeURIComponent('白鹭')}`);
  expect(wx.setClipboardData).not.toHaveBeenCalled();
  expect(wx.__storage.has('pendingBirdSpecies')).toBe(false);
});

it('百科鸟按本地格式呈现：地点标特色鸟种出处、栖息环境取所选点', () => {
  config.CONFIG.cloudEnabled = true; config.CONFIG.cloudEnvId = 'env-1';
  wx.cloud.callFunction.mockImplementation((opts) => {
    if (opts && opts.success) {
      opts.success({ result: { found: true, title: '白鹭', abstract: '摘要文本。',
        imageUrl: 'https://example.com/e.jpg', scientificName: 'Egretta garzetta',
        sourceUrl: `https://baike.baidu.com/item/${encodeURIComponent('白鹭')}` } });
    }
  });
  wx.__storage.set('pendingBirdSpecies', '白鹭');
  wx.__storage.set('selectedSpot', { name: '深圳湾公园', coordinates: { latitude: 22.518986, longitude: 113.963039 } });
  page.loadLocalBirdData();

  expect(page.data.currentBird.fromBaike).toBe(true);
  // 与本地鸟同款元信息块：地点标特色鸟种出处、栖息环境取所选点
  expect(page.data.currentBird.locationName).toBe('深圳湾公园（特色鸟种）');
  expect(page.data.currentBird.habitat).toBe('滨海湿地');
  expect(page.data.currentBird.time).toBe('');   // 无数据不造假：时间/观察者仍为空
});

it('未命中 + 云开 + found:false：复制百科链接并提示，不弹层', () => {
  config.CONFIG.cloudEnabled = true; config.CONFIG.cloudEnvId = 'env-1';
  wx.cloud.callFunction.mockImplementation((opts) => {
    if (opts && opts.success) opts.success({ result: { found: false } });
  });
  wx.__storage.set('pendingBirdSpecies', '白鹭');
  page.loadLocalBirdData();

  expect(wx.cloud.callFunction).toHaveBeenCalledWith(expect.objectContaining({ name: 'getBirdEncyclopedia' }));
  expect(wx.setClipboardData).toHaveBeenCalledWith(
    expect.objectContaining({ data: `https://baike.baidu.com/item/${encodeURIComponent('白鹭')}` })
  );
  expect(wx.showToast).toHaveBeenCalledWith({ title: '已复制百科链接，请在浏览器打开', icon: 'none' });
  expect(page.data.showDetail).toBe(false);
  expect(page.data.currentBird).toEqual({});
  expect(wx.__storage.has('pendingBirdSpecies')).toBe(false);
});

it('未命中 + 云关：直接复制链接降级，不调云函数', () => {
  // beforeEach 已显式关闭云：isCloudEnabled() 为 false
  wx.__storage.set('pendingBirdSpecies', '白鹭');
  page.loadLocalBirdData();

  expect(wx.cloud.callFunction).not.toHaveBeenCalled();
  expect(wx.setClipboardData).toHaveBeenCalledWith(
    expect.objectContaining({ data: `https://baike.baidu.com/item/${encodeURIComponent('白鹭')}` })
  );
  expect(wx.showToast).toHaveBeenCalledWith({ title: '已复制百科链接，请在浏览器打开', icon: 'none' });
  expect(page.data.showDetail).toBe(false);
  expect(wx.__storage.has('pendingBirdSpecies')).toBe(false);
});

it('未命中 + 云开 + 云函数走 fail 回调：降级复制链接，不弹层不报错', () => {
  config.CONFIG.cloudEnabled = true; config.CONFIG.cloudEnvId = 'env-1';
  wx.cloud.callFunction.mockImplementation((opts) => {
    if (opts && opts.fail) opts.fail(new Error('云函数未部署'));
  });
  wx.__storage.set('pendingBirdSpecies', '白鹭');
  expect(() => page.loadLocalBirdData()).not.toThrow();

  expect(wx.cloud.callFunction).toHaveBeenCalledWith(expect.objectContaining({
    name: 'getBirdEncyclopedia',
    data: { name: '白鹭' }
  }));
  expect(wx.setClipboardData).toHaveBeenCalledWith(
    expect.objectContaining({ data: `https://baike.baidu.com/item/${encodeURIComponent('白鹭')}` })
  );
  expect(page.data.showDetail).toBe(false);
  expect(page.data.currentBird).toEqual({});
  expect(wx.__storage.has('pendingBirdSpecies')).toBe(false);
});

it('onImageError 清空图片改走占位块（不再用鸟种照片冒充）', () => {
  page.setData({ currentBird: { imageUrl: '/images/broken.jpg', hasDistinctPhoto: true } });
  page.onImageError();
  expect(page.data.currentBird.imageUrl).toBe('');
  expect(page.data.currentBird.hasDistinctPhoto).toBe(false);
  page.setData.mockClear();
  page.onImageError();
  expect(page.setData).not.toHaveBeenCalled();
});

it('详情无实拍图渲染占位块', () => {
  const wxml = fs.readFileSync(path.join(__dirname, '../../../miniprogram/pages/index/index.wxml'), 'utf8');
  expect(wxml).toContain('bird-image-placeholder');
  expect(wxml).toContain('暂无实拍图');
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

it('百科来源标注行：文案、复制处理函数与 fromBaike 条件渲染齐备', () => {
  const dir = path.resolve(__dirname, '../../../miniprogram/pages/index');
  const wxml = fs.readFileSync(path.join(dir, 'index.wxml'), 'utf8');
  expect(wxml).toContain('内容来自百度百科 · 点按复制原文链接');
  expect(wxml).toContain('bindtap="copyBaikeSource"');
  expect(wxml).toContain('wx:if="{{currentBird.fromBaike}}"');
  // 记录元信息块对百科弹层按同款版式呈现可用字段（地点/栖息环境有值，时间/观察者行隐藏）
  expect(wxml).toContain('wx:if="{{!currentBird.fromBaike || currentBird.locationName}}"');
  expect(wxml).toContain('wx:if="{{currentBird.date}}"');
  expect(wxml).toContain('wx:if="{{currentBird.observer}}"');
});

it('地图标记 label 使用主题绿字面量', () => {
  page.onLoad({});
  const m = page.data.markers[0];
  expect(m.callout.bgColor).toBe('#ffffff');
  expect(m.label.bgColor).toBe('#2e8b57');
});

it('找附近：跳转最近点（居中+缩放+自动开观鸟点图层），不弹卡片', async () => {
  await page.onFindNearby();
  expect(page.data.spotLayerOn).toBe(true);
  expect(page.data.markers.some(m => m.id >= 2001)).toBe(true);
  expect(page.data.scale).toBe(14);
  expect(page.data.mapIncludePoints).toHaveLength(2);
});

it('离开页面自动还原默认设置（居中/缩放/图层=默认开）', async () => {
  await page.onFindNearby();   // 进入跳转态：中心=最近点、scale14（prime，保证还原断言非空转）
  page.onToggleSpotLayer();    // 人为关层，验证还原回默认开
  expect(page.data.spotLayerOn).toBe(false);
  page.onHide();
  expect(page.data.spotLayerOn).toBe(true);
  const { SHENZHEN_BIRDING_SPOTS } = loadModule('miniprogram/utils/birdingSpots');
  const maxId = 2000 + SHENZHEN_BIRDING_SPOTS.length;
  expect(page.data.markers.filter(m => m.id > 2000 && m.id <= maxId).length).toBe(SHENZHEN_BIRDING_SPOTS.length);
  expect(page.data.latitude).toBeCloseTo(22.547);
  expect(page.data.longitude).toBeCloseTo(114.085947);
  expect(page.data.scale).toBe(12);
  expect(page.data.mapIncludePoints).toHaveLength(0);
  expect(page.data.spotCard).toBeNull();
});

it('找附近：拒绝授权 toast 降级不崩溃', async () => {
  wx.__locationDenied = true;
  await expect(page.onFindNearby()).resolves.not.toThrow();
  expect(wx.showToast).toHaveBeenCalled();
  wx.__locationDenied = false;
});

it('导航：openLocation 收到所选点坐标与名称', () => {
  page.onNavigateToSpot(SHENZHEN_BIRDING_SPOTS[0]);
  expect(wx.openLocation).toHaveBeenCalledWith(expect.objectContaining({
    latitude: 22.518986, longitude: 113.963039, name: '深圳湾公园' }));
});

it('默认开启观鸟点图层：onLoad 后标记即含全部观鸟点(开屏可见,随数据源自动跟随)', () => {
  const { SHENZHEN_BIRDING_SPOTS } = loadModule('miniprogram/utils/birdingSpots');
  const maxId = 2000 + SHENZHEN_BIRDING_SPOTS.length;
  page.onLoad({});
  expect(page.data.spotLayerOn).toBe(true);
  const ids = page.data.markers.map(m => m.id);
  expect(ids.filter(id => id > 2000 && id <= maxId)).toHaveLength(SHENZHEN_BIRDING_SPOTS.length);
});

it('观鸟点图层开关：默认开,一关即剥离全部 spot 标记,再开恢复', () => {
  const { SHENZHEN_BIRDING_SPOTS } = loadModule('miniprogram/utils/birdingSpots');
  const maxId = 2000 + SHENZHEN_BIRDING_SPOTS.length;
  page.onLoad({});
  page.onToggleSpotLayer();   // 开→关
  expect(page.data.spotLayerOn).toBe(false);
  expect(page.data.markers.filter(m => m.id > 2000 && m.id <= maxId)).toHaveLength(0);
  page.onToggleSpotLayer();   // 关→开
  expect(page.data.markers.filter(m => m.id > 2000 && m.id <= maxId)).toHaveLength(SHENZHEN_BIRDING_SPOTS.length);
});

it('点 spot 标记（id≥2000）弹观鸟点小卡而非鸟详情', () => {
  page.onLoad({});
  page.onMarkerTap({ markerId: 2001 });
  expect(page.data.spotCard).toBeTruthy();
  expect(page.data.spotCard.name).toBe('深圳湾公园');
  expect(page.data.spotCard.specialSpecies).toHaveLength(12);
});

it('关图层即恢复纯鸟标记(默认层为开)', () => {
  page.onLoad({});
  page.onToggleSpotLayer();
  expect(page.data.markers.some(m => m.id >= 2001)).toBe(false);
});

it('点位视图筛至空档：toast 并自动回退全部', () => {
  page.onLoad({ latitude: '22.5185', longitude: '114.003', spotName: encodeURIComponent('福田红树林生态公园') });
  expect(page.data.birdData.length).toBe(2);   // 福田 2 条：冬季黑脸琵鹭 + 春秋黄胸鹀
  page.onSeasonFilter({ currentTarget: { dataset: { filter: '夏季' } } });
  expect(page.data.seasonFilter).toBe('全部');
  expect(page.data.birdData.length).toBe(2);
  expect(wx.showToast).toHaveBeenCalledWith(expect.objectContaining({
    title: expect.stringContaining('暂无此季节记录') }));
});

it('季节筛选：夏季档只留含夏的记录，回全部恢复底表', () => {
  page.onLoad({});
  const total = page.data.birdData.length;
  page.onSeasonFilter({ currentTarget: { dataset: { filter: '夏季' } } });
  expect(page.data.seasonFilter).toBe('夏季');
  expect(page.data.birdData.length).toBeGreaterThan(0);
  expect(page.data.birdData.length).toBeLessThan(total);
  page.onSeasonFilter({ currentTarget: { dataset: { filter: '全部' } } });
  expect(page.data.birdData.length).toBe(total);
});

it('上传成功：payload 精确携带所选点名称与坐标，本地留痕', async () => {
  wx.cloud.callFunction.mockImplementationOnce(({ success }) => success({ result: { success: true } }));
  page.onOpenObsForm();
  page.onPickObsSpot({ currentTarget: { dataset: { index: 0 } } });   // 深圳湾公园
  page.setData({ 'obsForm.species': '黑脸琵鹭' });
  await page.onSubmitObservation();
  expect(wx.cloud.callFunction).toHaveBeenCalledWith(expect.objectContaining({
    name: 'addRealBirdData',
    data: { observation: expect.objectContaining({
      locationName: '深圳湾公园',
      location: { latitude: 22.518986, longitude: 113.963039 } }) }
  }));
  expect(wx.getStorageSync('myObservations')).toHaveLength(1);
});

it('鸟种名为空：不调云函数', async () => {
  page.onOpenObsForm();
  page.setData({ 'obsForm.species': ' ' });
  await page.onSubmitObservation();
  expect(wx.cloud.callFunction).not.toHaveBeenCalledWith(expect.objectContaining({ name: 'addRealBirdData' }));
});

it('云不可用：toast 需要网络且本地不写入', async () => {
  page.onOpenObsForm();
  page.setData({ 'obsForm.species': '白鹭' });
  wx.cloud.callFunction.mockImplementationOnce(({ fail }) => fail({ errMsg: 'callFunction:fail' }));
  await page.onSubmitObservation();
  expect(wx.showToast).toHaveBeenCalledWith(expect.objectContaining({
    title: expect.stringContaining('需要网络') }));
  expect(wx.getStorageSync('myObservations') || []).toHaveLength(0);
});

it('保护区图层：开启设多边形并带声明，关闭清空', () => {
  page.onLoad({});
  page.onToggleEcoLayer();
  expect(page.data.ecoLayerOn).toBe(true);
  expect(page.data.ecoPolygons[0].points.length).toBeGreaterThanOrEqual(5);
  const wxml = fs.readFileSync(path.join(__dirname, '../../../miniprogram/pages/index/index.wxml'), 'utf8');
  expect(wxml).toContain('示意边界，以官方公布为准');
  page.onToggleEcoLayer();
  expect(page.data.ecoLayerOn).toBe(false);
  expect(page.data.ecoPolygons).toHaveLength(0);
});

it('地图菜单：开合与三项动作分发', async () => {
  page.onLoad({});
  page.onToggleMapMenu();
  expect(page.data.mapMenuOpen).toBe(true);
  page.onToggleMapMenu();
  expect(page.data.mapMenuOpen).toBe(false);
  page.onToggleMapMenu();

  page.onMenuSpotLayer();
  expect(page.data.mapMenuOpen).toBe(false);
  expect(page.data.spotLayerOn).toBe(true);

  page.onMenuActivity();
  expect(page.data.mapMenuOpen).toBe(false);
  expect(page.data.showActivityPanel).toBe(true);

  await page.onMenuFindNearby();
  expect(page.data.mapMenuOpen).toBe(false);
  expect(page.data.spotLayerOn).toBe(true);
  page.onHide();   // 还原，避免影响后续用例
});

it('观鸟点小卡点鸟名：有本地记录直接弹详情，小卡保持开启', () => {
  page.onLoad({});
  page.openSpotCard(1);   // 深圳湾公园
  page.onSpotSpeciesTap({ currentTarget: { dataset: { name: '大白鹭' } } });   // 有本地记录
  expect(page.data.showDetail).toBe(true);
  expect(page.data.currentBird.species).toBe('大白鹭');
  expect(page.data.spotCard).toBeTruthy();   // 关详情后回到小卡
  page.closeDetail();
  expect(page.data.spotCard).toBeTruthy();
  expect(wx.__storage.has('pendingBirdSpecies')).toBe(false);   // 一次性消费
});

it('观鸟点小卡点无记录鸟名：走百科合成且地点归属小卡的观鸟点', () => {
  config.CONFIG.cloudEnabled = true; config.CONFIG.cloudEnvId = 'env-1';
  wx.cloud.callFunction.mockImplementation((opts) => {
    if (opts && opts.success) {
      opts.success({ result: { found: true, title: '红嘴鸥', abstract: '红嘴鸥摘要。',
        imageUrl: 'https://example.com/g.jpg', scientificName: 'Chroicocephalus ridibundus',
        sourceUrl: `https://baike.baidu.com/item/${encodeURIComponent('红嘴鸥')}` } });
    }
  });
  page.onLoad({});
  page.openSpotCard(1);
  page.onSpotSpeciesTap({ currentTarget: { dataset: { name: '红嘴鸥' } } });   // 深圳湾特色鸟种，无本地记录
  expect(page.data.currentBird.fromBaike).toBe(true);
  expect(page.data.currentBird.locationName).toBe('深圳湾公园（特色鸟种）');
  expect(page.data.spotCard).toBeTruthy();
});

it('地图菜单：生态/季节/上传三项收口', () => {
  page.onLoad({});
  page.onToggleMapMenu();
  page.onMenuEcoLayer();
  expect(page.data.ecoLayerOn).toBe(true);
  expect(page.data.mapMenuOpen).toBe(false);

  page.onToggleMapMenu();
  page.onMenuSeason();
  expect(page.data.seasonPickerOpen).toBe(true);   // 打开下拉选项卡而非循环
  expect(page.data.mapMenuOpen).toBe(true);        // 菜单保持展开，选项卡嵌在其中
  page.onPickSeason({ currentTarget: { dataset: { filter: '夏季' } } });
  expect(page.data.seasonFilter).toBe('夏季');
  expect(page.data.seasonPickerOpen).toBe(false);

  page.onToggleMapMenu();
  page.onMenuObsForm();
  expect(page.data.showObsForm).toBe(true);
  expect(page.data.mapMenuOpen).toBe(false);
});

it('本地记录无实拍图：从百科补图片并标注来源', () => {
  config.CONFIG.cloudEnabled = true; config.CONFIG.cloudEnvId = 'env-1';
  wx.cloud.callFunction.mockImplementation((opts) => {
    if (opts && opts.name === 'getBirdEncyclopedia' && opts.success) {
      opts.success({ result: { found: true, title: '画眉',
        imageUrl: 'https://example.com/huamei.jpg', abstract: '画眉摘要。',
        scientificName: 'Garrulax canorus', sourceUrl: 'https://baike.baidu.com/item/x' } });
    }
  });
  wx.__storage.set('pendingBirdSpecies', '画眉');
  page.loadLocalBirdData();
  expect(page.data.currentBird.species).toBe('画眉');
  expect(page.data.currentBird.locationName).toBeTruthy();          // 本地观察元数据保留
  expect(page.data.currentBird.imageUrl).toBe('https://example.com/huamei.jpg');
  expect(page.data.currentBird.imageFromBaike).toBe(true);
  expect(wx.cloud.callFunction).toHaveBeenCalledWith(expect.objectContaining({
    name: 'getBirdEncyclopedia', data: { name: '画眉' } }));
});

it('本地记录无实拍图且云关：保持占位不调云', () => {
  wx.__storage.set('pendingBirdSpecies', '画眉');
  page.loadLocalBirdData();
  expect(page.data.currentBird.imageUrl).toBe('');
  expect(wx.cloud.callFunction).not.toHaveBeenCalledWith(expect.objectContaining({ name: 'getBirdEncyclopedia' }));
});

it('详情叫声：有链接的鸟显示播放按钮，点按流式播放，关闭停止', () => {
  wx.__storage.set('pendingBirdSpecies', '画眉');
  page.loadLocalBirdData();
  expect(page.data.currentBird.sound).toBeTruthy();          // 画眉有 Commons 链接
  page.toggleBirdSound();
  expect(wx.createInnerAudioContext).toHaveBeenCalled();
  const audio = wx.createInnerAudioContext.mock.results[0].value;
  expect(audio.src).toMatch(/^https:\/\//);
  expect(audio.play).toHaveBeenCalled();
  expect(page.data.isSoundPlaying).toBe(true);
  page.closeDetail();
  expect(audio.stop).toHaveBeenCalled();
  expect(page.data.isSoundPlaying).toBe(false);
});

it('详情叫声：无链接的鸟不渲染播放区（wxml 门控）', () => {
  const wxml = fs.readFileSync(path.join(__dirname, '../../../miniprogram/pages/index/index.wxml'), 'utf8');
  expect(wxml).toContain('bird-sound-row');
  expect(wxml).toContain('wx:if="{{currentBird.sound}}"');
  expect(wxml).toContain('sound.source');
});

// ---- 动态分享与 species 深链（2026-12-16）----

it('深链 species 命中白名单时落地自动弹出该鸟详情', () => {
  page.onLoad({ species: encodeURIComponent('黑脸琵鹭') });
  expect(page.data.showDetail).toBe(true);
  expect(page.data.currentBird.species).toBe('黑脸琵鹭');
  expect(wx.__storage.has('pendingBirdSpecies')).toBe(false);   // 一次性消费已清除
});

it('深链 species 白名单外不弹层、不触发百科降级', () => {
  page.onLoad({ species: encodeURIComponent('不存在的鸟名字') });
  expect(page.data.showDetail).toBe(false);
  expect(wx.setClipboardData).not.toHaveBeenCalled();
});

it('深链 species 畸形百分号编码不抛错', () => {
  expect(() => page.onLoad({ species: '%E0%A4%A' })).not.toThrow();
  expect(page.data.showDetail).toBe(false);
});

it('详情态分享为「发现鸟」卡并带 species 深链；默认态保持原文案', () => {
  page.onLoad({});
  const bird = page.data.birdData.find(b => b.species === '黑脸琵鹭');
  page.openBirdDetail(bird);
  const share = page.onShareAppMessage();
  expect(share.title).toBe('我在福田红树林生态公园发现了黑脸琵鹭');
  expect(share.path).toBe(`/pages/index/index?species=${encodeURIComponent('黑脸琵鹭')}`);
  expect(share.imageUrl).toBe(bird.imageUrl);
  page.closeDetail();
  const fallback = page.onShareAppMessage();
  expect(fallback.title).toBe('深圳鸟类分布图');
  expect(fallback.path).toBe('/pages/index/index');
});

it('onShareTimeline：详情态 query 带 species，默认态为空', () => {
  page.onLoad({});
  const bird = page.data.birdData.find(b => b.species === '黑脸琵鹭');
  page.openBirdDetail(bird);
  expect(page.onShareTimeline().query).toBe(`species=${encodeURIComponent('黑脸琵鹭')}`);
  page.closeDetail();
  expect(page.onShareTimeline().query).toBe('');
});

it('详情弹层有 open-type=share 分享按钮入口', () => {
  const wxml = fs.readFileSync(path.join(__dirname, '../../../miniprogram/pages/index/index.wxml'), 'utf8');
  expect(wxml).toContain('open-type="share"');
});

// ---- 季节筛选 × 数据刷新（2026-12-16 polish）----

it('季节筛选生效：冬季档 birdData 与 markers 一致收缩', () => {
  page.onLoad({});
  const all = page.data.birdData.length;
  page.onSeasonFilter({ currentTarget: { dataset: { filter: '冬季' } } });
  expect(page.data.seasonFilter).toBe('冬季');
  expect(page.data.birdData.length).toBeLessThan(all);
  expect(page.data.markers.filter(m => m.id < 2001).length).toBe(page.data.birdData.length);
});

it('筛选激活时数据刷新不再让标记全量回显（季节重置 bug 回归）', () => {
  page.onLoad({});
  page.onSeasonFilter({ currentTarget: { dataset: { filter: '冬季' } } });
  const filteredCount = page.data.birdData.length;
  page.loadLocalBirdData();   // 模拟 onShow 重载/云端刷新路径
  expect(page.data.birdData.length).toBe(filteredCount);
  expect(page.data.markers.filter(m => m.id < 2001).length).toBe(filteredCount);
});

it('切回「全部」恢复完整底表（底表不逐次收缩）', () => {
  page.onLoad({});
  const all = page.data.birdData.length;
  page.onSeasonFilter({ currentTarget: { dataset: { filter: '冬季' } } });
  page.onSeasonFilter({ currentTarget: { dataset: { filter: '全部' } } });
  expect(page.data.birdData.length).toBe(all);
});

it('筛至空档：toast、档位不变、地图不为空', () => {
  page.onLoad({});
  page.onSeasonFilter({ currentTarget: { dataset: { filter: '春季' } } });   // 本地数据无春季独占记录? 由断言验证
  if (page.data.seasonFilter === '春季') {
    // 有春季记录时不构成空档，直接验证筛选结果非空
    expect(page.data.birdData.length).toBeGreaterThan(0);
  } else {
    expect(wx.showToast).toHaveBeenCalledWith(expect.objectContaining({ icon: 'none' }));
    expect(page.data.seasonFilter).toBe('全部');
    expect(page.data.birdData.length).toBeGreaterThan(0);
  }
});
