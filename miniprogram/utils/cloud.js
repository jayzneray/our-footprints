const content = require('./content');

const CONFIG_KEY = 'our-footprints.sync.v1';
let initializedEnv = '';

function config() {
  try {
    const value = wx.getStorageSync(CONFIG_KEY) || {};
    return { envId: String(value.envId || '').trim(), key: String(value.key || '') };
  } catch (error) {
    return { envId: '', key: '' };
  }
}

function configured() {
  return !!config().envId;
}

function init() {
  const current = config();
  if (!current.envId || typeof wx.cloud === 'undefined') return false;
  if (initializedEnv !== current.envId) {
    wx.cloud.init({ env: current.envId, traceUser: true });
    initializedEnv = current.envId;
  }
  return true;
}

function call(action, payload) {
  if (!init()) return Promise.reject(new Error('尚未配置云同步'));
  return new Promise((resolve, reject) => {
    wx.cloud.callFunction({
      name: 'footprints',
      data: { action, ...(payload || {}) },
      success(response) {
        const result = response && response.result;
        if (!result || result.ok === false) reject(new Error(result && result.error || '云端暂时无法完成操作'));
        else resolve(result);
      },
      fail(error) { reject(new Error(error.errMsg || '云端连接失败')); }
    });
  });
}

function readBase64(path) {
  return new Promise((resolve, reject) => {
    wx.getFileSystemManager().readFile({
      filePath: path,
      encoding: 'base64',
      success(result) { resolve(result.data); },
      fail() { reject(new Error('照片读取失败')); }
    });
  });
}

function compress(path) {
  return new Promise((resolve) => {
    if (typeof wx.compressImage !== 'function') { resolve(path); return; }
    wx.compressImage({
      srcPath: path,
      quality: 72,
      success(result) { resolve(result.tempFilePath || path); },
      fail() { resolve(path); }
    });
  });
}

async function uploadPhoto(photo, tripId) {
  const compressed = await compress(photo.path);
  const data = await readBase64(compressed);
  if (data.length > 5500000) throw new Error('有一张照片过大，请先裁剪或压缩后再上传');
  const result = await call('upload', {
    key: config().key,
    tripId,
    photoId: photo.id || photo.key,
    data,
    contentType: 'image/jpeg'
  });
  return { ...photo, ...result.photo, id: photo.id || result.photo.id, key: photo.key || result.photo.key, path: result.photo.src };
}

async function pushRecord(record) {
  if (record.deleted) return call('remove', { key: config().key, tripId: record.id, updatedAt: record.updatedAt });
  const trip = JSON.parse(JSON.stringify(record.trip));
  for (let index = 0; index < trip.photos.length; index += 1) {
    const photo = trip.photos[index];
    const source = String(photo.path || photo.src || '');
    const remote = /^https?:\/\//.test(source) || /^cloud:\/\//.test(source) || !!photo.fileID;
    if (!remote) {
      trip.photos[index] = await uploadPhoto(photo, trip.id);
    }
  }
  const result = await call('save', { key: config().key, trip, updatedAt: record.updatedAt });
  return result;
}

async function synchronizeTrip(id) {
  if (!configured()) return { synced: false, reason: 'not-configured' };
  if (!config().key) return { synced: false, reason: 'missing-key' };
  const record = content.dirtyRecords().find((item) => item.id === id);
  if (!record) return { synced: true };
  const result = await pushRecord(record);
  content.applyRemote([{ id, updatedAt: result.updatedAt || record.updatedAt, trip: result.trip || record.trip, deleted: !!record.deleted }]);
  return { synced: true };
}

async function synchronizeAll() {
  if (!configured()) return { synced: false, reason: 'not-configured' };
  let pushed = 0;
  if (config().key) {
    const pending = content.dirtyRecords();
    for (const record of pending) {
      const result = await pushRecord(record);
      content.applyRemote([{ id: record.id, updatedAt: result.updatedAt || record.updatedAt, trip: result.trip || record.trip, deleted: !!record.deleted }]);
      pushed += 1;
    }
  }
  const result = await call('list');
  content.applyRemote(result.records || []);
  return { synced: true, pushed, records: (result.records || []).length };
}

function resetTrip(id) {
  if (!configured() || !config().key) return Promise.reject(new Error('尚未配置云同步'));
  return call('reset', { key: config().key, tripId: id });
}

function saveConfig(envId, key) {
  const value = { envId: String(envId || '').trim(), key: String(key || '') };
  if (!value.envId) throw new Error('请填写云环境 ID');
  wx.setStorageSync(CONFIG_KEY, value);
  initializedEnv = '';
  init();
  return call('list');
}

function clearConfig() {
  wx.removeStorageSync(CONFIG_KEY);
  initializedEnv = '';
}

module.exports = { CONFIG_KEY, config, configured, init, call, saveConfig, clearConfig, synchronizeTrip, synchronizeAll, resetTrip };
