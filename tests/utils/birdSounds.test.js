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

it('黑脸琵鹭使用人工核验的 xeno-canto 录音（原 iNat 音轨是人声）', () => {
  const info = BIRD_SOUNDS['黑脸琵鹭'];
  expect(info).toBeTruthy();
  expect(info.source).toBe('xeno-canto');
  expect(info.url).toBe('https://xeno-canto.org/134758/download');
  expect(info.license).toContain('CC BY-NC-SA');
  // 录音开头是环境声，从 00:27 的叫声附近开始播
  expect(info.startTime).toBeGreaterThan(20);
});

it('许可证文案不出现重复的 BY（CC BY-BY-* 是旧生成器 bug）', () => {
  Object.entries(BIRD_SOUNDS).forEach(([name, info]) => {
    expect({ name, bad: info.license.includes('BY-BY') }).toEqual({ name, bad: false });
  });
});

it('同一录音页/URL 不会被两个鸟种复用（避免串音）', () => {
  const byPage = new Map();
  const byUrl = new Map();
  const dupPages = [];
  const dupUrls = [];
  Object.entries(BIRD_SOUNDS).forEach(([name, info]) => {
    if (byPage.has(info.page)) dupPages.push(`${name} = ${byPage.get(info.page)}`);
    byPage.set(info.page, name);
    if (byUrl.has(info.url)) dupUrls.push(`${name} = ${byUrl.get(info.url)}`);
    byUrl.set(info.url, name);
  });
  expect(dupPages).toEqual([]);
  expect(dupUrls).toEqual([]);
});

it('针尾鸭与绿头鸭不再共用杂交个体录音', () => {
  const pintail = BIRD_SOUNDS['针尾鸭'];
  const mallard = BIRD_SOUNDS['绿头鸭'];
  expect(pintail.page).not.toBe(mallard.page);
  expect(pintail.page).not.toContain('258551692');
  expect(mallard.page).not.toContain('258551692');
  expect(pintail.source).toBe('xeno-canto');
  expect(mallard.source).toBe('Wikimedia Commons');
});

it('每条都带录音者与许可证（开放音频署名要求）', () => {
  Object.entries(BIRD_SOUNDS).forEach(([name, info]) => {
    expect({ name, artist: info.artist.length > 0 }).toEqual({ name, artist: true });
    expect({ name, license: info.license.length > 0 }).toEqual({ name, license: true });
    expect({ name, source: info.source.length > 0 }).toEqual({ name, source: true });
  });
});
