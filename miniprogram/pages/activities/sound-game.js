// pages/activities/sound-game.js
// 听声辨鸟：自动播放鸟鸣 → 纯文字四选一 → 作答揭示照片。
// 骨架复用识鸟游戏（4 题制、防连点、1500ms 推进、同额度积分），
// 音频走 birdAudio 单例链接流式（不打包音频）。
const pointsSystem = require('../../utils/points-system');
const { buildQuestionPool, drawRound, buildOptions } = require('../../utils/soundGame');
const birdAudio = require('../../utils/birdAudio');
const { isCloudEnabled } = require('../../utils/config');
const { formatLocalDate } = require('../../utils/date-utils');

// 揭示期时长：照片+名+学名的阅读节奏（真机反馈 1500ms 太短，加长一倍；
// 揭示区点按可立即跳下一题，节奏控制权留给用户）
const REVEAL_MS = 3000;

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
    currentBird: {},
    feedback: '',
    questionResults: [],
    completedProgress: 0,
    isSoundPlaying: false
  },

  onLoad() {
    // 播放结束/失败时同步按钮状态；失败时提示可重播
    birdAudio.setStateListener((playing) => this.setData({ isSoundPlaying: playing }));
    birdAudio.setErrorListener(() => {
      wx.showToast({ title: '叫声加载失败，可点重播', icon: 'none' });
    });
    this.initGame();
  },

  initGame() {
    const pool = buildQuestionPool();
    if (pool.length < 4) {
      console.error('题库数据不足，无法开始游戏');
      return;
    }

    this._pool = pool;
    const selectedBirds = drawRound(pool, 4);

    this.setData({
      gameBirds: selectedBirds,
      gameStarted: true,
      currentQuestion: 0,
      score: 0,
      gameCompleted: false,
      showResult: false,
      selectedAnswerId: '',
      questionResults: [],
      completedProgress: 0,
      isSoundPlaying: false
    });

    this._answering = false;
    this._nextTimer = null;

    if (selectedBirds.length === 4) {
      this.nextQuestion();
    }
  },

  // Fisher-Yates 洗牌在 soundGame util 内（buildOptions 已洗），页面不再另持实现

  nextQuestion() {
    if (this.data.currentQuestion >= this.data.gameBirds.length) {
      this.endGame();
      return;
    }

    const currentBird = this.data.gameBirds[this.data.currentQuestion];
    const options = buildOptions(this._pool, currentBird);
    const progress = (this.data.currentQuestion / this.data.gameBirds.length) * 100;

    this.setData({
      currentBird,
      options,
      selectedAnswerId: '',
      showResult: false,
      completedProgress: progress
    });

    // 进入题目自动播放；喇叭按钮再点 = 停止/重播（toggle 语义）
    const playing = birdAudio.toggle(currentBird.species, currentBird.sound.url, currentBird.sound.startTime);
    this.setData({ isSoundPlaying: playing });
  },

  /** 喇叭按钮：重播/停止当前题目叫声 */
  toggleSound() {
    const bird = this.data.currentBird;
    if (!bird || !bird.sound || !bird.sound.url) return;
    const playing = birdAudio.toggle(bird.species, bird.sound.url, bird.sound.startTime);
    this.setData({ isSoundPlaying: playing });
  },

  /** 揭示区点按：立即跳下一题（清掉未触发的自动推进，不双跳） */
  onRevealTap() {
    if (!this.data.showResult || !this._nextTimer) return;
    clearTimeout(this._nextTimer);
    this._nextTimer = null;
    this.advanceAfterReveal();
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
    const isCorrect = selectedBird.species === correctBird.species;

    // 作答即停声，揭示期不再出声
    birdAudio.stop();
    this.setData({ isSoundPlaying: false });

    const currentResult = {
      questionNum: this.data.currentQuestion + 1,
      selectedBird: selectedBird.species,
      correctBird: correctBird.species,
      isCorrect,
      imageUrl: correctBird.imageUrl
    };
    const updatedResults = [...this.data.questionResults, currentResult];

    if (isCorrect) {
      this.setData({ score: this.data.score + 1 });
      pointsSystem.addPoints(`game-q:sound:${correctBird.id}`, 5);
    }

    const completedProgress = ((this.data.currentQuestion + 1) / this.data.gameBirds.length) * 100;

    this.setData({
      selectedAnswerId: selectedId,
      showResult: true,
      correctAnswer: correctBird.species,
      feedback: isCorrect ? '回答正确！' : '再接再厉！',
      questionResults: updatedResults,
      completedProgress
    });

    // 无实拍图：与地图页/大全页同一链路从百度百科补图（仅云开时；占位块兜底）
    if (!correctBird.imageUrl) {
      this.enrichImageFromBaike(correctBird.species);
    }

    // 揭示约 3s（照片 + 名字 + 学名）后自动推进；揭示区点按可提前
    this._nextTimer = setTimeout(() => {
      this._nextTimer = null;
      this.advanceAfterReveal();
    }, REVEAL_MS);
  },

  endGame() {
    const today = formatLocalDate();
    pointsSystem.addPoints(`game-finish:sound:${today}`, 15);
    this.setData({ gameCompleted: true });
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
    birdAudio.stop();
    this.initGame();
  },

  exitGame() {
    // 分享卡可冷启动直达本页（页面栈仅一层），navigateBack 会静默失败——兜底回活动中心
    if (wx.getCurrentPages && wx.getCurrentPages().length > 1) {
      wx.navigateBack();
    } else {
      wx.reLaunch({ url: '/pages/activities/activity-center' });
    }
  },

  onHide() {
    // 离开页面（不销毁）必须断声；藏匿期间定时器不得启动新音频——
    // 挂起未触发的推进，onShow 回来立即续上（不丢题、不卡揭示态）
    birdAudio.stop();
    this.setData({ isSoundPlaying: false });
    if (this._nextTimer) {
      clearTimeout(this._nextTimer);
      this._nextTimer = null;
      this._pendingAdvance = true;
    }
  },

  onShow() {
    if (this._pendingAdvance) {
      this._pendingAdvance = false;
      this.advanceAfterReveal();
    }
  },

  /** 揭示期结束后的推进：进下一题或完赛（定时器与 onShow 续播共用） */
  advanceAfterReveal() {
    this._answering = false;
    const nextQuestionIndex = this.data.currentQuestion + 1;
    if (nextQuestionIndex >= this.data.gameBirds.length) {
      this.endGame();
    } else {
      this.setData({ currentQuestion: nextQuestionIndex });
      this.nextQuestion();
    }
  },

  onUnload() {
    this.clearNextTimer();
    birdAudio.stop();
    // 清掉本页注册的错误监听，避免离开后跨页弹「叫声加载失败」toast
    birdAudio.clearErrorListener();
  },

  onShareAppMessage() {
    if (this.data.gameCompleted) {
      const allCorrect = this.data.score === this.data.gameBirds.length;
      return {
        title: `听声辨鸟答对 ${this.data.score}/${this.data.gameBirds.length}${allCorrect ? '，全对！' : ''}`,
        path: '/pages/activities/activity-center'
      };
    }
    return {
      title: '听声辨鸟 · 听叫声猜鸟种',
      path: '/pages/activities/sound-game'
    };
  },

  onImageLoad() {},

  onImageError() {
    // 揭示图加载失败：清空走占位块（不拿任何鸟种照片冒充，避免张冠李戴）
    if (this.data.currentBird && this.data.currentBird.imageUrl) {
      this.setData({
        'currentBird.imageUrl': '',
        'currentBird.hasDistinctPhoto': false
      });
    }
  },

  /**
   * 无实拍图揭示：调百科补图片（含来源标注），与地图页 enrichImageFromBaike 同款。
   * 仅当揭示仍停留该鸟种时填充，防止用户已推进到下一题后串图。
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
  }
});
