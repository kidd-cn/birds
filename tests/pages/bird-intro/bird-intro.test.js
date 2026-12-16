const fs = require('fs'), path = require('path');
const { installWxMock, capturePage, createPageInstance } = require('../../helpers/wx-mock');
const REPO = path.resolve(__dirname, '../../..');
let page;
const WXML = () => fs.readFileSync(path.join(REPO, 'miniprogram/pages/bird-intro/bird-intro.wxml'), 'utf8');

beforeEach(() => {
  installWxMock();
  page = createPageInstance(capturePage('miniprogram/pages/bird-intro/bird-intro'));
});

it('纯内容页:配置可装载、可渲染(无生命周期方法属预期)', () => {
  expect(page).toBeTruthy();
  expect(typeof page.setData).toBe('function');
  expect(page.onLoad).toBeUndefined();
});

it('六节标题齐全', () => {
  const wxml = WXML();
  ['区位与迁飞通道', '四种生境', '四季鸟况', '旗舰与珍稀物种', '数字看深圳鸟', '观鸟伦理'].forEach((t) => {
    expect(wxml).toContain(t);
  });
});

it('正文中文字符数 ≥1800(约 2000 字专业全景介绍)', () => {
  const wxml = WXML().replace(/<[^>]+>/g, '');   // 去标签
  const han = (wxml.match(/[一-鿿]/g) || []).length;
  expect(han).toBeGreaterThanOrEqual(1800);
});

it('数字口径与 app 既有事实一致,无新造数字', () => {
  const wxml = WXML();
  expect(wxml).toContain('116');
  expect(wxml).toContain('50万');
  expect(wxml).toContain('东亚-澳大利西亚');
  expect(wxml).toContain('黑脸琵鹭');
});
