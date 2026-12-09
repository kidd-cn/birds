// 云开发显式配置：默认关闭，启用需同时满足开关与环境 ID。
const CONFIG = { cloudEnabled: false, cloudEnvId: '' };

function isCloudEnabled() {
  return Boolean(CONFIG.cloudEnabled && CONFIG.cloudEnvId);
}

function getCloudEnvId() {
  return CONFIG.cloudEnvId;
}

module.exports = { CONFIG, isCloudEnabled, getCloudEnvId };
