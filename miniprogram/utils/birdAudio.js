/**
 * 鸟鸣播放（单例 InnerAudioContext）。
 * 详情卡片点「播放叫声」→ toggle；再点/关闭卡片 → stop。
 * 微信音频播放网络 mp3 不受请求域名白名单限制（媒体资源豁免）。
 */
let ctx = null;
let playingKey = '';
let onStateChange = null;
let onErrorListener = null;

function getCtx() {
  if (!ctx) {
    ctx = wx.createInnerAudioContext();
    ctx.obeyMuteSwitch = false; // 演示场合手机静音键不应吞掉鸟鸣
    ctx.onEnded(() => {
      playingKey = '';
      if (onStateChange) onStateChange(false);
    });
    ctx.onError(() => {
      playingKey = '';
      if (onStateChange) onStateChange(false);
      if (onErrorListener) onErrorListener();
    });
  }
  return ctx;
}

function setStateListener(fn) {
  onStateChange = fn;
}

/** 播放出错通知（无参回调；页面可据此 toast 提示重播） */
function setErrorListener(fn) {
  onErrorListener = fn;
}

/** 清除错误监听（页面卸载时调用，避免跨页残留 toast） */
function clearErrorListener() {
  onErrorListener = null;
}

/**
 * 播放/停止切换。
 * @param {number} [startTime] 从第几秒开始播（长录音跳过开头环境声；默认 0）
 * @returns {boolean} 切换后是否处于播放态
 */
function toggle(key, url, startTime) {
  const audio = getCtx();
  if (playingKey === key) {
    audio.stop();
    playingKey = '';
    return false;
  }
  audio.stop();
  audio.startTime = typeof startTime === 'number' ? startTime : 0;
  audio.src = url;
  audio.play();
  playingKey = key;
  return true;
}

function stop() {
  if (ctx) ctx.stop();
  playingKey = '';
}

function isPlaying(key) {
  return playingKey === key;
}

/** 测试用：销毁单例并清状态 */
function _reset() {
  if (ctx && ctx.destroy) ctx.destroy();
  ctx = null;
  playingKey = '';
  onStateChange = null;
  onErrorListener = null;
}

module.exports = { toggle, stop, isPlaying, setStateListener, setErrorListener, clearErrorListener, _reset };
