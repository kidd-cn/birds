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
