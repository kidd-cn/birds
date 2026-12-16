// pages/me/me.js — 「我的」tab:个人聚合页(成就 / 活动中心 / 学堂 / 头像商店)
const pointsSystem = require('../../utils/points-system');
const avatarSystem = require('../../utils/avatar-system');
const schoolData = require('../../utils/school-data');

Page({
  data: {
    currentPoints: 0,
    rankTitle: '',
    rankIcon: '🎓',
    equippedAvatarName: ''
  },

  onLoad() {
    // 订阅积分与头像变化,实时刷新 hero
    this._unsub1 = pointsSystem.onChange(() => this.refreshHero());
    this._unsub2 = avatarSystem.onChange(() => this.refreshHero());
  },

  onShow() {
    this.refreshHero();
  },

  refreshHero() {
    const progress = schoolData.getProgress();
    const rank = schoolData.getRankTitle(progress.completedLevels.length);
    this.setData({
      currentPoints: pointsSystem.getCurrentPoints(),
      rankTitle: rank.title,
      rankIcon: rank.icon,
      equippedAvatarName: avatarSystem.getEquippedAvatar().name
    });
  },

  goAchievements() {
    wx.navigateTo({ url: '/pages/achievements/achievements' });
  },

  goActivityCenter() {
    wx.navigateTo({ url: '/pages/activities/activity-center' });
  },

  goSchool() {
    wx.navigateTo({ url: '/pages/birding-school/school-home/school-home' });
  },

  goAvatarShop() {
    wx.navigateTo({ url: '/pages/avatar-shop/avatar-shop' });
  }
});
