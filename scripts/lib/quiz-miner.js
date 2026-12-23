/**
 * 百科摘要挖题模板引擎（纯函数）。
 *
 * 输入已剥 HTML 的 abstract，按 TEMPLATES 决定表逐模板抽取知识点，
 * 产出候选题（Candidate，无 id——id 由 build 脚本赋值）。
 * 决定表出处：docs/superpowers/plans/2026-12-21-quiz-baike-knowledge-bank.md Task 2。
 */

// ---------------------------------------------------------------------------
// 通用干扰项池（correct 除外抽 3）
// ---------------------------------------------------------------------------
const DISTRACTOR_POOLS = {
  得名: ['尾羽似剪刀', '头顶具丝状冠羽', '鸣声如吹哨', '翅上具白色翼镜', '飞行呈人字形队列'],
  别名: ['燕尾太阳鸟', '黑面鹭', '水骆驼', '雪客', '红鹤', '老等'],
  食性: ['鱼类和甲壳类动物', '花蜜和昆虫', '谷物种子和嫩草', '小型鼠类和鸟蛋', '水生昆虫和螺类'],
  捕食行为: ['空中悬停后垂直俯冲入水', '潜水追逐猎物', '地面奔跑啄取', '头朝下倒立于水中滤食'],
  '繁殖-营巢': ['地面浅凹处', '悬崖岩壁缝隙', '芦苇丛深处', '房屋屋檐下', '树洞中'],
  保护级别: ['一级', '二级', '三级', '无官方保护级别'] // 该模板固定四选，不走池抽取
};

// Fisher-Yates 倒序洗牌，rng 注入便于确定性测试
function shuffle(list, rng) {
  const arr = [...list];
  for (let i = arr.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

// 按句终符切句（保留句尾标点），供 explanation 引用命中句与相邻句
function splitSentences(text) {
  return String(text).split(/(?<=[。！？])/).filter((s) => s.trim().length > 0);
}

// explanation = 「命中句」「相邻句(如有)」——spec 要求的原文引用；
// 相邻句含百科截断省略号「...」（bk_length=600 掐尾）时丢弃，只留完整句
function buildExplanation(abstract, matchedText) {
  const sentences = splitSentences(abstract);
  const hitIndex = sentences.findIndex((s) => s.includes(matchedText));
  if (hitIndex === -1) {
    return `「${matchedText}」`;
  }
  const parts = [`「${sentences[hitIndex].trim()}」`];
  const next = sentences[hitIndex + 1];
  if (next && !next.includes('...')) {
    parts.push(`「${next.trim()}」`);
  }
  return parts.join('');
}

// 窝卵数干扰项：区间两端 ±1 的确定性组合；解析失败返回 null。
// 百科里区间分隔符全角「～」/半角「-」都有，correctFrom 已归一为 ASCII 连字符
function clutchDistractors(answer) {
  const range = answer.match(/^(\d+)\s*-\s*(\d+)枚$/);
  const single = answer.match(/^(\d+)枚$/);
  if (range) {
    const lo = Number(range[1]) - 1;
    const hi = Number(range[2]) + 1;
    return [`${lo}-${range[1]}枚`, `${range[2]}-${hi}枚`, `${hi}-${hi + 1}枚`];
  }
  if (single) {
    const n = Number(single[1]);
    // n=1 时不出「0枚」，改用 2/3/4
    if (n === 1) return [`${n + 1}枚`, `${n + 2}枚`, `${n + 3}枚`];
    return [`${n - 1}枚`, `${n + 1}枚`, `${n + 2}枚`];
  }
  return null;
}

// ---------------------------------------------------------------------------
// 模板决定表（正则细化：食性终止符含逗号以接住「主食X，兼食Y」句式；
// 特征识别前缀允许逗号跨子句以接住「喙长直而扁平，先端膨大呈琵琶状」句式）
// ---------------------------------------------------------------------------
const TEMPLATES = [
  {
    category: '得名',
    pattern: /因(.{2,20}?)而得名/,
    questionFormat: (name) => `${name}的得名源于什么？`,
    correctFrom: (m) => m[1]
  },
  {
    category: '别名',
    // 百科高频引导词：又名 / 又称 / 俗称 / 俗名 / 别名 / （被人）称之为；
    // 剥掉捕获首尾的包裹引号（俗称“水鸽子”式）
    pattern: /(?:又名|又称|俗称|俗名|别名|被人?称之为)([^，。；、]{2,10})/,
    questionFormat: (name) => `${name}还有什么别名？`,
    correctFrom: (m) => m[1].replace(/^[“”]+|[“”]+$/g, '')
  },
  {
    category: '食性',
    pattern: /(?:主要以|主食)([^，。；]{2,25}?)(?:为食|等|。|，)/,
    questionFormat: (name) => `${name}主要以什么为食？`,
    correctFrom: (m) => m[1].replace(/^是/, '') // 「主食是鱼、虾…」误入开头系词
  },
  {
    category: '捕食行为',
    // 捕获在逗号处截断（长句后半常接「主食X」属食性模板管），并剥「觅食时」前缀
    pattern: /(?:觅食|捕食)时([^。；，]{2,30})/,
    questionFormat: (name) => `${name}怎样捕食？`,
    correctFrom: (m) => m[1]
  },
  {
    category: '繁殖-营巢',
    // 上限 16：容纳「水域附近高大树木的树梢或竹林上」类全短语
    pattern: /营巢于([^，。；]{2,16})/,
    questionFormat: (name) => `${name}通常在哪里营巢？`,
    correctFrom: (m) => m[1]
  },
  {
    category: '繁殖-窝卵数',
    pattern: /窝卵数为?([^，。；]{1,6}?枚)/,
    questionFormat: (name) => `${name}一窝通常产几枚卵？`,
    // 全角「～」归一为 ASCII 连字符（explanation 仍引原文原句，溯源不受影响）
    correctFrom: (m) => m[1].replace(/[～~]/g, '-'),
    distractorsFrom: clutchDistractors
  },
  {
    category: '特征识别',
    pattern: /[喙嘴][^。；]{0,16}?(?:先端|端部)([^，。；]{2,12})/,
    questionFormat: (name, m) => `以下哪种鸟的喙先端${m[1]}？`,
    correctFrom: (m, ctx) => ctx.name,
    crossSpecies: true
  },
  {
    category: '保护级别',
    pattern: /国家([一二三]级)保护动物/,
    questionFormat: (name) => `${name}是国家几级保护动物？`,
    correctFrom: (m) => m[1],
    fixedOptions: true
  }
];

/**
 * 挖题主入口。
 * @param {object} params
 * @param {string} params.name 鸟种名（规范名）
 * @param {string} params.abstract 已剥 HTML 的百科摘要
 * @param {string} params.sourceUrl 词条出处链接
 * @param {string[]} params.otherBirds 跨种干扰项候选种名池（特征识别模板用）
 * @param {string} [params.imageUrl=''] 词条配图 URL（已缩放，https 或空串）
 * @param {() => number} [params.rng] 随机源，默认 Math.random
 * @returns {Array<{bird,category,question,options:string[4],correctAnswer,explanation,sourceUrl,imageUrl}>}
 */
function mineQuestions({ name, abstract, sourceUrl, otherBirds = [], imageUrl = '', rng = Math.random }) {
  const text = String(abstract || '');
  const candidates = [];

  TEMPLATES.forEach((tpl) => {
    const match = text.match(tpl.pattern);
    if (!match) return;

    const correct = String(tpl.correctFrom(match, { name })).trim();
    if (!correct) return;

    let distractors;
    if (tpl.distractorsFrom) {
      distractors = tpl.distractorsFrom(correct);
    } else if (tpl.crossSpecies) {
      distractors = shuffle(otherBirds.filter((n) => n !== name), rng).slice(0, 3);
    } else if (tpl.fixedOptions) {
      distractors = DISTRACTOR_POOLS[tpl.category].filter((o) => o !== correct);
    } else {
      distractors = shuffle(DISTRACTOR_POOLS[tpl.category].filter((o) => o !== correct), rng).slice(0, 3);
    }

    if (!distractors || distractors.length < 3) return;
    if (new Set(distractors).size < 3 || distractors.includes(correct)) return;

    candidates.push({
      bird: name,
      category: tpl.category,
      question: tpl.questionFormat(name, match),
      options: shuffle([correct, ...distractors], rng),
      correctAnswer: correct,
      explanation: buildExplanation(text, match[0]),
      sourceUrl,
      imageUrl
    });
  });

  return candidates;
}

module.exports = { mineQuestions, TEMPLATES };
