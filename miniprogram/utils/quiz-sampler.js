/**
 * 知识问答出题采样器（纯函数，页面与测试共用）。
 *
 * 每轮从题库抽 count 题：Fisher-Yates（rng 注入，可测）+ 排除近期出过的题 id；
 * 排除后剩余不足 count 时回退全池（宁可重题也不开不了局）。
 * 返回浅拷贝数组，不改写入参。
 */

/** 洗牌副本；rng 注入便于确定性测试 */
function shuffle(list, rng) {
  const arr = [...list];
  for (let i = arr.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

/** 容错读取近期 id 集合：非数组 / 元素非字符串一律视为空（存储损坏不白屏） */
function recentIdSet(recentIds) {
  if (!Array.isArray(recentIds)) return new Set();
  return new Set(recentIds.filter((id) => typeof id === 'string'));
}

/**
 * @param {Array} questions 题库（QUIZ_QUESTIONS）
 * @param {string[]} [recentIds] 近期出过的题 id
 * @param {number} [count=5] 每轮题数
 * @param {() => number} [rng=Math.random]
 * @returns {Array} 本轮题目（浅拷贝）
 */
function drawRoundQuestions(questions, recentIds = [], count = 5, rng = Math.random) {
  const poolArr = Array.isArray(questions) ? questions : [];
  if (poolArr.length === 0) return [];
  const n = Math.max(1, Math.min(count, poolArr.length));
  const recent = recentIdSet(recentIds);

  const fresh = poolArr.filter((q) => q && !recent.has(q.id));
  const source = fresh.length >= n ? fresh : poolArr;
  return shuffle(source, rng).slice(0, n);
}

module.exports = { drawRoundQuestions };
