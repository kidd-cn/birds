// 结构守卫:tab 页只能 switchTab 进入,navigateTo/redirectTo 指向 tab 页会运行时静默失败。
const fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '../../miniprogram');
function walk(dir, exts, out = []) {
  fs.readdirSync(dir, { withFileTypes: true }).forEach((e) => {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) walk(p, exts, out);
    else if (exts.includes(path.extname(e.name))) out.push(p);
  });
  return out;
}
const TAB_PAGES = ['pages/navigation/navigation', 'pages/bird-encyclopedia/bird-encyclopedia', 'pages/me/me'];
// 相对路径形式('../bird-encyclopedia/bird-encyclopedia')同样违规——匹配时剥掉 pages/ 前缀;
// 字符串拼接 url('a' + 'b')静态扫描不可见,属固有限制。
const BASE = TAB_PAGES.map((tp) => tp.split('/').slice(-2).join('/'));

it('全局无 navigateTo/redirectTo 指向 tab 页(js 与 wxml navigator)', () => {
  walk(ROOT, ['.js', '.wxml']).forEach((f) => {
    const src = fs.readFileSync(f, 'utf8');
    TAB_PAGES.forEach((tp, i) => {
      const esc = BASE[i].replace(/\//g, '\\/');
      expect(src).not.toMatch(new RegExp(`navigateTo[\\s\\S]{0,80}(pages\\/)?${esc}`));
      expect(src).not.toMatch(new RegExp(`redirectTo[\\s\\S]{0,80}(pages\\/)?${esc}`));
      expect(src.includes(`navigator url="/${tp}`)).toBe(false);
    });
  });
});

it('守卫自检:相对路径形式(../tab/name)必须被抓到', () => {
  const sample = `wx.navigateTo({ url: '../bird-encyclopedia/bird-encyclopedia' });`;
  const esc = 'bird-encyclopedia\\/bird-encyclopedia';
  expect(sample).toMatch(new RegExp(`navigateTo[\\s\\S]{0,80}(pages\\/)?${esc}`));
});
