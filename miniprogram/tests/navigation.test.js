const assert = require('assert');
const fs = require('fs');
const path = require('path');
const tabSwipe = require('../utils/tabSwipe');

const navigation = [];
global.wx = {
  getStorageSync() { return ''; },
  setStorageSync() {},
  switchTab(options) { navigation.push(options.url); },
  navigateTo() {},
  navigateBack() {},
  setNavigationBarTitle() {},
  previewImage() {},
  showToast() {}
};

function swipe(index, startX, endX, startY = 100, endY = 110) {
  const page = {};
  tabSwipe.start(page, { touches: [{ clientX: startX, clientY: startY }] });
  return tabSwipe.end(page, { changedTouches: [{ clientX: endX, clientY: endY }] }, index);
}

assert.strictEqual(swipe(0, 100, 220), true, '旅行页右滑应进入足迹');
assert.deepStrictEqual(navigation.pop(), '/pages/atlas/index');
assert.strictEqual(swipe(0, 220, 100), true, '旅行页左滑也应进入足迹');
assert.deepStrictEqual(navigation.pop(), '/pages/atlas/index');
assert.strictEqual(swipe(1, 220, 100), true, '足迹页左滑应进入记录');
assert.deepStrictEqual(navigation.pop(), '/pages/notes/index');
assert.strictEqual(swipe(1, 100, 220), true, '足迹页右滑应返回旅行');
assert.deepStrictEqual(navigation.pop(), '/pages/trips/index');
assert.strictEqual(swipe(2, 100, 220), true, '随记页右滑应返回足迹');
assert.deepStrictEqual(navigation.pop(), '/pages/atlas/index');
assert.strictEqual(swipe(2, 220, 100), true, '随记页左滑也应回到足迹，不会滑出空白');
assert.deepStrictEqual(navigation.pop(), '/pages/atlas/index');
assert.strictEqual(swipe(1, 100, 220, 100, 260), false, '纵向滚动不应切换标签');
assert.strictEqual(swipe(1, 100, 140), false, '短距离滑动不应切换标签');
const expired = {};
tabSwipe.start(expired, { touches: [{ clientX: 100, clientY: 100 }] });
expired._tabSwipe.time -= 1000;
assert.strictEqual(tabSwipe.end(expired, { changedTouches: [{ clientX: 240, clientY: 100 }] }, 1), false, '慢速拖动不应误触');
assert.strictEqual(navigation.length, 0);

let definition = null;
global.Page = (config) => { definition = config; };
function loadPage(relative) {
  definition = null;
  delete require.cache[require.resolve(relative)];
  require(relative);
  return definition;
}
function instantiate(config) {
  const page = Object.assign({}, config);
  page.data = JSON.parse(JSON.stringify(config.data));
  page.setData = function setData(patch) {
    Object.keys(patch).forEach((key) => {
      if (!key.includes('[') && !key.includes('.')) this.data[key] = patch[key];
    });
  };
  return page;
}

const atlas = instantiate(loadPage('../pages/atlas/index'));
atlas.onLoad();
assert.strictEqual(atlas.data.stats.countries, 17, '国家统计必须是计算结果而不是函数');
assert.deepStrictEqual(atlas.data.provinces.map((item) => item.name), ['山东', '河北', '江苏', '江西']);
assert.deepStrictEqual(atlas.data.provinces.map((item) => item.cities.length), [1, 1, 2, 2]);
assert.strictEqual(atlas.data.provinces.reduce((sum, item) => sum + item.photoCount, 0), 24);

const provinceConfig = loadPage('../pages/atlas/province');
const jiangsu = instantiate(provinceConfig);
jiangsu.onLoad({ name: encodeURIComponent('江苏') });
assert.deepStrictEqual(jiangsu.data.cities.map((item) => item.name), ['徐州', '苏州']);
assert.strictEqual(jiangsu.data.photoCount, 6);
const unknown = instantiate(provinceConfig);
unknown.onLoad({ name: '未知省份' });
assert.ok(unknown.data.message);

const pagesRoot = path.join(__dirname, '../pages');
const pageDirs = fs.readdirSync(pagesRoot);
pageDirs.forEach((dir) => {
  const wxmlPath = path.join(pagesRoot, dir, 'index.wxml');
  const jsPath = path.join(pagesRoot, dir, 'index.js');
  if (!fs.existsSync(wxmlPath) || !fs.existsSync(jsPath)) return;
  const config = loadPage(jsPath);
  const wxml = fs.readFileSync(wxmlPath, 'utf8');
  const handlers = [...wxml.matchAll(/(?:bind|catch)(?:tap|touchstart|touchend|input|change|error)="([A-Za-z0-9_]+)"/g)].map((match) => match[1]);
  handlers.forEach((handler) => assert.strictEqual(typeof config[handler], 'function', `${dir}/index.wxml 缺少 ${handler} 处理器`));
});
['country', 'province'].forEach((name) => {
  const wxml = fs.readFileSync(path.join(pagesRoot, 'atlas', `${name}.wxml`), 'utf8');
  const config = loadPage(path.join(pagesRoot, 'atlas', `${name}.js`));
  const handlers = [...wxml.matchAll(/(?:bind|catch)(?:tap|touchstart|touchend|input|change|error)="([A-Za-z0-9_]+)"/g)].map((match) => match[1]);
  handlers.forEach((handler) => assert.strictEqual(typeof config[handler], 'function', `atlas/${name}.wxml 缺少 ${handler} 处理器`));
});
['detail', 'editor'].forEach((name) => {
  const wxml = fs.readFileSync(path.join(pagesRoot, 'trip', `${name}.wxml`), 'utf8');
  const config = loadPage(path.join(pagesRoot, 'trip', `${name}.js`));
  const handlers = [...wxml.matchAll(/(?:bind|catch)(?:tap|touchstart|touchend|input|change|error)="([A-Za-z0-9_]+)"/g)].map((match) => match[1]);
  handlers.forEach((handler) => assert.strictEqual(typeof config[handler], 'function', `trip/${name}.wxml 缺少 ${handler} 处理器`));
});
const noteEditorWxml = fs.readFileSync(path.join(pagesRoot, 'notes/editor.wxml'), 'utf8');
const noteEditorConfig = loadPage('../pages/notes/editor');
[...noteEditorWxml.matchAll(/(?:bind|catch)(?:tap|touchstart|touchend|input|change|error)="([A-Za-z0-9_]+)"/g)].forEach((match) => {
  assert.strictEqual(typeof noteEditorConfig[match[1]], 'function', `notes/editor.wxml 缺少 ${match[1]} 处理器`);
});

console.log('导航与目录测试通过：三页滑动（两端不滑出空白）、垂直滚动防误触、17 国、四省六城、页面事件处理器完整');
