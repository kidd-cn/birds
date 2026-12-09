const { createWxMock, installWxMock, loadModule, applyPatch, createPageInstance, createComponentInstance } = require('./wx-mock');
afterAll(() => { ['wx', 'Page', 'Component', 'App'].forEach(k => { delete global[k]; }); });

it('applyPatch 支持嵌套路径、数组下标和平铺键', () => {
  const data = { bird: {}, list: [] };
  applyPatch(data, { 'bird.imageUrl': '/x.jpg', 'list[0].name': '苍鹭', plain: 1 });
  expect(data).toEqual({ bird: { imageUrl: '/x.jpg' }, list: [{ name: '苍鹭' }], plain: 1 });
});

it('Storage 桩：取不到返回空串，写入时深拷贝', () => {
  const wx = createWxMock();
  expect(wx.getStorageSync('nope')).toBe('');
  const original = { a: 1 };
  wx.setStorageSync('k', original); original.a = 2;
  expect(wx.getStorageSync('k')).toEqual({ a: 1 });
  wx.removeStorageSync('k'); expect(wx.getStorageSync('k')).toBe('');
});

it('installWxMock + loadModule：模块缓存被清空', () => {
  installWxMock(); loadModule('miniprogram/utils/points-system').addPoints('t', 1);
  installWxMock(); const total = loadModule('miniprogram/utils/points-system').getTotalEarned();
  expect(total).toBe(0);
});

it('createPageInstance：data 独立、方法可用、setData 生效', () => {
  const config = { data: { n: 1 }, onLoad() { this.setData({ n: this.data.n + 1 }); } };
  const page = createPageInstance(config);
  page.onLoad();
  expect(page.data.n).toBe(2); expect(config.data.n).toBe(1); expect(page.setData.mock.calls.length).toBe(1);
});

it('createComponentInstance：属性默认值进 data，triggerEvent 可断言', () => {
  const component = createComponentInstance({
    properties: { visible: { type: Boolean, value: false } }, data: { list: [] },
    methods: { tap() { this.setData({ 'list[0].id': 'x' }); this.triggerEvent('close'); } }
  });
  expect(component.data.visible).toBe(false);
  component.tap();
  expect(component.data.list[0].id).toBe('x'); expect(component.triggerEvent).toHaveBeenCalledWith('close');
});

it('getWindowInfo 默认给 375x667@2x，showModal 自动成功', () => {
  const wx = createWxMock();
  expect(wx.getWindowInfo()).toEqual({ windowWidth: 375, windowHeight: 667, pixelRatio: 2 });
  let confirmed = null;
  wx.showModal({ success: (res) => { confirmed = res; } });
  expect(confirmed).toEqual({ confirm: true });
});

it('createSelectorQuery 默认链式调用并以 [null] 回调', () => {
  const wx = createWxMock();
  let received;
  wx.createSelectorQuery().select('#a').fields({ node: true }).exec((res) => { received = res; });
  expect(received).toEqual([null]);
});

it('overrides 覆盖同名 API 且不影响其他默认', () => {
  const fakeNode = { getContext: () => ({}) };
  const wx = createWxMock({
    createSelectorQuery: () => ({ select: () => ({ fields: () => ({ exec: (cb) => cb([{ node: fakeNode }]) }) }) }),
    canvasToTempFilePath: (opts) => opts.success({ tempFilePath: 'tmp://poster.png' })
  });
  let node; let filePath;
  wx.createSelectorQuery().select('#p').fields({ node: true, size: true }).exec((res) => { node = res[0].node; });
  wx.canvasToTempFilePath({ canvas: node, success: (res) => { filePath = res.tempFilePath; } });
  expect(node).toBe(fakeNode); expect(filePath).toBe('tmp://poster.png');
  expect(wx.showToast).toBeDefined();
});
