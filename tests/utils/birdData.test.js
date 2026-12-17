const fs = require('fs'), path = require('path');
const { installWxMock, loadModule } = require('../helpers/wx-mock');
const REPO_ROOT = path.resolve(__dirname, '../..');
let imageUtils, birdData, spots;
beforeEach(() => {
  installWxMock();
  imageUtils = loadModule('miniprogram/utils/image-utils');
  birdData = loadModule('miniprogram/utils/birdData');
  spots = loadModule('miniprogram/utils/birdingSpots');
});

it('normalizeBirdImageUrl：接受合法本地图与外链，拒绝 WebP 和非法路径', () => {
  const fallback = '/images/default-bird.jpg';
  expect(imageUtils.DEFAULT_BIRD_IMAGE).toBe(fallback);
  expect(imageUtils.normalizeBirdImageUrl('/images/alba.jpg')).toBe('/images/alba.jpg');
  expect(imageUtils.normalizeBirdImageUrl('/images/Black_faced_spoonbill.JPEG')).toBe('/images/Black_faced_spoonbill.JPEG');
  expect(imageUtils.normalizeBirdImageUrl('images/alba.jpg')).toBe('/images/alba.jpg');    // 无前导斜杠时自动补齐
  expect(imageUtils.normalizeBirdImageUrl('HTTPS://EXAMPLE.COM/A.JPG')).toBe('HTTPS://EXAMPLE.COM/A.JPG');
  expect(imageUtils.normalizeBirdImageUrl('/images/\n../evil.jpg')).toBe(fallback);
  expect(imageUtils.normalizeBirdImageUrl('https://example.com/a.jpg')).toBe('https://example.com/a.jpg');
  ['', null, '/images/a.' + 'webp', '/images/no-ext', '/images/../app.js', '/other/a.jpg'].forEach(bad => {
    expect(imageUtils.normalizeBirdImageUrl(bad)).toBe(fallback);
  });
});

it('所有观察记录的图片路径合法、无 WebP、磁盘文件存在', () => {
  expect(birdData.realBirdObservations.length).toBe(10);
  birdData.realBirdObservations.forEach(bird => {
    if (bird.hasDistinctPhoto === false) {
      // 无实拍图：imageUrl 必须为空（渲染层走占位块，不得指向任何鸟种照片）
      expect(bird.imageUrl).toBe('');
      return;
    }
    expect(imageUtils.normalizeBirdImageUrl(bird.imageUrl)).toBe(bird.imageUrl);
    expect(bird.imageUrl).not.toMatch(/webp/i);
    expect(fs.existsSync(path.join(REPO_ROOT, 'miniprogram', bird.imageUrl))).toBe(true);
  });
  expect(fs.existsSync(path.join(REPO_ROOT, 'miniprogram/images/Hua_Mei.jpeg'))).toBe(false);
});

it('画眉简介已修正，并标记为无独立实拍图', () => {
  const huamei = birdData.realBirdObservations.find(b => b.id === 9);
  expect(huamei.species).toBe('画眉');
  expect(huamei.description).not.toContain('凤凰山');
  expect(huamei.description).not.toContain('宝安区');
  expect(huamei.imageUrl).toBe('');
  expect(huamei.hasDistinctPhoto).toBe(false);
});

it('有种子记录的点（原 6 点 + 凤凰山画眉）各自至少匹配到一条观察记录；扩容新点靠特色鸟种驱动，不要求记录', () => {
  const spotsWithRecords = spots.SHENZHEN_BIRDING_SPOTS.filter(s => s.id <= 6 || s.name === '凤凰山森林公园');
  spotsWithRecords.forEach(spot => {
    const matched = birdData.realBirdObservations.filter(b => spots.matchesSpot(b.locationName, spot));
    expect({ spot: spot.name, count: matched.length }).toEqual({ spot: spot.name, count: expect.any(Number) });
    expect(matched.length).toBeGreaterThan(0);
  });
});

it('每个观鸟点匹配到的记录钉在观鸟点位置中心（误差 ≤ 0.002°，多记录点仅 ≤60m 视觉微偏移）', () => {
  spots.SHENZHEN_BIRDING_SPOTS.forEach(spot => {
    birdData.realBirdObservations
      .filter(b => spots.matchesSpot(b.locationName, spot))
      .forEach(b => {
        expect(Math.abs(b.location.latitude - spot.coordinates.latitude)).toBeLessThan(0.002);
        expect(Math.abs(b.location.longitude - spot.coordinates.longitude)).toBeLessThan(0.002);
      });
  });
});

it('getIdentifiableBirds 返回 8 种各具独立实拍图的去重鸟类', () => {
  const pool = birdData.getIdentifiableBirds();
  expect(pool.length).toBe(8);
  expect(new Set(pool.map(b => b.species)).size).toBe(8);
  expect(new Set(pool.map(b => b.imageUrl)).size).toBe(8);
  expect(pool.find(b => b.species === '画眉')).toBeUndefined();
});
