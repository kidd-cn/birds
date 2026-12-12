// 鸟鸣链接数据集守护：只存链接、不打包音频。
// 每条必须 https + .mp3（微信 InnerAudioContext 可播格式），且带署名与许可证
// （Wikimedia Commons 开放资源的使用条件）。
const { BIRD_SOUNDS } = require('../../miniprogram/utils/birdSounds');

it('每条音频都是 https 的 mp3 直链', () => {
  const entries = Object.entries(BIRD_SOUNDS);
  expect(entries.length).toBeGreaterThan(0);
  entries.forEach(([name, info]) => {
    expect({ name, ok: /^https:\/\/.+\.mp3$/.test(info.url) }).toEqual({ name, ok: true });
  });
});

it('每条都带录音者与许可证（开放音频署名要求）', () => {
  Object.entries(BIRD_SOUNDS).forEach(([name, info]) => {
    expect({ name, artist: info.artist.length > 0 }).toEqual({ name, artist: true });
    expect({ name, license: info.license.length > 0 }).toEqual({ name, license: true });
  });
});
