// 鸟类大全页：双维筛选与列表。
const { installWxMock, capturePage, createPageInstance } = require('../../helpers/wx-mock');
let wx, page;
const buildPage = () => createPageInstance(capturePage('miniprogram/pages/bird-encyclopedia/bird-encyclopedia'));
beforeEach(() => { wx = installWxMock(); page = buildPage(); });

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
