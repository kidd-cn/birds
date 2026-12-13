// 深圳鸟类大全：100+ 条已背书名录，居留型 × 区域双维筛选，点鸟种出详情。
const { SIBIAO_BIRDS } = require('../../utils/shenzhenBirds');
const { SHENZHEN_BIRDING_SPOTS } = require('../../utils/birdingSpots');
const { buildSpeciesRegions, regionsOf, filterBirds, HABITATS, PLACE_GROUPS } = require('../../utils/birdEncyclopedia');
const { isCloudEnabled } = require('../../utils/config');
const { toBaikeQuery } = require('../../utils/baikeQuery');
const { BIRD_SOUNDS } = require('../../utils/birdSounds');
const birdAudio = require('../../utils/birdAudio');
const { realBirdObservations } = require('../../utils/birdData');

const RESIDENCY_TABS = ['全部', '留鸟', '冬候鸟', '夏候鸟', '旅鸟'];

Page({
  data: {
    residencyTabs: RESIDENCY_TABS,
    residencyFilter: '全部',
    regionGroups: [],
    showImagePreview: false,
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
    birdAudio.setStateListener((playing) => this.setData({ isSoundPlaying: playing }));
    const regionMap = buildSpeciesRegions();
    const classMap = { 留鸟: 'badge-resident', 冬候鸟: 'badge-winter', 夏候鸟: 'badge-summer', 旅鸟: 'badge-passage' };
    const birds = SIBIAO_BIRDS.map((bird) => {
      const regions = regionsOf(bird.name, regionMap);
      // 区域摘要：有观鸟点记录显示点名；无记录的种按生境标签展示
      // （不把「全市公园绿地」当兜底摘要——那会与 habitats 自相矛盾）
      const displayRegions = regionMap[bird.name] && regionMap[bird.name].length
        ? regionMap[bird.name]
        : bird.habitats;
      return {
        ...bird,
        regions,
        regionText: displayRegions.join(' · '),
        residencyClass: classMap[bird.residency] || ''
      };
    });
    // 区域下拉分组：观鸟点 / 山体 / 大型公园 / 水库 / 生境类型
    const regionGroups = [
      { label: '观鸟点', items: SHENZHEN_BIRDING_SPOTS.map((spot) => spot.name) }
    ]
      .concat(PLACE_GROUPS.map((g) => ({ label: g.label, items: g.places })))
      .concat([{ label: '生境类型', items: HABITATS }]);
    this.setData({ birds, filtered: birds, count: birds.length, regionGroups });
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
      this.openBirdDetail(local);
      if (local.hasDistinctPhoto === false || !local.imageUrl) {
        this.enrichImageFromBaike(name);
      }
      return;
    }
    this.loadBaikeDetail(name);
  },

  /** 打开鸟种详情：附加鸟鸣数据并复位播放状态 */
  openBirdDetail(bird) {
    this.setData({
      showDetail: true,
      currentBird: { ...bird, sound: BIRD_SOUNDS[bird.species] || null },
      isSoundPlaying: false
    });
  },

  /** 播放/停止当前详情鸟种的叫声 */
  toggleBirdSound() {
    const bird = this.data.currentBird;
    if (!bird || !bird.sound || !bird.sound.url) return;
    const playing = birdAudio.toggle(bird.species, bird.sound.url, bird.sound.startTime);
    this.setData({ isSoundPlaying: playing });
  },

  loadBaikeDetail(name) {
    if (!(isCloudEnabled() && wx.cloud && wx.cloud.callFunction)) {
      this.fallbackClipboard(name);
      return;
    }
    wx.cloud.callFunction({
      name: 'getBirdEncyclopedia',
      data: { name: toBaikeQuery(name) },
      success: (res) => {
        const result = res && res.result;
        if (result && result.found) {
          this.setData({
            showDetail: true,
            isSoundPlaying: false,
            currentBird: {
              species: name,
              sound: BIRD_SOUNDS[name] || null,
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

  /** 无实拍图的本地记录：调百科补图片（仅当详情仍是该鸟种时填充） */
  enrichImageFromBaike(name) {
    if (!(isCloudEnabled() && wx.cloud && wx.cloud.callFunction)) return;
    wx.cloud.callFunction({
      name: 'getBirdEncyclopedia',
      data: { name: toBaikeQuery(name) },
      success: (res) => {
        const result = res && res.result;
        const bird = this.data.currentBird;
        if (result && result.found && result.imageUrl && bird && bird.species === name) {
          this.setData({
            'currentBird.imageUrl': result.imageUrl,
            'currentBird.imageFromBaike': true
          });
        }
      },
      fail: () => {}
    });
  },

  /** 百科降级兜底：复制词条链接 */
  fallbackClipboard(name) {
    wx.setClipboardData({ data: `https://baike.baidu.com/item/${encodeURIComponent(toBaikeQuery(name))}` });
    wx.showToast({ title: '已复制百科链接', icon: 'none' });
  },

  closeDetail() {
    birdAudio.stop();
    this.setData({ showDetail: false, isSoundPlaying: false, currentBird: {} });
  },

  /**
   * 预览鸟类图片：外链走 wx.previewImage，本地包内路径用内置全屏弹层
   * （与地图页弹层同款行为）
   */
  previewBirdImage() {
    const bird = this.data.currentBird;
    if (!bird || !bird.imageUrl) return;
    if (/^https?:\/\//i.test(bird.imageUrl)) {
      wx.previewImage({ urls: [bird.imageUrl], current: bird.imageUrl });
      return;
    }
    this.setData({ showImagePreview: true });
  },

  closeImagePreview() {
    this.setData({ showImagePreview: false });
  },

  /** 图片加载失败：清空图片走占位块（不拿鸟种照片冒充，防张冠李戴） */
  onImageError() {
    const bird = this.data.currentBird;
    if (bird && bird.imageUrl) {
      this.setData({ 'currentBird.imageUrl': '', 'currentBird.hasDistinctPhoto': false });
    }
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
