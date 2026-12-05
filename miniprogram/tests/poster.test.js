const assert = require('assert');
const test = require('node:test');

// 用假 canvas / 假 wx 验证海报绘制流程，不需要真机。
// 覆盖：正常出图、图片全失败时仍能出图、国家光点数量、导出参数。
function fakeContext() {
  const calls = [];
  const ctx = {
    scale: () => {},
    fillRect: () => {},
    beginPath: () => {},
    closePath: () => {},
    moveTo: () => {},
    lineTo: () => {},
    arc: () => {},
    arcTo: () => {},
    stroke: () => {},
    fill: () => {},
    clip: () => {},
    save: () => {},
    restore: () => {},
    drawImage: () => {},
    measureText: (text) => ({ width: text.length * 12 }),
    fillText: (text) => calls.push(String(text))
  };
  return { ctx, calls };
}

function fakeCanvas(imageShouldFail) {
  const { ctx, calls } = fakeContext();
  const canvas = {
    width: 0,
    height: 0,
    getContext: () => ctx,
    createImage: () => {
      const img = { width: 400, height: 300, onload: null, onerror: null, src: '' };
      Object.defineProperty(img, 'src', {
        set(value) {
          Object.defineProperty(img, 'rawSrc', { value, configurable: true });
          const done = imageShouldFail ? img.onerror : img.onload;
          if (done) Promise.resolve().then(() => done());
        },
        get() { return img.rawSrc || ''; }
      });
      return img;
    }
  };
  return { canvas, calls };
}

function installWx(overrides) {
  const state = { exported: null };
  global.wx = {
    env: { USER_DATA_PATH: '/mock/user' },
    getFileSystemManager() {
      return {
        writeFile(options) {
          if (overrides && overrides.writeFileFails) options.fail && options.fail();
          else options.success && options.success();
        }
      };
    },
    canvasToTempFilePath(options) {
      state.exported = options;
      Promise.resolve().then(() => options.success && options.success({ tempFilePath: '/mock/poster.jpg' }));
    }
  };
  return state;
}

const poster = require('../utils/poster');

const stats = { countries: 17, cities: 56, entries: 26, photos: 256 };
const marks = Array.from({ length: 17 }, (_, i) => ({
  index: i,
  name: '国家' + (i + 1),
  x: (10 + i * 4).toFixed(2),
  y: (20 + i * 3).toFixed(2),
  coverKey: 'trip-' + i
}));
const covers = marks.slice(0, 4).map(() => 'data:image/jpeg;base64,AAAA');
const baseData = {
  worldMap: 'data:image/png;base64,AAAA',
  stats,
  marks,
  covers,
  date: '2026.12.06'
};

test('海报正常绘制：品牌、数字、国家名与落款都在，画布尺寸正确', async () => {
  const state = installWx();
  const { canvas, calls } = fakeCanvas(false);
  const ok = await poster.render(canvas, baseData);
  assert.strictEqual(ok, true);
  assert.strictEqual(canvas.width, poster.DESIGN_W * poster.SCALE);
  assert.strictEqual(canvas.height, poster.DESIGN_H * poster.SCALE);
  assert.ok(calls.includes('留标'), '应有品牌名');
  assert.ok(calls.includes('留下标记'), '应有眉标');
  assert.ok(calls.includes('个国家') && calls.includes('座城市') && calls.includes('段旅行'));
  assert.ok(calls.includes('17') && calls.includes('56') && calls.includes('26'));
  assert.ok(calls.some((t) => t.includes('国家1') && t.includes('国家17')), '国家名应连成一行');
  assert.ok(calls.includes('兴兴 & 嘉怡'));
  assert.ok(calls.some((t) => t.includes('2026.12.06')));

  const path = await poster.exportImage(canvas);
  assert.strictEqual(path, '/mock/poster.jpg');
  assert.strictEqual(state.exported.canvas, canvas, '2d 画布必须传 canvas 实例');
  assert.strictEqual(state.exported.width, canvas.width, '区域宽度必须等于画布像素，避免裁切');
  assert.strictEqual(state.exported.height, canvas.height);
  assert.strictEqual(state.exported.destWidth, poster.DESIGN_W * poster.SCALE);
  assert.strictEqual(state.exported.destHeight, poster.DESIGN_H * poster.SCALE);
  assert.strictEqual(state.exported.fileType, 'jpg');
});

test('图片写入与加载全部失败时仍出图（不白屏）', async () => {
  installWx({ writeFileFails: true });
  const { canvas, calls } = fakeCanvas(true);
  const ok = await poster.render(canvas, baseData);
  assert.strictEqual(ok, true);
  assert.ok(calls.includes('留标'));
  assert.ok(calls.includes('17'));
});

test('没有 marks / covers 时也不抛错', async () => {
  installWx();
  const { canvas } = fakeCanvas(false);
  const ok = await poster.render(canvas, { worldMap: '', stats: {}, marks: [], covers: [], date: '' });
  assert.strictEqual(ok, true);
});
