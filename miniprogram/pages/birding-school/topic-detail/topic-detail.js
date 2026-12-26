const schoolData = require('../../../utils/school-data');

Page({
  data: {
    topic: {},
    levels: [],
    anchorSpot: ''
  },

  onLoad(options) {
    const { topicId, keepAnchor } = options;
    // 进章只轮换一次锚定点（onShow 每次触发都跑 loadTopic，不能在那里轮换——
    // 否则进入页面 onLoad+onShow 会连跳两个点，从关卡返回也会换锚）。
    // keepAnchor=1：从关卡完成页「查看主题进度」redirectTo 返回本章，不换锚，保证章内两关共享
    if (!keepAnchor) schoolData.resolveAnchor(topicId);
    this.loadTopic(topicId);
  },

  onShow() {
    if (this.data.topic.id) {
      this.loadTopic(this.data.topic.id);
    }
  },

  loadTopic(topicId) {
    const topic = schoolData.getTopicById(topicId);
    const allLevels = schoolData.getLevelsByTopicId(topicId);
    const progress = schoolData.getProgress();

    const levels = allLevels.map((level, index) => {
      const isUnlocked = index === 0 || progress.completedLevels.includes(allLevels[index - 1].id);
      return {
        ...level,
        unlocked: isUnlocked,
        completed: progress.completedLevels.includes(level.id)
      };
    });

    wx.setNavigationBarTitle({
      title: topic.name
    });

    // 只读当前锚（本次进章已在 onLoad 解析并持久化，章内两关共享）
    const anchorSpot = schoolData.currentAnchor(topicId) || '';
    this.setData({ topic, levels, anchorSpot });
  },


  onLevelTap(e) {
    const { levelId } = e.detail;
    const level = this.data.levels.find(l => l.id === levelId);

    if (!level.unlocked) {
      wx.showToast({
        title: '请先完成上一关',
        icon: 'none'
      });
      return;
    }

    wx.navigateTo({
      url: `/pages/birding-school/level-detail/level-detail?levelId=${levelId}`
    });
  }
});