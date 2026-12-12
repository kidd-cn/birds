// 数据源抽象预留（spec：第 5 条「真实数据源接入」的架构形态）。
// getObservations 现返回本地事实源；eBird 适配器契约见 dataSource.js 头注。
const dataSource = require('../../miniprogram/utils/dataSource');
const { realBirdObservations } = require('../../miniprogram/utils/birdData');

it('getObservations 返回本地事实源（行为不变）', () => {
  expect(dataSource.getObservations()).toBe(realBirdObservations);
});
