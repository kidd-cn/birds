/**
 * 百度百科开放接口客户端纯函数（构建期用，无网络）。
 *
 * 守卫与整形逻辑自 cloudfunctions/getBirdEncyclopedia/index.js 复制
 * （云函数因 wx-server-sdk 依赖不可被 Node 侧 require）。
 * 两处语义必须保持一致：云函数侧改动（守卫、剥 HTML、学名 card key）
 * 须同步本文件，反之亦然——勿单向漂移。
 */

// 百度百科开放接口固定串（2026-12-12 实测存活）；bk_key 为 URL 编码后的鸟种名
const BAIKE_API_BASE = 'https://baike.baidu.com/api/openapi/BaikeLemmaCardApi?scope=103&format=json&appid=379020&bk_key=';
const BAIKE_API_TAIL = '&bk_length=600';
// 拉丁学名所在 card 项的 key
const SCIENTIFIC_NAME_CARD_KEY = 'm76_nameE';
const ITEM_URL_PREFIX = 'https://baike.baidu.com/item/';

/** @param {string} name 鸟种名（原样，不预编码） */
function buildBaikeUrl(name) {
  return `${BAIKE_API_BASE}${encodeURIComponent(name)}${BAIKE_API_TAIL}`;
}

// 剥 HTML：<sup> 为引用角标（数字为脚注编号，非名称本体）整块移除；
// 其余标签（<i>/<a> 等）剥标签留文本；最后 trim。不解析 HTML 实体（YAGNI）
function stripHtml(str) {
  return String(str)
    .replace(/<sup[^>]*>[\s\S]*?<\/sup>/gi, '')
    .replace(/<[^>]*>/g, '')
    .trim();
}

// 整形 Baike 原始响应为响应契约对象；纯函数不碰网络。
// 任何异常输入（null / 非对象 / id 非正数 / 字段访问抛错）一律 { found: false }
function normalizeBaikePayload(raw, name) {
  try {
    if (!raw || typeof raw !== 'object') {
      return { found: false };
    }
    // id 为正数代表命中词条；-1 / 缺失等均为查无词条
    if (typeof raw.id !== 'number' || raw.id <= 0) {
      return { found: false };
    }
    // 汉字词条（如「鹗」首命中为拼音/部首解释，desc=汉语文字）：视为未命中，
    // 绝不能把字典条目当鸟种介绍
    if (raw.desc === '汉语文字') {
      return { found: false };
    }

    const title = stripHtml(raw.title || '');
    const abstract = stripHtml(raw.abstract || '');

    let imageUrl = '';
    if (typeof raw.image === 'string' && raw.image) {
      imageUrl = raw.image;
    }

    const card = Array.isArray(raw.card) ? raw.card : [];
    const nameEntry = card.find((item) => item && item.key === SCIENTIFIC_NAME_CARD_KEY);
    let scientificName = '';
    if (nameEntry && Array.isArray(nameEntry.value) && typeof nameEntry.value[0] === 'string') {
      scientificName = stripHtml(nameEntry.value[0]);
    }

    return {
      found: true,
      title: title,
      abstract: abstract,
      imageUrl: imageUrl,
      scientificName: scientificName,
      sourceUrl: `${ITEM_URL_PREFIX}${encodeURIComponent(name)}`
    };
  } catch (error) {
    return { found: false };
  }
}

module.exports = { buildBaikeUrl, normalizeBaikePayload };
