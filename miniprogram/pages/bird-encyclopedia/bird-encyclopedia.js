// 深圳鸟类大全：100+ 条已背书名录，居留型 × 区域双维筛选，点鸟种出详情。
const { SIBIAO_BIRDS } = require('../../utils/shenzhenBirds');
const { SHENZHEN_BIRDING_SPOTS } = require('../../utils/birdingSpots');
const { buildSpeciesRegions, regionsOf, filterBirds, HABITATS } = require('../../utils/birdEncyclopedia');
const { isCloudEnabled } = require('../../utils/config');
const { realBirdObservations } = require('../../utils/birdData');

const RESIDENCY_TABS = ['全部', '留鸟', '冬候鸟', '夏候鸟', '旅鸟'];

Page({
  data: {
    residencyTabs: RESIDENCY_TABS,
    residencyFilter: '全部',
    regionChips: ['全部'],
    spotRegionChips: [],
    habitatChips: [],
    regionFilter: '全部',
    residencyPickerOpen: false,
    regionPickerOpen: false,
    birds: [],
    filtered: [],
    count: 0,
    showDetail: false,
    currentBird: {}
  },

  onLoad() {
    const regionMap = buildSpeciesRegions();
    const classMap = { 留鸟: 'badge-resident', 冬候鸟: 'badge-winter', 夏候鸟: 'badge-summer', 旅鸟: 'badge-passage' };
    const birds = SIBIAO_BIRDS.map((bird) => {
      const regions = regionsOf(bird.name, regionMap);
      return { ...bird, regions, regionText: regions.join(' · '), residencyClass: classMap[bird.residency] || '' };
    });
    // 区域下拉两段：观鸟点（6）+ 生境类型（5）
    const spotRegionChips = SHENZHEN_BIRDING_SPOTS.map((spot) => spot.name);
    const regionChips = ['全部'].concat(spotRegionChips, HABITATS);
    this.setData({
      birds, filtered: birds, count: birds.length,
      regionChips, spotRegionChips, habitatChips: HABITATS
    });
  },

  /** 下拉选择器：先类型后区域，开合互斥（选类型时收区域，反之亦然） */
  onToggleResidencyPicker() {
    this.setData({
      residencyPickerOpen: !this.data.residencyPickerOpen,
      regionPickerOpen: false
    });
  },

  onToggleRegionPicker() {
    this.setData({
      regionPickerOpen: !this.data.regionPickerOpen,
      residencyPickerOpen: false
    });
  },

  onPickResidency(e) {
    this.setData({
      residencyFilter: e.currentTarget.dataset.residency,
      residencyPickerOpen: false
    });
    this.applyFilter();
  },

  onPickRegion(e) {
    this.setData({
      regionFilter: e.currentTarget.dataset.region,
      regionPickerOpen: false
    });
    this.applyFilter();
  },

  applyFilter() {
    const filtered = filterBirds(this.data.birds, {
      residency: this.data.residencyFilter,
      region: this.data.regionFilter
    });
    this.setData({ filtered, count: filtered.length });
  },

  /**
   * 点鸟种：本地记录命中 → 记录详情；未命中 → 百科合成；云不可用 → 复制链接降级。
   * 百科卡无来源观鸟点，元信息字段全空（行按空隐藏，不造假——与地图页口径一致）。
   */
  onBirdTap(e) {
    const name = e.currentTarget.dataset.name;
    if (!name) return;
    const local = realBirdObservations.find((bird) => bird.species === name || bird.commonName === name);
    if (local) {
      this.setData({ showDetail: true, currentBird: local });
      return;
    }
    this.loadBaikeDetail(name);
  },

  loadBaikeDetail(name) {
    if (!(isCloudEnabled() && wx.cloud && wx.cloud.callFunction)) {
      this.fallbackClipboard(name);
      return;
    }
    wx.cloud.callFunction({
      name: 'getBirdEncyclopedia',
      data: { name },
      success: (res) => {
        const result = res && res.result;
        if (result && result.found) {
          this.setData({
            showDetail: true,
            currentBird: {
              species: name,
              commonName: result.title || name,
              scientificName: result.scientificName || '',
              description: result.abstract || '',
              imageUrl: result.imageUrl || '',
              fromBaike: true,
              sourceUrl: result.sourceUrl,
              locationName: '',
              habitat: '',
              season: '',
              date: '',
              time: '',
              observer: ''
            }
          });
        } else {
          this.fallbackClipboard(name);
        }
      },
      fail: () => this.fallbackClipboard(name)
    });
  },

  /** 百科降级兜底：复制词条链接 */
  fallbackClipboard(name) {
    wx.setClipboardData({ data: `https://baike.baidu.com/item/${encodeURIComponent(name)}` });
    wx.showToast({ title: '已复制百科链接', icon: 'none' });
  },

  closeDetail() {
    this.setData({ showDetail: false, currentBird: {} });
  },

  /** 百科来源行：复制原文链接 */
  copyBaikeSource() {
    const bird = this.data.currentBird;
    if (bird && bird.sourceUrl) {
      wx.setClipboardData({ data: bird.sourceUrl });
      wx.showToast({ title: '已复制原文链接', icon: 'none' });
    }
  }
});
