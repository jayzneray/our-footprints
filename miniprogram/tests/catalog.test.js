const assert = require('assert');
const fs = require('fs');
const path = require('path');
const catalog = require('../utils/catalog');

const trips = catalog.listTrips();
assert.strictEqual(catalog.stats.entries, 26);
assert.strictEqual(catalog.stats.trips, 24);
assert.strictEqual(catalog.stats.collections, 2);
assert.strictEqual(catalog.stats.countries, 17);
assert.strictEqual(catalog.stats.cities, 56);
assert.strictEqual(catalog.stats.photos, 256);
assert.strictEqual(trips.length, 26);
assert.strictEqual(trips[0].id, '2026-seoul-mom');
assert.strictEqual(trips[trips.length - 1].id, 'china-diary');
assert.strictEqual(trips[trips.length - 2].id, 'uk-years');
assert.ok(catalog.getTrip('2024-paris-winter'));
assert.ok(catalog.getTrip('2024-iceland'));
assert.ok(catalog.getTrip('china-diary'));
assert.strictEqual(catalog.getTrip('2026-seoul-mom').days.length, 5);
assert.strictEqual(catalog.getTrip('uk-years').moments, null);
assert.strictEqual(catalog.countrySummary().length, 17);
assert.strictEqual(catalog.getCountry('韩国').trips.length, 2);
assert.strictEqual(catalog.chinaCities().length, 6);
assert.deepStrictEqual([...new Set(catalog.chinaCities().map((city) => city.province))], ['山东', '河北', '江苏', '江西']);
assert.ok(catalog.chinaCities().every((city) => city.photos.length > 0));

const seoulMap = catalog.tripMap(catalog.getTrip('2026-seoul-mom'));
assert.strictEqual(seoulMap.markers.length, 10);
assert.ok(!seoulMap.markers.some((marker) => marker.callout.content === '仁川机场'));
const moscow = catalog.getTrip('2026-moscow-zx');
const moscowMap = catalog.tripMap(moscow);
assert.strictEqual(moscow.cityCount, 1);
assert.ok(moscowMap.polylines.some((line) => line.dottedLine));
assert.ok(moscow.direction.some((line) => line.includes('北京')));
assert.ok(moscow.direction.some((line) => line.includes('青岛')));

let photoReferences = 0;
trips.forEach((trip) => {
  trip.photos.forEach((photo) => {
    photoReferences += 1;
    assert.ok(photo.src.startsWith('https://jayzneray.github.io/our-footprints/public/photos/'));
    assert.ok(photo.thumb.endsWith('-480.webp'));
    assert.ok(photo.large.endsWith('-960.webp'));
  });
});
assert.strictEqual(photoReferences, 256);
const source = fs.readFileSync(path.join(__dirname, '../data/catalog.js'), 'utf8');
assert.ok(!source.includes('"draft":true'));
assert.ok(!source.includes('我下课后沿泰晤士河走了一段'));
assert.ok(!source.includes('http://'));

console.log('公开目录测试通过：26 条目、国内外旅行、17 国、56 城、256 张照片、国内日记 6 城、公开日记、地图与草稿排除');
