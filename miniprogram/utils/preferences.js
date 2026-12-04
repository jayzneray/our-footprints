const FAVORITES_KEY = 'our-footprints.favorites.v1';
const PROGRESS_KEY = 'our-footprints.progress.v1';

function read(key, fallback) {
  try {
    const value = wx.getStorageSync(key);
    return value || fallback;
  } catch (error) {
    return fallback;
  }
}

function favorites() {
  const value = read(FAVORITES_KEY, []);
  return Array.isArray(value) ? value.filter((id) => typeof id === 'string') : [];
}

function isFavorite(id) {
  return favorites().includes(id);
}

function toggleFavorite(id) {
  const list = favorites();
  const index = list.indexOf(id);
  const active = index < 0;
  if (active) list.push(id);
  else list.splice(index, 1);
  wx.setStorageSync(FAVORITES_KEY, list);
  return active;
}

function saveProgress(id, scrollTop) {
  if (!id) return;
  wx.setStorageSync(PROGRESS_KEY, { id, scrollTop: Math.max(0, Math.round(scrollTop || 0)), updatedAt: Date.now() });
}

function progress() {
  const value = read(PROGRESS_KEY, null);
  return value && typeof value.id === 'string' ? value : null;
}

function clearProgress() {
  try { wx.removeStorageSync(PROGRESS_KEY); } catch (error) {}
}

module.exports = { favorites, isFavorite, toggleFavorite, saveProgress, progress, clearProgress };
