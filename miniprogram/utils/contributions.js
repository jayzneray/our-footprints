const INDEX_KEY = 'our-footprints.contributions.v1';
const PHOTO_FOLDER = 'supplement-photos';
let sequence = 0;

function createId(prefix) {
  sequence += 1;
  return `${prefix || 'supplement'}_${Date.now().toString(36)}_${sequence.toString(36)}_${Math.random().toString(36).slice(2, 9)}`;
}

function normalizePhoto(photo) {
  if (!photo || typeof photo.path !== 'string' || !photo.path) return null;
  return { id: String(photo.id || createId('photo')), path: photo.path, createdAt: Number(photo.createdAt) || Date.now() };
}

function normalizeContribution(item, tripId) {
  const id = String((item && item.tripId) || tripId || '');
  if (!id) return null;
  return {
    tripId: id,
    text: String(item && item.text || ''),
    photos: (Array.isArray(item && item.photos) ? item.photos : []).map(normalizePhoto).filter(Boolean).slice(0, 60),
    createdAt: Number(item && item.createdAt) || Date.now(),
    updatedAt: Number(item && item.updatedAt) || Number(item && item.createdAt) || Date.now()
  };
}

function readAll() {
  let raw;
  try { raw = wx.getStorageSync(INDEX_KEY); }
  catch (error) { throw new Error('无法读取旅行补充，请稍后重试'); }
  if (!raw) return {};
  if (typeof raw === 'string') {
    try { raw = JSON.parse(raw); }
    catch (error) { throw new Error('旅行补充数据暂时无法读取，原数据尚未被覆盖'); }
  }
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) throw new Error('旅行补充数据格式异常，原数据尚未被覆盖');
  const result = {};
  Object.keys(raw).forEach((tripId) => {
    const contribution = normalizeContribution(raw[tripId], tripId);
    if (contribution) result[tripId] = contribution;
  });
  return result;
}

function writeAll(value) {
  try { wx.setStorageSync(INDEX_KEY, value); }
  catch (error) { throw new Error('保存空间不足或微信暂时无法写入，请释放空间后重试'); }
}

function list() {
  return Object.values(readAll()).sort((a, b) => b.updatedAt - a.updatedAt);
}

function get(tripId) {
  if (!tripId) return null;
  return readAll()[tripId] || null;
}

function save(tripId, input) {
  if (!tripId) throw new Error('缺少原旅行编号');
  const all = readAll();
  const previous = all[tripId];
  const now = Date.now();
  const contribution = normalizeContribution({
    tripId,
    text: input.text,
    photos: input.photos,
    createdAt: previous ? previous.createdAt : now,
    updatedAt: now
  }, tripId);
  all[tripId] = contribution;
  writeAll(all);
  return contribution;
}

function merge(incoming) {
  if (!Array.isArray(incoming)) throw new Error('备份中的旅行补充格式不正确');
  const all = readAll();
  let count = 0;
  incoming.forEach((item) => {
    const contribution = normalizeContribution(item);
    if (!contribution) return;
    all[contribution.tripId] = contribution;
    count += 1;
  });
  writeAll(all);
  return count;
}

function remove(tripId) {
  const all = readAll();
  const removed = all[tripId] || null;
  if (!removed) return null;
  delete all[tripId];
  writeAll(all);
  removeUnusedPhotos(removed.photos);
  return removed;
}

function photoDirectory(tripId) { return `${wx.env.USER_DATA_PATH}/${PHOTO_FOLDER}/${tripId}`; }
function isManagedPhoto(path) { return typeof path === 'string' && path.indexOf(`${wx.env.USER_DATA_PATH}/${PHOTO_FOLDER}/`) === 0; }

function removeUnusedPhotos(photos) {
  let all;
  try { all = readAll(); }
  catch (error) { return; }
  const referenced = new Set();
  Object.values(all).forEach((item) => item.photos.forEach((photo) => referenced.add(photo.path)));
  (photos || []).map(normalizePhoto).filter(Boolean).forEach((photo) => {
    if (referenced.has(photo.path) || !isManagedPhoto(photo.path)) return;
    try { wx.getFileSystemManager().unlinkSync(photo.path); } catch (error) {}
  });
}

function extensionFor(file) {
  const match = /\.(jpe?g|png|webp|gif|bmp|heic|heif)(?:$|\?)/i.exec(String(file && file.tempFilePath || ''));
  return match ? match[0].split('?')[0].toLowerCase() : '.jpg';
}

function copyPhoto(file, tripId) {
  return new Promise((resolve) => {
    const id = createId('photo');
    const path = `${photoDirectory(tripId)}/${id}${extensionFor(file)}`;
    wx.getFileSystemManager().copyFile({
      srcPath: file.tempFilePath,
      destPath: path,
      success() { resolve({ id, path, createdAt: Date.now() }); },
      fail() { resolve(null); }
    });
  });
}

async function savePhotos(files, tripId) {
  const photos = [];
  let failures = 0;
  try { wx.getFileSystemManager().mkdirSync(photoDirectory(tripId), true); } catch (error) {}
  for (const file of files || []) {
    if (!file || !file.tempFilePath) { failures += 1; continue; }
    const photo = await copyPhoto(file, tripId);
    if (photo) photos.push(photo);
    else failures += 1;
  }
  return { photos, failures };
}

module.exports = { INDEX_KEY, list, get, save, merge, remove, savePhotos, removeUnusedPhotos, photoDirectory, isManagedPhoto };
