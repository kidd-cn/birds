const fs = require('fs'), path = require('path');
const { installWxMock, capturePage, createPageInstance } = require('../../helpers/wx-mock');
let wx, levelPage, homePage, topicPage;
const REPO = path.resolve(__dirname, '../../..');
const readWxml = (p) => fs.readFileSync(path.resolve(REPO, 'miniprogram/pages/birding-school', p), 'utf8');
beforeEach(() => {
  jest.useFakeTimers(); wx = installWxMock();
  levelPage = createPageInstance(capturePage('miniprogram/pages/birding-school/level-detail/level-detail'));
  homePage = createPageInstance(capturePage('miniprogram/pages/birding-school/school-home/school-home'));
  topicPage = createPageInstance(capturePage('miniprogram/pages/birding-school/topic-detail/topic-detail'));
});
afterEach(() => jest.useRealTimers());

// 逐题作答并推进（choice 传正确项 id，sort 传正确序，fill 传正确答案）
const answerThrough = (page) => {
  const qs = page.data.questions;
  qs.forEach((q, i) => {
    let answer;
    if (q.type === 'choice') answer = q.options.find(o => o.isCorrect).id;
    else if (q.type === 'sort') answer = q.correctOrder;
    else answer = q.correctAnswer;
    page.onQuestionAnswer({ detail: { answer } });
    jest.advanceTimersByTime(800);
  });
};

it('无效 levelId 时提示并返回，不抛错', () => {
  expect(() => levelPage.onLoad({ levelId: 'no-such-level' })).not.toThrow();
  expect(wx.showToast).toHaveBeenCalledWith(expect.objectContaining({ icon: 'none' }));
  expect(wx.navigateBack).toHaveBeenCalled();
});

it('800ms 切题延迟内重复收到 answer 事件只推进一题；onUnload 清理定时器', () => {
  levelPage.onLoad({ levelId: 'prep-1' });
  levelPage.onQuestionAnswer({ detail: { answer: 'A' } });
  levelPage.onQuestionAnswer({ detail: { answer: 'B' } });
  jest.advanceTimersByTime(800);
  expect(levelPage.data.currentQuestionIndex).toBe(1);
  expect(levelPage.data.answers[0]).toBe('A');
  levelPage.onQuestionAnswer({ detail: { answer: ['a'] } });
  levelPage.onUnload();
  jest.advanceTimersByTime(1000);
  expect(levelPage.data.currentQuestionIndex).toBe(1);
});

it('level-detail 定义 onImageError，题图加载失败时隐藏该图而不是换成鸟类照片', () => {
  levelPage.onLoad({ levelId: 'prep-1' });
  levelPage.setData({ 'questions[0].image': '/images/broken.jpg' });
  expect(typeof levelPage.onImageError).toBe('function');
  levelPage.onImageError();
  expect(levelPage.data.questions[0].image).toBeNull();
});

it('school-home：6 章卡片、称号展示与 13 关文案', () => {
  const spy = jest.spyOn(homePage, 'loadTopics');
  homePage.onLoad(); homePage.onShow();
  expect(spy).toHaveBeenCalledTimes(1);
  expect(homePage.data.topics).toHaveLength(6);
  expect(homePage.data.rank.title).toBe('观鸟学徒');
  const positions = homePage.data.topics.map(t => `${t.position.top},${t.position.left}`);
  expect(new Set(positions).size).toBe(6); // 6 个位置互不重叠
  const wxml = readWxml('school-home/school-home.wxml');
  expect(wxml).toContain('完成全部 13 关可解锁「观鸟大师」称号');
  expect(wxml).toContain('{{rank.icon}}');
  expect(wxml).toContain('{{rank.title}}');
});

it('生境关完成页：anchorSpot 与 jumpBird 就位，跳转拼 URL 参数', () => {
  levelPage.onLoad({ levelId: 'hab-wetland-1' });
  answerThrough(levelPage);
  expect(levelPage.data.completed).toBe(true);
  expect(levelPage.data.anchorSpot).toBe('深圳湾公园');
  expect(levelPage.data.jumpBird).toBe('黑脸琵鹭');
  levelPage.goToSpot();
  expect(wx.navigateTo).toHaveBeenCalledWith({ url: expect.stringContaining('/pages/birding-spots/birding-spots?spot=') });
  expect(wx.navigateTo).toHaveBeenCalledWith({ url: expect.stringContaining(encodeURIComponent('深圳湾公园')) });
  levelPage.goToEncyclopedia();
  // 图鉴是 tab 页：switchTab 不带参数，走一次性 storage 契约（pendingEncyclopediaSpecies）
  expect(wx.switchTab).toHaveBeenCalledWith({ url: '/pages/bird-encyclopedia/bird-encyclopedia' });
  expect(wx.getStorageSync('pendingEncyclopediaSpecies')).toBe('黑脸琵鹭');
});

it('prep 关完成：anchorSpot 为空，wxml 门控 spot 入口（Review Focus 5）', () => {
  levelPage.onLoad({ levelId: 'prep-1' });
  answerThrough(levelPage);
  expect(levelPage.data.completed).toBe(true);
  expect(levelPage.data.anchorSpot).toBe('');
  expect(levelPage.data.jumpBird).toBe(''); // prep 无 roster 鸟
  const wxml = readWxml('level-detail/level-detail.wxml');
  expect(wxml).toContain('wx:if="{{anchorSpot}}"');
  expect(wxml).toContain('wx:if="{{jumpBird}}"');
});

it('章末关完成：继续下一关跨章直达下一章首关（真机 RC-1，全新完成）', () => {
  levelPage.onLoad({ levelId: 'prep-3' });
  answerThrough(levelPage);
  expect(levelPage.data.completed).toBe(true);
  levelPage.goToNextLevel();
  expect(wx.redirectTo).toHaveBeenCalledWith({ url: expect.stringContaining('levelId=hab-wetland-1') });
});

it('重玩已完成章末关：继续下一关仍按链位直达下一章首关（真机复现·迁移已完成态）', () => {
  // 真机场景：迁移后行前 3 关 + hab-wetland-1 解锁均已成历史，用户重玩已完成章末关
  wx.setStorageSync('birding-school-progress', {
    version: 2,
    unlockedLevels: ['prep-1', 'prep-2', 'prep-3', 'hab-wetland-1'],
    completedLevels: ['prep-1', 'prep-2', 'prep-3'],
    scores: {}, badges: ['prep-master'], archived: {}
  });
  levelPage.onLoad({ levelId: 'prep-3' }); // 重玩已完成关
  answerThrough(levelPage);
  expect(levelPage.data.completed).toBe(true);
  levelPage.goToNextLevel();
  expect(wx.redirectTo).toHaveBeenCalledWith({ url: expect.stringContaining('levelId=hab-wetland-1') });
});

it('school-home 继续研学入口：有进度显示下一关名，全完成隐藏（真机 RC-2）', () => {
  // 走真实完成流制造进度：完成 prep-1
  levelPage.onLoad({ levelId: 'prep-1' });
  answerThrough(levelPage);
  homePage.onShow();
  expect(homePage.data.resumeLevel).toMatchObject({ id: 'prep-2' });
  const wxml = readWxml('school-home/school-home.wxml');
  expect(wxml).toContain('继续研学');
  expect(wxml).toContain('wx:if="{{resumeLevel}}"');
});

it('topic-detail：进章轮换锚定点并展示本次研学地点（题池化 Task 2）', () => {
  const wxml = readWxml('topic-detail/topic-detail.wxml');
  expect(wxml).toContain('本次研学地点');
  topicPage.onLoad({ topicId: 'hab-wetland' });
  expect(['深圳湾公园', '华侨城国家湿地公园', '福田红树林生态公园', '内伶仃福田国家级自然保护区'])
    .toContain(topicPage.data.anchorSpot);
});

it('topic-detail：onLoad+onShow 只轮换一次，返回章页（再 onShow）不换锚，多次进章走遍点池（终审 Critical 1）', () => {
  const pool = ['深圳湾公园', '华侨城国家湿地公园', '福田红树林生态公园', '内伶仃福田国家级自然保护区'];
  const seen = [];
  for (let i = 0; i < 4; i++) {
    const p = createPageInstance(capturePage('miniprogram/pages/birding-school/topic-detail/topic-detail'));
    p.onLoad({ topicId: 'hab-wetland' });
    p.onShow(); // 微信进入页面必触发 onShow
    expect(p.data.anchorSpot).toBe(pool[i]);
    p.onShow(); // 从关卡返回再触发 onShow：不换锚
    expect(p.data.anchorSpot).toBe(pool[i]);
    seen.push(p.data.anchorSpot);
  }
  expect(new Set(seen).size).toBe(4);
});

it('topic-detail：章徽章文案使用章 badge.name', () => {
  topicPage.onLoad({ topicId: 'hab-wetland' });
  expect(topicPage.data.topic.badge.name).toBe('湿地海岸使者');
  const wxml = readWxml('topic-detail/topic-detail.wxml');
  expect(wxml).toContain('{{topic.badge.name}}');
  expect(wxml).not.toContain('达人" 徽章');
});

it('progress-map：容器高度容纳 6 章节点，连接线 5 条（终审 Critical 2）', () => {
  const wxss = fs.readFileSync(path.resolve(REPO, 'miniprogram/components/progress-map/progress-map.wxss'), 'utf8');
  const heightMatch = wxss.match(/\.progress-map\s*\{[^}]*height:\s*(\d+)rpx/);
  expect(Number(heightMatch[1])).toBeGreaterThanOrEqual(1250); // 末章 top 1080 + 节点高度
  const wxml = fs.readFileSync(path.resolve(REPO, 'miniprogram/components/progress-map/progress-map.wxml'), 'utf8');
  [1, 2, 3, 4, 5].forEach(n => expect(wxml).toContain('line-' + n));
  expect(wxss).toMatch(/\.line-4/);
  expect(wxss).toMatch(/\.line-5/);
});

it('topic-detail：章图标用章自身 icon（终审 Important 4）', () => {
  topicPage.onLoad({ topicId: 'hab-wetland' });
  expect(topicPage.data.topic.icon).toBe('🌊');
});

it('level-card 不再展示 12 题池总量，改为每次 3 题（终审 Important 8）', () => {
  const wxml = fs.readFileSync(path.resolve(REPO, 'miniprogram/components/level-card/level-card.wxml'), 'utf8');
  expect(wxml).not.toContain('level.questions.length');
  expect(wxml).toContain('每次 3 题');
});

it('关卡页抽样 3 题并按抽中题计分（Review Focus 1 端到端，终审 Important 5）', () => {
  levelPage.onLoad({ levelId: 'hab-wetland-1' });
  expect(levelPage.data.questions).toHaveLength(3);
  const drawnIds = levelPage.data.questions.map(q => q.id);
  answerThrough(levelPage);
  expect(levelPage.data.completed).toBe(true);
  expect(levelPage.data.correctCount).toBe(3);
  const keys = Object.keys(wx.getStorageSync('points-system').earnedKeys);
  drawnIds.forEach(id => expect(keys).toContain('question:' + id));
});

it('非默认锚定点：关卡锚、抽样变体与 goToSpot 均用当前锚（终审 Important 5 / Review Focus 4）', () => {
  wx.setStorageSync('birding-school-progress', {
    version: 2,
    unlockedLevels: ['prep-1', 'prep-2', 'prep-3', 'hab-wetland-1', 'hab-wetland-2'],
    completedLevels: ['prep-1', 'prep-2', 'prep-3'],
    scores: {}, badges: [], archived: {},
    lastSpot: { 'hab-wetland': '华侨城国家湿地公园' }
  });
  levelPage.onLoad({ levelId: 'hab-wetland-1' });
  expect(levelPage.data.level.anchorSpot).toBe('华侨城国家湿地公园');
  const variant = levelPage.data.questions.find(q => q.id.includes('-spot-'));
  expect(variant).toBeTruthy();
  expect(variant.id.startsWith('hab-wetland-spot-oct-')).toBe(true);
  answerThrough(levelPage);
  expect(levelPage.data.anchorSpot).toBe('华侨城国家湿地公园');
  levelPage.goToSpot();
  expect(wx.navigateTo).toHaveBeenCalledWith({ url: expect.stringContaining(encodeURIComponent('华侨城国家湿地公园')) });
});

it('从关卡返回章页（keepAnchor）不轮换锚（Critical 1 延续）', () => {
  topicPage.onLoad({ topicId: 'hab-wetland' });
  const first = topicPage.data.anchorSpot;
  const p2 = createPageInstance(capturePage('miniprogram/pages/birding-school/topic-detail/topic-detail'));
  p2.onLoad({ topicId: 'hab-wetland', keepAnchor: '1' });
  expect(p2.data.anchorSpot).toBe(first);
});
