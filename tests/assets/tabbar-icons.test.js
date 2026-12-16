// tests/assets/tabbar-icons.test.js
const fs = require('fs'), path = require('path');
const DIR = path.resolve(__dirname, '../../miniprogram/images/tabbar');
const ICONS = ['home', 'home-active', 'guide', 'guide-active', 'me', 'me-active'];
it.each(ICONS)('tabBar 图标 %s.png 存在且为 81×81 PNG(<2KB)', (name) => {
  const buf = fs.readFileSync(path.join(DIR, `${name}.png`));
  expect(buf.subarray(0, 8)).toEqual(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]));  // PNG 魔数
  expect(buf.readUInt32BE(16)).toBe(81);   // IHDR width
  expect(buf.readUInt32BE(20)).toBe(81);   // IHDR height
  expect(buf.length).toBeLessThan(2048);
});
