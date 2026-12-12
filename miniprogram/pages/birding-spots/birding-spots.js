// pages/birding-spots/birding-spots.js
const { getAllSpots, matchesSpot } = require('../../utils/birdingSpots');
const { realBirdObservations } = require('../../utils/birdData');

Page({

  /**
   * 页面的初始数据
   */
  data: {
    birdingSpots: [],
    selectedSpot: null,
    activeTab: 'overview',  // 添加活动标签页状态
    parkDetails: {
      overview: {},
      birds: {},
      ecology: {}
    },
    showParkDetails: false  // 控制详情面板显示
  },

  /**
   * 生命周期函数--监听页面加载
   */
  onLoad(options) {
    // 加载观鸟点数据（统一数据源），预计算特色鸟种数量供列表卡片提示行展示
    this.setData({
      birdingSpots: getAllSpots().map(spot => ({
        ...spot,
        specialSpeciesCount: (spot.special_species || []).length
      }))
    });
  },

  /**
   * 选择观鸟点
   */
  selectSpot(e) {
    const spot = this.getSpotFromEvent(e);
    if (!spot) return;

    // Ensure rating is a number when setting selectedSpot
    const spotWithNumericRating = {
      ...spot,
      rating: typeof spot.rating === 'number' ? spot.rating : parseInt(spot.rating) || 0
    };

    this.setData({
      selectedSpot: spotWithNumericRating
    });

    wx.showToast({
      title: `已选择：${spot.name}`,
      icon: 'none'
    });
  },

  /**
   * 查看观鸟点详情
   */
  viewSpotDetail(e) {
    const spot = this.getSpotFromEvent(e);
    if (!spot) return;

    // 使用新方法显示带标签页的公园详情
    const index = e.currentTarget.dataset.index;
    this.showParkDetails(e);
  },

  /**
   * 获取事件中的观鸟点
   */
  getSpotFromEvent(e) {
    const index = e.currentTarget.dataset.index;
    return this.data.birdingSpots[index] || null;
  },

  /**
   * 切换标签页
   */
  switchTab(e) {
    const tab = e.currentTarget.dataset.tab;
    this.setData({
      activeTab: tab
    });
  },

  /**
   * 显示公园详情
   */
  showParkDetails(e) {
    const index = e.currentTarget.dataset.index;
    const spot = this.data.birdingSpots[index];

    // 从现有数据构建公园详情
    const parkDetails = this.buildParkDetails(spot);

    this.setData({
      selectedSpot: parkDetails,
      activeTab: 'overview',  // 默认显示概览
      showParkDetails: true
    });
  },

  /**
   * 隐藏公园详情
   */
  hideParkDetails() {
    this.setData({
      showParkDetails: false,
      selectedSpot: null
    });
  },

  /**
   * 从现有鸟类数据构建公园详情
   */
  buildParkDetails(spot) {
    // 从birdData中提取与此公园相关的鸟类
    const parkBirds = realBirdObservations.filter(bird =>
      matchesSpot(bird.locationName, spot)
    );

    // 提取唯一鸟类品种
    const uniqueBirds = [];
    const speciesSet = new Set();
    parkBirds.forEach(bird => {
      if (!speciesSet.has(bird.species)) {
        uniqueBirds.push(bird);
        speciesSet.add(bird.species);
      }
    });

    // 特色鸟种标签墙：标注名录中每个鸟种在本点是否有观鸟记录
    const specialSpeciesChips = (spot.special_species || []).map(name => {
      const record = realBirdObservations.find(
        r => r.species === name && matchesSpot(r.locationName, spot)
      );
      return { name, hasRecord: !!record, recordId: record ? record.id : null };
    });

    // 构建公园详情对象
    return {
      ...spot,
      rating: typeof spot.rating === 'number' ? spot.rating : parseInt(spot.rating) || 0,  // 确保rating是数字
      birds: uniqueBirds,
      specialSpeciesChips,
      specialSpeciesCount: specialSpeciesChips.length,
      area: spot.area || '未知',
      openingHours: spot.openingHours || '详见公园公告',
      transportation: spot.transportation || '未提供',
      features: spot.features || '未提供',
      bestBirdingTime: spot.bestBirdingTime || '春秋季最佳',
      hotspots: spot.hotspots || '未提供',
      ecology: {
        habitat: spot.ecology?.habitat || '未提供',
        vegetation: spot.ecology?.vegetation || '未提供',
        seasonalFeatures: spot.ecology?.seasonalFeatures || '未提供',
        conservationStatus: spot.ecology?.conservationStatus || '未提供'
      }
    };
  },

  /**
   * 点击特色鸟种标签：有观鸟记录则记下鸟种名前往地图，无记录给出提示
   */
  tapSpeciesChip(e) {
    const index = e.currentTarget.dataset.index;
    const chips = (this.data.selectedSpot && this.data.selectedSpot.specialSpeciesChips) || [];
    const chip = chips[index];

    if (!chip || !chip.hasRecord) {
      // 无观鸟记录：复制百度百科链接（微信 web-view 无法配置第三方业务域名，剪贴板是标准做法）
      if (chip && chip.name) {
        const baikeUrl = `https://baike.baidu.com/item/${encodeURIComponent(chip.name)}`;
        wx.setClipboardData({
          data: baikeUrl,
          success: () => wx.showToast({
            title: '已复制百科链接，请在浏览器打开',
            icon: 'none'
          })
        });
      } else {
        wx.showToast({
          title: '暂无观鸟记录，去现场遇见它',
          icon: 'none'
        });
      }
      return;
    }

    this.goToMap(chip.name);
  },

  /**
   * 前往观鸟地图
   * speciesName（可选）：特色鸟种 chip 跳转时传入的鸟种名；仅当坐标校验
   * 通过后才写入 pendingBirdSpecies（紧邻 redirectTo），坐标缺失路径不写，
   * 避免无效观鸟点把 key 泄漏到下一次启动。WXML 的 bindtap 会把事件对象
   * 作为首参传入，故这里必须用 typeof 校验字符串而非真值判断。
   */
  goToMap(speciesName) {
    const spot = this.data.selectedSpot;
    if (spot && spot.coordinates) {
      const { latitude, longitude } = spot.coordinates;
      const spotPayload = {
        name: spot.name,
        coordinates: { latitude, longitude }
      };

      wx.setStorageSync('selectedSpot', spotPayload);

      if (typeof speciesName === 'string' && speciesName) {
        wx.setStorageSync('pendingBirdSpecies', speciesName);
      }

      wx.redirectTo({
        url: `../index/index?latitude=${latitude}&longitude=${longitude}&spotName=${encodeURIComponent(spot.name)}`
      });
    } else {
      wx.showToast({
        title: '请选择一个观鸟点',
        icon: 'none'
      });
    }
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
      title: '深圳观鸟点推荐',
      path: '/pages/birding-spots/birding-spots'
    };
  }
});