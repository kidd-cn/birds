// 云开发显式配置：默认指向已部署环境（2026-12-12 激活）；启用需同时满足开关与环境 ID，
// 云端不可用/空数据时页面侧自动回退本地数据（本地优先，无云也能完整演示）。
const CONFIG = { cloudEnabled: true, cloudEnvId: 'cloud1-d4g0l6om081f24abe' };

function isCloudEnabled() {
  return Boolean(CONFIG.cloudEnabled && CONFIG.cloudEnvId);
}

function getCloudEnvId() {
  return CONFIG.cloudEnvId;
}

module.exports = { CONFIG, isCloudEnabled, getCloudEnvId };
