/**
 * 鸟类图片路径校验工具（地图、图鉴、识别结果页共用）。
 *
 * 只接受两类图片地址，其余一律回退 DEFAULT_BIRD_IMAGE：
 * - 本地包内图片：/images/<相对路径>.(jpg|jpeg|png|gif)，大小写不敏感，
 *   允许缺省前导斜杠（自动补齐），拒绝路径穿越（..）；
 * - 外链：http(s):// 开头（大小写不敏感）且非 WebP。
 */

const DEFAULT_BIRD_IMAGE = '/images/default-bird.jpg';

const WEBP_PATTERN = /webp/i;
const LOCAL_IMAGE_PATTERN = /^\/images\/(?![\s\S]*\.\.)[^?#]+\.(jpg|jpeg|png|gif)$/i;

/**
 * 校验并规范一张鸟图的地址；不合法时返回 DEFAULT_BIRD_IMAGE。
 * 非字符串或空串直接回退；外链原样返回；本地路径先去首尾空白、
 * 缺前导斜杠则补齐，再按正则校验。
 */
function normalizeBirdImageUrl(imageUrl) {
  if (typeof imageUrl !== 'string' || imageUrl.length === 0) {
    return DEFAULT_BIRD_IMAGE;
  }

  if (/^https?:\/\//i.test(imageUrl)) {
    return WEBP_PATTERN.test(imageUrl) ? DEFAULT_BIRD_IMAGE : imageUrl;
  }

  const trimmed = imageUrl.trim();
  const withLeadingSlash = trimmed.startsWith('/') ? trimmed : '/' + trimmed;
  if (!LOCAL_IMAGE_PATTERN.test(withLeadingSlash)) {
    return DEFAULT_BIRD_IMAGE;
  }
  return withLeadingSlash;
}

module.exports = {
  DEFAULT_BIRD_IMAGE,
  normalizeBirdImageUrl
};
