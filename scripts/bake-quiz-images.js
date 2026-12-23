#!/usr/bin/env node
/**
 * 烤图脚本：为 scripts/quiz-bank-candidates.json 的每题补 imageUrl（百科词条配图，
 * 统一附 BOS w_480 缩放）。**只写 imageUrl 字段**，不动已核验题目的任何其他内容
 * ——重挖会覆盖候选，本题库的内容修复走 candidates 直改（见 docs/quiz-bank-verification.md）。
 *
 * 用法：node scripts/bake-quiz-images.js [--refresh]
 *   缓存 scripts/quiz-bank-cache/abstracts/ 优先（缺失自拉，限速/重试/守卫同 build-quiz-bank）；
 *   --refresh 强制重拉。守卫未命中（found:false）或 URL 异常一律归 ''（无图，运行时隐藏）。
 */
const fs = require('fs');
const path = require('path');
const https = require('https');

const { buildBaikeUrl, normalizeBaikePayload, withImageResize } = require('./lib/baike-client');

const ROOT = path.resolve(__dirname, '..');
const DEFAULT_CACHE_DIR = path.join(ROOT, 'scripts', 'quiz-bank-cache', 'abstracts');
const DEFAULT_CANDIDATES_PATH = path.join(ROOT, 'scripts', 'quiz-bank-candidates.json');

const REQUEST_TIMEOUT_MS = 5000;
const REQUEST_HEADERS = {
  'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'
};
const SLEEP_MS = 1500;

// 与 build-quiz-bank.js 同模式的 https GET（5s 超时 + 常规 UA；非 200/超时/解析失败 reject）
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

function readCache(cacheDir, name) {
  const file = path.join(cacheDir, `${name}.json`);
  try {
    const cached = JSON.parse(fs.readFileSync(file, 'utf8'));
    if (cached && cached.found === true) return cached; // 失败结果不缓存，下次重试
  } catch (error) {
    /* 无缓存或损坏 → 视同未命中 */
  }
  return null;
}

function writeCache(cacheDir, name, payload) {
  fs.mkdirSync(cacheDir, { recursive: true });
  fs.writeFileSync(path.join(cacheDir, `${name}.json`), JSON.stringify({ ...payload, cachedAt: new Date().toISOString() }));
}

// 缩放 URL 的终检：非 https（归一失败/异常值）一律归 ''（Review Focus 1）
function safeImageUrl(payload) {
  const normalized = String((payload && payload.imageUrl) || '').replace(/^http:\/\//, 'https://');
  const resized = withImageResize(normalized);
  return /^https:\/\//.test(resized) ? resized : '';
}

/**
 * 烤图主入口：逐种取配图 URL，只写该鸟题目（同鸟共享一图）的 imageUrl 字段。
 * @param {object} [opts] 测试可注入 fetchJsonImpl/sleepImpl/路径/speciesNames
 * @returns {{report: {withImage: string[], withoutImage: string[], notFound: string[]}, candidatesPath}}
 */
async function runBakeImages(opts = {}) {
  const {
    fetchJsonImpl = defaultFetchJson,
    sleepImpl = defaultSleep,
    cacheDir = DEFAULT_CACHE_DIR,
    candidatesPath = DEFAULT_CANDIDATES_PATH,
    refresh = false
  } = opts;

  const doc = JSON.parse(fs.readFileSync(candidatesPath, 'utf8'));
  const questions = Array.isArray(doc.questions) ? doc.questions : [];
  const birds = [...new Set(questions.map((q) => q.bird))];
  const report = { withImage: [], withoutImage: [], notFound: [] };
  let firstFetch = true;

  for (const name of birds) {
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
      report.notFound.push(name);
      // schema 要求每题必有 imageUrl：仅当字段缺失（首烤）时补空串；
      // 已有值则保留——瞬时失败不应清掉上一轮烤到的真图（运行时 binderror 兜底）
      questions.forEach((q) => {
        if (q.bird === name && !('imageUrl' in q)) q.imageUrl = '';
      });
      continue;
    }
    const imageUrl = safeImageUrl(payload);
    if (imageUrl) {
      report.withImage.push(name);
    } else {
      report.withoutImage.push(name);
    }
    questions.forEach((q) => {
      if (q.bird !== name) return;
      // 新值无效且旧值是合法 https → 保留旧图（瞬时异常不清真图；运行时 binderror 兜底）
      const keepOld = !imageUrl && 'imageUrl' in q && /^https:\/\//.test(String(q.imageUrl || ''));
      if (!keepOld) q.imageUrl = imageUrl;
    });
  }

  fs.writeFileSync(candidatesPath, JSON.stringify(doc, null, 2));

  console.log('[bake-quiz-images] 有图:', report.withImage.join('、') || '（无）');
  console.log('[bake-quiz-images] 无图:', report.withoutImage.join('、') || '（无）');
  console.log('[bake-quiz-images] 未命中:', report.notFound.join('、') || '（无）');
  return { report, candidatesPath };
}

async function main() {
  await runBakeImages({ refresh: process.argv.slice(2).includes('--refresh') });
}

if (require.main === module) {
  main().catch((error) => {
    console.error('[bake-quiz-images] 运行失败:', error.message);
    process.exitCode = 1;
  });
}

module.exports = { runBakeImages };
