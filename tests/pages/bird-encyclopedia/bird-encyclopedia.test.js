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
  const allRegions = [].concat(...page.data.regionGroups.map(g => g.items));
  expect(allRegions).toContain('深圳湾公园');
  expect(allRegions).toContain('山地林区');
  expect(allRegions).toContain('梧桐山');
  expect(allRegions).toContain('莲花山公园');
});

it('季节 chips + 区域下拉:点选即应用(chips 常开,区域下拉保留开合)', () => {
  page.onLoad({});
  page.onToggleRegionPicker();
  expect(page.data.regionPickerOpen).toBe(true);
  page.onPickRegion({ currentTarget: { dataset: { region: '仙湖植物园' } } });
  expect(page.data.regionFilter).toBe('仙湖植物园');
  expect(page.data.regionPickerOpen).toBe(false);
  page.onPickSeason({ currentTarget: { dataset: { season: '冬候鸟' } } });
  expect(page.data.seasonFilter).toBe('冬候鸟');
});

it('双维筛选联动：冬候鸟×深圳湾 非空且全匹配', () => {
  page.onLoad({});
  page.onPickRegion({ currentTarget: { dataset: { region: '深圳湾公园' } } });
  page.onPickSeason({ currentTarget: { dataset: { season: '冬候鸟' } } });
  expect(page.data.count).toBeGreaterThan(0);   // 钉住非空，防 every 在空数组上空转
  expect(page.data.filtered.every(b => b.residency === '冬候鸟' && b.regions.includes('深圳湾公园'))).toBe(true);
});

it('筛选空态：夏候鸟×深圳湾为空并出提示，复位恢复全量', () => {
  page.onLoad({});
  page.onPickRegion({ currentTarget: { dataset: { region: '深圳湾公园' } } });
  page.onPickSeason({ currentTarget: { dataset: { season: '夏候鸟' } } });
  expect(page.data.count).toBe(0);   // 深圳湾无夏候鸟记录
  const fs = require('fs'), path = require('path');
  const wxml = fs.readFileSync(path.join(__dirname, '../../../miniprogram/pages/bird-encyclopedia/bird-encyclopedia.wxml'), 'utf8');
  expect(wxml).toContain('该筛选组合下暂无鸟种');
  page.onPickRegion({ currentTarget: { dataset: { region: '全部' } } });
  page.onPickSeason({ currentTarget: { dataset: { season: '全部' } } });
  expect(page.data.count).toBe(page.data.birds.length);
});

it('区域分组结构：观鸟点数随数据源自动跟随，其余组固定 12/11/4/5', () => {
  const { SHENZHEN_BIRDING_SPOTS } = loadModule('miniprogram/utils/birdingSpots');
  page.onLoad({});
  expect(page.data.regionGroups.map(g => g.label)).toEqual(['观鸟点', '山体', '大型公园', '水库', '生境类型']);
  expect(page.data.regionGroups.map(g => g.items.length))
    .toEqual([SHENZHEN_BIRDING_SPOTS.length, 12, 11, 4, 5]);
});

it('区域摘要：无观鸟点记录的种按生境展示（不再误标全市公园绿地）', () => {
  page.onLoad({});
  const pick = (n) => page.data.birds.find(b => b.name === n);
  expect(pick('黑腹滨鹬').regionText).toContain('前海湾滨海公园');  // 沿海鸻鹬:扩容后有真实观鸟点归属(全覆盖后生境兜底分支不再触发)
  expect(pick('灰树鹊').regionText).toContain('梧桐山风景区');  // 山鸟:扩容后有真实观鸟点归属
  expect(pick('黑脸琵鹭').regionText).toContain('深圳湾公园'); // 有观鸟点记录仍显示点名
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

it('下拉选项区可滚动（限高 + 内部滚动）', () => {
  const fs = require('fs'), path = require('path');
  const wxss = fs.readFileSync(path.join(__dirname, '../../../miniprogram/pages/bird-encyclopedia/bird-encyclopedia.wxss'), 'utf8');
  const block = wxss.match(/\.picker-options\s*\{([^}]*)\}/)[1];
  expect(block).toContain('max-height');
  expect(block).toContain('overflow-y: auto');
});

it('弹层与地图页同款：限高可滚动 + 图片预览与错误回退', () => {
  const fs = require('fs'), path = require('path');
  const wxml = fs.readFileSync(path.join(__dirname, '../../../miniprogram/pages/bird-encyclopedia/bird-encyclopedia.wxml'), 'utf8');
  const wxss = fs.readFileSync(path.join(__dirname, '../../../miniprogram/pages/bird-encyclopedia/bird-encyclopedia.wxss'), 'utf8');
  expect(wxml).toContain('previewBirdImage');
  expect(wxml).toContain('onImageError');
  const modal = wxss.match(/\.bird-detail-modal\s*\{([^}]*)\}/)[1];
  expect(modal).toContain('max-height: 85vh');
  expect(modal).toContain('overflow-y: auto');
  expect(modal).toContain('box-sizing: border-box');
  const desc = wxss.match(/\.bird-description\s*\{([^}]*)\}/)[1];
  expect(desc).toContain('overflow-y: auto');
});

it('画眉详情不再显示白鹭图：无实拍图走占位块', () => {
  page.onLoad({});
  page.onBirdTap({ currentTarget: { dataset: { name: '画眉' } } });
  expect(page.data.currentBird.imageUrl).toBe('');
  const fs = require('fs'), path = require('path');
  const wxml = fs.readFileSync(path.join(__dirname, '../../../miniprogram/pages/bird-encyclopedia/bird-encyclopedia.wxml'), 'utf8');
  expect(wxml).toContain('bird-image-placeholder');
});

it('大全页本地记录无实拍图：从百科补图片并标注来源', () => {
  config.CONFIG.cloudEnabled = true; config.CONFIG.cloudEnvId = 'env-1';
  wx.cloud.callFunction.mockImplementation((opts) => {
    if (opts && opts.name === 'getBirdEncyclopedia' && opts.success) {
      opts.success({ result: { found: true, title: '画眉',
        imageUrl: 'https://example.com/huamei.jpg', abstract: '画眉摘要。',
        scientificName: 'Garrulax canorus', sourceUrl: 'https://baike.baidu.com/item/x' } });
    }
  });
  page.onLoad({});
  page.onBirdTap({ currentTarget: { dataset: { name: '画眉' } } });
  expect(page.data.currentBird.imageUrl).toBe('https://example.com/huamei.jpg');
  expect(page.data.currentBird.imageFromBaike).toBe(true);
});

it('点鹗：以别名「鱼鹰」查百科，展示名仍为鹗', () => {
  config.CONFIG.cloudEnabled = true; config.CONFIG.cloudEnvId = 'env-1';
  wx.cloud.callFunction.mockImplementation((opts) => {
    if (opts && opts.name === 'getBirdEncyclopedia' && opts.success) {
      opts.success({ result: { found: true, title: '鹗', abstract: '鹗是猛禽。',
        imageUrl: 'https://example.com/osprey.jpg', scientificName: 'Pandion haliaetus',
        sourceUrl: 'https://baike.baidu.com/item/x' } });
    }
  });
  page.onLoad({});
  page.onBirdTap({ currentTarget: { dataset: { name: '鹗' } } });
  expect(wx.cloud.callFunction).toHaveBeenCalledWith(expect.objectContaining({
    name: 'getBirdEncyclopedia', data: { name: '鱼鹰' } }));
  expect(page.data.currentBird.species).toBe('鹗');
  expect(page.data.currentBird.fromBaike).toBe(true);
});

it('大全页：黑脸琵鹭从核验录音的叫声处开始播放', () => {
  page.onLoad({});
  page.onBirdTap({ currentTarget: { dataset: { name: '黑脸琵鹭' } } });
  expect(page.data.currentBird.sound.source).toBe('xeno-canto');
  page.toggleBirdSound();
  const audio = wx.createInnerAudioContext.mock.results[0].value;
  expect(audio.startTime).toBe(26.8);
});

it('大全页叫声：点画眉播放 Commons 链接，关闭停止', () => {
  page.onLoad({});
  page.onBirdTap({ currentTarget: { dataset: { name: '画眉' } } });
  expect(page.data.currentBird.sound).toBeTruthy();
  page.toggleBirdSound();
  const audio = wx.createInnerAudioContext.mock.results[0].value;
  expect(audio.src).toMatch(/^https:\/\//);
  expect(audio.play).toHaveBeenCalled();
  expect(page.data.isSoundPlaying).toBe(true);
  page.closeDetail();
  expect(audio.stop).toHaveBeenCalled();
});

// ---- 分享卡与 species 深链（2026-12-16）----

it('深链 species 命中本地记录时直接弹出该鸟详情', () => {
  page.onLoad({ species: '黑脸琵鹭' });
  expect(page.data.showDetail).toBe(true);
  expect(page.data.currentBird.species).toBe('黑脸琵鹭');
});

it('深链 species 白名单外不弹层', () => {
  page.onLoad({ species: '不存在的鸟名字' });
  expect(page.data.showDetail).toBe(false);
});

it('深链 species 无本地记录的名单内鸟种：云关时降级复制百科链接', () => {
  page.onLoad({ species: '普通鸬鹚' });
  expect(wx.setClipboardData).toHaveBeenCalled();
  expect(page.data.showDetail).toBe(false);
});

it('详情态分享为鸟种卡（名+学名）带深链；默认态为大全省广', () => {
  page.onLoad({});
  page.onBirdTap({ currentTarget: { dataset: { name: '黑脸琵鹭' } } });
  const share = page.onShareAppMessage();
  expect(share.title).toBe('黑脸琵鹭 · Platalea minor');
  expect(share.path).toBe(`/pages/bird-encyclopedia/bird-encyclopedia?species=${encodeURIComponent('黑脸琵鹭')}`);
  page.closeDetail();
  const fallback = page.onShareAppMessage();
  expect(fallback.title).toBe('深圳鸟类大全 · 116 种');
  expect(fallback.path).toBe('/pages/bird-encyclopedia/bird-encyclopedia');
});

it('onShareTimeline：详情态 query 带 species，默认态为空', () => {
  page.onLoad({});
  page.onBirdTap({ currentTarget: { dataset: { name: '黑脸琵鹭' } } });
  expect(page.onShareTimeline().query).toBe(`species=${encodeURIComponent('黑脸琵鹭')}`);
  page.closeDetail();
  expect(page.onShareTimeline().query).toBe('');
});

it('详情弹层有 open-type=share 分享按钮入口', () => {
  const fs = require('fs'), path = require('path');
  const wxml = fs.readFileSync(path.join(__dirname, '../../../miniprogram/pages/bird-encyclopedia/bird-encyclopedia.wxml'), 'utf8');
  expect(wxml).toContain('open-type="share"');
});

// ---- F 紧凑名录改版(2026-12-17 设计稿)----

it('搜索:中文名子串过滤,清空恢复全量,与季节/区域叠加', () => {
  page.onLoad({});
  page.onSearchInput({ detail: { value: '琵鹭' } });
  expect(page.data.searchKeyword).toBe('琵鹭');
  const names = page.data.filtered.map(b => b.name);
  expect(names).toContain('黑脸琵鹭');
  expect(names).not.toContain('普通鸬鹚');
  expect(page.data.count).toBe(names.length);
  page.onSearchInput({ detail: { value: '' } });
  expect(page.data.count).toBe(page.data.birds.length);
  // 与季节叠加:搜「鹬」+ 冬候鸟,结果全部为冬候鸟且名含「鹬」
  page.onSearchInput({ detail: { value: '鹬' } });
  page.onPickSeason({ currentTarget: { dataset: { season: '冬候鸟' } } });
  expect(page.data.filtered.length).toBeGreaterThan(0);
  expect(page.data.filtered.every(b => b.residency === '冬候鸟' && b.name.includes('鹬'))).toBe(true);
});

it('入口 chips:观鸟地图/推荐观鸟点 navigateTo(index 非 tab 页)', () => {
  page.goMap();
  page.goSpots();
  expect(wx.navigateTo).toHaveBeenCalledWith({ url: '/pages/index/index' });
  expect(wx.navigateTo).toHaveBeenCalledWith({ url: '/pages/birding-spots/birding-spots' });
});

it('名录行渲染守卫:无实拍图走首字色块,全文不出现 default-bird 冒名', () => {
  page.onLoad({});
  const fs = require('fs'), path = require('path');
  const wxml = fs.readFileSync(path.join(__dirname, '../../../miniprogram/pages/bird-encyclopedia/bird-encyclopedia.wxml'), 'utf8');
  expect(wxml).not.toContain('default-bird');
  // 行模板:缩略块无图分支渲染种名首字
  expect(wxml).toContain('row-thumb-letter');
  expect(wxml).toContain('row-thumb');
});

// ---- 终审修复(2026-12-17 审查)----

it('终审:goMap 进地图前清 selectedSpot,不带入上次的点位定位', () => {
  page.onLoad({});
  wx.setStorageSync('selectedSpot', '深圳湾公园');
  page.goMap();
  expect(wx.__storage.has('selectedSpot')).toBe(false);
});

it('终审:tab 标题与导航绿对齐(图鉴 #1e6b45,与我的页一致)', () => {
  const fs = require('fs'), path = require('path');
  const json = JSON.parse(fs.readFileSync(path.join(__dirname, '../../../miniprogram/pages/bird-encyclopedia/bird-encyclopedia.json'), 'utf8'));
  expect(json.navigationBarTitleText).toBe('图鉴');
  expect(json.navigationBarBackgroundColor).toBe('#1e6b45');
});

it('onShow 消费 pendingEncyclopediaSpecies：弹该种详情并移除键（学堂完成页一次性交接）', () => {
  wx.setStorageSync('pendingEncyclopediaSpecies', '黑脸琵鹭');
  page.onShow();
  expect(page.data.showDetail).toBe(true);
  const name = page.data.currentBird.species || page.data.currentBird.name;
  expect(name).toBe('黑脸琵鹭');
  expect(wx.getStorageSync('pendingEncyclopediaSpecies')).toBeFalsy(); // 一次性消费
});
