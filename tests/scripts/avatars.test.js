const fs = require('fs'), path = require('path');
const sharp = require('sharp');
const REPO_ROOT = path.resolve(__dirname, '../..');
const IDS = ['sparrow', 'pigeon', 'swallow', 'kingfisher', 'egret', 'hoopoe', 'magpie', 'lapwing',
  'goose', 'redstart', 'spoonbill', 'crested_ibis', 'oriental_stork'];
const dir = path.join(REPO_ROOT, 'miniprogram/images/avatars');

it('13 张头像齐全、非空、单张 ≤ 8KB、总量 < 100KB、字节互异', () => {
  const buffers = IDS.map(id => {
    const p = path.join(dir, `${id}.png`);
    expect(fs.existsSync(p)).toBe(true);
    const buf = fs.readFileSync(p);
    expect(buf.length).toBeGreaterThan(0);
    expect(buf.length).toBeLessThanOrEqual(8192);
    return buf;
  });
  const total = buffers.reduce((n, b) => n + b.length, 0);
  expect(total).toBeLessThan(102400);
  expect(new Set(buffers.map(b => b.toString('base64'))).size).toBe(13);
});

it('每张头像均为 200x200 PNG', async () => {
  for (const id of IDS) {
    const meta = await sharp(path.join(dir, `${id}.png`)).metadata();
    expect(meta.format).toBe('png');
    expect(meta.width).toBe(200);
    expect(meta.height).toBe(200);
  }
});
