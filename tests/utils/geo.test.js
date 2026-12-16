const { haversineDistance, findNearestSpot } = require('../../miniprogram/utils/geo');
const { SHENZHEN_BIRDING_SPOTS } = require('../../miniprogram/utils/birdingSpots');

it('haversineDistance 计算两点米距（深圳湾→福田红树林约 1.1km）', () => {
  const d = haversineDistance(22.520, 113.993, 22.5185, 114.003);
  expect(d).toBeGreaterThan(900); expect(d).toBeLessThan(1400);
});

it('findNearestSpot 返回最近点与距离', () => {
  const r = findNearestSpot(22.5195, 113.998, SHENZHEN_BIRDING_SPOTS);
  expect(['深圳湾公园','福田红树林生态公园','内伶仃福田国家级自然保护区']).toContain(r.spot.name);
  expect(r.distanceM).toBeGreaterThan(0);
});

it('空 spots 返回 null', () => expect(findNearestSpot(22.5, 114, [])).toBeNull());
