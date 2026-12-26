const schoolData = require('../../../utils/school-data');
const pointsSystem = require('../../../utils/points-system');

Page({
  data: {
    topics: [],
    totalCompleted: 0,
    totalTopics: 0,
    currentPoints: 0,
    rank: { title: '观鸟学徒', level: 1, icon: '🎓' },
    resumeLevel: null
  },

  onLoad() {
    // 章节列表统一由 onShow 加载，避免进入页面时 onLoad 与 onShow 重复加载
  },

  onShow() {
    this.loadTopics();
  },

  loadTopics() {
    const progress = schoolData.getProgress();
    const topics = schoolData.getTopics();
    const completed = topics.filter(t => t.status === 'completed').length;

    this.setData({
      topics: topics.map(t => ({
        ...t,
        position: this.getTopicPosition(t.order)
      })),
      totalCompleted: progress.completedLevels.length,
      totalTopics: schoolData.LEVELS.length,
      currentPoints: pointsSystem.getCurrentPoints(),
      rank: schoolData.getRankTitle(progress.completedLevels.length),
      // 续关入口：有进度且未全完成时，一键直达首个未完成关（跳转图鉴/地图断栈后的一键回归）
      resumeLevel: this.getResumeLevel(progress)
    });
  },

  getResumeLevel(progress) {
    const done = progress.completedLevels || [];
    if (done.length === 0 || done.length >= schoolData.LEVELS.length) return null;
    const firstIncomplete = schoolData.LEVELS.find(l => !done.includes(l.id));
    return firstIncomplete ? { id: firstIncomplete.id, name: firstIncomplete.name } : null;
  },

  goResume() {
    if (!this.data.resumeLevel) return;
    wx.navigateTo({
      url: `/pages/birding-school/level-detail/level-detail?levelId=${this.data.resumeLevel.id}`
    });
  },

  getTopicPosition(order) {
    const positions = [
      { top: 80, left: 75 },
      { top: 280, left: 280 },
      { top: 480, left: 75 },
      { top: 680, left: 280 },
      { top: 880, left: 75 },
      { top: 1080, left: 280 }
    ];
    return positions[order - 1] || { top: 80, left: 75 };
  },

  onTopicTap(e) {
    const { topicId } = e.detail;
    const topic = this.data.topics.find(t => t.id === topicId);

    if (topic.status === 'locked') {
      wx.showToast({
        title: '请先完成前一主题',
        icon: 'none'
      });
      return;
    }

    wx.navigateTo({
      url: `/pages/birding-school/topic-detail/topic-detail?topicId=${topicId}`
    });
  }
});