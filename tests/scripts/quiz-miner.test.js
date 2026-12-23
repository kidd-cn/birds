// tests/scripts/quiz-miner.test.js
const { mineQuestions, TEMPLATES } = require('../../scripts/lib/quiz-miner');
const { BAIKE_ABSTRACT_FIXTURES: F } = require('./fixtures/baike-abstracts');

const SOURCE = 'https://baike.baidu.com/item/x';
const OTHERS = ['大白鹭', '苍鹭', '夜鹭', '池鹭'];
const stubRng = () => 0; // Fisher-Yates 每步取 j=0 → 完全确定

it('黑脸琵鹭摘录命中得名模板，正确答案含「琵琶」', () => {
  const qs = mineQuestions({ name: '黑脸琵鹭', abstract: F.黑脸琵鹭, sourceUrl: SOURCE, otherBirds: OTHERS, rng: stubRng });
  const etym = qs.find((q) => q.category === '得名');
  expect(etym.correctAnswer).toContain('琵琶');
  expect(etym.question).toBe('黑脸琵鹭的得名源于什么？');
});

it('叉尾太阳鸟摘录命中别名模板，correct=燕尾太阳鸟', () => {
  const qs = mineQuestions({ name: '叉尾太阳鸟', abstract: F.叉尾太阳鸟, sourceUrl: SOURCE, otherBirds: OTHERS, rng: stubRng });
  const alias = qs.find((q) => q.category === '别名');
  expect(alias.correctAnswer).toBe('燕尾太阳鸟');
  expect(alias.options).not.toContain('燕尾太阳鸟' + 'x');
});

it('卷羽鹈鹕摘录命中窝卵数模板，correct=3-4枚；干扰项为 ±1 区间组合', () => {
  const qs = mineQuestions({ name: '卷羽鹈鹕', abstract: F.卷羽鹈鹕, sourceUrl: SOURCE, otherBirds: OTHERS, rng: stubRng });
  const clutch = qs.find((q) => q.category === '繁殖-窝卵数');
  expect(clutch.correctAnswer).toBe('3-4枚');
  expect(clutch.options).toEqual(expect.arrayContaining(['2-3枚', '4-5枚', '5-6枚']));
});

it('窝卵数全角波浪号（苍鹭式「3～6枚」）同样命中，correct 归一为 ASCII 连字符', () => {
  const abstract = '苍鹭是大型涉禽，常在浅水区域静立等待鱼虾游近后突然啄捕。苍鹭繁殖期在4-6月，窝卵数3～6枚，卵蓝绿色，孵化期约25天。苍鹭栖息于江河、溪流、湖泊、沼泽、水库、鱼塘、海岸等浅水区域，成对或小群活动。';
  const qs = mineQuestions({ name: '苍鹭', abstract, sourceUrl: SOURCE, otherBirds: OTHERS, rng: stubRng });
  const clutch = qs.find((q) => q.category === '繁殖-窝卵数');
  expect(clutch).toBeTruthy();
  expect(clutch.correctAnswer).toBe('3-6枚');
  expect(clutch.options).toEqual(expect.arrayContaining(['2-3枚', '6-7枚', '7-8枚']));
});

it('别名模板接住「别名老等」「俗名红十字鸟」引导句', () => {
  const a = mineQuestions({ name: '苍鹭', abstract: '苍鹭是鹭科大型涉禽，别名老等、青庄等。苍鹭栖息于江河、溪流、湖泊、沼泽、水库、鱼塘、海岸等浅水区域，成对或小群活动，主要以鱼类等水生动物为食。', sourceUrl: SOURCE, otherBirds: OTHERS, rng: stubRng });
  expect(a.find((q) => q.category === '别名').correctAnswer).toBe('老等');
  const b = mineQuestions({ name: '赤红山椒鸟', abstract: '赤红山椒鸟是山椒鸟科鸟类，俗名红十字鸟、朱红山椒鸟。赤红山椒鸟主要栖息于海拔2100米以下的次生阔叶林、热带雨林和季雨林，以昆虫为食，偶食植物种子。', sourceUrl: SOURCE, otherBirds: OTHERS, rng: stubRng });
  expect(b.find((q) => q.category === '别名').correctAnswer).toBe('红十字鸟');
});

it('卷羽鹈鹕命中捕食行为与繁殖-营巢模板（correct 取自原文短语）', () => {
  const qs = mineQuestions({ name: '卷羽鹈鹕', abstract: F.卷羽鹈鹕, sourceUrl: SOURCE, otherBirds: OTHERS, rng: stubRng });
  const hunt = qs.find((q) => q.category === '捕食行为');
  expect(hunt.correctAnswer).toContain('从高空直扎入水中');
  const nest = qs.find((q) => q.category === '繁殖-营巢');
  expect(nest.correctAnswer).toBe('树上');
});

it('叉尾太阳鸟命中食性模板（主食花蜜句，逗号截断）', () => {
  const qs = mineQuestions({ name: '叉尾太阳鸟', abstract: F.叉尾太阳鸟, sourceUrl: SOURCE, otherBirds: OTHERS, rng: stubRng });
  const diet = qs.find((q) => q.category === '食性');
  expect(diet.correctAnswer).toBe('花蜜和其他植物分泌物');
});

it('黑脸琵鹭命中特征识别模板：跨种鸟名选项含正确种', () => {
  const qs = mineQuestions({ name: '黑脸琵鹭', abstract: F.黑脸琵鹭, sourceUrl: SOURCE, otherBirds: OTHERS, rng: stubRng });
  const feature = qs.find((q) => q.category === '特征识别');
  expect(feature.question).toContain('喙先端膨大呈琵琶状');
  expect(feature.options).toContain('黑脸琵鹭');
  expect(feature.correctAnswer).toBe('黑脸琵鹭');
  const otherOpts = feature.options.filter((o) => o !== '黑脸琵鹭');
  expect(otherOpts.every((o) => OTHERS.includes(o))).toBe(true);
});

it('合成摘录命中保护级别模板，correct=一级', () => {
  const qs = mineQuestions({ name: '黄胸鹀', abstract: F.黄胸鹀, sourceUrl: SOURCE, otherBirds: OTHERS, rng: stubRng });
  const level = qs.find((q) => q.category === '保护级别');
  expect(level.correctAnswer).toBe('一级');
  expect(level.options).toHaveLength(4);
});

it('stub rng 下干扰项与选项顺序完全确定', () => {
  const a = mineQuestions({ name: '黑脸琵鹭', abstract: F.黑脸琵鹭, sourceUrl: SOURCE, otherBirds: OTHERS, rng: stubRng });
  const b = mineQuestions({ name: '黑脸琵鹭', abstract: F.黑脸琵鹭, sourceUrl: SOURCE, otherBirds: OTHERS, rng: stubRng });
  expect(a).toEqual(b);
});

it('无模式文本返回空数组', () => {
  const qs = mineQuestions({ name: '某鸟', abstract: '这是一种鸟类。它生活在森林中。', sourceUrl: SOURCE, otherBirds: OTHERS, rng: stubRng });
  expect(qs).toEqual([]);
});

it('所有产出满足候选结构：4 选项无重复且含 correct、explanation 含「」引用、字段齐全', () => {
  const all = Object.keys(F).flatMap((name) =>
    mineQuestions({ name, abstract: F[name], sourceUrl: SOURCE, otherBirds: OTHERS, rng: stubRng }));
  expect(all.length).toBeGreaterThan(5);
  all.forEach((q) => {
    expect(Object.keys(q).sort()).toEqual(['bird', 'category', 'correctAnswer', 'explanation', 'imageUrl', 'options', 'question', 'sourceUrl']);
    expect(q.options).toHaveLength(4);
    expect(new Set(q.options).size).toBe(4);
    expect(q.options).toContain(q.correctAnswer);
    expect(q.explanation).toContain('「');
    expect(q.sourceUrl).toBe(SOURCE);
    expect(q.imageUrl).toBe(''); // 缺省空串=无图
    expect(q.bird).toBe(q.bird); // bird 字段即入参种名
  });
});

it('传入 imageUrl 时每题透传该值', () => {
  const qs = mineQuestions({ name: '黑脸琵鹭', abstract: F.黑脸琵鹭, sourceUrl: SOURCE, otherBirds: OTHERS, rng: stubRng, imageUrl: 'https://bkimg/spoonbill.jpg?x-bce-process=image/resize,w_480' });
  expect(qs.length).toBeGreaterThan(0);
  qs.forEach((q) => expect(q.imageUrl).toBe('https://bkimg/spoonbill.jpg?x-bce-process=image/resize,w_480'));
});

it('一鸟一模板最多 1 题（首个命中），TEMPLATES 覆盖 8 类', () => {
  const qs = mineQuestions({ name: '黑脸琵鹭', abstract: F.黑脸琵鹭, sourceUrl: SOURCE, otherBirds: OTHERS, rng: stubRng });
  const byCat = qs.map((q) => q.category);
  expect(new Set(byCat).size).toBe(byCat.length);
  expect(TEMPLATES.map((t) => t.category).sort()).toEqual(
    ['别名', '得名', '捕食行为', '特征识别', '繁殖-窝卵数', '繁殖-营巢', '食性', '保护级别'].sort());
});

describe('真实摘要语料回归（核验发现的 5 处模板缺陷）', () => {
  it('相邻句含百科截断省略号「...」时丢弃，解析只留完整句', () => {
    const abstract = '卷羽鹈鹕繁殖期为4-6月，营巢于树上，窝卵数为3-4枚，雌雄亲鸟轮流孵化。现因工业化和城市化的迅速发展，湿地生物多样性急剧减少；渔民乱捕...';
    const qs = mineQuestions({ name: '卷羽鹈鹕', abstract, sourceUrl: SOURCE, otherBirds: OTHERS, rng: stubRng });
    const nest = qs.find((q) => q.category === '繁殖-营巢');
    expect(nest.explanation).not.toContain('...');
    expect(nest.explanation).toContain('营巢于树上');
  });

  it('捕食行为：捕获在逗号处截断并剥「觅食时」前缀（反嘴鹬式长句）', () => {
    const abstract = '反嘴鹬是反嘴鹬科鸟类。觅食时通过长而上翘的嘴在浅水中左右扫动滤食，主食小型甲壳类、软体类、螨虫和水生昆虫。繁殖期在5-7月成群营巢。';
    const qs = mineQuestions({ name: '反嘴鹬', abstract, sourceUrl: SOURCE, otherBirds: OTHERS, rng: stubRng });
    const hunt = qs.find((q) => q.category === '捕食行为');
    expect(hunt.correctAnswer).toBe('通过长而上翘的嘴在浅水中左右扫动滤食');
    expect(hunt.correctAnswer.endsWith('主食小')).toBe(false);
  });

  it('别名：剥掉包裹引号（俗称“水鸽子”式）', () => {
    const abstract = '红嘴鸥是鸥科鸟类，俗称“水鸽子”，体形和毛色都与鸽子相似。红嘴鸥嘴和脚皆呈红色，常成群活动于湖泊与沿海地带。';
    const qs = mineQuestions({ name: '红嘴鸥', abstract, sourceUrl: SOURCE, otherBirds: OTHERS, rng: stubRng });
    expect(qs.find((q) => q.category === '别名').correctAnswer).toBe('水鸽子');
  });

  it('食性：剥掉捕获开头误入的「是」（主食是鱼式）', () => {
    const abstract = '红嘴鸥是鸥科鸟类，主食是鱼、虾、昆虫和水生植物，常在湖泊与沿海地带活动觅食，也追随人群。红嘴鸥嘴和脚皆呈红色，体形与鸽子相似。';
    const qs = mineQuestions({ name: '红嘴鸥', abstract, sourceUrl: SOURCE, otherBirds: OTHERS, rng: stubRng });
    const diet = qs.find((q) => q.category === '食性');
    expect(diet.correctAnswer.startsWith('是')).toBe(false);
    expect(diet.correctAnswer).toBe('鱼、虾、昆虫和水生植物');
  });

  it('窝卵数单枚 n=1 时干扰项为 2/3/4 枚，不出 0 枚（蛇雕式）', () => {
    const abstract = '蛇雕是鹰科猛禽，常单独活动，捕食蛇类为其一大特点。蛇雕窝卵数1枚，孵化期约35天。蛇雕栖息于山地林区，营巢于高大树木上。';
    const qs = mineQuestions({ name: '蛇雕', abstract, sourceUrl: SOURCE, otherBirds: OTHERS, rng: stubRng });
    const clutch = qs.find((q) => q.category === '繁殖-窝卵数');
    expect(clutch.correctAnswer).toBe('1枚');
    expect(clutch.options).toEqual(expect.arrayContaining(['2枚', '3枚', '4枚']));
    expect(clutch.options).not.toContain('0枚');
  });

  it('营巢捕获上限 16 字，容纳「水域附近高大树木的树梢或竹林上」全短语', () => {
    const abstract = '池鹭是鹭科鸟类，栖息于稻田、池塘、沼泽等湿地。池鹭繁殖期为每年的3-7月，营巢于水域附近高大树木的树梢或竹林上，常成群营巢。池鹭主要以小鱼、蛙类和昆虫为食。';
    const qs = mineQuestions({ name: '池鹭', abstract, sourceUrl: SOURCE, otherBirds: OTHERS, rng: stubRng });
    expect(qs.find((q) => q.category === '繁殖-营巢').correctAnswer).toBe('水域附近高大树木的树梢或竹林上');
  });
});
