/**
 * 足迹海报：canvas 2d 静态长图，零网络、无动画。
 * 由 pages/trips/index.js 调用；wx API 只在函数内部使用，模块顶层不碰 wx。
 * 输出 1500×2480 的 JPG，可直接存相册 / 发朋友圈 / 发抖音。
 */
const DESIGN_W = 750;
const DESIGN_H = 1240;
const SCALE = 2;

const COLOR = {
  bg: '#171410',
  panel: '#1d1914',
  mapBg: '#1b1712',
  line: '#332c23',
  gold: '#d7b982',
  goldLight: '#f2dcae',
  text: '#f5f0e8',
  muted: '#a99f91',
  dim: '#8f8579'
};

// 800×470 ≈ 1.702，与 tools/generate_miniprogram_worldmap.py 的画布比例一致
const MAP = { x: 40, y: 452, w: 670, h: 394 };
const PHOTO = { x: 40, y: 892, w: 670, h: 116, gap: 12, count: 4 };

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

// canvas 2d 的 createImage 对 data URI 支持不稳定，先落成临时文件最稳
function writeTemp(dataUri, name) {
  return new Promise((resolve) => {
    if (!dataUri || typeof dataUri !== 'string' || dataUri.indexOf('base64,') < 0) {
      resolve('');
      return;
    }
    const raw = dataUri.slice(dataUri.indexOf('base64,') + 7);
    const ext = dataUri.indexOf('data:image/png') === 0 ? 'png' : 'jpg';
    const path = wx.env.USER_DATA_PATH + '/poster_' + name + '.' + ext;
    wx.getFileSystemManager().writeFile({
      filePath: path,
      data: raw,
      encoding: 'base64',
      success: () => resolve(path),
      fail: () => resolve('')
    });
  });
}

function loadImage(canvas, path) {
  return new Promise((resolve) => {
    if (!path || !canvas.createImage) { resolve(null); return; }
    const img = canvas.createImage();
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = path;
  });
}

function drawCover(ctx, img, x, y, w, h) {
  const imageRatio = img.width / img.height;
  const targetRatio = w / h;
  let sx = 0, sy = 0, sw = img.width, sh = img.height;
  if (imageRatio > targetRatio) {
    sw = img.height * targetRatio;
    sx = (img.width - sw) / 2;
  } else {
    sh = img.width / targetRatio;
    sy = (img.height - sh) / 2;
  }
  ctx.save();
  roundRect(ctx, x, y, w, h, 10);
  ctx.clip();
  ctx.drawImage(img, sx, sy, sw, sh, x, y, w, h);
  ctx.restore();
}

function wrapText(ctx, text, maxWidth) {
  const lines = [];
  let line = '';
  for (let i = 0; i < text.length; i += 1) {
    const test = line + text[i];
    if (ctx.measureText(test).width > maxWidth && line) {
      lines.push(line);
      line = text[i];
    } else {
      line = test;
    }
  }
  if (line) lines.push(line);
  return lines;
}

function drawStatic(ctx, data) {
  const stats = data.stats || {};
  const marks = data.marks || [];

  ctx.fillStyle = COLOR.bg;
  ctx.fillRect(0, 0, DESIGN_W, DESIGN_H);

  // 品牌区：只有中文，不加装饰英文
  ctx.fillStyle = COLOR.gold;
  ctx.fillRect(48, 58, 52, 3);
  ctx.font = '22px sans-serif';
  ctx.fillText('留下标记', 48, 102);
  ctx.fillStyle = COLOR.text;
  ctx.font = '600 76px sans-serif';
  ctx.fillText('留标', 44, 192);
  ctx.fillStyle = COLOR.muted;
  ctx.font = '24px sans-serif';
  ctx.fillText('每走过一处，就在这里留一个标', 48, 238);

  // 三列大数字
  const nums = [[stats.countries, '个国家'], [stats.cities, '座城市'], [stats.entries, '段旅行']];
  nums.forEach((item, i) => {
    const x = 48 + i * 232;
    ctx.fillStyle = COLOR.gold;
    ctx.font = '500 66px Georgia, serif';
    ctx.fillText(String(item[0] || 0), x, 342);
    ctx.fillStyle = COLOR.muted;
    ctx.font = '22px sans-serif';
    ctx.fillText(item[1], x, 376);
  });

  ctx.fillStyle = COLOR.line;
  ctx.fillRect(48, 408, 654, 1);

  ctx.fillStyle = COLOR.muted;
  ctx.font = '21px sans-serif';
  ctx.fillText('我们的足迹', 48, 440);
  ctx.fillStyle = COLOR.gold;
  ctx.textAlign = 'right';
  ctx.fillText(marks.length + ' 个标记', 702, 440);
  ctx.textAlign = 'left';

  // 地图底板（图片就画在这块上面）
  ctx.save();
  roundRect(ctx, MAP.x, MAP.y, MAP.w, MAP.h, 18);
  ctx.fillStyle = COLOR.mapBg;
  ctx.fill();
  ctx.restore();

  ctx.fillStyle = COLOR.muted;
  ctx.font = '21px sans-serif';
  ctx.fillText('一路上的照片', 48, 874);

  // 17 个国家名：一眼看出「去过很多国家」
  const names = marks.map((mark) => mark.name).join(' · ');
  ctx.fillStyle = COLOR.text;
  ctx.font = '24px sans-serif';
  wrapText(ctx, names, 654).slice(0, 3).forEach((line, i) => ctx.fillText(line, 48, 1052 + i * 34));

  // 落款
  ctx.fillStyle = COLOR.line;
  ctx.fillRect(48, 1156, 654, 1);
  ctx.fillStyle = COLOR.gold;
  ctx.font = '500 30px sans-serif';
  ctx.fillText('留标', 48, 1198);
  ctx.fillStyle = COLOR.dim;
  ctx.font = '20px sans-serif';
  ctx.fillText((data.date || '') + ' · 每一处都是留下的标记', 48, 1226);
  ctx.textAlign = 'right';
  ctx.fillText('兴兴 & 嘉怡', 702, 1198);
  ctx.textAlign = 'left';
}

function drawMapContent(ctx, mapImg, marks) {
  if (mapImg) {
    ctx.save();
    roundRect(ctx, MAP.x, MAP.y, MAP.w, MAP.h, 18);
    ctx.clip();
    ctx.globalAlpha = 0.92;
    ctx.drawImage(mapImg, MAP.x, MAP.y, MAP.w, MAP.h);
    ctx.restore();
  }
  ctx.save();
  roundRect(ctx, MAP.x, MAP.y, MAP.w, MAP.h, 18);
  ctx.clip();
  const px = (mark) => MAP.x + (Number(mark.x) / 100) * MAP.w;
  const py = (mark) => MAP.y + (Number(mark.y) / 100) * MAP.h;

  // 按首次到访顺序连成一条线，静态，不做动画
  ctx.strokeStyle = 'rgba(215,185,130,.3)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  marks.forEach((mark, i) => { if (i) ctx.lineTo(px(mark), py(mark)); else ctx.moveTo(px(mark), py(mark)); });
  ctx.stroke();

  marks.forEach((mark) => {
    ctx.beginPath();
    ctx.arc(px(mark), py(mark), 6.5, 0, Math.PI * 2);
    ctx.fillStyle = COLOR.goldLight;
    ctx.fill();
    ctx.beginPath();
    ctx.arc(px(mark), py(mark), 13, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(215,185,130,.4)';
    ctx.lineWidth = 1;
    ctx.stroke();
  });
  ctx.restore();
}

function drawPhotos(ctx, images) {
  const w = (PHOTO.w - PHOTO.gap * (PHOTO.count - 1)) / PHOTO.count;
  images.slice(0, PHOTO.count).forEach((img, i) => {
    if (img) drawCover(ctx, img, PHOTO.x + i * (w + PHOTO.gap), PHOTO.y, w, PHOTO.h);
  });
}

function render(canvas, data) {
  return new Promise((resolve) => {
    let ctx;
    try { ctx = canvas.getContext('2d'); }
    catch (error) { resolve(false); return; }
    canvas.width = DESIGN_W * SCALE;
    canvas.height = DESIGN_H * SCALE;
    ctx.scale(SCALE, SCALE);
    drawStatic(ctx, data);

    const covers = (data.covers || []).slice(0, PHOTO.count);
    Promise.all([
      writeTemp(data.worldMap, 'map').then((path) => loadImage(canvas, path)),
      Promise.all(covers.map((cover, i) => writeTemp(cover, 'cover' + i).then((path) => loadImage(canvas, path))))
    ]).then((result) => {
      drawMapContent(ctx, result[0], data.marks || []);
      drawPhotos(ctx, result[1]);
      resolve(true);
    }).catch(() => {
      // 图片失败也要出图：至少保留地图光点、数字和国家名
      drawMapContent(ctx, null, data.marks || []);
      resolve(true);
    });
  });
}

function exportImage(canvas) {
  return new Promise((resolve, reject) => {
    // 显式传区域 = 画布实际像素，避免部分基础库按 CSS 尺寸截取左上角 1/4
    const w = canvas.width || DESIGN_W * SCALE;
    const h = canvas.height || DESIGN_H * SCALE;
    wx.canvasToTempFilePath({
      canvas,
      x: 0, y: 0,
      width: w, height: h,
      destWidth: w, destHeight: h,
      fileType: 'jpg',
      quality: 0.92,
      success: (res) => resolve(res.tempFilePath),
      fail: reject
    });
  });
}

module.exports = { render, exportImage, DESIGN_W, DESIGN_H, SCALE };
