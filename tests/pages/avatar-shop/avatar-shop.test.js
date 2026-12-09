const { installWxMock, capturePage, createPageInstance, loadModule } = require('../../helpers/wx-mock');
let wx, page, ps;
beforeEach(() => {
  wx = installWxMock(); ps = loadModule('miniprogram/utils/points-system');
  ps.reset(); ps.addPoints('seed', 60);           // currentPoints = 60, totalEarned = 60
  loadModule('miniprogram/utils/avatar-system').reset();
  loadModule('miniprogram/utils/avatar-system').init();
  page = createPageInstance(capturePage('miniprogram/pages/avatar-shop/avatar-shop'));
  page.onLoad();
});

it('档位未解锁时提示累计所需积分', () => {
  page.onAvatarTap({ currentTarget: { dataset: { id: 'hoopoe' } } });
  expect(wx.showToast).toHaveBeenCalledWith({ title: '再获得 40 积分可解锁', icon: 'none' });
});

it('积分不足时提示精确差额', () => {
  page.onAvatarTap({ currentTarget: { dataset: { id: 'pigeon' } } });   // 60-50=10
  page.refresh();
  page.onAvatarTap({ currentTarget: { dataset: { id: 'swallow' } } });  // 50 > 10
  expect(wx.showToast).toHaveBeenLastCalledWith({ title: '积分不足，还差 40 积分', icon: 'none' });
});

it('onCardImgError 用 data-id 精确回退对应项', () => {
  page.onCardImgError({ currentTarget: { dataset: { id: 'hoopoe' } } });
  const hoopoe = page.data.avatars.find(a => a.id === 'hoopoe');
  expect(hoopoe.image).toBe('/images/default-bird.jpg');
});
