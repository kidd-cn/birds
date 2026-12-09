// pages/activities/check-in.js
const pointsSystem = require('../../utils/points-system');
const { formatLocalDate, getRelativeLocalDate, getEffectiveStreak } = require('../../utils/date-utils');

Page({
  data: {
    todayCheckedIn: false,
    consecutiveDays: 0,
    totalCheckIns: 0,
    streakMessage: '',
    showSuccess: false,
    checkInPoints: 0
  },

  onLoad() {
    this.loadCheckInData();
  },

  onShow() {
    this.loadCheckInData();
  },

  /**
   * 读取并校验 checkInData 存储；形状不对时返回默认值，不信任损坏数据。
   */
  readCheckInData() {
    const stored = wx.getStorageSync('checkInData');
    const valid = stored
      && typeof stored === 'object'
      && Array.isArray(stored.checkInDates)
      && Number.isFinite(stored.totalCheckIns)
      && Number.isFinite(stored.consecutiveDays);

    if (valid) {
      return stored;
    }

    return {
      lastCheckInDate: '',
      consecutiveDays: 0,
      totalCheckIns: 0,
      checkInDates: []
    };
  },

  loadCheckInData() {
    const checkInData = this.readCheckInData();

    const today = formatLocalDate();
    const todayCheckedIn = checkInData.checkInDates.includes(today);

    // 计算签到积分（每天签到得10积分）
    const checkInPoints = checkInData.totalCheckIns * 10;

    this.setData({
      todayCheckedIn: todayCheckedIn,
      consecutiveDays: getEffectiveStreak(checkInData.lastCheckInDate, checkInData.consecutiveDays),
      totalCheckIns: checkInData.totalCheckIns,
      checkInPoints: checkInPoints
    });

    this.updateStreakMessage();
  },

  checkIn() {
    const today = formatLocalDate();
    const checkInData = this.readCheckInData();

    // 以存储为准判断当天是否已签到，不依赖 this.data.todayCheckedIn
    if (checkInData.checkInDates.includes(today)) {
      wx.showToast({
        title: '今天已签到',
        icon: 'none'
      });
      return;
    }

    if (checkInData.lastCheckInDate === getRelativeLocalDate(-1)) {
      checkInData.consecutiveDays += 1;
    } else {
      checkInData.consecutiveDays = 1;
    }

    checkInData.lastCheckInDate = today;
    checkInData.totalCheckIns += 1;

    if (!checkInData.checkInDates.includes(today)) {
      checkInData.checkInDates.push(today);
    }

    wx.setStorageSync('checkInData', checkInData);

    // 累加积分（每次签到+10积分，去重 key 为日期）
    pointsSystem.addPoints(`check-in:${today}`, 10);

    this.setData({
      todayCheckedIn: true,
      consecutiveDays: checkInData.consecutiveDays,
      totalCheckIns: checkInData.totalCheckIns,
      checkInPoints: checkInData.totalCheckIns * 10
    });

    this.updateStreakMessage();
    this.setData({ showSuccess: true });

    setTimeout(() => {
      this.setData({ showSuccess: false });
    }, 2000);

    wx.showToast({
      title: '签到成功！+10积分',
      icon: 'success'
    });
  },

  updateStreakMessage() {
    let message = '';
    if (this.data.consecutiveDays === 0) {
      message = '开始连续签到吧！';
    } else if (this.data.consecutiveDays === 1) {
      message = '第一天签到，加油！';
    } else if (this.data.consecutiveDays < 7) {
      message = `连续签到 ${this.data.consecutiveDays} 天！`;
    } else if (this.data.consecutiveDays < 30) {
      message = `太棒了！连续签到 ${this.data.consecutiveDays} 天！`;
    } else {
      message = `厉害！连续签到 ${this.data.consecutiveDays} 天！`;
    }

    this.setData({ streakMessage: message });
  },

  viewAchievements() {
    wx.navigateTo({
      url: '/pages/achievements/achievements'
    });
  },

  exitCheckIn() {
    wx.navigateBack();
  }
});
