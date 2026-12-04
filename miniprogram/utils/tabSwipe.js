const routes = ['/pages/trips/index', '/pages/atlas/index', '/pages/notes/index'];

function point(touch) {
  return touch ? { x: Number(touch.clientX), y: Number(touch.clientY) } : null;
}

exports.start = function start(page, event) {
  const p = point(event.touches && event.touches[0]);
  if (p && Number.isFinite(p.x) && Number.isFinite(p.y)) page._tabSwipe = { ...p, time: Date.now() };
};

exports.end = function end(page, event, index) {
  const start = page._tabSwipe;
  page._tabSwipe = null;
  const p = point(event.changedTouches && event.changedTouches[0]);
  if (!start || !p || Date.now() - start.time > 900) return false;
  const dx = p.x - start.x;
  const dy = p.y - start.y;
  if (Math.abs(dx) < 60 || Math.abs(dx) < Math.abs(dy) * 1.4) return false;
  let target = 1;
  if (index === 1) target = dx < 0 ? 2 : 0;
  if (!routes[target] || target === index) return false;
  wx.switchTab({ url: routes[target] });
  return true;
};
