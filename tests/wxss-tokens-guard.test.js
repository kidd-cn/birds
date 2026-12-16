// 全局 wxss token 守卫:豁免名单棘轮(只减不增)。规则依据 2026-12-17 设计稿。
const fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '../miniprogram');
// 全量文件清单(硬编码),EXEMPT 之外的都受守卫管辖
const ALL = [
  'app.wxss',
  'pages/index/index.wxss',
  'pages/navigation/navigation.wxss',
  'pages/bird-encyclopedia/bird-encyclopedia.wxss',
  'pages/birding-spots/birding-spots.wxss',
  'pages/birding-school/school-home/school-home.wxss',
  'pages/birding-school/topic-detail/topic-detail.wxss',
  'pages/birding-school/level-detail/level-detail.wxss',
  'pages/activities/activity-center.wxss',
  'pages/activities/check-in.wxss',
  'pages/activities/knowledge-quiz.wxss',
  'pages/activities/identification-game.wxss',
  'pages/activities/sound-game.wxss',
  'pages/avatar-shop/avatar-shop.wxss',
  'pages/achievements/achievements.wxss',
  'pages/me/me.wxss',
  'pages/bird-intro/bird-intro.wxss',
  'components/progress-map/progress-map.wxss',
  'components/activity-panel/activity-panel.wxss',
  'components/level-card/level-card.wxss',
  'components/quiz-choice/quiz-choice.wxss',
  'components/quiz-fill/quiz-fill.wxss',
  'components/quiz-sort/quiz-sort.wxss',
  'components/avatar-display/avatar-display.wxss',
  'components/star-rating/star-rating.wxss',
];
const EXEMPT = [];   // 2026-12-17 终态:全量管辖,棘轮不可回拨
const read = (f) => fs.readFileSync(path.join(ROOT, f), 'utf8')
  .replace(/\/\*[\s\S]*?\*\//g, '')
  .replace(/^\s*--[a-z-]+\s*:[^;]+;\s*$/gm, '');   // token 定义行是真值来源,不属用法禁令范围
const compact = (s) => s.replace(/\s+/g, '');   // 渐变等精确匹配前先压空白,防空格变体绕过

/** 递归收集 miniprogram/{pages,components} 下全部 wxss(相对 ROOT),用于清单防漂移 */
function listWxss(dir, prefix) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const rel = `${prefix}/${e.name}`;
    return e.isDirectory() ? listWxss(path.join(dir, e.name), rel) : (rel.endsWith('.wxss') ? [rel] : []);
  });
}
const ON_DISK = [
  'app.wxss',
  ...listWxss(path.join(ROOT, 'pages'), 'pages'),
  ...listWxss(path.join(ROOT, 'components'), 'components'),
];
const RADIUS_OK = new Set(['0', '8rpx', '20rpx', '50rpx', '50%']);   // 0 = 直角段,合法

describe('wxss token 守卫', () => {
  it('清单防漂移:ALL 与磁盘上的 wxss 全集完全一致(新页面/组件必须入册)', () => {
    expect([...ALL].sort()).toEqual([...ON_DISK].sort());
  });

  it('豁免名单合法:无重复、均为 ALL 成员(棘轮只减不增靠评审把关,此测试防伪造文件名)', () => {
    expect(new Set(EXEMPT).size).toBe(EXEMPT.length);
    EXEMPT.forEach(f => expect(ALL).toContain(f));
  });

  it.each(ALL.filter(f => !EXEMPT.includes(f)))('%s 圆角全走三档/变量/50%(含四向长手写)', (f) => {
    const vals = [...read(f).matchAll(/border(?:-top|-bottom|-left|-right)?-radius:\s*([^;]+);/g)].map(m => m[1]);
    vals.forEach(v => {
      v.trim().split(/\s+/).forEach(seg => {
        expect(seg.startsWith('var(--radius') || RADIUS_OK.has(seg)).toBe(true);
      });
    });
  });

  it.each(ALL.filter(f => !EXEMPT.includes(f)))('%s 阴影只走 token 或 none', (f) => {
    const vals = [...read(f).matchAll(/box-shadow:\s*([^;]+);/g)].map(m => m[1]);
    vals.forEach(v => {
      expect(v.trim() === 'none' || v.trim().startsWith('var(--shadow')).toBe(true);
    });
  });

  it.each(ALL.filter(f => !EXEMPT.includes(f)))('%s 无手写白底(#fff/#ffffff/white)、无页面渐变字面量', (f) => {
    const css = read(f);
    expect(css).not.toMatch(/background(?:-color)?:\s*(#fff\b|#ffffff\b|white\b)/);
    expect(compact(css)).not.toContain(compact('linear-gradient(180deg, #e8f5e9 0%, #f0f8f4 100%)'));
  });

  it('蓝键帽语义保留:答题提交按钮不得改绿(与选项对错反馈混淆)', () => {
    ['components/quiz-fill/quiz-fill.wxss', 'components/quiz-sort/quiz-sort.wxss'].forEach((f) => {
      expect(read(f)).toContain('var(--shadow-button-blue)');
    });
  });
});
