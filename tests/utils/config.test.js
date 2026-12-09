const { installWxMock, loadModule } = require('../helpers/wx-mock');
let config;
beforeEach(() => { installWxMock(); config = loadModule('miniprogram/utils/config'); });

it('默认关闭云开发', () => {
  expect(config.isCloudEnabled()).toBe(false);
  expect(config.getCloudEnvId()).toBe('');
});

it('开关打开且填了环境 ID 才启用', () => {
  config.CONFIG.cloudEnabled = true;
  expect(config.isCloudEnabled()).toBe(false);
  config.CONFIG.cloudEnvId = 'env-123';
  expect(config.isCloudEnabled()).toBe(true);
  expect(config.getCloudEnvId()).toBe('env-123');
  config.CONFIG.cloudEnabled = false;
  expect(config.isCloudEnabled()).toBe(false);
});
