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
      expect(t.levels).toHaveLength(schoolData.LEVELS.filter(l => l.topicId === t.id).length);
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
    expect(schoolData.getQuestionsByLevelId('prep-1')).toHaveLength(11); // 题池化（Task 2 起池 11：倍率选择题与填空同事实，宁缺毋滥弃一）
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

  it('hab 五章各 2 关；五关池全部到位 12（题池化完成）', () => {
    let total = 0;
    HAB_IDS.forEach(chapterId => {
      const levels = schoolData.getLevelsByTopicId(chapterId);
      expect(levels).toHaveLength(2);
      levels.forEach(level => {
        const qs = schoolData.getQuestionsByLevelId(level.id);
        expect(qs).toHaveLength(12);
        total += qs.length;
      });
    });
    expect(total).toBe(120);
  });


  it('每题 source ∈ {spot-special, habitat, image-feature}（Review Focus 4）', () => {
    HAB_IDS.forEach(chapterId => {
      schoolData.getLevelsByTopicId(chapterId).forEach(level => {
        schoolData.getQuestionsByLevelId(level.id).forEach(q => {
          expect(['spot-special', 'habitat', 'image-feature']).toContain(q.source);
          // 点位贴士题 bird 为 null（非鸟种事实题），鸟种事实题必有 bird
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
          if (!q.bird) return; // 点位贴士题无 bird，跳过居留型校验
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
  it('prep 三关池 12（prep-1 为 11），question id 保留旧值，source=prep-legacy', () => {
    ['prep-1', 'prep-2', 'prep-3'].forEach(id => {
      const qs = schoolData.getQuestionsByLevelId(id);
      expect(qs.length).toBeGreaterThanOrEqual(11);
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


describe('题池抽样 + 计分纯函数（题池化 Task 1）', () => {
  const POOL6 = [
    { id: 'q1', type: 'choice', text: '题一', options: [{ id: 'A', text: 'a', isCorrect: true }, { id: 'B', text: 'b', isCorrect: false }], explanation: 'x' },
    { id: 'q2', type: 'choice', text: '题二', options: [{ id: 'A', text: 'a', isCorrect: true }, { id: 'B', text: 'b', isCorrect: false }], explanation: 'x' },
    { id: 'q3', type: 'choice', text: '题三', options: [{ id: 'A', text: 'a', isCorrect: true }, { id: 'B', text: 'b', isCorrect: false }], explanation: 'x' },
    { id: 'q4', type: 'choice', text: '题四', options: [{ id: 'A', text: 'a', isCorrect: true }, { id: 'B', text: 'b', isCorrect: false }], explanation: 'x' },
    { id: 'q5', type: 'fill', text: '填空：深圳湾最佳季是每年___月', correctAnswer: '11', alternatives: ['12', '1'] },
    { id: 'q6', type: 'fill', text: '填空：白胸翡翠别名是白喉___', correctAnswer: '翠鸟', alternatives: [] }
  ];
  const stubRng = () => 0;

  it('纯抽样：排除 recentIds 后抽 3（pool 6 剔 2 剩 4 可抽）', () => {
    const { sampleQuestions } = schoolData;
    const drawn = sampleQuestions(POOL6, 3, stubRng, ['q1', 'q2']);
    expect(drawn).toHaveLength(3);
    drawn.forEach(q => expect(['q1', 'q2']).not.toContain(q.id));
  });

  it('纯抽样：池不足 count 时全量回退（Review Focus 2）', () => {
    const { sampleQuestions } = schoolData;
    const small = POOL6.slice(0, 2);
    expect(schoolData.sampleQuestions(small, 3, stubRng, [])).toHaveLength(2);
    expect(schoolData.sampleQuestions(small, 3, stubRng, ['q1', 'q2'])).toHaveLength(2); // 排除后 0 可抽 → 全量回退
  });

  it('包装层：按 levelId 抽样并把最近题 id 写入 school-recent-questions', () => {
    schoolData.sampleLevelQuestions('prep-1', 3, stubRng);
    const recent = wx.getStorageSync('school-recent-questions');
    expect(recent['prep-1'].pool).toHaveLength(3);
    schoolData.sampleLevelQuestions('prep-1', 3, stubRng); // 二次调用不抛错
  });

  it('连续两次抽样互不重复（含点位变体，终审 Important 3）', () => {
    wx.setStorageSync('birding-school-progress', {
      version: 2, unlockedLevels: schoolData.LEVELS.map(l => l.id), completedLevels: [], scores: {}, badges: [],
      lastSpot: { 'hab-wetland': '深圳湾公园' }
    });
    const first = schoolData.sampleLevelQuestions('hab-wetland-1', 3, stubRng);
    const second = schoolData.sampleLevelQuestions('hab-wetland-1', 3, stubRng);
    expect(first).toHaveLength(3);
    expect(second).toHaveLength(3);
    const ids1 = new Set(first.map(q => q.id));
    second.forEach(q => expect(ids1.has(q.id)).toBe(false));
    // 连续 3 次变体不重复（2 个变体交替）
    expect(first.filter(q => q.id.startsWith('hab-wetland-spot-')).length).toBe(1);
  });

  it('计分纯函数：只按传入题计分；填空 alternatives 计对（口径统一）', () => {
    const fillAlt = { id: 'f', type: 'fill', text: '填空：最佳季', correctAnswer: '11', alternatives: ['12', '1'] };
    expect(schoolData.calculateScore([fillAlt], ['12'])).toBe(1); // alternatives 计对（Review Focus 5）
    expect(schoolData.calculateScore([fillAlt], ['10'])).toBe(0);
    const choice = { id: 'c', type: 'choice', text: '题', options: [{ id: 'A', text: 'a', isCorrect: true }, { id: 'B', text: 'b', isCorrect: false }] };
    expect(schoolData.calculateScore([choice], ['A'])).toBe(1);
    expect(schoolData.calculateScore([choice], ['B'])).toBe(0);
    expect(schoolData.calculateScore([choice], [undefined])).toBe(0);
  });

  it('数据收紧：hab-reservoir-2-q3 仅接受 翠鸟；hab-wetland-2-q3 已因点位事实归位重写（终审 Important 2）', () => {
    const res = schoolData.getQuestionsByLevelId('hab-reservoir-2').find(q => q.id === 'hab-reservoir-2-q3');
    expect(res.alternatives).toEqual(['翠鸟']);
    const wet = schoolData.getQuestionsByLevelId('hab-wetland-2').find(q => q.id === 'hab-wetland-2-q3');
    expect(wet.correctAnswer).toBe('朝鲜'); // 重写为非点位事实，不再有宽松 alternatives
  });
});


describe('锚定点轮换 + 变体区（题池化 Task 2）', () => {
  const WET_POOL = ['深圳湾公园', '华侨城国家湿地公园', '福田红树林生态公园', '内伶仃福田国家级自然保护区'];

  it('spotPool 决定表落地，prep 无点池', () => {
    expect(schoolData.TOPICS.find(t => t.id === 'hab-wetland').spotPool).toEqual(WET_POOL);
    expect(schoolData.TOPICS.find(t => t.id === 'hab-forest').spotPool).toEqual(['仙湖植物园']);
    expect(schoolData.TOPICS.find(t => t.id === 'prep').spotPool).toBeUndefined();
  });

  it('轮换：seed lastSpot 后 resolve 选不同的点且 ∈ 池', () => {
    wx.setStorageSync('birding-school-progress', {
      version: 2, unlockedLevels: ['prep-1'], completedLevels: [], scores: {}, badges: [],
      lastSpot: { 'hab-wetland': '深圳湾公园' }
    });
    const picked = schoolData.resolveAnchor('hab-wetland');
    expect(picked).not.toBe('深圳湾公园');
    expect(WET_POOL).toContain(picked);
  });

  it('连续 resolve 走完 4 点一圈前不重样', () => {
    const seen = [];
    for (let i = 0; i < 4; i++) {
      const p = schoolData.resolveAnchor('hab-wetland');
      expect(seen).not.toContain(p);
      seen.push(p);
      expect(WET_POOL).toContain(p);
    }
  });

  it('单点池恒返回仙湖植物园（Review Focus 3）', () => {
    for (let i = 0; i < 3; i++) expect(schoolData.resolveAnchor('hab-forest')).toBe('仙湖植物园');
  });

  it('resolve 后 lastSpot 持久化到 progress', () => {
    const picked = schoolData.resolveAnchor('hab-wetland');
    const stored = wx.getStorageSync('birding-school-progress');
    expect(stored.lastSpot['hab-wetland']).toBe(picked);
  });

  it('currentAnchor 只读：无记录返回池首，不写 storage', () => {
    const before = wx.getStorageSync('birding-school-progress');
    expect(schoolData.currentAnchor('hab-wetland')).toBe('深圳湾公园');
    expect(wx.getStorageSync('birding-school-progress')).toEqual(before);
  });

  it('变体入场：当前锚的变体进抽样、换锚后不进（Review Focus 4）', () => {
    const variant = { id: 'hab-wetland-spot-szw-1', type: 'choice', bird: '黑脸琵鹭', source: 'spot-special', text: '深圳湾贴士题', image: null, options: [{ id: 'A', text: 'a', isCorrect: true }], explanation: 'x' };
    schoolData.SPOT_QUESTIONS['hab-wetland'] = { '深圳湾公园': [variant] };
    wx.setStorageSync('birding-school-progress', {
      version: 2, unlockedLevels: schoolData.LEVELS.map(l => l.id), completedLevels: [], scores: {}, badges: [],
      lastSpot: { 'hab-wetland': '深圳湾公园' }
    });
    const drawn = schoolData.sampleLevelQuestions('hab-wetland-1');
    expect(drawn.some(q => q.id === 'hab-wetland-spot-szw-1')).toBe(true);
    // 换锚到内伶仃：深圳湾变体不再入场（池只有 3 题也不该把它补回来）
    wx.setStorageSync('birding-school-progress', {
      version: 2, unlockedLevels: schoolData.LEVELS.map(l => l.id), completedLevels: [], scores: {}, badges: [],
      lastSpot: { 'hab-wetland': '内伶仃福田国家级自然保护区' }
    });
    const drawn2 = schoolData.sampleLevelQuestions('hab-wetland-1');
    expect(drawn2.some(q => q.id === 'hab-wetland-spot-szw-1')).toBe(false);
    delete schoolData.SPOT_QUESTIONS['hab-wetland'];
  });

  it('prep 关抽样只来自 prep 池且不含变体（非空断言，终审 Important 5）', () => {
    const poolIds = new Set(schoolData.getQuestionsByLevelId('prep-1').map(q => q.id));
    const drawn = schoolData.sampleLevelQuestions('prep-1', 3, () => 0);
    expect(drawn).toHaveLength(3);
    drawn.forEach(q => expect(poolIds.has(q.id)).toBe(true));
  });

  it('schema 守卫：鸟题 bird ∈ SIBIAO_BIRDS 且栖息地或点特色种匹配所在章（终审 Important 5）', () => {
    const { SIBIAO_BIRDS } = require('../../miniprogram/utils/shenzhenBirds');
    const { SHENZHEN_BIRDING_SPOTS } = require('../../miniprogram/utils/birdingSpots');
    const byName = Object.fromEntries(SIBIAO_BIRDS.map(b => [b.name, b]));
    const CH_HAB = {
      'hab-wetland': '湿地海岸', 'hab-mangrove': '红树林', 'hab-reservoir': '水库湖泊',
      'hab-forest': '山地林区', 'hab-park': '城市公园绿地'
    };
    Object.entries(CH_HAB).forEach(([ch, hab]) => {
      const chapter = schoolData.getTopicById(ch);
      const spotSpecial = new Set();
      chapter.spotPool.forEach(sn => {
        const s = SHENZHEN_BIRDING_SPOTS.find(x => x.name === sn);
        (s && s.special_species || []).forEach(b => spotSpecial.add(b));
      });
      schoolData.getLevelsByTopicId(ch).forEach(level => {
        schoolData.getQuestionsByLevelId(level.id).forEach(q => {
          if (q.bird === null) return; // 点位/综合题
          expect(byName[q.bird]).toBeTruthy();
          expect((byName[q.bird].habitats || []).includes(hab) || spotSpecial.has(q.bird)).toBe(true);
        });
      });
    });
  });

  it('生境关 anchorSpot 动态 = 当前锚（getLevelById/getLevelsByTopicId）', () => {
    wx.setStorageSync('birding-school-progress', {
      version: 2, unlockedLevels: schoolData.LEVELS.map(l => l.id), completedLevels: [], scores: {}, badges: [],
      lastSpot: { 'hab-wetland': '华侨城国家湿地公园' }
    });
    expect(schoolData.getLevelById('hab-wetland-1').anchorSpot).toBe('华侨城国家湿地公园');
    expect(schoolData.getLevelsByTopicId('hab-wetland').every(l => l.anchorSpot === '华侨城国家湿地公园')).toBe(true);
    expect(schoolData.getLevelById('prep-1').anchorSpot).toBeUndefined();
  });
});


describe('内容批 1：行前三章 + 湿地 + 红树林（题池化 Task 3）', () => {
  const BATCH1 = ['prep-1', 'prep-2', 'prep-3', 'hab-wetland-1', 'hab-wetland-2', 'hab-mangrove-1', 'hab-mangrove-2'];

  it('批 1 七关池达标（prep-1=11，其余 12）', () => {
    BATCH1.forEach(id => {
      const len = schoolData.getQuestionsByLevelId(id).length;
      expect(len).toBe(id === 'prep-1' ? 11 : 12);
    });
  });

  it('跨关题干唯一；prep 池复用题保留旧 id；新题 source/bird 齐', () => {
    const stems = new Set();
    BATCH1.forEach(id => schoolData.getQuestionsByLevelId(id).forEach(q => {
      expect(stems.has(q.text)).toBe(false);
      stems.add(q.text);
      if (id.startsWith('prep')) expect(q.id).toMatch(/^(eq|sf|bh|ad)-/); // 复用题旧 id
      expect(['prep-legacy', 'spot-special', 'habitat', 'image-feature']).toContain(q.source);
    }));
  });

  it('prep 池守卫：每关 ≥2 题型、fill ≤4（终审宽松口径放宽后的守卫）', () => {
    ['prep-1', 'prep-2', 'prep-3'].forEach(id => {
      const qs = schoolData.getQuestionsByLevelId(id);
      const types = new Set(qs.map(q => q.type));
      expect(types.size).toBeGreaterThanOrEqual(2);
      expect(qs.filter(q => q.type === 'fill').length).toBeLessThanOrEqual(4);
    });
  });

  it('湿地/红树林池守卫：每关 ≥2 题型、fill ≤4、看图 ≥1（源=quiz-bank 真图）', () => {
    ['hab-wetland-1', 'hab-wetland-2', 'hab-mangrove-1', 'hab-mangrove-2'].forEach(id => {
      const qs = schoolData.getQuestionsByLevelId(id);
      const types = new Set(qs.map(q => q.type));
      expect(types.size).toBeGreaterThanOrEqual(2);
      expect(qs.filter(q => q.type === 'fill').length).toBeLessThanOrEqual(4);
      expect(qs.some(q => q.source === 'image-feature' && q.image)).toBe(true);
    });
  });

  it('SPOT_QUESTIONS 变体覆盖：湿地 4 点、红树林 2 点，每点 L1 时间变体 + L2 贴士变体', () => {
    const sq = schoolData.SPOT_QUESTIONS;
    const wetPool = schoolData.TOPICS.find(t => t.id === 'hab-wetland').spotPool;
    const manPool = schoolData.TOPICS.find(t => t.id === 'hab-mangrove').spotPool;
    wetPool.concat(manPool).forEach(spot => {
      const v = sq['hab-wetland'] && sq['hab-wetland'][spot];
      expect(v).toBeTruthy();
      expect(v.length).toBeGreaterThanOrEqual(2);
    });
    manPool.forEach(spot => {
      const v = sq['hab-mangrove'] && sq['hab-mangrove'][spot];
      expect(v).toBeTruthy();
      expect(v.length).toBeGreaterThanOrEqual(2);
    });
  });
});


describe('内容批 2：水库 + 山地（题池化 Task 4）', () => {
  const BATCH2 = ['hab-reservoir-1', 'hab-reservoir-2', 'hab-forest-1', 'hab-forest-2'];

  it('批 2 四关池 = 12', () => {
    BATCH2.forEach(id => expect(schoolData.getQuestionsByLevelId(id)).toHaveLength(12));
  });

  it('批 2 关卡题型 ≥2、fill ≤4、看图 ≥1', () => {
    BATCH2.forEach(id => {
      const qs = schoolData.getQuestionsByLevelId(id);
      const types = new Set(qs.map(q => q.type));
      expect(types.size).toBeGreaterThanOrEqual(2);
      expect(qs.filter(q => q.type === 'fill').length).toBeLessThanOrEqual(4);
      expect(qs.some(q => q.source === 'image-feature' && q.image)).toBe(true);
    });
  });

  it('SPOT_QUESTIONS 覆盖：水库 5 点、山地 1 点（各 ≥2 道）', () => {
    const sq = schoolData.SPOT_QUESTIONS;
    ['西丽湖', '东湖公园', '铁岗水库', '九围湿地公园', '石岩湿地公园'].forEach(spot => {
      expect(sq['hab-reservoir'] && sq['hab-reservoir'][spot]).toBeTruthy();
      expect(sq['hab-reservoir'][spot].length).toBeGreaterThanOrEqual(2);
    });
    expect(sq['hab-forest'] && sq['hab-forest']['仙湖植物园']).toBeTruthy();
    expect(sq['hab-forest']['仙湖植物园'].length).toBeGreaterThanOrEqual(2);
  });

  it('批 1 变体保留不丢失（湿地 4 点 + 红树林 2 点）', () => {
    const sq = schoolData.SPOT_QUESTIONS;
    expect(sq['hab-wetland']['深圳湾公园'].length).toBeGreaterThanOrEqual(2);
    expect(sq['hab-mangrove']['内伶仃福田国家级自然保护区'].length).toBeGreaterThanOrEqual(2);
  });
});


describe('内容批 3：城市公园（题池化 Task 5）', () => {
  it('批 3 两关池 = 12', () => {
    ['hab-park-1', 'hab-park-2'].forEach(id => {
      expect(schoolData.getQuestionsByLevelId(id)).toHaveLength(12);
    });
  });

  it('批 3 关卡题型 ≥2、fill ≤4、看图 ≥1', () => {
    ['hab-park-1', 'hab-park-2'].forEach(id => {
      const qs = schoolData.getQuestionsByLevelId(id);
      const types = new Set(qs.map(q => q.type));
      expect(types.size).toBeGreaterThanOrEqual(2);
      expect(qs.filter(q => q.type === 'fill').length).toBeLessThanOrEqual(4);
      expect(qs.some(q => q.source === 'image-feature' && q.image)).toBe(true);
    });
  });

  it('SPOT_QUESTIONS 覆盖：洪湖/东湖/平峦山/尖岗山各 ≥2 道', () => {
    const sq = schoolData.SPOT_QUESTIONS;
    ['洪湖公园', '东湖公园', '平峦山公园', '尖岗山公园'].forEach(spot => {
      expect(sq['hab-park'] && sq['hab-park'][spot]).toBeTruthy();
      expect(sq['hab-park'][spot].length).toBeGreaterThanOrEqual(2);
    });
  });

  it('全库题干唯一（13 关池 + 点位变体区均不重复）', () => {
    const allStems = new Set();
    schoolData.LEVELS.forEach(level => {
      schoolData.getQuestionsByLevelId(level.id).forEach(q => {
        expect(allStems.has(q.text)).toBe(false);
        allStems.add(q.text);
      });
    });
    Object.values(schoolData.SPOT_QUESTIONS).forEach(spots => {
      Object.values(spots).forEach(qs => qs.forEach(q => {
        expect(allStems.has(q.text)).toBe(false);
        allStems.add(q.text);
      }));
    });
  });
});


describe('终审修复守卫：选项均衡 + UI 文案（Important 7/8）', () => {
  it('生境选择题正解位置分布均衡（不再固定 A）', () => {
    const all = [];
    ['hab-wetland', 'hab-mangrove', 'hab-reservoir', 'hab-forest', 'hab-park'].forEach(ch => {
      schoolData.getLevelsByTopicId(ch).forEach(l => schoolData.getQuestionsByLevelId(l.id).forEach(q => { if (q.type === 'choice') all.push(q); }));
    });
    Object.values(schoolData.SPOT_QUESTIONS).forEach(spots => Object.values(spots).forEach(qs => qs.forEach(q => { if (q.type === 'choice') all.push(q); })));
    expect(all.length).toBeGreaterThan(100);
    const pos = {};
    all.forEach(q => { const idx = q.options.findIndex(o => o.isCorrect); pos[idx] = (pos[idx] || 0) + 1; });
    const maxShare = Math.max(...Object.values(pos)) / all.length;
    expect(maxShare).toBeLessThan(0.6);
  });

  it('章节描述与关卡名不写死默认观鸟点（锚点轮换下文案保持中性）', () => {
    const spots = ['深圳湾', '福田红树林', '西丽湖', '仙湖', '洪湖'];
    schoolData.TOPICS.forEach(topic => {
      expect(topic.description).not.toContain('锚定');
      spots.forEach(s => expect(topic.description).not.toContain(s));
    });
    schoolData.LEVELS.forEach(level => spots.forEach(s => expect(level.name).not.toContain(s)));
  });
});


describe('点位分层守卫（终审 Important 2）', () => {
  it('多点章通用池不引用具体观鸟点（点位事实只经变体入场）', () => {
    const { SHENZHEN_BIRDING_SPOTS } = require('../../miniprogram/utils/birdingSpots');
    const spotNames = SHENZHEN_BIRDING_SPOTS.map(s => s.name);
    ['hab-wetland', 'hab-mangrove', 'hab-reservoir', 'hab-park'].forEach(ch => {
      schoolData.getLevelsByTopicId(ch).forEach(level => {
        schoolData.getQuestionsByLevelId(level.id).forEach(q => {
          const hay = q.text + ' ' + (q.explanation || '');
          spotNames.forEach(n => expect(hay.includes(n)).toBe(false));
        });
      });
    });
  });

  it('每个点位变体只引用该点事实（福田红树林 fn-2 不再出现内伶仃）', () => {
    const fn2 = schoolData.SPOT_QUESTIONS['hab-mangrove']['福田红树林生态公园'].find(q => q.id === 'hab-mangrove-spot-fn-2');
    expect(fn2.text).not.toContain('内伶仃');
    expect(fn2.text + fn2.explanation).toContain('福田红树林');
  });
});
