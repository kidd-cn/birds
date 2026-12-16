// pages/navigation/navigation.js — 首页 tab:D 数据工作台
const birdingSpots = require('../../utils/birdingSpots');
const { SIBIAO_BIRDS } = require('../../utils/shenzhenBirds');

// 时令问候:按月文案(12 档)
const MONTH_GREETINGS = {
  1: '1 月 · 冬候鸟越冬期',
  2: '2 月 · 冬候鸟仍聚湾区',
  3: '3 月 · 候鸟北迁启动',
  4: '4 月 · 过境高峰期',
  5: '5 月 · 夏候鸟抵达',
  6: '6 月 · 留鸟繁殖季',
  7: '7 月 · 盛夏观林鸟',
  8: '8 月 · 初秋先遣部队',
  9: '9 月 · 秋迁序幕拉开',
  10: '10 月 · 冬候鸟先头抵达',
  11: '11 月 · 冬候鸟高峰将至',
  12: '12 月 · 冬候鸟季 · 深圳湾正值高峰'
};

Page({
  data: {
    headerPadTop: 44,   // px,沉浸头避让状态栏(取值 statusBarHeight,缺省兜底)
    greeting: '',
    totalSpeciesCount: 0,   // 图鉴全量鸟种数(数据源长度)
    totalSpotCount: 0,      // 观鸟点点位数(数据源长度)
    mapCenter: { latitude: 22.52, longitude: 113.99 },   // 兜底,onLoad 后取六点质心
    spotPreview: [],    // 前 2 点:{name, habitat, specialCount, specialName}
    spotMarkers: [],    // 真地图缩略图标记(6 点)
    spotTotal: 0
  },

  onLoad() {
    this.loadHeaderPad();
    const month = new Date().getMonth() + 1;
    this.setData({ greeting: this.greetingFor(month) });
    this.loadSpotPreview();
  },

  /** 沉浸头避让:statusBarHeight 单位 px,拿不到时兜底 44 */
  loadHeaderPad() {
    if (typeof wx.getWindowInfo !== 'function') return;   // 旧基础库无此 API,兜底 44
    const info = wx.getWindowInfo();
    const pad = (info && info.statusBarHeight) || 44;
    this.setData({ headerPadTop: pad });
  },

  /** 首页分享卡(无处理器则转发菜单不显示) */
  onShareAppMessage() {
    return { title: this.data.greeting || '深圳观鸟记', path: '/pages/navigation/navigation' };
  },

  greetingFor(month) {
    return MONTH_GREETINGS[month] || '深圳观鸟正当时';
  },

  loadSpotPreview() {
    const list = birdingSpots.SHENZHEN_BIRDING_SPOTS;
    this.setData({
      // 统计瓷砖:图鉴全量鸟种数 / 观鸟点点位数(均取数据源长度,增减自动跟随)
      totalSpeciesCount: SIBIAO_BIRDS.length,
      totalSpotCount: list.length,
      // 默认视野:六点质心 + 放宽 scale,保证开屏即见全部观鸟点
      mapCenter: {
        latitude: list.reduce((a, s) => a + s.coordinates.latitude, 0) / list.length,
        longitude: list.reduce((a, s) => a + s.coordinates.longitude, 0) / list.length
      },
      spotPreview: list.slice(0, 2).map((s) => ({
        name: s.name,
        habitat: s.habitat || '',
        specialCount: (s.special_species || []).length,
        specialName: (s.special_species || [])[0] || ''
      })),
      spotTotal: list.length,
      // 真地图缩略图:原生 map + label 首字标记(与 index buildSpotMarkers 同款,无图标资源)
      spotMarkers: list.map((s, i) => ({
        id: i + 1,
        latitude: s.coordinates.latitude,
        longitude: s.coordinates.longitude,
        width: 18,
        height: 18,
        label: {
          content: s.name.charAt(0),
          color: '#ffffff',
          fontSize: 12,
          bgColor: '#175635',
          borderColor: '#ffffff',
          borderWidth: 1,
          borderRadius: 5,
          padding: 4
        }
      }))
    });
  },

  /** 统计瓷砖:实际记录鸟种数 → 图鉴 tab(tab 页必须 switchTab) */
  goGuide() { wx.switchTab({ url: '/pages/bird-encyclopedia/bird-encyclopedia' }); },
  goSoundGame() { wx.navigateTo({ url: '/pages/activities/sound-game' }); },
  goIdentification() { wx.navigateTo({ url: '/pages/activities/identification-game' }); },
  goCheckIn() { wx.navigateTo({ url: '/pages/activities/check-in' }); },
  goQuiz() { wx.navigateTo({ url: '/pages/activities/knowledge-quiz' }); },
  goSpots() { wx.navigateTo({ url: '/pages/birding-spots/birding-spots' }); },
  goBirdIntro() { wx.navigateTo({ url: '/pages/bird-intro/bird-intro' }); },

  /** 点地图标记:直达该观鸟点详情 */
  onMarkerTap(e) {
    const markerId = e && e.detail && e.detail.markerId;
    const list = birdingSpots.SHENZHEN_BIRDING_SPOTS;
    const spot = list.find((s, i) => i + 1 === markerId);
    if (!spot) return;
    wx.navigateTo({ url: `/pages/birding-spots/birding-spots?spot=${encodeURIComponent(spot.name)}` });
  },

  /** 点速览区观鸟点行:与地图标记同一详情链路 */
  onSpotTap(e) {
    const name = e && e.currentTarget && e.currentTarget.dataset.name;
    if (!name) return;
    wx.navigateTo({ url: `/pages/birding-spots/birding-spots?spot=${encodeURIComponent(name)}` });
  }
});
