// 鸟鸣播放器（单例 InnerAudioContext）行为测试
const { installWxMock } = require('../helpers/wx-mock');
let wx, audio;

beforeEach(() => {
  wx = installWxMock();
  require('../../miniprogram/utils/birdAudio')._reset();
});

const getAudioMock = () => wx.createInnerAudioContext.mock.results[0].value;

it('首次 toggle 播放并设 src，再次 toggle 停止', () => {
  const birdAudio = require('../../miniprogram/utils/birdAudio');
  expect(birdAudio.toggle('画眉', 'https://example.com/a.mp3')).toBe(true);
  audio = getAudioMock();
  expect(audio.src).toBe('https://example.com/a.mp3');
  expect(audio.play).toHaveBeenCalled();
  expect(birdAudio.isPlaying('画眉')).toBe(true);

  expect(birdAudio.toggle('画眉', 'https://example.com/a.mp3')).toBe(false);
  expect(audio.stop).toHaveBeenCalled();
  expect(birdAudio.isPlaying('画眉')).toBe(false);
});

it('切换另一只鸟会先停旧的再播新的', () => {
  const birdAudio = require('../../miniprogram/utils/birdAudio');
  birdAudio.toggle('画眉', 'https://example.com/a.mp3');
  expect(birdAudio.toggle('鹗', 'https://example.com/b.mp3')).toBe(true);
  audio = getAudioMock();
  expect(audio.src).toBe('https://example.com/b.mp3');
  expect(birdAudio.isPlaying('鹗')).toBe(true);
  expect(birdAudio.isPlaying('画眉')).toBe(false);
});

it('传入 startTime 时从指定位置开始；切换无 startTime 的鸟重置为 0', () => {
  const birdAudio = require('../../miniprogram/utils/birdAudio');
  birdAudio.toggle('黑脸琵鹭', 'https://xeno-canto.org/134758/download', 26.8);
  audio = getAudioMock();
  expect(audio.startTime).toBe(26.8);
  birdAudio.toggle('画眉', 'https://example.com/a.mp3');
  expect(audio.startTime).toBe(0);
});

it('播放结束回调通知状态归零', () => {
  const birdAudio = require('../../miniprogram/utils/birdAudio');
  const states = [];
  birdAudio.setStateListener((playing) => states.push(playing));
  birdAudio.toggle('画眉', 'https://example.com/a.mp3');
  audio = getAudioMock();
  audio._fireEnded();
  expect(states).toEqual([false]);
  expect(birdAudio.isPlaying('画眉')).toBe(false);
});

it('stop 主动停止', () => {
  const birdAudio = require('../../miniprogram/utils/birdAudio');
  birdAudio.toggle('画眉', 'https://example.com/a.mp3');
  birdAudio.stop();
  audio = getAudioMock();
  expect(audio.stop).toHaveBeenCalled();
  expect(birdAudio.isPlaying('画眉')).toBe(false);
});

it('播放出错时复位状态并通知 error 监听器', () => {
  const birdAudio = require('../../miniprogram/utils/birdAudio');
  const onState = jest.fn(), onError = jest.fn();
  birdAudio.setStateListener(onState);
  birdAudio.setErrorListener(onError);
  birdAudio.toggle('黑脸琵鹭', 'https://xeno-canto.org/134758/download', 26.8);
  audio = getAudioMock();
  audio._fireError();
  expect(onState).toHaveBeenLastCalledWith(false);
  expect(onError).toHaveBeenCalledTimes(1);
  expect(birdAudio.isPlaying('黑脸琵鹭')).toBe(false);
});

it('clearErrorListener 后播放出错不再通知', () => {
  const birdAudio = require('../../miniprogram/utils/birdAudio');
  const onError = jest.fn();
  birdAudio.setErrorListener(onError);
  birdAudio.clearErrorListener();
  birdAudio.toggle('画眉', 'https://example.com/a.mp3');
  getAudioMock()._fireError();
  expect(onError).not.toHaveBeenCalled();
});
