const fs = require('fs'), path = require('path');
const { installWxMock, captureComponent, createComponentInstance, loadModule } = require('../../helpers/wx-mock');
let component;
beforeEach(() => {
  installWxMock();
  loadModule('miniprogram/utils/avatar-system').init();
  component = createComponentInstance(captureComponent('miniprogram/components/avatar-display/avatar-display'));
});

it('refresh 装备默认头像并取档位色，尺寸映射正确', () => {
  component.refresh();
  expect(component.data.avatarImage).toBe('/images/avatars/sparrow.png');
  expect(component.data.tierColor).toBe('#4CAF50');
  component.data.size = 'large';
  component.refresh();
  expect(component.data.sizePx).toBe(120);
});

it('组件不再二次派发 tap（源码无 triggerEvent)且 onError 单次回退', () => {
  const js = fs.readFileSync(path.resolve(__dirname, '../../../miniprogram/components/avatar-display/avatar-display.js'), 'utf8');
  expect(js).not.toContain('triggerEvent');
  component.data.avatarImage = '/images/broken.png';
  component.setData.mockClear();
  component.onError();
  expect(component.data.avatarImage).toBe('/images/default-bird.jpg');
  component.setData.mockClear();
  component.onError();
  expect(component.setData).not.toHaveBeenCalled();
});

it('WXML：名称在圆形裁切框外层，边框色绑定 tierColor', () => {
  const wxml = fs.readFileSync(path.resolve(__dirname, '../../../miniprogram/components/avatar-display/avatar-display.wxml'), 'utf8');
  expect(wxml).toContain('avatar-frame');
  expect(wxml).toContain('tierColor');
  expect(wxml.indexOf('avatar-name')).toBeGreaterThan(wxml.indexOf('/view'));
});
