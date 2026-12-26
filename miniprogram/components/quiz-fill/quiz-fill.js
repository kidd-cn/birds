Component({
  properties: {
    question: {
      type: Object,
      value: {}
    }
  },

  data: {
    inputValue: '',
    answered: false,
    isCorrect: false
  },

  methods: {
    onInput(e) {
      if (this.data.answered) return;
      this.setData({ inputValue: e.detail.value });
    },

    onConfirm() {
      const { inputValue, question } = this.data;
      if (!inputValue.trim()) return;
      // 判分口径与 school-data.calculateScore 完全一致：
      // [correctAnswer, ...alternatives] 逐项 trim 后做精确匹配
      const accepted = [question.correctAnswer, ...(question.alternatives || [])]
        .map(s => String(s).trim());
      const isCorrect = accepted.includes(inputValue.trim());
      this.setData({
        answered: true,
        isCorrect
      });
    },

    onNext() {
      const answer = this.data.inputValue.trim();
      this.triggerEvent('answer', { answer });
      this.reset();
    },

    reset() {
      this.setData({
        inputValue: '',
        answered: false,
        isCorrect: false
      });
    }
  }
});