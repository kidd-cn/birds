/**
 * 季节筛选匹配规则（纯函数）。
 * 数据现实：season 字段取值如「夏季」「春季」「冬季及春秋」「全年」；
 * 「全年」记录在夏季/冬季两档恒显；春季档无 UI 入口，仅「全部」可见。
 */
function matchSeason(season, filter) {
  if (filter === '全部') return true;
  if (!season) return false;
  if (season.includes('全年')) return true;
  if (filter === '夏季') return season.includes('夏');
  if (filter === '春季') return season.includes('春');
  if (filter === '秋季') return season.includes('秋');
  if (filter === '冬季') return season.includes('冬');
  return true;
}

module.exports = { matchSeason };
