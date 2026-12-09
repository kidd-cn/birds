const fs = require('fs'), path = require('path');
const { installWxMock, capturePage, createPageInstance } = require('../../helpers/wx-mock');
let wx, page;
const REPO = path.resolve(__dirname, '../../..');
beforeEach(() => { wx = installWxMock(); page = createPageInstance(capturePage('miniprogram/pages/activities/activity-center')); });

it('包含头像商店与我的成就两项，成就直达 achievements', () => {
  page.goToAvatarShop();
  expect(wx.navigateTo).toHaveBeenCalledWith({ url: '/pages/avatar-shop/avatar-shop' });
  page.goToAchievements();
  expect(wx.navigateTo).toHaveBeenLastCalledWith({ url: '/pages/achievements/achievements' });
  const wxml = fs.readFileSync(path.join(REPO, 'miniprogram/pages/activities/activity-center.wxml'), 'utf8');
  expect(wxml).toContain('我的成就');
  expect(wxml).toContain('goToAchievements');
});
