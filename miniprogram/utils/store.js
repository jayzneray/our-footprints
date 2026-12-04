const INDEX_KEY = 'our-footprints.trips.v1';
const PHOTO_FOLDER = 'trip-photos';
let photoSequence = 0;

function createId(prefix) {
  photoSequence += 1;
  return `${prefix || 'trip'}_${Date.now().toString(36)}_${photoSequence.toString(36)}_${Math.random().toString(36).slice(2, 9)}`;
}

function normalizePhoto(photo) {
  if (!photo || typeof photo.path !== 'string' || !photo.path) return null;
  return {
    id: String(photo.id || createId('photo')),
    path: photo.path,
    createdAt: Number(photo.createdAt) || Date.now()
  };
}

function normalizeTrip(trip) {
  if (!trip || !trip.id) return null;
  return {
    id: String(trip.id),
    title: String(trip.title || '未命名旅行'),
    date: String(trip.date || ''),
    location: String(trip.location || ''),
    description: String(trip.description || ''),
    photos: (Array.isArray(trip.photos) ? trip.photos : []).map(normalizePhoto).filter(Boolean),
    createdAt: Number(trip.createdAt) || Date.now(),
    updatedAt: Number(trip.updatedAt) || Number(trip.createdAt) || Date.now()
  };
}

function readTrips() {
  let raw;
  try {
    raw = wx.getStorageSync(INDEX_KEY);
  } catch (error) {
    throw new Error('无法读取本机行程，请稍后重试');
  }
  if (!raw) return [];
  let trips = raw;
  if (typeof raw === 'string') {
    try {
      trips = JSON.parse(raw);
    } catch (error) {
      throw new Error('本机行程数据暂时无法读取，原数据尚未被覆盖');
    }
  }
  if (!Array.isArray(trips)) {
    throw new Error('本机行程数据格式异常，原数据尚未被覆盖');
  }
  return trips.map(normalizeTrip).filter(Boolean);
}

function listTrips() {
  return readTrips().sort((a, b) => {
    const byDate = b.date.localeCompare(a.date);
    return byDate || b.updatedAt - a.updatedAt;
  });
}

function writeTrips(trips) {
  try {
    wx.setStorageSync(INDEX_KEY, trips);
  } catch (error) {
    throw new Error('保存空间不足或微信暂时无法写入，请释放空间后重试');
  }
}

function getTrip(id) {
  return readTrips().find((trip) => trip.id === id) || null;
}

function upsertTrip(input) {
  const trips = readTrips();
  const index = trips.findIndex((trip) => trip.id === input.id);
  const previous = index >= 0 ? trips[index] : null;
  const now = Date.now();
  const trip = normalizeTrip({
    id: input.id || createId('trip'),
    title: input.title,
    date: input.date,
    location: input.location,
    description: input.description,
    photos: input.photos,
    createdAt: previous ? previous.createdAt : now,
    updatedAt: now
  });
  if (index >= 0) trips[index] = trip;
  else trips.push(trip);
  writeTrips(trips);
  return trip;
}

function photoDirectory(tripId) {
  return `${wx.env.USER_DATA_PATH}/${PHOTO_FOLDER}/${tripId}`;
}

function isManagedPhoto(path) {
  const root = `${wx.env.USER_DATA_PATH}/${PHOTO_FOLDER}/`;
  return typeof path === 'string' && path.indexOf(root) === 0;
}

function removeFile(path) {
  if (!isManagedPhoto(path)) return;
  try {
    wx.getFileSystemManager().unlinkSync(path);
  } catch (error) {
    // 文件可能已被系统清理；索引保存不依赖这次清理。
  }
}

function removeUnusedPhotos(photos) {
  const candidates = (Array.isArray(photos) ? photos : []).map(normalizePhoto).filter(Boolean);
  if (!candidates.length) return;
  const referenced = new Set();
  let trips;
  try {
    trips = readTrips();
  } catch (error) {
    // 无法确认引用关系时宁可保留文件，也不误删照片。
    return;
  }
  trips.forEach((trip) => trip.photos.forEach((photo) => referenced.add(photo.path)));
  candidates.forEach((photo) => {
    if (!referenced.has(photo.path)) removeFile(photo.path);
  });
}

function deleteTrip(id) {
  const trips = readTrips();
  const removed = trips.find((trip) => trip.id === id);
  if (!removed) return null;
  writeTrips(trips.filter((trip) => trip.id !== id));
  removeUnusedPhotos(removed.photos);
  return removed;
}

function extensionFor(file) {
  const source = String((file && file.tempFilePath) || '');
  const match = /\.(jpe?g|png|webp|gif|bmp|heic|heif)(?:$|\?)/i.exec(source);
  return match ? match[0].split('?')[0].toLowerCase() : '.jpg';
}

function copyPhoto(file, tripId) {
  return new Promise((resolve) => {
    const id = createId('photo');
    const path = `${photoDirectory(tripId)}/${id}${extensionFor(file)}`;
    wx.getFileSystemManager().copyFile({
      srcPath: file.tempFilePath,
      destPath: path,
      success() {
        resolve({ id, path, createdAt: Date.now() });
      },
      fail() {
        resolve(null);
      }
    });
  });
}

async function savePhotos(files, tripId) {
  const photos = [];
  let failures = 0;
  try {
    wx.getFileSystemManager().mkdirSync(photoDirectory(tripId), true);
  } catch (error) {
    // 目录可能已存在；逐张复制时会给出真实结果。
  }
  for (const file of files || []) {
    if (!file || !file.tempFilePath) {
      failures += 1;
      continue;
    }
    const photo = await copyPhoto(file, tripId);
    if (photo) photos.push(photo);
    else failures += 1;
  }
  return { photos, failures };
}

function mergeTrips(incoming) {
  if (!Array.isArray(incoming)) throw new Error('备份中的旅行记录格式不正确');
  const current = readTrips();
  const byId = new Map(current.map((trip) => [trip.id, trip]));
  let count = 0;
  incoming.forEach((item) => {
    const trip = normalizeTrip(item);
    if (!trip) return;
    byId.set(trip.id, trip);
    count += 1;
  });
  writeTrips(Array.from(byId.values()));
  return count;
}

module.exports = {
  INDEX_KEY,
  mergeTrips,
  createTripId: () => createId('trip'),
  listTrips,
  getTrip,
  upsertTrip,
  deleteTrip,
  savePhotos,
  removeUnusedPhotos,
  photoDirectory,
  isManagedPhoto
};
