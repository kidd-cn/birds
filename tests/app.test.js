const { installWxMock, captureApp, createAppInstance, loadModule } = require('./helpers/wx-mock');
let wx, app, config;
const enableCloud = () => { config.CONFIG.cloudEnabled = true; config.CONFIG.cloudEnvId = 'env-123'; };
// config 必须在 captureApp() 之后加载：captureApp 内部会 resetModules，
// 先加载 config 会拿到与 app.js 所绑实例不同的另一份模块
beforeEach(() => {
  wx = installWxMock();
  app = createAppInstance(captureApp('miniprogram/app'));
  config = loadModule('miniprogram/utils/config');
});

it('未开启云开发时不调用 wx.cloud.init', () => { config.CONFIG.cloudEnabled = false; config.CONFIG.cloudEnvId = ''; app.onLaunch(); expect(wx.cloud.init).not.toHaveBeenCalled(); });
it('开启后用配置的环境 ID 初始化', () => { enableCloud(); app.onLaunch(); expect(wx.cloud.init).toHaveBeenCalledWith({ env: 'env-123', traceUser: true }); });
it('基础库不支持云开发时不抛错', () => { enableCloud(); delete wx.cloud; expect(() => app.onLaunch()).not.toThrow(); });
it('启动时初始化积分与头像系统', () => { app.onLaunch(); expect(wx.__storage.has('avatar-system')).toBe(true); });
