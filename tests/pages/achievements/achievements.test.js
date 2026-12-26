const ORIGINAL_TZ = process.env.TZ; process.env.TZ = 'Asia/Shanghai';
const fs = require('fs'), path = require('path');
const { installWxMock, capturePage, createPageInstance, loadModule } = require('../../helpers/wx-mock');
const REPO = path.resolve(__dirname, '../../..');
let wx, page, ps;
const canvasNode = () => {
  const ctx = { fillStyle: '#000', font: '', textAlign: '', _texts: [], scale: jest.fn(), fillRect: jest.fn(),
    fillText: jest.fn(function (text) { this._texts.push({ style: this.fillStyle, text: String(text) }); }),
    beginPath: jest.fn(), arc: jest.fn(), fill: jest.fn(), stroke: jest.fn() };
  return { width: 375, height: 667, getContext: () => ctx };
};
const withCanvas = (saveBehavior) => installWxMock({
  createSelectorQuery: () => {
    const node = canvasNode();
    return { select: () => ({ fields: () => ({ exec: (cb) => cb([{ node, width: 375, height: 667 }]) }) }) };
  },
  canvasToTempFilePath: jest.fn((o) => o.success({ tempFilePath: 'tmp://p.png' })),   // jest.fn 包装以便 toHaveBeenCalledWith
  saveImageToPhotosAlbum: jest.fn(saveBehavior)
});
afterAll(() => { if (ORIGINAL_TZ === undefined) delete process.env.TZ; else process.env.TZ = ORIGINAL_TZ; });

beforeEach(() => {
  wx = withCanvas((o) => o.success({}));
  page = buildPage();
  // ps 必须在 buildPage() 之后加载：capturePage 内部会 resetModules，
  // 先加载会拿到与页面所绑实例不同的另一份模块（同 index.test.js 的 config 约定）
  ps = loadModule('miniprogram/utils/points-system');
});
function buildPage() { return createPageInstance(capturePage('miniprogram/pages/achievements/achievements')); }

it('titleIcon 经 setData 计算且初始称号为学徒', () => {
  page.onShow();
  expect(page.data.titleIcon).toBe('🎓');
  expect(page.data.titles[0]).toBe('观鸟学徒');
});

it('首次进入不发称号奖励', () => {
  page.onShow();
  expect(ps.getTotalEarned()).toBe(0);            // 学徒不发，也不写 previous-title
  page.onShow();
  expect(ps.getTotalEarned()).toBe(0);
});

it('completedLevels 达 5 时升至学者并发 50 分，再次 onShow 不重复（v2 刻度）', () => {
  const schoolData = loadModule('miniprogram/utils/school-data');
  ['prep-1', 'prep-2', 'prep-3', 'hab-wetland-1', 'hab-wetland-2'].forEach(id => schoolData.completeLevel(id, 3));
  const before = ps.getTotalEarned();
  page.onShow();
  expect(page.data.titles[0]).toBe('观鸟学者');
  expect(ps.getTotalEarned()).toBe(before + 50);
  const after = ps.getTotalEarned();
  page.onShow();
  expect(ps.getTotalEarned()).toBe(after);
});

it('海报编排：canvasToTempFilePath 收到 canvas，保存成功 toast', () => {
  page.onShow();
  page.generatePoster();
  expect(wx.canvasToTempFilePath).toHaveBeenCalledWith(expect.objectContaining({ canvas: expect.any(Object) }));
  expect(wx.saveImageToPhotosAlbum).toHaveBeenCalled();
  expect(wx.showToast).toHaveBeenCalledWith(expect.objectContaining({ title: '海报已保存到相册' }));
});

it('海报称号名使用深色文字（不再白字画在浅色区）', () => {
  page.onShow(); page.generatePoster();
  const texts = page.__lastPosterCtx._texts;
  const titleCall = texts.find(t => t.text === page.data.titles[0]);
  expect(titleCall).toBeDefined();
  expect(String(titleCall.style).toLowerCase()).toBe('#2c3e50');
});

it('保存被拒授权时弹窗并引导 openSetting', () => {
  wx = withCanvas((o) => o.fail({ errMsg: 'saveImageToPhotosAlbum:fail auth deny' }));   // 重装 mock 后同步 wx 引用
  page = buildPage();
  page.onShow();
  page.generatePoster();
  expect(wx.showModal).toHaveBeenCalled();
  expect(wx.openSetting).toHaveBeenCalled();
});

// ---- 布局优化结构守卫（2026-12-16 设计稿）----

const readAchievementsFile = (ext) =>
  fs.readFileSync(path.join(REPO, `miniprogram/pages/achievements/achievements.${ext}`), 'utf8');

it('布局守卫：删除与导航栏重复的顶部横幅，wxss 不留 banner 僵尸样式', () => {
  expect(readAchievementsFile('wxml')).not.toContain('top-banner');
  expect(readAchievementsFile('wxss')).not.toMatch(/banner/i);
});

it('布局守卫：头像卡对齐全页栅格（左右 20rpx、圆角 20rpx、自带上边距）', () => {
  expect(readAchievementsFile('wxss')).toMatch(/\.avatar-section\s*\{[^}]*margin:\s*20rpx/);
  expect(readAchievementsFile('wxss')).toMatch(/\.avatar-section\s*\{[^}]*border-radius:\s*20rpx/);
});

it('布局守卫：学习进度只保留关卡/徽章两环，学堂答对仅在称号卡出现一次', () => {
  const wxml = readAchievementsFile('wxml');
  expect((wxml.match(/class="stat-ring"/g) || []).length).toBe(2);
  expect((wxml.match(/schoolCorrectTotal/g) || []).length).toBe(1);
});

it('布局守卫：两个按钮统一栅格（shop-btn 补左右 20rpx，poster-btn 边距不动）', () => {
  expect(readAchievementsFile('wxss')).toMatch(/\.shop-btn\s*\{[^}]*margin:\s*24rpx 20rpx/);
  expect(readAchievementsFile('wxss')).toMatch(/\.poster-btn\s*\{[^}]*margin:\s*30rpx 20rpx 20rpx/);
});

it('口径分离：学堂答对数与积分分开展示', () => {
  const schoolData = loadModule('miniprogram/utils/school-data');
  schoolData.completeLevel('eq-1', 3);
  page.onShow();
  expect(page.data.schoolCorrectTotal).toBe(3);
  const wxml = fs.readFileSync(path.join(REPO, 'miniprogram/pages/achievements/achievements.wxml'), 'utf8');
  expect(wxml).toContain('schoolCorrectTotal');
  expect(wxml).not.toContain('createCanvasContext');
  expect(wxml).toContain('type="2d"');
});

it('徽章墙：迁移老玩家的 4 枚归档徽章照常渲染 + 新章徽章（终审 Critical 1，迁移驱动）', () => {
  // 真 v1 fixture：老玩家 12 关全完成、4 枚旧章徽章
  wx.setStorageSync('birding-school-progress', {
    unlockedLevels: ['eq-1', 'eq-2', 'eq-3', 'sf-1', 'bh-1', 'bh-2', 'bh-3', 'ad-1', 'ad-2', 'ad-3'],
    completedLevels: ['eq-1', 'eq-2', 'eq-3', 'sf-1', 'bh-1', 'bh-2', 'bh-3', 'ad-1', 'ad-2', 'ad-3'],
    scores: {}, badges: ['equipment-master', 'safety-master', 'behavior-master', 'advanced-master']
  });
  page.onShow();
  const names = page.data.badges.map(b => b.name);
  ['装备达人', '安全卫士', '观鸟使者', '进阶专家', '行前准备达人'].forEach(n => expect(names).toContain(n));
});

it('进度分母与百分比按 13 关/6 章计，满进度恰好 100%（终审 Important 3）', () => {
  const schoolData = loadModule('miniprogram/utils/school-data');
  schoolData.LEVELS.forEach(l => schoolData.completeLevel(l.id, 3));
  page.onShow();
  expect(page.data.progressPercent).toBe(100);
  expect(page.data.totalTopics).toBe(6);
  expect(page.data.totalLevels).toBe(13);
});
