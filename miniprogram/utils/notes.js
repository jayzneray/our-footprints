const INDEX_KEY = 'our-footprints.notes.v1';
const PHOTO_FOLDER = 'note-photos';
let sequence = 0;

function createId(prefix) {
  sequence += 1;
  return `${prefix || 'note'}_${Date.now().toString(36)}_${sequence.toString(36)}_${Math.random().toString(36).slice(2, 9)}`;
}

function normalizePhoto(photo) {
  if (!photo || typeof photo.path !== 'string' || !photo.path) return null;
  return { id: String(photo.id || createId('photo')), path: photo.path, createdAt: Number(photo.createdAt) || Date.now() };
}

function normalizeNote(note) {
  if (!note || !note.id) return null;
  return {
    id: String(note.id),
    date: String(note.date || ''),
    location: String(note.location || ''),
    text: String(note.text || ''),
    tripId: String(note.tripId || ''),
    photos: (Array.isArray(note.photos) ? note.photos : []).map(normalizePhoto).filter(Boolean).slice(0, 3),
    createdAt: Number(note.createdAt) || Date.now(),
    updatedAt: Number(note.updatedAt) || Number(note.createdAt) || Date.now()
  };
}

function readNotes() {
  let raw;
  try { raw = wx.getStorageSync(INDEX_KEY); }
  catch (error) { throw new Error('无法读取本机随记，请稍后重试'); }
  if (!raw) return [];
  let notes = raw;
  if (typeof raw === 'string') {
    try { notes = JSON.parse(raw); }
    catch (error) { throw new Error('本机随记数据暂时无法读取，原数据尚未被覆盖'); }
  }
  if (!Array.isArray(notes)) throw new Error('本机随记数据格式异常，原数据尚未被覆盖');
  return notes.map(normalizeNote).filter(Boolean);
}

function writeNotes(notes) {
  try { wx.setStorageSync(INDEX_KEY, notes); }
  catch (error) { throw new Error('保存空间不足或微信暂时无法写入，请释放空间后重试'); }
}

function listNotes() {
  return readNotes().sort((a, b) => b.date.localeCompare(a.date) || b.updatedAt - a.updatedAt);
}

function getNote(id) { return readNotes().find((note) => note.id === id) || null; }

function upsertNote(input) {
  const notes = readNotes();
  const index = notes.findIndex((note) => note.id === input.id);
  const previous = index >= 0 ? notes[index] : null;
  const now = Date.now();
  const note = normalizeNote({
    ...input,
    id: input.id || createId('note'),
    createdAt: previous ? previous.createdAt : now,
    updatedAt: now
  });
  if (index >= 0) notes[index] = note;
  else notes.push(note);
  writeNotes(notes);
  return note;
}

function mergeNotes(incoming) {
  if (!Array.isArray(incoming)) throw new Error('备份中的随记格式不正确');
  const byId = new Map(readNotes().map((note) => [note.id, note]));
  let count = 0;
  incoming.forEach((item) => {
    const note = normalizeNote(item);
    if (!note) return;
    byId.set(note.id, note);
    count += 1;
  });
  writeNotes(Array.from(byId.values()));
  return count;
}

function photoDirectory(noteId) { return `${wx.env.USER_DATA_PATH}/${PHOTO_FOLDER}/${noteId}`; }

function isManagedPhoto(path) {
  return typeof path === 'string' && path.indexOf(`${wx.env.USER_DATA_PATH}/${PHOTO_FOLDER}/`) === 0;
}

function removeUnusedPhotos(photos) {
  let notes;
  try { notes = readNotes(); }
  catch (error) { return; }
  const referenced = new Set();
  notes.forEach((note) => note.photos.forEach((photo) => referenced.add(photo.path)));
  (photos || []).map(normalizePhoto).filter(Boolean).forEach((photo) => {
    if (referenced.has(photo.path) || !isManagedPhoto(photo.path)) return;
    try { wx.getFileSystemManager().unlinkSync(photo.path); } catch (error) {}
  });
}

function deleteNote(id) {
  const notes = readNotes();
  const removed = notes.find((note) => note.id === id);
  if (!removed) return null;
  writeNotes(notes.filter((note) => note.id !== id));
  removeUnusedPhotos(removed.photos);
  return removed;
}

function extensionFor(file) {
  const match = /\.(jpe?g|png|webp|gif|bmp|heic|heif)(?:$|\?)/i.exec(String(file && file.tempFilePath || ''));
  return match ? match[0].split('?')[0].toLowerCase() : '.jpg';
}

function copyPhoto(file, noteId) {
  return new Promise((resolve) => {
    const id = createId('photo');
    wx.getFileSystemManager().copyFile({
      srcPath: file.tempFilePath,
      destPath: `${photoDirectory(noteId)}/${id}${extensionFor(file)}`,
      success() { resolve({ id, path: `${photoDirectory(noteId)}/${id}${extensionFor(file)}`, createdAt: Date.now() }); },
      fail() { resolve(null); }
    });
  });
}

async function savePhotos(files, noteId) {
  const photos = [];
  let failures = 0;
  try { wx.getFileSystemManager().mkdirSync(photoDirectory(noteId), true); } catch (error) {}
  for (const file of files || []) {
    if (!file || !file.tempFilePath) { failures += 1; continue; }
    const photo = await copyPhoto(file, noteId);
    if (photo) photos.push(photo);
    else failures += 1;
  }
  return { photos, failures };
}

module.exports = {
  INDEX_KEY,
  createNoteId: () => createId('note'),
  listNotes,
  getNote,
  upsertNote,
  mergeNotes,
  deleteNote,
  savePhotos,
  removeUnusedPhotos,
  photoDirectory,
  isManagedPhoto
};
