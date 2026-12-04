const cloud = require('wx-server-sdk');
const crypto = require('crypto');

cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV });
const db = cloud.database();
const COLLECTION = 'footprints_trips';

function ok(data) { return { ok: true, ...(data || {}) }; }
function fail(message) { return { ok: false, error: String(message || '操作失败') }; }
function validId(id) { return typeof id === 'string' && /^[a-zA-Z0-9_-]{1,100}$/.test(id); }

function authorize(event) {
  const expected = String(process.env.FOOTPRINTS_MANAGER_KEY || '');
  if (!expected) throw new Error('云函数尚未配置管理密码');
  const actual = String(event.key || '');
  const a = Buffer.from(actual);
  const b = Buffer.from(expected);
  if (!a.length || a.length !== b.length || !crypto.timingSafeEqual(a, b)) throw new Error('管理密码不正确');
}

function cleanTrip(value) {
  if (!value || typeof value !== 'object' || !validId(value.id)) throw new Error('旅行编号或格式不正确');
  const serialized = JSON.stringify(value);
  if (serialized.length > 450000) throw new Error('这趟旅行的文字或照片索引过大，请分批保存');
  const trip = JSON.parse(serialized);
  if (!Array.isArray(trip.photos) || trip.photos.length > 120) throw new Error('每趟旅行最多 120 张照片');
  trip.photos = trip.photos.map((photo, index) => {
    if (!photo || typeof photo !== 'object') throw new Error('照片格式不正确');
    const id = String(photo.id || photo.key || `photo-${index}`).slice(0, 120);
    const src = String(photo.src || photo.path || '');
    if (src && !/^(https:\/\/|cloud:\/\/|wxfile:\/\/|\/)/.test(src)) throw new Error('照片地址不受支持');
    return { ...photo, id, key: String(photo.key || id).slice(0, 160), src, path: src };
  });
  delete trip.dirty;
  return trip;
}

async function tempUrls(trips) {
  const fileIds = [];
  trips.forEach((trip) => (trip.photos || []).forEach((photo) => {
    if (photo.fileID && fileIds.indexOf(photo.fileID) < 0) fileIds.push(photo.fileID);
  }));
  const urls = {};
  for (let offset = 0; offset < fileIds.length; offset += 40) {
    const result = await cloud.getTempFileURL({ fileList: fileIds.slice(offset, offset + 40) });
    (result.fileList || []).forEach((file) => { if (file.tempFileURL) urls[file.fileID] = file.tempFileURL; });
  }
  trips.forEach((trip) => (trip.photos || []).forEach((photo) => {
    const url = urls[photo.fileID];
    if (url) { photo.src = url; photo.path = url; photo.thumb = url; photo.large = url; }
  }));
}

async function listRecords() {
  const records = [];
  let offset = 0;
  while (offset < 1000) {
    const result = await db.collection(COLLECTION).skip(offset).limit(100).get();
    const batch = result.data || [];
    batch.forEach((doc) => records.push({ id: doc._id, updatedAt: Number(doc.updatedAt) || 0, deleted: !!doc.deleted, trip: doc.trip || null }));
    if (batch.length < 100) break;
    offset += batch.length;
  }
  await tempUrls(records.filter((record) => record.trip).map((record) => record.trip));
  return records;
}

exports.main = async (event) => {
  try {
    const action = String(event.action || '');
    if (action === 'list') return ok({ records: await listRecords() });
    authorize(event);

    if (action === 'save') {
      const trip = cleanTrip(event.trip);
      const updatedAt = Date.now();
      await db.collection(COLLECTION).doc(trip.id).set({ data: { trip, deleted: false, updatedAt } });
      const records = [{ id: trip.id, updatedAt, deleted: false, trip }];
      await tempUrls([trip]);
      return ok({ id: trip.id, updatedAt, trip, records });
    }

    if (action === 'remove') {
      const id = event.tripId;
      if (!validId(id)) throw new Error('旅行编号不正确');
      const updatedAt = Date.now();
      await db.collection(COLLECTION).doc(id).set({ data: { trip: null, deleted: true, updatedAt } });
      return ok({ id, updatedAt, deleted: true });
    }

    if (action === 'reset') {
      const id = event.tripId;
      if (!validId(id)) throw new Error('旅行编号不正确');
      try { await db.collection(COLLECTION).doc(id).remove(); } catch (error) {}
      return ok({ id, reset: true });
    }

    if (action === 'upload') {
      const tripId = String(event.tripId || '');
      if (!validId(tripId)) throw new Error('旅行编号不正确');
      const data = String(event.data || '');
      if (!data || data.length > 7000000) throw new Error('照片为空或超过云端接收限制');
      const buffer = Buffer.from(data, 'base64');
      if (!buffer.length || buffer.length > 5200000) throw new Error('照片超过 5 MB，请压缩后重试');
      const photoId = String(event.photoId || `photo-${Date.now()}`).replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 100) || `photo-${Date.now()}`;
      const cloudPath = `footprints/${tripId}/${photoId}-${Date.now()}.jpg`;
      const uploaded = await cloud.uploadFile({ cloudPath, fileContent: buffer });
      const urls = await cloud.getTempFileURL({ fileList: [uploaded.fileID] });
      const src = urls.fileList && urls.fileList[0] && urls.fileList[0].tempFileURL || uploaded.fileID;
      return ok({ photo: { id: photoId, key: photoId, fileID: uploaded.fileID, src, path: src, thumb: src, large: src, createdAt: Date.now() } });
    }

    return fail('未知操作');
  } catch (error) {
    console.error('[footprints]', error);
    return fail(error.message || '云端操作失败');
  }
};
