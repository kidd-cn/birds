// WXSS 结构守护：本分支曾两次因向既有选择器块内插入 :active 而吞掉静止态声明
// （孤儿闭括号、.primary-btn 声明位移）。本用例把关键静止态声明钉在基础块内，
// :active 只允许按压属性。WXSS 无法走渲染测试，文件结构断言是该面的最低护栏。
const fs = require('fs'), path = require('path');
const wxss = fs.readFileSync(
  path.join(__dirname, '../miniprogram/pages/birding-spots/birding-spots.wxss'), 'utf8'
);
const base = wxss.match(/\.primary-btn\s*\{([^}]*)\}/)[1];
const active = wxss.match(/\.primary-btn:active\s*\{([^}]*)\}/)[1];

it('.primary-btn 静止态声明留在基础块', () => {
  expect(base).toContain('width: auto');
  expect(base).toContain('max-width: 85%');
  expect(base).toContain('text-align: center');
});

it('.primary-btn:active 只含按压属性', () => {
  expect(active).not.toContain('width');
  expect(active).not.toContain('max-width');
  expect(active).not.toContain('text-align');
});

it('键帽阴影色变体走 token：navigation/check-in 无硬编码，:root 有定义', () => {
  const read = (p) => fs.readFileSync(path.join(__dirname, '..', p), 'utf8');
  const app = read('miniprogram/app.wxss');
  expect(app).toContain('--shadow-button-green:');
  expect(app).toContain('--shadow-button-amber:');
  expect(read('miniprogram/pages/navigation/navigation.wxss')).not.toContain('0 10rpx 0 #b5ccbf');
  expect(read('miniprogram/pages/activities/check-in.wxss')).not.toContain('0 10rpx 0 #a36100');
});
