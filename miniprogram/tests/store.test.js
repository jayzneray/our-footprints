const assert = require('assert');

const values = new Map();
const unlinked = [];
const copied = [];
let failWrites = false;

global.wx = {
  env: { USER_DATA_PATH: '/mock/user' },
  getStorageSync(key) {
    return values.get(key) || '';
  },
  setStorageSync(key, value) {
    if (failWrites) throw new Error('disk full');
    values.set(key, JSON.parse(JSON.stringify(value)));
  },
  getFileSystemManager() {
    return {
      mkdirSync() {},
      unlinkSync(path) {
        unlinked.push(path);
      },
      copyFile(options) {
        setImmediate(() => {
          if (options.srcPath.includes('bad')) options.fail(new Error('bad source'));
          else {
            copied.push({ from: options.srcPath, to: options.destPath });
            options.success();
          }
        });
      }
    };
  }
};

const store = require('../utils/store');
const dates = require('../utils/date');

async function run() {
  assert.deepStrictEqual(store.listTrips(), []);
  assert.strictEqual(dates.defaultTitle('2026-12-04'), '2026 年 12 月 4 日的旅行');
  assert.strictEqual(dates.compactDate('2026-01-09'), '2026.01.09');

  const root = '/mock/user/trip-photos';
  const p1 = { id: 'p1', path: `${root}/a/p1.jpg` };
  const shared = { id: 'shared', path: `${root}/shared/shared.jpg` };
  const external = { id: 'external', path: '/tmp/do-not-delete.jpg' };
  store.upsertTrip({ id: 'a', title: '第一段', date: '2025-01-01', photos: [p1, shared, external] });
  store.upsertTrip({ id: 'b', title: '第二段', date: '2026-01-01', photos: [shared] });
  assert.deepStrictEqual(store.listTrips().map((trip) => trip.id), ['b', 'a']);
  const createdAt = store.getTrip('a').createdAt;

  store.upsertTrip({ id: 'a', title: '第一段修改', date: '2025-01-02', description: '重进后继续写', photos: [p1] });
  assert.strictEqual(store.getTrip('a').createdAt, createdAt);
  assert.strictEqual(store.getTrip('a').description, '重进后继续写');
  assert.ok(!unlinked.includes(shared.path), '仍被其他行程引用的照片不能删除');
  assert.ok(!unlinked.includes(external.path), '非本模块管理的文件不能删除');

  const saved = await store.savePhotos([
    { tempFilePath: '/tmp/one.jpg' },
    { tempFilePath: '/tmp/bad.jpg' },
    { tempFilePath: '/tmp/two.png' }
  ], 'new-trip');
  assert.strictEqual(saved.photos.length, 2);
  assert.strictEqual(saved.failures, 1);
  assert.ok(saved.photos.every((photo) => photo.path.startsWith(`${root}/new-trip/`)));
  assert.strictEqual(copied.length, 2);
  assert.ok(copied.some((file) => file.to.endsWith('.png')));

  store.deleteTrip('a');
  assert.strictEqual(store.getTrip('a'), null);
  assert.ok(unlinked.includes(p1.path));
  assert.ok(!unlinked.includes(shared.path));
  assert.ok(!unlinked.includes(external.path));
  store.deleteTrip('b');
  assert.ok(unlinked.includes(shared.path));

  values.set(store.INDEX_KEY, '{broken json');
  assert.throws(() => store.listTrips(), /原数据尚未被覆盖/);
  assert.strictEqual(values.get(store.INDEX_KEY), '{broken json');

  values.set(store.INDEX_KEY, []);
  failWrites = true;
  assert.throws(() => store.upsertTrip({ id: 'x', title: '不会保存', date: '2026-01-01', photos: [] }), /保存空间不足/);
  assert.deepStrictEqual(values.get(store.INDEX_KEY), []);

  console.log('小程序数据层测试：22 项断言全部通过');
}

run().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
