/**
 * 数据源抽象预留（spec 第 5 条「真实数据源接入」的架构形态）。
 *
 * 契约：任何适配器实现 getObservations() → Observation[]，
 * Observation 字段与本地事实源一致：species / commonName /
 * location{latitude, longitude} / locationName / date / time / habitat /
 * season / description / imageUrl / observer / confidence。
 *
 * 未来接入：eBird API（需注册 key，中国区数据稀疏）/ 中国观鸟记录中心
 * （无公开 API）→ 实现于本文件内按环境切换；当前固定返回本地事实源，
 * 消费方（页面/云函数）不感知数据来源。
 */
const { realBirdObservations } = require('./birdData');

function getObservations() {
  return realBirdObservations;
}

module.exports = { getObservations };
