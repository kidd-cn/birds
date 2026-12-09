// app.js
const { isCloudEnabled, getCloudEnvId } = require('./utils/config');

App({
  onLaunch() {
    // 小程序启动时的初始化逻辑
    console.log('App launched');

    const pointsSystem = require('./utils/points-system');
    const avatarSystem = require('./utils/avatar-system');
    pointsSystem.init();
    avatarSystem.init();

    // 初始化云开发
    if (isCloudEnabled() && wx.cloud) {
      wx.cloud.init({ env: getCloudEnvId(), traceUser: true });
    } else {
      console.log('云开发未启用，使用本地数据');
    }
  },

  onShow() {
    // 小程序显示时的逻辑
    console.log('App onShow');
  },

  onHide() {
    // 小程序隐藏时的逻辑
    console.log('App onHide');
  },

  onError(err) {
    console.error('App error:', err);
  },

  // 全局数据
  globalData: {
    userInfo: null,
    birdData: [], // 存储鸟类数据
    hasLocationPermission: false, // 是否有位置权限
  }
});