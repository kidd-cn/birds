/**
 * 听声辨鸟题库。
 * 数据源：深圳鸟类大全（116 种）∩ BIRD_SOUNDS（116/116 全有），
 * 图片取该种「有独立实拍图」的本地记录（过 normalizeBirdImageUrl 的
 * 鸿蒙 WebP 守卫），无实拍图回退默认图——宁可听声认图，不冒用别种照片。
 */
const { SIBIAO_BIRDS } = require('./shenzhenBirds');
const { BIRD_SOUNDS } = require('./birdSounds');
const { realBirdObservations } = require('./birdData');
const { normalizeBirdImageUrl, DEFAULT_BIRD_IMAGE } = require('./image-utils');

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
  return record ? normalizeBirdImageUrl(record.imageUrl) : DEFAULT_BIRD_IMAGE;
}

/** 全量题池：每条 { id, species, commonName, scientificName, sound, imageUrl } */
function buildQuestionPool() {
  return SIBIAO_BIRDS.map((bird) => ({
    id: bird.name,
    species: bird.name,
    commonName: bird.name,
    scientificName: bird.scientificName,
    sound: BIRD_SOUNDS[bird.name],
    imageUrl: findSpeciesImage(bird.name)
  })).filter(q => q.sound && q.sound.url);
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

module.exports = { buildQuestionPool, drawRound, buildOptions, shuffle };
