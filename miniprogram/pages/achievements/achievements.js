const schoolData = require('../../utils/school-data');
const pointsSystem = require('../../utils/points-system');

Page({
  data: {
    badges: [],
    titles: [],
    titleIcon: '🎓',
    schoolCorrectTotal: 0,
    level: 1,
    completedLevels: 0,
    totalTopics: 6,
    totalLevels: 13,
    totalBadges: 10
  },

  onShow() {
    this.loadAchievements();
  },

  loadAchievements() {
    const progress = schoolData.getProgress();

    // 徽章映射：6 个研学章 + 4 个基础课程归档章
    const badgeMap = {
      'prep-master': { name: '行前准备达人', icon: '🎒', desc: '完成行前准备' },
      'hab-wetland-master': { name: '湿地海岸使者', icon: '🌊', desc: '完成湿地海岸研学' },
      'hab-mangrove-master': { name: '红树林卫士', icon: '🍃', desc: '完成红树林研学' },
      'hab-reservoir-master': { name: '水库湖泊观察员', icon: '💧', desc: '完成水库湖泊研学' },
      'hab-forest-master': { name: '山林观鸟人', icon: '⛰️', desc: '完成山地林区研学' },
      'hab-park-master': { name: '公园观鸟人', icon: '🏞️', desc: '完成城市公园绿地研学' },
      'equipment-master': { name: '装备达人', icon: '🔭', desc: '基础课程·装备篇（已归档）' },
      'safety-master': { name: '安全卫士', icon: '🛡️', desc: '基础课程·安全篇（已归档）' },
      'behavior-master': { name: '观鸟使者', icon: '🍃', desc: '基础课程·行为篇（已归档）' },
      'advanced-master': { name: '进阶专家', icon: '✈️', desc: '基础课程·进阶篇（已归档）' }
    };

    // 归档徽章（迁移老玩家的旧章徽章）+ 新章徽章合并上墙，老玩家徽章墙不缩水
    const archivedBadges = (progress.archived && progress.archived.badges) || [];
    const allBadgeKeys = [...archivedBadges, ...progress.badges];
    const badges = allBadgeKeys.map(bid => badgeMap[bid] || { name: bid, icon: '🏅', desc: '' });

    // 称号计算（共用算法，见 school-data.getRankTitle）
    const rank = schoolData.getRankTitle(progress.completedLevels.length);

    // 进度分母按 v2 结构（13 关/6 章）派生
    const totalLevels = schoolData.LEVELS.length;
    const totalTopics = schoolData.TOPICS.length;
    const progressPercent = Math.min(100, Math.round((progress.completedLevels.length / totalLevels) * 100));

    // 称号奖励：初始称号「观鸟学徒」不发分也不写 previous-title；
    // 仅升级到更高称号且与 previous-title 不同时发 50 分（老用户已领过的靠 dedup key 幂等）
    if (rank.title !== '观鸟学徒' && wx.getStorageSync('previous-title') !== rank.title) {
      pointsSystem.addPoints(`title:${rank.title}`, 50);
      wx.setStorageSync('previous-title', rank.title);
    }

    this.setData({
      badges,
      titles: [rank.title],
      titleIcon: rank.icon,
      schoolCorrectTotal: progress.totalScore,
      level: rank.level,
      completedLevels: progress.completedLevels.length,
      totalLevels,
      totalTopics,
      totalBadges: Object.keys(badgeMap).length,
      progressPercent,
      currentPoints: pointsSystem.getCurrentPoints(),
      totalEarned: pointsSystem.getTotalEarned()
    });
  },

  goToAvatarShop() {
    wx.navigateTo({
      url: '/pages/avatar-shop/avatar-shop'
    });
  },

  generatePoster() {
    // 防抖：生成中忽略重复触发，避免快速双击引发两次生成与两次保存授权弹窗
    if (this._generating) return;
    this._generating = true;

    // 显示加载中
    wx.showLoading({ title: '生成海报中...' });

    const query = wx.createSelectorQuery();
    query.select('#poster-canvas').fields({ node: true, size: true }).exec((res) => {
      const entry = res && res[0];
      const node = entry && entry.node;
      if (!node) { this._generating = false; wx.hideLoading(); wx.showToast({ title: '生成失败', icon: 'none' }); return; }
      const info = wx.getWindowInfo();
      const dpr = (info && info.pixelRatio) || 2;
      node.width = info.windowWidth * dpr;
      node.height = info.windowHeight * 0.8 * dpr;
      const ctx = node.getContext('2d');
      this.__lastPosterCtx = ctx;
      ctx.scale(dpr, dpr);
      this.drawPoster(ctx, info.windowWidth, info.windowHeight * 0.8);
      wx.canvasToTempFilePath({
        canvas: node,
        x: 0,
        y: 0,
        width: node.width,
        height: node.height,
        destWidth: node.width,
        destHeight: node.height,
        success: (r) => this.savePoster(r.tempFilePath),
        fail: (e) => {
          const msg = (e && e.errMsg) || '未知错误';
          console.error('canvasToTempFilePath fail:', msg);
          this._generating = false; wx.hideLoading();
          wx.showModal({ title: '生成失败', content: msg, showCancel: false });
        }
      });
    });
  },

  drawPoster(ctx, w, h) {
    // 背景
    ctx.fillStyle = '#f0f8f4';
    ctx.fillRect(0, 0, w, h);

    // 标题栏
    ctx.fillStyle = '#2e8b57';
    ctx.fillRect(0, 0, w, 170);

    // 标题
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 40px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('🏆 我的成就', w / 2, 70);

    // 称号图标与名称
    ctx.font = '60px sans-serif';
    ctx.fillText(this.data.titleIcon, w / 2, 138);

    ctx.font = 'bold 36px sans-serif';
    ctx.fillStyle = '#2c3e50';
    ctx.fillText(this.data.titles[0], w / 2, 205);

    // 统计信息
    ctx.fillStyle = '#333';
    ctx.font = '28px sans-serif';
    ctx.fillText(`已完成 ${this.data.completedLevels} 关 | 获得 ${this.data.badges.length} 枚徽章`, w / 2, 252);

    // 徽章区域（整体上收，为底部两行留出空间）
    const badgeStartX = 50;
    const badgeY = 316;
    const badgeSpacing = (w - 100) / Math.max(this.data.badges.length, 1);

    this.data.badges.forEach((badge, index) => {
      const x = badgeStartX + index * badgeSpacing;
      // 徽章圆形底
      ctx.fillStyle = '#ffc107';
      ctx.beginPath();
      ctx.arc(x + badgeSpacing / 2, badgeY, 44, 0, 2 * Math.PI);
      ctx.fill();

      // 徽章图标
      ctx.fillStyle = '#333';
      ctx.font = '46px sans-serif';
      ctx.fillText(badge.icon, x + badgeSpacing / 2, badgeY + 14);

      // 徽章名称
      ctx.font = '20px sans-serif';
      ctx.fillText(badge.name, x + badgeSpacing / 2, badgeY + 72);
    });

    // 总获得积分（底部两行随画布高度 h 排布，小屏 h≥480 也不截断）
    ctx.fillStyle = '#2e8b57';
    ctx.font = 'bold 30px sans-serif';
    ctx.fillText(`总获得积分: ${this.data.totalEarned}`, w / 2, h - 56);

    // 底部落款
    ctx.fillStyle = '#888';
    ctx.font = '20px sans-serif';
    ctx.fillText('深圳观鸟记', w / 2, h - 16);
  },

  savePoster(filePath) {
    wx.hideLoading();
    // 开发者工具模拟器不支持写真实相册（saveImageToPhotosAlbum 必失败），提前给出友好提示
    const device = wx.getDeviceInfo && wx.getDeviceInfo();
    if (device && device.platform === 'devtools') {
      this._generating = false;
      wx.showModal({
        title: '模拟器不支持保存相册',
        content: '开发者工具模拟器无法写入手机相册，请使用预览二维码在真机上测试保存功能。',
        showCancel: false
      });
      return;
    }
    wx.saveImageToPhotosAlbum({
      filePath,
      success: () => {
        this._generating = false;
        wx.showToast({
          title: '海报已保存到相册',
          icon: 'success'
        });
      },
      fail: (e) => {
        this._generating = false;
        const msg = (e && e.errMsg) || '未知错误';
        console.error('saveImageToPhotosAlbum fail:', msg);
        if (/auth deny|authorize/i.test(msg)) {
          wx.showModal({
            title: '需要相册权限',
            content: '请在设置中开启相册权限后重试',
            success: (res) => { if (res.confirm) wx.openSetting(); }
          });
        } else {
          wx.showModal({ title: '保存失败', content: msg, showCancel: false });
        }
      }
    });
  }
});
