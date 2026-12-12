// 云函数入口文件 - 代理百度百科开放接口获取鸟种词条，整形为精简 JSON 返回
// （客户端 wx.request 受合法域名白名单约束无法直连百科接口，出站请求统一走云函数）
const cloud = require('wx-server-sdk');
const https = require('https');

cloud.init({
  env: cloud.DYNAMIC_CURRENT_ENV
});

// 百度百科开放接口固定串（2026-12-12 实测存活）；bk_key 为 URL 编码后的鸟种名
const BAIKE_API_BASE = "https://baike.baidu.com/api/openapi/BaikeLemmaCardApi?scope=103&format=json&appid=379020&bk_key=";
const BAIKE_API_TAIL = "&bk_length=600";
const REQUEST_TIMEOUT_MS = 5000;
// 常规浏览器 UA（百科接口对无 UA 请求可能拒绝）
const REQUEST_HEADERS = {
  "User-Agent": "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36"
};
// bkimg 外链统一追加 w_480 缩放（原始大图实测 2.7MB，弱网不可加载）；
// BOS 图片处理支持链式操作：已有 x-bce-process 时把 resize 并入链尾
const IMAGE_RESIZE_OP = "resize";
const BOS_PROCESS_PARAM = "x-bce-process=";
const BOS_RESIZE_CHAIN = "x-bce-process=image/resize,w_480";
// 拉丁学名所在 card 项的 key
const SCIENTIFIC_NAME_CARD_KEY = "m76_nameE";
const ITEM_URL_PREFIX = "https://baike.baidu.com/item/";

// 剥 HTML：<sup> 为引用角标（数字为脚注编号，非名称本体）整块移除；
// 其余标签（<i>/<a> 等）剥标签留文本；最后 trim。不解析 HTML 实体（YAGNI）
function stripHtml(str) {
  return String(str)
    .replace(/<sup[^>]*>[\s\S]*?<\/sup>/gi, "")
    .replace(/<[^>]*>/g, "")
    .trim();
}

// 为 bkimg 外链统一带上 w_480 缩放：
// 处理链已含 resize → 原样；已有 x-bce-process → 把 resize,w_480 并入链尾（/ 分隔）；
// 无 x-bce-process → 新增该参数（无查询参数用 ? 起，已有其他查询参数用 & 起）
function withImageResize(imageUrl) {
  const processIndex = imageUrl.indexOf(BOS_PROCESS_PARAM);
  const atParamStart = processIndex !== -1 &&
    (processIndex === 0 ||
      imageUrl.charAt(processIndex - 1) === "?" ||
      imageUrl.charAt(processIndex - 1) === "&");
  if (atParamStart) {
    const chainEnd = imageUrl.indexOf("&", processIndex);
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
  if (imageUrl.indexOf("?") === -1) {
    return `${imageUrl}?${BOS_RESIZE_CHAIN}`;
  }
  return `${imageUrl}&${BOS_RESIZE_CHAIN}`;
}

// 整形 Baike 原始响应为响应契约对象；纯函数不碰网络。
// 任何异常输入（null / 非对象 / id 非正数 / 字段访问抛错）一律 { found: false }
function _normalizeBaikePayload(raw, name) {
  try {
    if (!raw || typeof raw !== "object") {
      return { found: false };
    }
    // id 为正数代表命中词条；-1 / 缺失等均为查无词条
    if (typeof raw.id !== "number" || raw.id <= 0) {
      return { found: false };
    }
    // 汉字词条（如「鹗」首命中为拼音/部首解释，desc=汉语文字）：视为未命中，
    // 由客户端别名（鹗→鱼鹰）重查或走降级，绝不能把字典条目当鸟种介绍
    if (raw.desc === "汉语文字") {
      return { found: false };
    }

    const title = stripHtml(raw.title || "");
    const abstract = stripHtml(raw.abstract || "");

    let imageUrl = "";
    if (typeof raw.image === "string" && raw.image) {
      imageUrl = withImageResize(raw.image);
    }

    const card = Array.isArray(raw.card) ? raw.card : [];
    const nameEntry = card.find((item) => item && item.key === SCIENTIFIC_NAME_CARD_KEY);
    let scientificName = "";
    if (nameEntry && Array.isArray(nameEntry.value) && typeof nameEntry.value[0] === "string") {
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

// https GET：5s 超时 + 常规 UA；非 200 / 超时 / JSON 解析失败一律 reject，由 main 统一降级
function fetchJson(url) {
  return new Promise((resolve, reject) => {
    const req = https.get(url, { headers: REQUEST_HEADERS }, (res) => {
      if (res.statusCode !== 200) {
        res.resume(); // 释放连接
        reject(new Error(`HTTP 状态码异常: ${res.statusCode}`));
        return;
      }
      // 响应流中途出错（如连接被重置）→ reject，避免 unhandled 'error' 事件；settle 后多余 reject 被忽略
      res.on("error", reject);
      let body = "";
      res.setEncoding("utf8");
      res.on("data", (chunk) => { body += chunk; });
      res.on("end", () => {
        try {
          resolve(JSON.parse(body));
        } catch (error) {
          reject(new Error(`JSON 解析失败: ${error.message}`));
        }
      });
    });
    req.on("error", reject);
    req.setTimeout(REQUEST_TIMEOUT_MS, () => {
      req.destroy(new Error("请求超时"));
    });
  });
}

// 云函数主入口：任何失败路径（name 非法 / 超时 / 非 200 / 解析失败 / 查无词条）一律
// 返回 { found: false }，绝不向客户端抛异常
exports.main = async (event, context) => {
  try {
    const name = event && typeof event.name === "string" ? event.name.trim() : "";
    if (!name) {
      return { found: false };
    }
    const raw = await fetchJson(`${BAIKE_API_BASE}${encodeURIComponent(name)}${BAIKE_API_TAIL}`);
    return _normalizeBaikePayload(raw, name);
  } catch (error) {
    console.error("获取百度百科鸟种词条失败:", error.message);
    return { found: false };
  }
};

// 导出纯函数供单测直测
exports._normalizeBaikePayload = _normalizeBaikePayload;
