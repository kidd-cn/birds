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

it('全局无 navigateTo/redirectTo 指向 tab 页(js 与 wxml navigator)', () => {
  walk(ROOT, ['.js', '.wxml']).forEach((f) => {
    const src = fs.readFileSync(f, 'utf8');
    TAB_PAGES.forEach((tp) => {
      const esc = tp.replace(/\//g, '\\/');
      expect(src).not.toMatch(new RegExp(`navigateTo[\\s\\S]{0,80}${esc}`));
      expect(src).not.toMatch(new RegExp(`redirectTo[\\s\\S]{0,80}${esc}`));
      expect(src.includes(`navigator url="/${tp}`)).toBe(false);
    });
  });
});
