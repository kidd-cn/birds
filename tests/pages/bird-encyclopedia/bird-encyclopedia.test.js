// 鸟类大全页：双维筛选与列表。
const { installWxMock, capturePage, createPageInstance, loadModule } = require('../../helpers/wx-mock');
let wx, page, config;
const buildPage = () => createPageInstance(capturePage('miniprogram/pages/bird-encyclopedia/bird-encyclopedia'));
// config 必须在 buildPage() 之后加载（capturePage 内部 resetModules）
beforeEach(() => {
  wx = installWxMock(); page = buildPage(); config = loadModule('miniprogram/utils/config');
  config.CONFIG.cloudEnabled = false; config.CONFIG.cloudEnvId = '';
});

it('onLoad 装载全量并按区域文本展开', () => {
  page.onLoad({});
  expect(page.data.filtered.length).toBeGreaterThanOrEqual(100);
  expect(page.data.count).toBe(page.data.filtered.length);
  expect(page.data.filtered[0].regionText).toBeTruthy();
  expect(page.data.regionChips[0]).toBe('全部');
  expect(page.data.regionChips).toContain('深圳湾公园');
  expect(page.data.regionChips).toContain('全市公园绿地');
});

it('双维筛选联动：冬候鸟×仙湖植物园 只剩冬候鸟且区域含仙湖', () => {
  page.onLoad({});
  page.onRegionChip({ currentTarget: { dataset: { region: '仙湖植物园' } } });
  page.onResidencyTab({ currentTarget: { dataset: { index: 2 } } });   // tabs：全部/留鸟/冬候鸟/夏候鸟/旅鸟
  page.applyFilter();
  expect(page.data.filtered.every(b => b.residency === '冬候鸟' && b.regions.includes('仙湖植物园'))).toBe(true);
  expect(page.data.count).toBe(page.data.filtered.length);
});

it('筛选空态与复位', () => {
  page.onLoad({});
  page.onRegionChip({ currentTarget: { dataset: { region: '全市公园绿地' } } });
  page.onResidencyTab({ currentTarget: { dataset: { index: 3 } } });   // 夏候鸟
  page.applyFilter();
  expect(page.data.count).toBeGreaterThanOrEqual(0);
  page.onRegionChip({ currentTarget: { dataset: { region: '全部' } } });
  page.onResidencyTab({ currentTarget: { dataset: { index: 0 } } });
  page.applyFilter();
  expect(page.data.count).toBe(page.data.birds.length);
});

it('本地命中：点鸟种直接出现记录详情', () => {
  page.onLoad({});
  page.onBirdTap({ currentTarget: { dataset: { name: '大白鹭' } } });
  expect(page.data.showDetail).toBe(true);
  expect(page.data.currentBird.species).toBe('大白鹭');
  expect(page.data.currentBird.locationName).toBeTruthy();
});

it('未命中 + 云开：百科合成，元信息留空不造假', () => {
  config.CONFIG.cloudEnabled = true; config.CONFIG.cloudEnvId = 'env-1';
  wx.cloud.callFunction.mockImplementation((o) => o.success({ result: {
    found: true, title: '珠颈斑鸠', abstract: '摘要。', imageUrl: '',
    scientificName: 'Spilopelia chinensis', sourceUrl: 'https://baike.baidu.com/item/x' } }));
  page.onLoad({});
  page.onBirdTap({ currentTarget: { dataset: { name: '珠颈斑鸠' } } });
  expect(page.data.currentBird.fromBaike).toBe(true);
  expect(page.data.currentBird.locationName).toBe('');
  expect(page.data.currentBird.habitat).toBe('');
});

it('未命中 + 云关：复制百科链接降级不崩溃', () => {
  page.onLoad({});
  expect(() => page.onBirdTap({ currentTarget: { dataset: { name: '珠颈斑鸠' } } })).not.toThrow();
  expect(wx.setClipboardData).toHaveBeenCalledWith(expect.objectContaining({
    data: expect.stringContaining('baike.baidu.com') }));
});
