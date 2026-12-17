// pages/navigation/navigation.js
const pointsSystem = require('../../utils/points-system');
const avatarSystem = require('../../utils/avatar-system');
const schoolData = require('../../utils/school-data');
const { SHENZHEN_BIRDING_SPOTS } = require('../../utils/birdingSpots');

Page({

  /**
   * 页面的初始数据
   */
  data: {
    currentPoints: 0,
    rankTitle: '',
    rankIcon: '🎓',
    equippedAvatarName: '',
    spotCount: SHENZHEN_BIRDING_SPOTS.length
  },

  /**
   * 生命周期函数--监听页面加载
   */
  onLoad(options) {
    // 订阅积分与头像变化，实时刷新首页状态条
    this._unsub1 = pointsSystem.onChange(() => this.refreshStatusBar());
    this._unsub2 = avatarSystem.onChange(() => this.refreshStatusBar());
  },

  /**
   * 刷新顶部用户状态条（积分 / 称号 / 已装备头像昵称）
   */
  refreshStatusBar() {
    const progress = schoolData.getProgress();
    const rank = schoolData.getRankTitle(progress.completedLevels.length);
    this.setData({
      currentPoints: pointsSystem.getCurrentPoints(),
      rankTitle: rank.title,
      rankIcon: rank.icon,
      equippedAvatarName: avatarSystem.getEquippedAvatar().name
    });
  },

  /**
   * 前往头像商店
   */
  goToAvatarShop() {
    wx.navigateTo({
      url: '/pages/avatar-shop/avatar-shop'
    });
  },

  /**
   * 前往我的成就页面
   */
  goToAchievements() {
    wx.navigateTo({
      url: '/pages/achievements/achievements'
    });
  },

  /**
   * 前往地图页面
   */
  goToMap() {
    wx.removeStorageSync('selectedSpot');
    wx.navigateTo({
      url: '../index/index'
    });
  },

  /**
   * 前往观鸟点页面
   */
  goToBirdingSpots() {
    wx.navigateTo({
      url: '../birding-spots/birding-spots'
    });
  },

  /**
   * 前往活动中心页面
   */
  goToActivityCenter() {
    wx.navigateTo({
      url: '../activities/activity-center'  // 导航到统一的活动中心页面
    });
  },

  /**
   * 前往观鸟学堂
   */
  goToSchool() {
    wx.navigateTo({
      url: '../birding-school/school-home/school-home'
    });
  },

  /**
   * 前往深圳鸟类大全(tabBar 注册后图鉴为 tab 页,只能 switchTab)
   */
  goToBirdEncyclopedia() {
    wx.switchTab({
      url: '/pages/bird-encyclopedia/bird-encyclopedia'
    });
  },

  /**
   * 前往「深圳鸟类概览」介绍页(关于深圳鸟类卡入口)
   */
  goBirdIntro() {
    wx.navigateTo({
      url: '/pages/bird-intro/bird-intro'
    });
  },

  /**
   * 生命周期函数--监听页面初次渲染完成
   */
  onReady() {

  },

  /**
   * 生命周期函数--监听页面显示
   */
  onShow() {
    this.refreshStatusBar();
  },

  /**
   * 生命周期函数--监听页面隐藏
   */
  onHide() {

  },

  /**
   * 生命周期函数--监听页面卸载
   */
  onUnload() {
    if (this._unsub1) this._unsub1();
    if (this._unsub2) this._unsub2();
  },

  /**
   * 页面相关事件处理函数--监听用户下拉动作
   */
  onPullDownRefresh() {

  },

  /**
   * 页面上拉触底事件的处理函数
   */
  onReachBottom() {

  },

  /**
   * 用户点击右上角分享
   */
  onShareAppMessage() {
    return {
      title: '深圳观鸟记',
      path: '/pages/navigation/navigation'
    };
  }
});
