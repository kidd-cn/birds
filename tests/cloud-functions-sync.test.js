const fs = require('fs'), path = require('path');
// 本文件位于 tests/ 下（比 tests/utils 等子目录浅一层）：
// helper 用 ./helpers，仓库根为上一级目录
const { installWxMock, loadModule } = require('./helpers/wx-mock');
const REPO_ROOT = path.resolve(__dirname, '..');
const CF = (name) => path.join(REPO_ROOT, 'cloudfunctions', name, 'index.js');
// 云函数不可 require（wx-server-sdk 未安装）：读文本，取出 SHENZHEN_BIRDING_SPOTS 数组字面量沙箱求值
function extractSpots(name) {
  const src = fs.readFileSync(CF(name), 'utf8');
  const start = src.indexOf('const SHENZHEN_BIRDING_SPOTS');
  expect(start).toBeGreaterThan(-1);
  const snippet = src.slice(src.indexOf('[', start), src.indexOf('];', start) + 1);
  return new Function(`return ${snippet};`)();
}

describe('云函数与本地观鸟点事实源同步', () => {
  beforeEach(() => installWxMock());

  test('两个查询云函数的观鸟点与 birdingSpots 名称、别名完全一致', () => {
    const local = loadModule('miniprogram/utils/birdingSpots').SHENZHEN_BIRDING_SPOTS;
    ['getBirdDataBySpot', 'getFeaturedBirdingSpots'].forEach(name => {
      const spots = extractSpots(name);
      expect(spots).toEqual(local.map(({ name, aliases, coordinates, radius, habitat, special_species }) => ({ name, aliases, coordinates, radius, habitat, special_species })));
    });
  });

  test('initBirdDatabase 播种数据与本地 realBirdObservations 完全一致且全部 verified', () => {
    const local = loadModule('miniprogram/utils/birdData').realBirdObservations;
    const src = fs.readFileSync(CF('initBirdDatabase'), 'utf8');
    const start = src.indexOf('const SEED_OBSERVATIONS');
    expect(start).toBeGreaterThan(-1);
    const seed = new Function(`return ${src.slice(src.indexOf('[', start), src.indexOf('];', start) + 1)};`)();
    // 本地记录的 id / hasDistinctPhoto 是本地展示层字段，不入集合；
    // 云端播种额外带 verified + region
    expect(seed).toEqual(local.map(({ id, hasDistinctPhoto, ...rest }) => ({
      ...rest, verified: true, region: '深圳'
    })));
  });

  test('cloudfunctions 内无失效外链域名', () => {
    let hits = 0;
    fs.readdirSync(path.join(REPO_ROOT, 'cloudfunctions')).forEach(dir => {
      const p = path.join(REPO_ROOT, 'cloudfunctions', dir, 'index.js');
      if (!fs.existsSync(p)) return;
      const src = fs.readFileSync(p, 'utf8');
      ['xiangha.com', 'bdstatic.com', 'bing.net'].forEach(host => {
        if (src.includes(host)) { hits += 1; }
      });
    });
    expect(hits).toBe(0);
  });
});
