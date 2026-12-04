function pad(value) {
  return String(value).padStart(2, '0');
}

function todayLocal() {
  const now = new Date();
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

function dateParts(value) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value || '');
  if (!match) return null;
  return { year: Number(match[1]), month: Number(match[2]), day: Number(match[3]) };
}

function displayDate(value) {
  const parts = dateParts(value);
  return parts ? `${parts.year} 年 ${parts.month} 月 ${parts.day} 日` : '日期待补充';
}

function compactDate(value) {
  const parts = dateParts(value);
  return parts ? `${parts.year}.${pad(parts.month)}.${pad(parts.day)}` : '日期待补充';
}

function defaultTitle(value) {
  const parts = dateParts(value);
  return parts ? `${parts.year} 年 ${parts.month} 月 ${parts.day} 日的旅行` : '未命名旅行';
}

module.exports = {
  todayLocal,
  displayDate,
  compactDate,
  defaultTitle
};
