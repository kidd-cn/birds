const avatarSystem = require('../../utils/avatar-system');

const FALLBACK_IMAGE = '/images/default-bird.jpg';

Component({
  properties: {
    size: {
      type: String,
      value: 'medium'  // small | medium | large | xlarge
    },
    showName: {
      type: Boolean,
      value: false
    },
    showBorder: {
      type: Boolean,
      value: false
    }
  },

  data: {
    avatarImage: '',
    avatarName: '',
    avatarId: '',
    sizePx: 64,
    tierColor: '#4CAF50'
  },

  lifetimes: {
    attached() {
      this.refresh();
      this._unsub = avatarSystem.onChange(() => this.refresh());
    },
    detached() {
      if (this._unsub) this._unsub();
    }
  },

  methods: {
    refresh() {
      const equipped = avatarSystem.getEquippedAvatar();
      const sizeMap = { small: 40, medium: 64, large: 120, xlarge: 160 };
      this.setData({
        avatarImage: equipped.image,
        avatarName: equipped.name,
        avatarId: equipped.id,
        sizePx: sizeMap[this.data.size] || 64,
        tierColor: equipped.tierColor || '#4CAF50'
      });
    },

    onError() {
      // 图片加载失败时回退到默认鸟图；已处于回退图则不再重复 setData
      if (this.data.avatarImage === FALLBACK_IMAGE) return;
      this.setData({ avatarImage: FALLBACK_IMAGE });
    }
  }
});
