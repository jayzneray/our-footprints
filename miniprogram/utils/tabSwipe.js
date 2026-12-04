const routes = ['/pages/trips/index', '/pages/atlas/index', '/pages/notes/index'];

function point(touch) {
  return touch ? { x: Number(touch.clientX), y: Number(touch.clientY) } : null;
}

// 页面本身用 disableScroll 锁死，纵向滚动交给 scroll-view，
// 所以只剩「一次明确的横向滑动」这一种手势，用来换标签，不会再左右晃出空白。
exports.start = function start(page, event) {
  const p = point(event.touches && event.touches[0]);
  if (p && Number.isFinite(p.x) && Number.isFinite(p.y)) {
    page._tabSwipe = { ...p, time: Date.now() };
  }
};

exports.end = function end(page, event, index) {
  const start = page._tabSwipe;
  page._tabSwipe = null;
  const p = point(event.changedTouches && event.changedTouches[0]);
  if (!start || !p || Date.now() - start.time > 900) return false;
  const dx = p.x - start.x;
  const dy = p.y - start.y;
  if (Math.abs(dx) < 56 || Math.abs(dx) < Math.abs(dy) * 1.3) return false;

  // 左滑看下一个，右滑看上一个；到两端时滑向唯一相邻的标签，不会滑出空白。
  let target = dx < 0 ? index + 1 : index - 1;
  if (target < 0 || target >= routes.length) {
    target = index === 0 ? 1 : routes.length - 2;
  }
  if (target === index || !routes[target]) return false;
  wx.switchTab({ url: routes[target] });
  return true;
};
