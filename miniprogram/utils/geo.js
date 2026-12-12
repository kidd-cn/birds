/**
 * 地理计算工具：观鸟点「找附近」用。
 * 纯函数、无 wx 依赖，可被页面与测试直接 require。
 */

const EARTH_RADIUS_M = 6371000;

/**
 * 两点球面距离（米）。haversine 标准公式。
 */
function haversineDistance(lat1, lng1, lat2, lng2) {
  const toRad = (deg) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) * Math.sin(dLng / 2);
  return Math.round(2 * EARTH_RADIUS_M * Math.asin(Math.sqrt(a)));
}

/**
 * 距坐标最近的观鸟点。spots 为 SHENZHEN_BIRDING_SPOTS（含 coordinates）。
 * @returns {{spot: object, distanceM: number}|null} 空数组返回 null
 */
function findNearestSpot(lat, lng, spots) {
  if (!Array.isArray(spots) || spots.length === 0) return null;
  let best = null;
  for (const spot of spots) {
    const distanceM = haversineDistance(lat, lng, spot.coordinates.latitude, spot.coordinates.longitude);
    if (!best || distanceM < best.distanceM) {
      best = { spot, distanceM };
    }
  }
  return best;
}

module.exports = { haversineDistance, findNearestSpot };
