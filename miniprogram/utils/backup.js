const content = require('./content');
const notes = require('./notes');

function createBackup() {
  return {
    type: 'our-footprints-backup',
    version: 2,
    exportedAt: new Date().toISOString(),
    trips: content.listRawTrips().filter((trip) => trip.custom || trip.edited),
    notes: notes.listNotes()
  };
}

function markdown(backup) {
  const lines = ['# 我们的足迹', '', `导出时间：${backup.exportedAt}`, '', '> JSON 备份包含照片路径，不包含照片文件本身。', '', '## 旅行', ''];
  if (!backup.trips.length) lines.push('暂无修改或新增旅行。', '');
  backup.trips.forEach((trip) => {
    lines.push(`### ${trip.title}`, '', `- 日期：${trip.start || trip.date || '未填写'}`, `- 地点：${trip.location || '未填写'}`, `- 照片：${trip.photos.length} 张`, '', trip.summary || trip.description || '（没有写下文字）', '');
    (trip.days || []).forEach((day) => lines.push(`#### ${day.date || `第 ${day.day} 天`} · ${day.title || ''}`, '', day.text || '', ''));
  });
  lines.push('## 手记', '');
  if (!backup.notes.length) lines.push('暂无手记。', '');
  backup.notes.forEach((note) => lines.push(`### ${note.date || '未填写日期'} · ${note.location || '未填写地点'}`, '', `- 关联旅行 ID：${note.tripId || '无'}`, `- 照片：${note.photos.length} 张`, '', note.text || '（没有写下文字）', ''));
  return lines.join('\n');
}

function validateBackup(value) {
  if (!value || typeof value !== 'object' || value.type !== 'our-footprints-backup' || ![1, 2].includes(value.version) || !Array.isArray(value.trips) || !Array.isArray(value.notes)) throw new Error('这不是有效的“我们的足迹”JSON 备份');
  return { ...value, contributions: Array.isArray(value.contributions) ? value.contributions : [] };
}

function importBackup(value) {
  const backup = validateBackup(value);
  backup.trips.forEach((trip) => {
    content.saveTrip(trip.id, { ...trip, start: trip.start || trip.date, end: trip.end || trip.date, summary: trip.summary != null ? trip.summary : trip.description, custom: trip.custom != null ? trip.custom : !content.catalog.trips.some((item) => item.id === trip.id) });
  });
  backup.contributions.forEach((item) => {
    const trip = content.rawTrip(item.tripId);
    if (!trip) return;
    const added = (item.photos || []).map((photo) => ({ ...photo, key: photo.id, src: photo.path, thumb: photo.path, large: photo.path }));
    content.saveTrip(item.tripId, { ...trip, photos: trip.photos.concat(added), summary: [trip.summary, item.text].filter(Boolean).join('\n\n') });
  });
  const noteCount = notes.mergeNotes(backup.notes);
  return { tripCount: backup.trips.length + backup.contributions.length, contributionCount: 0, noteCount };
}

module.exports = { createBackup, markdown, validateBackup, importBackup };
