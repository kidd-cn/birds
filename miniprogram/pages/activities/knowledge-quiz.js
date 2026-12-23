// pages/activities/knowledge-quiz.js
const pointsSystem = require('../../utils/points-system');
const { formatLocalDate } = require('../../utils/date-utils');
const { QUIZ_QUESTIONS } = require('../../utils/quiz-bank');
const { drawRoundQuestions } = require('../../utils/quiz-sampler');

// 揭示期时长：详细解析（百科原文引用 2–4 句）需要可读时间；到时自动推进，
// 解析区「下一题」按钮（skipReveal）可立即推进——交互对齐识别小游戏揭示期
const REVEAL_MS = 12000;
const RECENT_STORAGE_KEY = 'quiz-recent-question-ids';
const RECENT_LIMIT = 20;
const ROUND_SIZE = 5;

Page({
  data: {
    questions: [],
    currentQuestion: 0,
    score: 0,
    quizStarted: false,
    quizCompleted: false,
    userAnswer: '',
    showResult: false,
    correctAnswer: '',
    feedback: '',
    birdImageFailed: false
  },

  onLoad() {
    this.initQuiz();
  },

  // 近期出题 id 容错读取：非数组/存储异常一律视为空（采样器回退全池）
  readRecentIds() {
    try {
      const stored = wx.getStorageSync(RECENT_STORAGE_KEY);
      return Array.isArray(stored) ? stored.filter((id) => typeof id === 'string') : [];
    } catch (e) {
      return [];
    }
  },

  writeRecentIds(ids) {
    try {
      const merged = [...this.readRecentIds(), ...ids].slice(-RECENT_LIMIT);
      wx.setStorageSync(RECENT_STORAGE_KEY, merged);
    } catch (e) {
      // 存储异常不阻塞出题：仅损失「近期不重题」记忆
    }
  },

  initQuiz() {
    const questions = drawRoundQuestions(QUIZ_QUESTIONS, this.readRecentIds(), ROUND_SIZE);
    this.writeRecentIds(questions.map((q) => q.id));

    this.setData({
      questions: questions,
      quizStarted: true
    });

    this._answering = false;
    this._nextTimer = null;

    if (questions.length > 0) {
      this.loadQuestion();
    }
  },

  loadQuestion() {
    if (this.data.currentQuestion >= this.data.questions.length) {
      this.endQuiz();
      return;
    }

    const currentQ = this.data.questions[this.data.currentQuestion];

    this.setData({
      currentQuestionData: currentQ,
      userAnswer: '',
      showResult: false,
      feedback: '',
      birdImageFailed: false // 每题重置：上一题图挂不拖累下一题（Review Focus 4）
    });
  },

  selectAnswer(e) {
    // 防连点：一题已作答且尚未推进时，忽略后续点击
    if (this._answering || this.data.showResult) return;
    this._answering = true;

    const selectedAnswer = e.currentTarget.dataset.answer;
    const currentQ = this.data.questions[this.data.currentQuestion];
    const isCorrect = selectedAnswer === currentQ.correctAnswer;

    if (isCorrect) {
      this.setData({
        score: this.data.score + 1
      });
      // 每题每日一次：与完赛键按日同构——题库扩容后答对分可持续获得，
      // 不产生一次性通胀，也不会在题库答完后永久归零
      pointsSystem.addPoints(`game-q:quiz:${currentQ.id}:${formatLocalDate()}`, 5);
    }

    // 对错结论单独展示，详细解析（百科原文引用）走 explanation 独立区块
    this.setData({
      userAnswer: selectedAnswer,
      showResult: true,
      correctAnswer: currentQ.correctAnswer,
      feedback: isCorrect ? '回答正确！' : `错误，正确答案是：${currentQ.correctAnswer}。`
    });

    // 揭示期到时自动推进
    this._nextTimer = setTimeout(() => {
      this._nextTimer = null;
      this._answering = false;
      this.nextQuestion();
    }, REVEAL_MS);
  },

  // 揭示期内点按「下一题」立即推进；揭示期结束（定时器已触发）后点按无效
  skipReveal() {
    if (!this.data.showResult || !this._nextTimer) return;
    clearTimeout(this._nextTimer);
    this._nextTimer = null;
    this._answering = false;
    this.nextQuestion();
  },

  // 复制出处链接（小程序无法直接打开外链，沿用图鉴的复制交互）
  copySource(e) {
    const source = e.currentTarget.dataset.source;
    if (!source) return;
    wx.setClipboardData({ data: source });
  },

  // 鸟图加载失败（CDN 抖动/词条图失效）：隐藏图片区，题目与解析不受影响
  onBirdImageError() {
    this.setData({ birdImageFailed: true });
  },

  nextQuestion() {
    const nextQuestionIndex = this.data.currentQuestion + 1;

    if (nextQuestionIndex < this.data.questions.length) {
      this.setData({
        currentQuestion: nextQuestionIndex
      }, () => {
        this.loadQuestion();
      });
    } else {
      this.endQuiz();
    }
  },

  endQuiz() {
    const today = formatLocalDate();
    pointsSystem.addPoints(`game-finish:quiz:${today}`, 15);
    this.setData({
      quizCompleted: true
    });
  },

  // 清掉尚未触发的推进定时器，避免重开/离开后残留回调改页面状态
  clearNextTimer() {
    if (this._nextTimer) {
      clearTimeout(this._nextTimer);
      this._nextTimer = null;
    }
  },

  restartQuiz() {
    this.clearNextTimer();
    this._answering = false;
    this.setData({
      currentQuestion: 0,
      score: 0,
      quizCompleted: false,
      showResult: false
    }, () => {
      this.initQuiz();
    });
  },

  exitQuiz() {
    wx.navigateBack();
  },

  onUnload() {
    this.clearNextTimer();
  }
});
