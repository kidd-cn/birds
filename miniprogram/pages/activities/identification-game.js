// pages/activities/identification-game.js
const pointsSystem = require('../../utils/points-system');
const { buildSpeciesPool, drawRound } = require('../../utils/soundGame');
const { isCloudEnabled } = require('../../utils/config');
const { formatLocalDate } = require('../../utils/date-utils');

// 揭示期时长：与听声辨鸟对齐的 20 秒；揭示区点按可立即跳下一题
const REVEAL_MS = 20000;

Page({
  data: {
    gameBirds: [],
    currentQuestion: 0,
    score: 0,
    gameStarted: false,
    gameCompleted: false,
    selectedAnswerId: '',
    options: [],
    showResult: false,
    correctAnswer: '',
    currentBird: {},  // 添加缺失的currentBird变量
    feedback: '',
    // 添加用于追踪每题详情的数组
    questionResults: [],
    // 添加已完成进度
    completedProgress: 0
  },

  onLoad() {
    // Initialize the game
    this.initGame();
  },

  initGame() {
    // 单一数据源：116 种全集（不再限于本地实拍记录）；
    // 无实拍图的种出题时经 getBirdEncyclopedia 从百度百科补图
    const allBirds = buildSpeciesPool();

    // 确保至少有4个鸟类用于游戏
    if (allBirds.length < 4) {
      console.error('鸟类数据不足，无法开始游戏');
      return;
    }

    // 随机选择4个鸟类用于本次游戏作为问题
    const selectedBirds = this.selectRandomBirds(allBirds, 4);

    this.setData({
      gameBirds: selectedBirds,      // 实际游戏题目（4个随机选择的鸟类）
      fullBirds: allBirds,           // 完整鸟类数据，用于生成选项
      gameStarted: true,
      currentQuestion: 0,
      score: 0,
      gameCompleted: false,
      showResult: false,
      selectedAnswerId: '',
      questionResults: [],           // 初始化时重置结果数组
      completedProgress: 0           // 初始进度为0
    });

    this._answering = false;
    this._nextTimer = null;

    if (selectedBirds.length === 4) {
      this.nextQuestion();
    }
  },

  // Fisher-Yates 洗牌：均匀分布，替换原先有偏置的 sort 随机比较写法
  shuffle(list) {
    const shuffled = [...list];
    for (let i = shuffled.length - 1; i > 0; i -= 1) {
      const j = Math.floor(Math.random() * (i + 1));
      [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
    }
    return shuffled;
  },

  // 从鸟类数组中随机选择指定数量的鸟类
  selectRandomBirds(birds, count) {
    if (birds.length < count) {
      return birds; // 如果总数不够，返回全部
    }

    // Fisher-Yates 打乱后返回前count个元素
    return this.shuffle(birds).slice(0, count);
  },

  nextQuestion() {
    // 不再在这里检查是否超过题目数量，而是在selectAnswer中处理
    // 这样保证在显示当前题目的时候，计数是正确的

    if (this.data.currentQuestion >= this.data.gameBirds.length) {
      // 如果已经达到最大题数，结束游戏
      this.endGame();
      return;
    }

    const currentBird = this.data.gameBirds[this.data.currentQuestion];
    const options = this.generateOptions(currentBird);

    // 计算当前显示的进度（已完成的题目进度）
    const progress = (this.data.currentQuestion / this.data.gameBirds.length) * 100;

    this.setData({
      currentBird: currentBird,
      options: options,
      selectedAnswerId: '',
      showResult: false,
      completedProgress: progress
    });

    // 无实拍图：与地图页/听声辨鸟同一链路从百度百科补图（仅云开时）
    if (!currentBird.imageUrl) {
      this.enrichImageFromBaike(currentBird.species);
    }
  },

  /**
   * 无实拍图题面：调百科补图片（含来源标注）。
   * 仅当题面仍停留该鸟种时填充，防止推进到下一题后串图。
   */
  enrichImageFromBaike(name) {
    if (!(isCloudEnabled() && wx.cloud && wx.cloud.callFunction)) return;
    wx.cloud.callFunction({
      name: 'getBirdEncyclopedia',
      data: { name },
      success: (res) => {
        const result = res && res.result;
        const bird = this.data.currentBird;
        if (result && result.found && result.imageUrl && bird && bird.species === name) {
          this.setData({
            'currentBird.imageUrl': result.imageUrl,
            'currentBird.imageFromBaike': true
          });
        }
      },
      fail: () => {}
    });
  },

  generateOptions(currentBird) {
    // 从所有鸟类数据中生成选项，包括正确答案和其他错误选项
    const allBirds = this.data.fullBirds || this.data.gameBirds; // 使用完整的鸟类数据

    // 确保正确答案包含在选项中
    const correctOption = currentBird;

    // 从所有鸟类中排除当前鸟类，选出3个干扰选项
    const otherBirds = allBirds.filter(bird => bird.id !== currentBird.id);

    // Fisher-Yates 打乱后选3个其他鸟类作为错误选项
    const shuffledOthers = this.shuffle(otherBirds).slice(0, 3);

    // 将正确答案与干扰项合并后再次洗牌，打乱选项顺序
    const shuffledOptions = this.shuffle([correctOption, ...shuffledOthers]);

    // 为选项分配唯一的optionId
    return shuffledOptions.map((bird, index) => ({
      ...bird,
      optionId: `option-${index}`,
      originalId: bird.id
    }));
  },

  selectAnswer(e) {
    // 防连点：一题已作答且尚未推进时，忽略后续点击
    if (this._answering || this.data.showResult) return;
    this._answering = true;

    const selectedId = e.currentTarget.dataset.id;
    const selectedBird = this.data.options.find(opt => opt.optionId === selectedId);
    if (!selectedBird) {
      this._answering = false;
      return;
    }
    const correctBird = this.data.gameBirds[this.data.currentQuestion];

    const isCorrect = selectedBird.originalId === correctBird.id;

    // 记录当前题目的结果
    const currentResult = {
      questionNum: this.data.currentQuestion + 1,
      selectedBird: selectedBird.commonName || selectedBird.species,
      correctBird: correctBird.commonName || correctBird.species,
      isCorrect: isCorrect,
      imageUrl: correctBird.imageUrl
    };

    const updatedResults = [...this.data.questionResults, currentResult];

    if (isCorrect) {
      this.setData({
        score: this.data.score + 1
      });
      const questionId = correctBird.id;
      pointsSystem.addPoints(`game-q:identification:${questionId}`, 5);
    }

    // 在显示答案结果时，更新进度到已完成当前题目
    const completedProgress = ((this.data.currentQuestion + 1) / this.data.gameBirds.length) * 100;

    this.setData({
      selectedAnswerId: selectedId,
      showResult: true,
      correctAnswer: correctBird.commonName || correctBird.species,
      feedback: isCorrect ? '回答正确！' : '再接再厉！',
      questionResults: updatedResults,
      completedProgress: completedProgress  // 更新进度到已完成当前题目
    });

    // Move to next question after delay or end game if it's the last question
    this._nextTimer = setTimeout(() => {
      this._nextTimer = null;
      this._answering = false;

      const nextQuestionIndex = this.data.currentQuestion + 1;

      if (nextQuestionIndex >= this.data.gameBirds.length) {
        // This was the last question, end the game
        this.endGame();
      } else {
        // Move to the next question
        this.setData({
          currentQuestion: nextQuestionIndex
        });
        this.nextQuestion();
      }
    }, REVEAL_MS);
  },

  /** 揭示区点按：立即跳下一题（清掉未触发的自动推进，不双跳） */
  onRevealTap() {
    if (!this.data.showResult || !this._nextTimer) return;
    clearTimeout(this._nextTimer);
    this._nextTimer = null;
    this._answering = false;

    const nextQuestionIndex = this.data.currentQuestion + 1;
    if (nextQuestionIndex >= this.data.gameBirds.length) {
      this.endGame();
    } else {
      this.setData({ currentQuestion: nextQuestionIndex });
      this.nextQuestion();
    }
  },

  endGame() {
    // 在游戏结束时不需要再递增currentQuestion，因为已经在selectAnswer中处理了
    const today = formatLocalDate();
    pointsSystem.addPoints(`game-finish:identification:${today}`, 15);
    this.setData({
      gameCompleted: true
    });
  },

  /**
   * 动态分享卡：完赛态分享战绩（「识鸟挑战答对 X/4」全对加「全对！」），
   * 接收方落到活动中心；未完赛分享游戏入口
   */
  onShareAppMessage() {
    if (this.data.gameCompleted) {
      const allCorrect = this.data.score === this.data.gameBirds.length;
      return {
        title: `识鸟挑战答对 ${this.data.score}/${this.data.gameBirds.length}${allCorrect ? '，全对！' : ''}`,
        path: '/pages/activities/activity-center'
      };
    }
    return {
      title: '识鸟挑战 · 看图认鸟',
      path: '/pages/activities/identification-game'
    };
  },

  // 清掉尚未触发的推进定时器，避免重开/离开后残留回调改页面状态
  clearNextTimer() {
    if (this._nextTimer) {
      clearTimeout(this._nextTimer);
      this._nextTimer = null;
    }
  },

  restartGame() {
    this.clearNextTimer();
    this.initGame();
  },

  exitGame() {
    wx.navigateBack();
  },

  onUnload() {
    this.clearNextTimer();
  },

  onImageLoad(e) {
    console.log('Image loaded successfully:', e);
  },

  onImageError(e) {
    console.error('Image failed to load:', e);
    // 图片加载失败：清空走占位块（不拿任何鸟种照片冒充，避免张冠李戴）
    if (this.data.currentBird && this.data.currentBird.imageUrl) {
      this.setData({
        'currentBird.imageUrl': '',
        'currentBird.hasDistinctPhoto': false
      });
    }
  }
});
