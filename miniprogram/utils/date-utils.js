/**
 * 本地时区日期工具。
 *
 * 统一替代旧的 UTC 日期写法（按 ISO 串取日期）：
 * 全部按设备本地时区取年月日，避免凌晨 0 点至 8 点（UTC+8）之间
 * 日期被记成前一天。月、日不足两位补零，输出 'YYYY-MM-DD'。
 */

/** 补零到两位。 */
function pad2(value) {
  return String(value).padStart(2, '0');
}

/** 本地时区的 'YYYY-MM-DD'，月日补零。 */
function formatLocalDate(date = new Date()) {
  return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`;
}

/** baseDate 平移 offsetDays 天后的 'YYYY-MM-DD'；不修改传入的 Date。 */
function getRelativeLocalDate(offsetDays, baseDate = new Date()) {
  const shifted = new Date(baseDate.getTime());
  shifted.setDate(shifted.getDate() + offsetDays);
  return formatLocalDate(shifted);
}

/**
 * 有效连续签到天数：lastCheckInDate 是今天或昨天则保留 consecutiveDays，
 * 断签超过一天、从未签到或天数为 0 时归零。
 */
function getEffectiveStreak(lastCheckInDate, consecutiveDays, today = new Date()) {
  if (!lastCheckInDate || consecutiveDays <= 0) {
    return 0;
  }
  const todayStr = formatLocalDate(today);
  const yesterdayStr = getRelativeLocalDate(-1, today);
  return lastCheckInDate === todayStr || lastCheckInDate === yesterdayStr
    ? consecutiveDays
    : 0;
}

module.exports = { formatLocalDate, getRelativeLocalDate, getEffectiveStreak };
