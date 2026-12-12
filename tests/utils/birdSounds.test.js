// 鸟鸣链接数据集守护：只存链接、不打包音频。
// 每条必须 https + .mp3（微信 InnerAudioContext 可播格式），且带署名与许可证
// （Wikimedia Commons 开放资源的使用条件）。
const { BIRD_SOUNDS } = require('../../miniprogram/utils/birdSounds');

it('每条音频都是 https 直链且为微信可播格式（mp3/m4a/wav）', () => {
  const entries = Object.entries(BIRD_SOUNDS);
  expect(entries.length).toBeGreaterThan(0);
  entries.forEach(([name, info]) => {
    const clean = info.url.split('?')[0];
    // 允许：直链 mp3/m4a/wav，或 xeno-canto 的 /download 重定向（返回 audio/mpeg）
    const ok = /^https:\/\/.+(mp3|m4a|wav)$/.test(clean) ||
      /^https:\/\/xeno-canto\.org\/\d+\/download$/.test(clean);
    expect({ name, ok }).toEqual({ name, ok: true });
  });
});

it('每条都带录音者与许可证（开放音频署名要求）', () => {
  Object.entries(BIRD_SOUNDS).forEach(([name, info]) => {
    expect({ name, artist: info.artist.length > 0 }).toEqual({ name, artist: true });
    expect({ name, license: info.license.length > 0 }).toEqual({ name, license: true });
    expect({ name, source: info.source.length > 0 }).toEqual({ name, source: true });
  });
});
