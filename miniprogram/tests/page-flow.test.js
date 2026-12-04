const assert = require('assert');
const values = new Map();
const unlinked = [];
const toasts = [];
const modals = [];
const previews = [];
const navigation = [];
let registeredPage = null;

global.Page = (config) => { registeredPage = config; };
global.getApp = () => ({ synchronize: () => Promise.resolve({ synced: false }) });
global.wx = {
  env: { USER_DATA_PATH: '/mock/user' },
  getStorageSync(key) { return values.get(key) || ''; },
  setStorageSync(key, value) { values.set(key, JSON.parse(JSON.stringify(value))); },
  removeStorageSync(key) { values.delete(key); },
  getFileSystemManager() {
    return {
      mkdirSync() {}, unlinkSync(path) { unlinked.push(path); },
      copyFile(options) { setImmediate(() => options.success()); }
    };
  },
  setNavigationBarTitle() {}, showLoading() {}, hideLoading() {}, stopPullDownRefresh() {},
  showToast(options) { toasts.push(options); },
  showModal(options) {
    modals.push(options);
    if (['删除', '导入', '恢复原版本'].includes(options.confirmText)) options.success({ confirm: true });
  },
  chooseMedia(options) { options.success({ tempFiles: [{ tempFilePath: '/tmp/photo-a.jpg' }, { tempFilePath: '/tmp/photo-b.jpg' }] }); },
  previewImage(options) { previews.push(options); },
  navigateTo(options) { navigation.push(['navigateTo', options.url]); },
  navigateBack(options) { navigation.push(['navigateBack', options.delta]); },
  redirectTo(options) { navigation.push(['redirectTo', options.url]); },
  switchTab(options) { navigation.push(['switchTab', options.url]); },
  reLaunch(options) { navigation.push(['reLaunch', options.url]); }
};

function loadPage(relativePath) { require(relativePath); return registeredPage; }
function setByPath(target, path, value) {
  const keys = path.replace(/\[(\d+)\]/g, '.$1').split('.');
  let cursor = target;
  keys.slice(0, -1).forEach((key) => { cursor = cursor[key]; });
  cursor[keys[keys.length - 1]] = value;
}
function instantiate(config) {
  const page = Object.assign({}, config);
  page.data = JSON.parse(JSON.stringify(config.data));
  page.setData = function setData(patch) { Object.keys(patch).forEach((key) => setByPath(this.data, key, patch[key])); };
  return page;
}
async function flushPhotos(page) {
  for (let i = 0; i < 30 && page.data.adding; i += 1) await new Promise((resolve) => setImmediate(resolve));
  assert.strictEqual(page.data.adding, false, '照片复制流程应结束');
}
function field(page, name, value) { page.onFieldInput({ currentTarget: { dataset: { field: name } }, detail: { value } }); }

async function run() {
  const legacy = require('../utils/contributions');
  legacy.save('2024-paris-winter', { text: '旧补充应自动并入正文', photos: [{ id: 'legacy-paris', path: '/mock/user/supplement-photos/2024-paris-winter/legacy.jpg', createdAt: 1 }] });

  const homeConfig = loadPage('../pages/trips/index');
  const editorConfig = loadPage('../pages/trip/editor');
  const detailConfig = loadPage('../pages/trip/detail');
  const notesConfig = loadPage('../pages/notes/index');
  const noteEditorConfig = loadPage('../pages/notes/editor');

  const home = instantiate(homeConfig);
  home.onLoad(); home.onShow();
  assert.strictEqual(home.data.stats.trips, 24);
  assert.strictEqual(home.allTrips.length, 26);
  assert.strictEqual(home.data.resultCount, 26);
  home.onSearchInput({ detail: { value: '首尔' } });
  assert.strictEqual(home.data.trips.length, 2);
  home.clearSearch();

  const paris = instantiate(detailConfig);
  paris.onLoad({ id: '2024-paris-winter' }); paris.onShow();
  assert.strictEqual(paris.data.trip.photos.length, 11, '旧补充照片应并入原相册');
  assert.ok(paris.data.trip.summary.includes('旧补充应自动并入正文'));
  assert.strictEqual(paris.data.trip.supplementText, undefined);
  assert.ok(!paris.data.photoGroups.some((group) => group.name === '我们的补充'));

  const seoul = instantiate(detailConfig);
  seoul.onLoad({ id: '2026-seoul-mom' }); seoul.onShow();
  assert.strictEqual(seoul.data.days.length, 5);
  assert.strictEqual(seoul.data.trip.photos.length, 15);
  assert.strictEqual(seoul.data.map.markers.length, 10);

  const editor = instantiate(editorConfig);
  editor.onLoad({ id: '2026-seoul-mom' });
  assert.strictEqual(editor.data.photos.length, 15);
  const removedOriginal = editor.data.photos[0];
  editor.removePhoto({ currentTarget: { dataset: { id: removedOriginal.id } } });
  field(editor, 'title', '首尔，重新整理');
  field(editor, 'summary', '原正文也可以直接修改。');
  editor.choosePhotos(); await flushPhotos(editor);
  assert.strictEqual(editor.data.photos.length, 16);
  await editor.saveTrip();

  seoul.onShow();
  assert.strictEqual(seoul.data.trip.title, '首尔，重新整理');
  assert.strictEqual(seoul.data.trip.summary, '原正文也可以直接修改。');
  assert.strictEqual(seoul.data.trip.photos.length, 16);
  assert.ok(!seoul.data.trip.photos.some((photo) => photo.key === removedOriginal.key));
  assert.ok(!seoul.data.photoGroups.some((group) => group.name === '我们的补充'));
  seoul.previewPhoto({ currentTarget: { dataset: { globalIndex: 14 } } });
  assert.strictEqual(previews[previews.length - 1].urls.length, 16);

  const again = instantiate(editorConfig);
  again.onLoad({ id: '2026-seoul-mom' });
  assert.strictEqual(again.data.photos.length, 16);
  const removedUpload = again.data.photos[14];
  const keptUpload = again.data.photos[15];
  again.removePhoto({ currentTarget: { dataset: { id: removedUpload.id } } });
  field(again, 'title', '首尔，再次编辑');
  again.setCover({ currentTarget: { dataset: { id: keptUpload.id } } });
  await again.saveTrip();
  seoul.onShow();
  assert.strictEqual(seoul.data.trip.title, '首尔，再次编辑');
  assert.strictEqual(seoul.data.trip.photos.length, 15);
  assert.strictEqual(seoul.data.trip.coverKey, keptUpload.key);
  assert.ok(unlinked.includes(removedUpload.path));

  const backup = require('../utils/backup');
  const exported = backup.createBackup();
  assert.strictEqual(exported.version, 2);
  assert.ok(exported.trips.some((trip) => trip.id === '2026-seoul-mom'));
  assert.ok(exported.trips.some((trip) => trip.id === '2024-paris-winter'));
  assert.ok(backup.markdown(exported).includes('原正文也可以直接修改'));
  assert.ok(backup.markdown(exported).includes('旧补充应自动并入正文'));

  const restore = instantiate(editorConfig);
  restore.onLoad({ id: '2026-seoul-mom' });
  restore.restoreOriginal();
  await new Promise((resolve) => setImmediate(resolve));
  seoul.onShow();
  assert.strictEqual(seoul.data.trip.title, '和妈妈的首尔');
  assert.strictEqual(seoul.data.trip.photos.length, 15);

  const korea = instantiate(editorConfig);
  korea.onLoad({ id: '2026-korea' });
  assert.strictEqual(korea.data.photos.length, 4);
  const koreaRemoved = korea.data.photos[0];
  korea.removePhoto({ currentTarget: { dataset: { id: koreaRemoved.id } } });
  korea.choosePhotos(); await flushPhotos(korea);
  assert.strictEqual(korea.data.photos.length, 5, '编辑中应为原 4 张减 1 张再加新 2 张');
  const koreaUploadIds = korea.newPhotos.map((photo) => photo.id);
  const koreaUploadPaths = korea.newPhotos.map((photo) => photo.path);
  assert.strictEqual(new Set(koreaUploadIds).size, 2, '两张新照片必须使用不同 ID');
  assert.strictEqual(new Set(koreaUploadPaths).size, 2, '两张新照片必须复制到不同路径');
  const expectedKoreaKeys = ['korea/02', 'korea/03', 'korea/04'].concat(koreaUploadIds);
  assert.deepStrictEqual(korea.data.photos.map((photo) => photo.key), expectedKoreaKeys);
  await korea.saveTrip();

  const koreaDetail = instantiate(detailConfig);
  koreaDetail.onLoad({ id: '2026-korea' }); koreaDetail.onShow();
  assert.strictEqual(koreaDetail.data.trip.photos.length, 5, '保存后详情必须保留全部 5 张照片');
  assert.deepStrictEqual(koreaDetail.data.trip.photos.map((photo) => photo.key), expectedKoreaKeys);
  koreaUploadPaths.forEach((path) => {
    assert.ok(koreaDetail.data.trip.photos.some((photo) => photo.path === path), '保存后必须保留新照片路径');
  });
  const koreaAgain = instantiate(editorConfig);
  koreaAgain.onLoad({ id: '2026-korea' });
  assert.strictEqual(koreaAgain.data.photos.length, 5, '重新进入编辑器后必须仍是 5 张照片');
  assert.deepStrictEqual(koreaAgain.data.photos.map((photo) => photo.key), expectedKoreaKeys);
  koreaAgain.restoreOriginal();
  await new Promise((resolve) => setImmediate(resolve));
  koreaDetail.onShow();
  assert.strictEqual(koreaDetail.data.trip.photos.length, 4);
  assert.deepStrictEqual(koreaDetail.data.trip.photos.map((photo) => photo.key), ['korea/01', 'korea/02', 'korea/03', 'korea/04']);

  const created = instantiate(editorConfig);
  created.onLoad({});
  created.onDateChange({ currentTarget: { dataset: { field: 'start' } }, detail: { value: '2026-11-18' } });
  created.onDateChange({ currentTarget: { dataset: { field: 'end' } }, detail: { value: '2026-11-20' } });
  field(created, 'location', '日本 · 京都');
  field(created, 'summary', '雨后走进小巷，灯光落在石板路上。');
  created.addDay();
  created.onDayInput({ currentTarget: { dataset: { index: 0, field: 'title' } }, detail: { value: '抵达京都' } });
  created.onDayInput({ currentTarget: { dataset: { index: 0, field: 'text' } }, detail: { value: '第一天的正文。' } });
  created.choosePhotos(); await flushPhotos(created);
  await created.saveTrip();
  const tripId = created.tripId;
  home.onShow();
  assert.strictEqual(home.allTrips.length, 27);
  assert.strictEqual(home.data.trips[0].title, '2026 年 11 月 18 日的旅行');

  const localDetail = instantiate(detailConfig);
  localDetail.onLoad({ id: tripId }); localDetail.onShow();
  assert.strictEqual(localDetail.data.trip.summary, '雨后走进小巷，灯光落在石板路上。');
  assert.strictEqual(localDetail.data.days[0].title, '抵达京都');

  const noteEditor = instantiate(noteEditorConfig);
  noteEditor.onLoad({ trip: '2026-seoul-mom' });
  assert.strictEqual(noteEditor.data.tripId, '2026-seoul-mom');
  field(noteEditor, 'text', '在首尔留下的一篇小手记。');
  noteEditor.choosePhotos(); await flushPhotos(noteEditor);
  noteEditor.saveNote();
  const noteId = noteEditor.noteId;
  const notes = instantiate(notesConfig); notes.onShow();
  assert.strictEqual(notes.data.totalCount, 1);
  assert.strictEqual(notes.data.notes[0].tripTitle, '和妈妈的首尔');
  notes.onSearchInput({ detail: { value: '小手记' } });
  assert.strictEqual(notes.data.resultCount, 1);
  const noteAgain = instantiate(noteEditorConfig);
  noteAgain.onLoad({ id: noteId });
  assert.strictEqual(noteAgain.data.photos.length, 2);
  noteAgain.deleteNote(); notes.onShow();
  assert.strictEqual(notes.data.totalCount, 0);

  localDetail.deleteTrip();
  await new Promise((resolve) => setImmediate(resolve));
  home.onShow();
  assert.strictEqual(home.allTrips.length, 26);

  console.log('页面流程通过：旧补充迁移、原照片删除、标题正文编辑、重复进入、封面排序、恢复原版、新增旅行、按天日记、手记与备份');
}

run().catch((error) => { console.error(error); process.exitCode = 1; });
