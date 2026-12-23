#!/usr/bin/env node
/**
 * 百科挖题构建脚本（构建期运行，产物入小程序包）。
 *
 * 默认模式：SIBIAO_BIRDS 的 37 种 spot-verified 逐种取百科摘要
 *   （scripts/quiz-bank-cache/abstracts/ 缓存优先，--refresh 强制重拉）
 *   → 守卫整形 → 模板挖题 → 覆盖写 scripts/quiz-bank-candidates.json + 控制台报告。
 *   注意：默认模式会重挖并【覆盖】候选文件——已人工核验的候选被覆盖前确认 git 干净。
 * --emit-bank：读候选 → 结构校验 → 生成 miniprogram/utils/quiz-bank.js（仅数据）。
 *
 * 摘要缓存不入 git（第三方全文，见 .gitignore）；候选文件（引用句级别）入库。
 * 题目 id 被积分键引用（game-q:quiz:<id>:<date>），规则 `${bird}-${序号}`，只增不改。
 */
const fs = require('fs');
const path = require('path');
const https = require('https');

const { buildBaikeUrl, normalizeBaikePayload, withImageResize } = require('./lib/baike-client');
const { mineQuestions } = require('./lib/quiz-miner');
const { SIBIAO_BIRDS } = require('../miniprogram/utils/shenzhenBirds');

const ROOT = path.resolve(__dirname, '..');
const DEFAULT_CACHE_DIR = path.join(ROOT, 'scripts', 'quiz-bank-cache', 'abstracts');
const DEFAULT_CANDIDATES_PATH = path.join(ROOT, 'scripts', 'quiz-bank-candidates.json');
const DEFAULT_OUT_PATH = path.join(ROOT, 'miniprogram', 'utils', 'quiz-bank.js');

const REQUEST_TIMEOUT_MS = 5000;
const REQUEST_HEADERS = {
  'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'
};
const SLEEP_MS = 1500;
const THIN_ABSTRACT_LEN = 100;

// https GET：5s 超时 + 常规 UA；非 200 / 超时 / JSON 解析失败一律 reject
function defaultFetchJson(url) {
  return new Promise((resolve, reject) => {
    const req = https.get(url, { headers: REQUEST_HEADERS }, (res) => {
      if (res.statusCode !== 200) {
        res.resume();
        reject(new Error(`HTTP 状态码异常: ${res.statusCode}`));
        return;
      }
      res.on('error', reject);
      let body = '';
      res.setEncoding('utf8');
      res.on('data', (chunk) => { body += chunk; });
      res.on('end', () => {
        try {
          resolve(JSON.parse(body));
        } catch (error) {
          reject(new Error(`JSON 解析失败: ${error.message}`));
        }
      });
    });
    req.on('error', reject);
    req.setTimeout(REQUEST_TIMEOUT_MS, () => {
      req.destroy(new Error('请求超时'));
    });
  });
}

const defaultSleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

function spotVerifiedNames(speciesList) {
  return speciesList.filter((b) => b.tier === 'spot-verified').map((b) => b.name);
}

function readCache(cacheDir, name) {
  const file = path.join(cacheDir, `${name}.json`);
  try {
    const cached = JSON.parse(fs.readFileSync(file, 'utf8'));
    if (cached && cached.found === true) return cached; // 只信任成功缓存；失败结果不缓存，下次重试
  } catch (error) {
    /* 无缓存或损坏 → 视同未命中 */
  }
  return null;
}

function writeCache(cacheDir, name, payload) {
  fs.mkdirSync(cacheDir, { recursive: true });
  fs.writeFileSync(path.join(cacheDir, `${name}.json`), JSON.stringify({ ...payload, cachedAt: new Date().toISOString() }));
}

/**
 * 默认模式：逐种取摘要（缓存优先）→ 挖题 → 写候选文件。
 * @param {object} [opts] 测试可注入 fetchJsonImpl / sleepImpl / 路径 / speciesList
 * @returns {{report: {perBird, missing, flagged}, candidatesPath}}
 */
async function runFetch(opts = {}) {
  const {
    fetchJsonImpl = defaultFetchJson,
    sleepImpl = defaultSleep,
    cacheDir = DEFAULT_CACHE_DIR,
    candidatesPath = DEFAULT_CANDIDATES_PATH,
    speciesList = SIBIAO_BIRDS,
    refresh = false
  } = opts;
  const names = spotVerifiedNames(speciesList);
  const perBird = {};
  const flagged = [];
  const questions = [];
  let firstFetch = true;

  for (const name of names) {
    let payload = !refresh ? readCache(cacheDir, name) : null;
    if (!payload) {
      if (!firstFetch) await sleepImpl(SLEEP_MS);
      firstFetch = false;
      let raw = null;
      for (let attempt = 0; attempt <= 1; attempt += 1) { // 失败重试 1 次
        try {
          raw = await fetchJsonImpl(buildBaikeUrl(name));
          break;
        } catch (error) {
          if (attempt === 1) raw = null;
        }
      }
      payload = raw ? normalizeBaikePayload(raw, name) : { found: false };
      if (payload.found === true) writeCache(cacheDir, name, payload);
    }

    if (payload.found !== true) {
      perBird[name] = 0;
      flagged.push({ bird: name, reason: 'not-found', detail: '守卫未命中或两次拉取失败（found:false）' });
      continue;
    }
    if (payload.title !== name) {
      perBird[name] = 0;
      flagged.push({ bird: name, reason: 'title-mismatch', detail: `词条 title=「${payload.title}」≠ 请求名，疑似消歧义/别名条目，待人工核` });
      continue;
    }
    if (!payload.abstract || payload.abstract.length < THIN_ABSTRACT_LEN) {
      perBird[name] = 0;
      flagged.push({ bird: name, reason: 'thin-abstract', detail: `摘要过薄（${(payload.abstract || '').length} 字），待人工核` });
      continue;
    }

    const mined = mineQuestions({
      name,
      abstract: payload.abstract,
      sourceUrl: payload.sourceUrl,
      otherBirds: names.filter((n) => n !== name),
      // bkimg 源 URL 可能是 http，归一为 https 再附缩放参数；
      // 无图词条（imageUrl 为空）直接空串——withImageResize('') 会产出 '?x-bce-process=...' 垃圾值
      // （云函数调用侧有非空守卫，逐字复制函数时不可丢失调用侧守卫）
      imageUrl: payload.imageUrl
        ? withImageResize(String(payload.imageUrl).replace(/^http:\/\//, 'https://'))
        : '',
      rng: Math.random
    });
    mined.forEach((q, i) => questions.push({ ...q, id: `${name}-${i + 1}` }));
    perBird[name] = mined.length;
    if (mined.length === 0) {
      flagged.push({ bird: name, reason: 'no-template-hit', detail: '摘要正常但 8 类模板零命中，待人工补题' });
    }
  }

  const missing = names.filter((n) => !perBird[n] || perBird[n] < 1);
  const doc = {
    generatedAt: new Date().toISOString(),
    questions,
    flagged
  };
  fs.mkdirSync(path.dirname(candidatesPath), { recursive: true });
  fs.writeFileSync(candidatesPath, JSON.stringify(doc, null, 2));

  const report = { perBird, missing, flagged };
  console.log('[build-quiz-bank] 逐鸟题数:', JSON.stringify(perBird));
  console.log('[build-quiz-bank] 缺题种名:', missing.length ? missing.join('、') : '（无）');
  console.log('[build-quiz-bank] flagged:', flagged.length ? JSON.stringify(flagged, null, 2) : '（无）');
  return { report, candidatesPath };
}

// emit-bank 前的结构校验；返回错误字符串数组（空 = 合法）
function validateQuestions(questions) {
  const errors = [];
  const seenIds = new Set();
  const seenStems = new Set();
  questions.forEach((q) => {
    const tag = q && q.id ? q.id : '(无id)';
    if (!q || typeof q !== 'object') { errors.push(`${tag}: 非对象`); return; }
    const required = ['id', 'bird', 'category', 'question', 'options', 'correctAnswer', 'explanation', 'sourceUrl'];
    const missingField = required.filter((k) => q[k] === undefined || q[k] === null || q[k] === '');
    if (missingField.length) errors.push(`${tag}: 缺字段 ${missingField.join('/')}`);
    // imageUrl：空串（无图）或 https 链接；http/相对路径等异常值一律拒绝
    if (!('imageUrl' in q) || typeof q.imageUrl !== 'string') {
      errors.push(`${tag}: 缺字段 imageUrl`);
    } else if (q.imageUrl !== '' && !/^https:\/\//.test(q.imageUrl)) {
      errors.push(`${tag}: imageUrl 须为 https 链接或空串`);
    }
    if (!Array.isArray(q.options) || q.options.length !== 4) errors.push(`${tag}: 选项须为 4 项`);
    else {
      if (new Set(q.options).size !== 4) errors.push(`${tag}: 选项重复`);
      if (!q.options.includes(q.correctAnswer)) errors.push(`${tag}: 正确答案不在选项中`);
    }
    if (!/^\S+-\d+$/.test(String(q.id))) errors.push(`${tag}: id 不符合 <bird>-<序号> 规则`);
    if (seenIds.has(q.id)) errors.push(`${tag}: id 重复`);
    seenIds.add(q.id);
    if (seenStems.has(q.question)) errors.push(`${tag}: 题干重复「${q.question}」`);
    seenStems.add(q.question);
    if (!String(q.explanation || '').includes('「') || String(q.explanation || '').length < 30) {
      errors.push(`${tag}: explanation 须含「」原文引用且 ≥30 字`);
    }
    if (!/^https:\/\//.test(String(q.sourceUrl || ''))) errors.push(`${tag}: sourceUrl 须为 https 链接`);
  });
  return errors;
}

// 漂移守卫：既有题库的 id→题目映射与候选比对（id 只增不改，spec 全局约束）。
// 既有 id 内容变化或消失 = 漂移（重挖导致序号错位/删题），拒绝写入；
// 人工有意的改题/删题用 --allow-drift 显式放行。返回漂移错误数组（空=无漂移）。
function detectDrift(existingQuestions, questions) {
  const errors = [];
  const nextById = new Map(questions.map((q) => [q.id, q]));
  existingQuestions.forEach((prev) => {
    const next = nextById.get(prev.id);
    if (!next) {
      errors.push(`题库漂移: 既有题「${prev.id}」在候选中消失（积分键仍引用该 id），请核对后用 --allow-drift 放行`);
    } else if (JSON.stringify(stripVolatile(prev)) !== JSON.stringify(stripVolatile(next))) {
      errors.push(`题库漂移: 「${prev.id}」内容已变化（id 被积分键引用，重挖可能令其指向另一道题），请核对后用 --allow-drift 放行`);
    }
  });
  return errors;
}

// 比对时忽略生成期不稳定的字段（当前题对象字段全为内容字段，防御性拷贝）
function stripVolatile(q) {
  const { id, bird, category, question, options, correctAnswer, explanation, sourceUrl } = q;
  return { id, bird, category, question, options, correctAnswer, explanation, sourceUrl };
}

/**
 * --emit-bank：读候选 → 校验 → 漂移守卫 → 生成 miniprogram/utils/quiz-bank.js。
 * @param {object} [opts] candidatesPath/outPath/allowDrift
 * @returns {{ok: boolean, errors: string[], outPath: string}}
 */
async function runEmit(opts = {}) {
  const { candidatesPath = DEFAULT_CANDIDATES_PATH, outPath = DEFAULT_OUT_PATH, allowDrift = false } = opts;
  const doc = JSON.parse(fs.readFileSync(candidatesPath, 'utf8'));
  const questions = Array.isArray(doc.questions) ? doc.questions : [];
  const errors = validateQuestions(questions);
  if (errors.length > 0) {
    return { ok: false, errors, outPath };
  }

  // 与既有题库比对（要求既有文件可加载；加载失败视为无法比对，放行并告警）
  if (fs.existsSync(outPath)) {
    let existing = null;
    try {
      delete require.cache[require.resolve(outPath)];
      existing = require(outPath);
    } catch (error) {
      console.warn(`[build-quiz-bank] 既有题库无法加载，跳过漂移守卫: ${error.message}`);
    }
    if (existing && Array.isArray(existing.QUIZ_QUESTIONS)) {
      const drift = detectDrift(existing.QUIZ_QUESTIONS, questions);
      if (drift.length > 0 && !allowDrift) {
        return { ok: false, errors: drift, outPath };
      }
    }
  }

  const header = [
    '// 由 scripts/build-quiz-bank.js --emit-bank 生成；人工修正请改 scripts/quiz-bank-candidates.json 后重新生成。',
    '// 题目 id 被积分键引用（game-q:quiz:<id>:<date>），只增不改；既有题内容变化/删除需 --allow-drift 显式放行。',
    ''
  ].join('\n');
  const body = `module.exports = { QUIZ_QUESTIONS: ${JSON.stringify(questions, null, 2)} };\n`;
  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  fs.writeFileSync(outPath, header + body);
  return { ok: true, errors: [], outPath };
}

async function main() {
  const args = process.argv.slice(2);
  if (args.includes('--emit-bank')) {
    const result = await runEmit({ allowDrift: args.includes('--allow-drift') });
    if (!result.ok) {
      console.error('[build-quiz-bank] 候选校验失败：\n' + result.errors.map((e) => `  - ${e}`).join('\n'));
      process.exitCode = 1;
      return;
    }
    console.log(`[build-quiz-bank] 已生成 ${result.outPath}`);
    return;
  }
  await runFetch({ refresh: args.includes('--refresh') });
}

if (require.main === module) {
  main().catch((error) => {
    console.error('[build-quiz-bank] 运行失败:', error.message);
    process.exitCode = 1;
  });
}

module.exports = { runFetch, runEmit, validateQuestions };
