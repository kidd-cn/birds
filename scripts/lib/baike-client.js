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

// 常规浏览器 UA（百科接口对无 UA 请求可能拒绝）——与云函数一致
const IMAGE_RESIZE_OP = 'resize';
const BOS_PROCESS_PARAM = 'x-bce-process=';
const BOS_RESIZE_CHAIN = 'x-bce-process=image/resize,w_480';

/** @param {string} name 鸟种名（原样，不预编码） */
function buildBaikeUrl(name) {
  return `${BAIKE_API_BASE}${encodeURIComponent(name)}${BAIKE_API_TAIL}`;
}

// 为 bkimg 外链统一带上 w_480 缩放（原始大图实测 2.7MB，弱网不可加载）：
// 处理链已含 resize → 原样；已有 x-bce-process → 把 resize,w_480 并入链尾（/ 分隔）；
// 无 x-bce-process → 新增该参数（无查询参数用 ? 起，已有其他查询参数用 & 起）。
// 语义自 cloudfunctions/getBirdEncyclopedia/index.js 的 withImageResize 逐字复制，勿单向漂移。
function withImageResize(imageUrl) {
  const processIndex = imageUrl.indexOf(BOS_PROCESS_PARAM);
  const atParamStart = processIndex !== -1 &&
    (processIndex === 0 ||
      imageUrl.charAt(processIndex - 1) === '?' ||
      imageUrl.charAt(processIndex - 1) === '&');
  if (atParamStart) {
    const chainEnd = imageUrl.indexOf('&', processIndex);
    const processValue = chainEnd === -1
      ? imageUrl.slice(processIndex + BOS_PROCESS_PARAM.length)
      : imageUrl.slice(processIndex + BOS_PROCESS_PARAM.length, chainEnd);
    if (processValue.indexOf(IMAGE_RESIZE_OP) !== -1) {
      return imageUrl;
    }
    // x-bce-process 非最后一个查询参数时不能尾追 URL（resize 会拼进别的参数值），插到链尾之后
    if (chainEnd === -1) {
      return `${imageUrl}/resize,w_480`;
    }
    return `${imageUrl.slice(0, chainEnd)}/resize,w_480${imageUrl.slice(chainEnd)}`;
  }
  if (imageUrl.indexOf('?') === -1) {
    return `${imageUrl}?${BOS_RESIZE_CHAIN}`;
  }
  return `${imageUrl}&${BOS_RESIZE_CHAIN}`;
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

module.exports = { buildBaikeUrl, normalizeBaikePayload, withImageResize };
