// pages/navigation/navigation.js — 首页 tab:D 数据工作台
const birdingSpots = require('../../utils/birdingSpots');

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
    spotPreview: [],    // 前 2 点:{name, habitat, specialCount, specialName}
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
      spotPreview: list.slice(0, 2).map((s) => ({
        name: s.name,
        habitat: s.habitat || '',
        specialCount: (s.special_species || []).length,
        specialName: (s.special_species || [])[0] || ''
      })),
      spotTotal: list.length
    });
  },

  goSoundGame() { wx.navigateTo({ url: '/pages/activities/sound-game' }); },
  goIdentification() { wx.navigateTo({ url: '/pages/activities/identification-game' }); },
  goCheckIn() { wx.navigateTo({ url: '/pages/activities/check-in' }); },
  goQuiz() { wx.navigateTo({ url: '/pages/activities/knowledge-quiz' }); },
  goSpots() { wx.navigateTo({ url: '/pages/birding-spots/birding-spots' }); }
});
