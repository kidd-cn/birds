const { installWxMock, loadModule } = require('../helpers/wx-mock');
let config;
beforeEach(() => { installWxMock(); config = loadModule('miniprogram/utils/config'); });

it('默认启用云开发并指向已部署环境', () => {
  expect(config.CONFIG.cloudEnabled).toBe(true);
  expect(config.CONFIG.cloudEnvId).toBe('cloud1-d4g0l6om081f24abe');
  expect(config.isCloudEnabled()).toBe(true);
  expect(config.getCloudEnvId()).toBe('cloud1-d4g0l6om081f24abe');
});

it('开关打开且填了环境 ID 才启用', () => {
  config.CONFIG.cloudEnabled = false; config.CONFIG.cloudEnvId = '';
  config.CONFIG.cloudEnabled = true;
  expect(config.isCloudEnabled()).toBe(false);
  config.CONFIG.cloudEnvId = 'env-123';
  expect(config.isCloudEnabled()).toBe(true);
  expect(config.getCloudEnvId()).toBe('env-123');
  config.CONFIG.cloudEnabled = false;
  expect(config.isCloudEnabled()).toBe(false);
});
