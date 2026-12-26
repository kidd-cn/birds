// tests/utils/school-data.test.js
const { installWxMock } = require('../helpers/wx-mock');

const V1_PROGRESS = {
  unlockedLevels: ['eq-1', 'eq-2', 'eq-3', 'sf-1'],
  completedLevels: ['eq-1', 'eq-2', 'eq-3', 'sf-1', 'bh-1'],
  scores: { 'eq-1': 3, 'sf-1': 2 },
  badges: ['equipment-master']
};

let wx, schoolData;
beforeEach(() => {
  jest.resetModules();
  wx = installWxMock();
  schoolData = require('../../miniprogram/utils/school-data');
});

describe('v2 结构', () => {
  it('6 章 13 关，锚定点与徽章元数据齐备', () => {
    expect(schoolData.TOPICS).toHaveLength(6);
    expect(schoolData.LEVELS).toHaveLength(13);
    const byId = Object.fromEntries(schoolData.TOPICS.map(t => [t.id, t]));
    expect(byId['prep']).toMatchObject({ order: 1, badge: { name: '行前准备达人' } });
    expect(byId['prep'].anchorSpot).toBeUndefined();
    expect(byId['hab-wetland']).toMatchObject({ anchorSpot: '深圳湾公园', badge: { name: '湿地海岸使者' } });
    expect(byId['hab-mangrove'].anchorSpot).toBe('福田红树林生态公园');
    expect(byId['hab-reservoir'].anchorSpot).toBe('西丽湖');
    expect(byId['hab-forest'].anchorSpot).toBe('仙湖植物园');
    expect(byId['hab-park'].anchorSpot).toBe('洪湖公园');
    schoolData.TOPICS.forEach(t => {
      expect(t.levels).toHaveLength(schoolData.LEVELS.filter(l => l.chapterId === t.id).length);
    });
  });

  it('关卡线性链与章内顺序正确（getNextLevel/跨章解锁）', () => {
    const chain = schoolData.LEVELS.map(l => l.id);
    expect(chain).toEqual([
      'prep-1', 'prep-2', 'prep-3',
      'hab-wetland-1', 'hab-wetland-2',
      'hab-mangrove-1', 'hab-mangrove-2',
      'hab-reservoir-1', 'hab-reservoir-2',
      'hab-forest-1', 'hab-forest-2',
      'hab-park-1', 'hab-park-2'
    ]);
    expect(schoolData.getNextLevel('prep', 1).id).toBe('prep-2');
    expect(schoolData.getNextLevel('prep', 3)).toBeNull(); // 章内末关
    expect(schoolData.getQuestionsByLevelId('prep-1')).toHaveLength(3); // 行前内容已回填（Task 2）
  });

  it('BIRD_IMAGE_MAP 覆盖 37 种且 imageUrl 全 https', () => {
    const { QUIZ_QUESTIONS } = require('../../miniprogram/utils/quiz-bank');
    const birds = [...new Set(QUIZ_QUESTIONS.map(q => q.bird))];
    expect(Object.keys(schoolData.BIRD_IMAGE_MAP).sort()).toEqual(birds.sort());
    Object.values(schoolData.BIRD_IMAGE_MAP).forEach(url => expect(url).toMatch(/^https:\/\//));
  });
});

describe('v1→v2 映射迁移（Review Focus 1/2/3）', () => {
  it('v1 fixture（eq/sf/bh/ad 全完成）→ completedLevels 纯新 id，不含任何旧 id', () => {
    const v2 = schoolData.migrateProgress({ ...V1_PROGRESS });
    expect(v2.version).toBe(2);
    expect(v2.completedLevels).toEqual(['prep-1', 'prep-2', 'prep-3']);
    v2.completedLevels.forEach(id => expect(id).not.toMatch(/^(eq|sf|bh|ad)-/));
    expect(v2.unlockedLevels).toEqual(['prep-1', 'prep-2', 'prep-3', 'hab-wetland-1']);
    expect(v2.badges).toContain('prep-master'); // 行前三关全完成补章徽章
  });

  it('部分完成的 v1：只映射已完成关，解锁到首个未完成关', () => {
    const v2 = schoolData.migrateProgress({
      unlockedLevels: ['eq-1'],
      completedLevels: ['eq-1', 'eq-2'],
      scores: {}, badges: []
    });
    expect(v2.completedLevels).toEqual(['prep-1']);
    expect(v2.unlockedLevels).toEqual(['prep-1', 'prep-2']);
    expect(v2.badges).toEqual([]); // 行前未全完成不发章徽章
  });

  it('迁移不发分：纯函数不触碰 points-system', () => {
    wx.setStorageSync('points-system', { totalEarned: 100, currentPoints: 100, earnedKeys: {} });
    schoolData.migrateProgress({ ...V1_PROGRESS });
    const ps = wx.getStorageSync('points-system');
    expect(ps.earnedKeys).toEqual({}); // 无 level:/badge:/question: 新键
  });

  it('幂等：v2 再迁移原样返回，archived 只写一次', () => {
    const once = schoolData.migrateProgress({ ...V1_PROGRESS });
    const twice = schoolData.migrateProgress(once);
    expect(twice).toEqual(once);
  });

  it('v1 分数/徽章/完成列表进 archived 且原样保留', () => {
    const v2 = schoolData.migrateProgress({ ...V1_PROGRESS });
    expect(v2.archived.completedLevels).toEqual(V1_PROGRESS.completedLevels);
    expect(v2.archived.scores).toEqual(V1_PROGRESS.scores);
    expect(v2.archived.badges).toEqual(V1_PROGRESS.badges);
    expect(v2.archived.migratedAt).toBeTruthy();
    expect(v2.scores).toEqual({}); // 新命名空间从零开始
  });

  it('getProgress 惰性迁移：读到 v1 自动转换并写回 storage', () => {
    wx.setStorageSync('birding-school-progress', { ...V1_PROGRESS });
    const progress = schoolData.getProgress();
    expect(progress.version).toBe(2);
    expect(progress.completedLevels).toEqual(['prep-1', 'prep-2', 'prep-3']);
    expect(wx.getStorageSync('birding-school-progress').version).toBe(2);
  });
});

describe('称号刻度', () => {
  it.each([
    [0, '观鸟学徒'], [3, '观鸟学徒'], [4, '观鸟学徒'],
    [5, '观鸟学者'], [8, '观鸟学者'],
    [9, '观鸟专家'], [12, '观鸟专家'],
    [13, '观鸟大师']
  ])('完成 %i 关 → %s', (count, title) => {
    expect(schoolData.getRankTitle(count).title).toBe(title);
  });
});

describe('生境研学内容（Task 3，roster 18 种）', () => {
  const HAB_IDS = ['hab-wetland', 'hab-mangrove', 'hab-reservoir', 'hab-forest', 'hab-park'];
  const EXPECTED_ROSTER = [
    '黑脸琵鹭', '反嘴鹬', '红嘴鸥', '针尾鸭',
    '黄胸鹀', '白肩雕', '黑翅长脚鹬', '弯嘴滨鹬',
    '夜鹭', '白胸翡翠', '小䴙䴘',
    '赤红山椒鸟', '叉尾太阳鸟', '红嘴蓝鹊', '朱背啄花鸟',
    '普通翠鸟', '暗绿绣眼鸟', '红耳鹎'
  ];

  it('hab 五章各 2 关、每关 3 题，共 30 题', () => {
    let total = 0;
    HAB_IDS.forEach(chapterId => {
      const levels = schoolData.getLevelsByTopicId(chapterId);
      expect(levels).toHaveLength(2);
      levels.forEach(level => {
        const qs = schoolData.getQuestionsByLevelId(level.id);
        expect(qs).toHaveLength(3);
        total += qs.length;
      });
    });
    expect(total).toBe(30);
  });

  it('roster 18 种跨章不重复，每题 bird ∈ roster', () => {
    const birds = [];
    HAB_IDS.forEach(chapterId => {
      schoolData.getLevelsByTopicId(chapterId).forEach(level => {
        schoolData.getQuestionsByLevelId(level.id).forEach(q => birds.push(q.bird));
      });
    });
    expect([...new Set(birds)].sort()).toEqual([...EXPECTED_ROSTER].sort());
  });

  it('每题 source ∈ {spot-special, habitat, image-feature}（Review Focus 4）', () => {
    HAB_IDS.forEach(chapterId => {
      schoolData.getLevelsByTopicId(chapterId).forEach(level => {
        schoolData.getQuestionsByLevelId(level.id).forEach(q => {
          expect(['spot-special', 'habitat', 'image-feature']).toContain(q.source);
          expect(q.bird).toBeTruthy();
        });
      });
    });
  });

  it('看图题：每章 ≥1 道，image 与 BIRD_IMAGE_MAP[bird] 一致且非空', () => {
    HAB_IDS.forEach(chapterId => {
      const imageQs = [];
      schoolData.getLevelsByTopicId(chapterId).forEach(level => {
        schoolData.getQuestionsByLevelId(level.id).forEach(q => {
          if (q.source === 'image-feature') {
            imageQs.push(q);
            expect(q.image).toBe(schoolData.BIRD_IMAGE_MAP[q.bird]);
            expect(q.image).toMatch(/^https:\/\//);
          }
        });
      });
      expect(imageQs.length).toBeGreaterThanOrEqual(1);
    });
  });

  it('居留型表述与 shenzhenBirds 结构化字段一致（机械断言）', () => {
    const { SIBIAO_BIRDS } = require('../../miniprogram/utils/shenzhenBirds');
    const residencyOf = Object.fromEntries(SIBIAO_BIRDS.map(b => [b.name, b.residency]));
    const TERMS = ['留鸟', '冬候鸟', '夏候鸟', '旅鸟'];
    HAB_IDS.forEach(chapterId => {
      schoolData.getLevelsByTopicId(chapterId).forEach(level => {
        schoolData.getQuestionsByLevelId(level.id).forEach(q => {
          const residency = residencyOf[q.bird];
          ['text', 'explanation'].forEach(field => {
            const value = String(q[field] || '');
            TERMS.forEach(term => {
              if (value.includes(term)) {
                expect(value.includes(residency)).toBe(true); // 题面提到居留型 → 必须与该鸟结构化居留型一致
              }
            });
          });
        });
      });
    });
  });
});

describe('行前准备内容（Task 2，旧题精选）', () => {
  it('prep 三关各 3 题，question id 保留旧值，source=prep-legacy', () => {
    ['prep-1', 'prep-2', 'prep-3'].forEach(id => {
      const qs = schoolData.getQuestionsByLevelId(id);
      expect(qs).toHaveLength(3);
      qs.forEach(q => {
        expect(q.id).toMatch(/^(eq|sf|bh|ad)-/); // 旧 id 保留 → question: 积分键连续
        expect(q.source).toBe('prep-legacy');
      });
    });
  });

  it('prep 题型覆盖：每关至少两种题型', () => {
    ['prep-1', 'prep-2', 'prep-3'].forEach(id => {
      const types = new Set(schoolData.getQuestionsByLevelId(id).map(q => q.type));
      expect(types.size).toBeGreaterThanOrEqual(2);
    });
  });
});

describe('completeLevel 机制（新 id 端到端）', () => {
  it('首通发 level: 键 +20，章完成铸 badge: 键 +30 并跨章解锁', () => {
    wx.setStorageSync('birding-school-progress', schoolData.migrateProgress({
      unlockedLevels: ['eq-1', 'eq-2', 'eq-3', 'sf-1'],
      completedLevels: ['eq-1', 'eq-2', 'eq-3', 'sf-1'],
      scores: {}, badges: []
    }));
    const result = schoolData.completeLevel('prep-3', 3); // 行前最后一关（迁移后未完成）
    expect(result.nextLevelId).toBe('hab-wetland-1'); // 跨章解锁
    const progress = schoolData.getProgress();
    expect(progress.badges).toContain('prep-master');
    const ps = wx.getStorageSync('points-system');
    expect(ps.earnedKeys['level:prep-3']).toBeTruthy();  // 映射关首通 +20
    expect(ps.earnedKeys['badge:prep-master']).toBeTruthy(); // 新铸章 +30
  });
});
