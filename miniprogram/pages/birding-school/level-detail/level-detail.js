const schoolData = require('../../../utils/school-data');

Page({
  data: {
    level: {},
    topic: {},
    questions: [],
    currentQuestionIndex: 0,
    answers: [],
    completed: false,
    correctCount: 0,
    showBadge: false,
    jumpBird: '',
    anchorSpot: ''
  },

  onLoad(options) {
    const { levelId } = options;
    this.loadLevel(levelId);
  },

  loadLevel(levelId) {
    const level = schoolData.getLevelById(levelId);
    const topic = level ? schoolData.getTopicById(level.topicId) : null;
    if (!level || !topic) {
      wx.showToast({ title: '关卡不存在', icon: 'none' });
      wx.navigateBack();
      return;
    }
    // 题池抽样：每次进入从该关题池随机抽 3 题（近期去重）
    const questions = schoolData.sampleLevelQuestions(levelId);

    wx.setNavigationBarTitle({
      title: level.name
    });

    this.setData({
      level,
      levelId,  // Store levelId separately
      topic,
      questions,
      currentQuestionIndex: 0,
      answers: [],
      completed: false
    });

    this.clearNextTimer();
    this._answering = false;
  },

  onQuestionAnswer(e) {
    // 防连点：一题已作答且尚未推进时，忽略后续点击，避免 800ms 内重复推进/结算
    if (this._answering) return;
    this._answering = true;

    const { answer } = e.detail;
    const { currentQuestionIndex, answers, questions } = this.data;

    // Store answer keyed by question index
    answers[currentQuestionIndex] = answer;
    this.setData({ answers });

    this._nextTimer = setTimeout(() => {
      this._nextTimer = null;
      this._answering = false;

      if (currentQuestionIndex < questions.length - 1) {
        this.setData({
          currentQuestionIndex: currentQuestionIndex + 1
        });
      } else {
        this.completeLevel();
      }
    }, 800);
  },

  // 清掉尚未触发的切题/结算定时器，避免重进/离开后残留回调改页面状态
  clearNextTimer() {
    if (this._nextTimer) {
      clearTimeout(this._nextTimer);
      this._nextTimer = null;
    }
  },

  onUnload() {
    this.clearNextTimer();
  },

  onImageError() {
    // 题图加载失败时直接隐藏该图（WXML 的 wx:if 判断 image），不换成兜底鸟图
    const { currentQuestionIndex, questions } = this.data;
    if (!questions || !questions[currentQuestionIndex]) return;
    if (questions[currentQuestionIndex].image == null) return;
    this.setData({ [`questions[${currentQuestionIndex}].image`]: null });
  },

  completeLevel() {
    const { levelId, answers, questions } = this.data;
    console.log('completeLevel called:', { levelId, answers });
    // 计分按当次抽中的题目（展示与计分一致）
    const correctCount = schoolData.calculateScore(questions, answers);
    console.log('correctCount:', correctCount);
    const progress = schoolData.completeLevel(levelId, correctCount);

    const topicLevels = schoolData.getLevelsByTopicId(this.data.level.topicId);
    const allCompleted = topicLevels.every(l => progress.completedLevels.includes(l.id));
    const showBadge = allCompleted;

    // 完成页联动：本章 roster 首鸟 → 去图鉴；锚定点 → 去地图（prep 关两者皆无）
    const chapter = schoolData.getTopicById(this.data.level.topicId);
    const chapterBirds = [...new Set((chapter ? chapter.levels : [])
      .flatMap(id => schoolData.getQuestionsByLevelId(id).map(q => q.bird).filter(Boolean)))];

    this.setData({
      completed: true,
      correctCount,
      showBadge,
      totalScore: progress.totalScore,
      accuracy: questions.length > 0 ? Math.round(correctCount / questions.length * 100) : 0,
      jumpBird: chapterBirds[0] || '',
      anchorSpot: this.data.level.anchorSpot || '',
    });
  },

  // 图鉴是 tab 页：switchTab 不带参数，鸟种经一次性 storage 契约交接（图鉴 onShow 消费）
  goToEncyclopedia() {
    if (!this.data.jumpBird) return;
    wx.setStorageSync('pendingEncyclopediaSpecies', this.data.jumpBird);
    wx.switchTab({ url: '/pages/bird-encyclopedia/bird-encyclopedia' });
  },

  goToSpot() {
    if (!this.data.anchorSpot) return;
    wx.navigateTo({
      url: '/pages/birding-spots/birding-spots?spot=' + encodeURIComponent(this.data.anchorSpot)
    });
  },

  goToNextLevel() {
    // 按线性链位置取下一关：与解锁/完成状态无关——重玩已完成章末关同样跨章直达
    // （completeLevel 的 nextLevelId 仅在新解锁时返回，重玩/迁移已完成态会拿不到）
    const chain = schoolData.LEVELS;
    const idx = chain.findIndex(l => l.id === this.data.levelId);
    const next = idx >= 0 && idx + 1 < chain.length ? chain[idx + 1] : null;

    if (next) {
      wx.redirectTo({
        url: `/pages/birding-school/level-detail/level-detail?levelId=${next.id}`
      });
    } else {
      wx.redirectTo({
        url: `/pages/birding-school/topic-detail/topic-detail?topicId=${this.data.level.topicId}`
      });
    }
  },

  goToTopic() {
    // keepAnchor=1：从关卡回到本章不重新轮换锚定点（章内两关共享本次研学地点）
    wx.redirectTo({
      url: `/pages/birding-school/topic-detail/topic-detail?topicId=${this.data.level.topicId}&keepAnchor=1`
    });
  },

  goToAchievements() {
    wx.navigateTo({
      url: '/pages/achievements/achievements'
    });
  }
});