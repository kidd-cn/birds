/**
 * 听声辨鸟题库。
 * 数据源：深圳鸟类大全（116 种）∩ BIRD_SOUNDS（116/116 全有），
 * 图片取该种「有独立实拍图」的本地记录（过 normalizeBirdImageUrl 的
 * 鸿蒙 WebP 守卫）；无实拍图保持空串（渲染层走占位块）——与地图页
 * 同一纪律：不拿任何鸟种照片冒充答案，避免张冠李戴。
 */
const { SIBIAO_BIRDS } = require('./shenzhenBirds');
const { BIRD_SOUNDS } = require('./birdSounds');
const { realBirdObservations } = require('./birdData');
const { normalizeBirdImageUrl } = require('./image-utils');

/** Fisher-Yates 洗牌：均匀分布（与 identification-game 同法，按设计裁决各自持有小实现） */
function shuffle(list) {
  const shuffled = [...list];
  for (let i = shuffled.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return shuffled;
}

function findSpeciesImage(name) {
  const record = realBirdObservations.find(
    bird => (bird.species === name || bird.commonName === name) && bird.hasDistinctPhoto !== false
  );
  // 无实拍图返回空串（渲染层占位块），绝不回退 default-bird.jpg——那是一张
  // 真实鸟种的照片，配上别的鸟名就是张冠李戴（真机反馈 2026-12-16）
  return record ? normalizeBirdImageUrl(record.imageUrl) : '';
}

/**
 * 全量鸟种池（116 种）：识别挑战与听声辨鸟共用。
 * 每条 { id, species, commonName, scientificName, imageUrl }；imageUrl
 * 有本地实拍图则为实拍路径，无则空串（渲染层占位/百科补图），绝不冒用别种照片。
 */
function buildSpeciesPool() {
  return SIBIAO_BIRDS.map((bird) => ({
    id: bird.name,
    species: bird.name,
    commonName: bird.name,
    scientificName: bird.scientificName,
    imageUrl: findSpeciesImage(bird.name)
  }));
}

/** 听声辨鸟题池：鸟种池 + 叫声（查不到叫声的种不出题，宁缺毋滥） */
function buildQuestionPool() {
  return buildSpeciesPool()
    .map(q => ({ ...q, sound: BIRD_SOUNDS[q.species] }))
    .filter(q => q.sound && q.sound.url);
}

/** 一局抽 count 题：洗牌后取前 count 条 */
function drawRound(pool, count) {
  return shuffle(pool).slice(0, count);
}

/** 一题的 4 个纯文字选项：正确项 + 3 干扰，洗牌后带 optionId */
function buildOptions(pool, question) {
  const others = shuffle(pool.filter(q => q.id !== question.id)).slice(0, 3);
  return shuffle([question, ...others]).map((q, index) => ({
    optionId: `option-${index}`,
    species: q.species
  }));
}

module.exports = { buildQuestionPool, buildSpeciesPool, drawRound, buildOptions, shuffle };
