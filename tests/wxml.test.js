const fs = require('fs'), path = require('path');
const { findUnbalancedTags } = require('./helpers/wxml');
const REPO_ROOT = path.resolve(__dirname, '..');
function listWxml(dir, out = []) { // 递归收集 miniprogram 下所有 .wxml，跳过 .git 与 node_modules
  fs.readdirSync(dir, { withFileTypes: true }).forEach((entry) => {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (entry.name === '.git' || entry.name === 'node_modules') return;
      listWxml(full, out);
    } else if (entry.name.endsWith('.wxml')) {
      out.push(full);
    }
  });
  return out;
}

it('配对、自闭合、注释内的标签都通过；未闭合与错配被报告', () => {
  expect(findUnbalancedTags('<view><text>hi</text></view>')).toEqual([]);
  expect(findUnbalancedTags('<image src="/images/a.jpg" />')).toEqual([]);
  expect(findUnbalancedTags('<!-- <view> 注释 --><text>a</text>')).toEqual([]);
  expect(findUnbalancedTags('<view><text>a</view>').length).toBeGreaterThan(0);   // 错配
  expect(findUnbalancedTags('<view><text>a</text>').length).toBeGreaterThan(0);    // view 未闭合
});

it('miniprogram 下所有 WXML 标签开闭配对', () => {
  const files = listWxml(path.join(REPO_ROOT, 'miniprogram'));
  expect(files.length).toBeGreaterThan(0);
  files.forEach(file => {
    expect({ file, errors: findUnbalancedTags(fs.readFileSync(file, 'utf8')) }).toEqual({ file, errors: [] });
  });
});

it('wx:key 不再用 index：仅 myObservations（append-only 无稳定 id）保留', () => {
  const offenders = listWxml(path.join(REPO_ROOT, 'miniprogram'))
    .filter(file => !file.endsWith('pages/index/index.wxml'))
    .filter(file => fs.readFileSync(file, 'utf8').includes('wx:key="index"'));
  expect(offenders).toEqual([]);
});
