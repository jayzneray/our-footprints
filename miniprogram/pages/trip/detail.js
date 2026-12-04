const content = require('../../utils/content');
const preferences = require('../../utils/preferences');

function groupPhotos(trip) {
  const groups = {};
  const fullUrls = [];
  trip.photos.forEach((photo, index) => {
    const fullPath = photo.large || photo.src || photo.path;
    const thumbPath = photo.thumb || photo.src || photo.path;
    fullUrls.push(fullPath);
    const groupName = [photo.province, photo.place || '旅行途中'].filter(Boolean).join(' · ') || '旅行途中';
    if (!groups[groupName]) groups[groupName] = { name: groupName, photos: [] };
    groups[groupName].photos.push({ ...photo, id: photo.id || photo.key || `${trip.id}-${index}`, path: thumbPath, fullPath, globalIndex: index, error: false });
  });
  return { groups: Object.values(groups), fullUrls };
}

Page({
  data: { trip: null, map: null, photoGroups: [], days: [], previousTrip: null, nextTrip: null, favorite: false, missing: false, message: '' },

  onLoad(options) {
    this.tripId = options.id || '';
    this.lastScrollTop = 0;
    this.lastProgressAt = 0;
    this.fullUrls = [];
  },

  onShow() { this.loadTrip(); },

  loadTrip() {
    if (!this.tripId) { this.setData({ missing: true, message: '缺少行程编号。' }); return; }
    try {
      const source = content.getTrip(this.tripId);
      if (!source) { this.setData({ trip: null, missing: true, message: '这段旅行可能已经被删除。' }); return; }
      const album = groupPhotos(source);
      this.fullUrls = album.fullUrls;
      const trip = {
        ...source,
        date: source.dateLabel,
        coverPath: source.coverUrl,
        coverError: false,
        transportLabel: (source.transport || []).join(' · '),
        stats: [
          source.dayCount ? { value: source.dayCount, label: '天' } : null,
          source.nights ? { value: source.nights, label: '晚' } : null,
          source.cityCount ? { value: source.cityCount, label: '座城市' } : null,
          source.photos.length ? { value: source.photos.length, label: '张照片' } : null,
          source.km && !source.unordered ? { value: source.km.toLocaleString(), label: '公里路线' } : null
        ].filter(Boolean)
      };
      const photoIndexByKey = {};
      source.photos.forEach((photo, index) => { photoIndexByKey[photo.key] = index; });
      const days = (source.days || []).filter((day) => !day.draft).map((day) => ({
        ...day,
        photos: (day.photoKeys || []).filter((key) => photoIndexByKey[key] != null).map((key) => ({ key, path: source.photos[photoIndexByKey[key]].thumb, globalIndex: photoIndexByKey[key] }))
      }));
      const map = source.stops.length || source.legs.length ? content.tripMap(source) : null;
      if (map) map.scale = Math.max(3, map.scale);
      const all = content.listTrips();
      const index = all.findIndex((item) => item.id === source.id);
      this.setData({
        trip, map, photoGroups: album.groups, days,
        previousTrip: index > 0 ? all[index - 1] : null,
        nextTrip: index >= 0 && index < all.length - 1 ? all[index + 1] : null,
        favorite: preferences.isFavorite(source.id), missing: false, message: ''
      });
      wx.setNavigationBarTitle({ title: source.title });
      preferences.saveProgress(source.id, this.lastScrollTop || 0);
    } catch (error) {
      this.setData({ trip: null, missing: true, message: error.message || '行程读取失败。' });
    }
  },

  onPageScroll(event) {
    this.lastScrollTop = event.scrollTop;
    if (!this.data.trip) return;
    const now = Date.now();
    if (now - this.lastProgressAt < 350) return;
    this.lastProgressAt = now;
    preferences.saveProgress(this.tripId, event.scrollTop);
  },

  onUnload() { if (this.data.trip) preferences.saveProgress(this.tripId, this.lastScrollTop || 0); },

  toggleFavorite() {
    try {
      const favorite = preferences.toggleFavorite(this.tripId);
      this.setData({ favorite });
      wx.showToast({ title: favorite ? '已收藏' : '已取消收藏', icon: 'none' });
    } catch (error) { wx.showToast({ title: '收藏未能保存', icon: 'none' }); }
  },

  previewPhoto(event) {
    const index = Number(event.currentTarget.dataset.globalIndex);
    if (!this.fullUrls[index]) return;
    wx.previewImage({ current: this.fullUrls[index], urls: this.fullUrls, fail() { wx.showToast({ title: '照片暂时无法打开', icon: 'none' }); } });
  },

  previewCover() {
    const trip = this.data.trip;
    if (!trip) return;
    const index = Math.max(0, trip.photos.findIndex((photo) => photo.key === trip.coverKey));
    if (this.fullUrls[index]) this.previewPhoto({ currentTarget: { dataset: { globalIndex: index } } });
  },

  onPhotoError(event) {
    const groupIndex = Number(event.currentTarget.dataset.groupIndex);
    const photoIndex = Number(event.currentTarget.dataset.photoIndex);
    this.setData({ [`photoGroups[${groupIndex}].photos[${photoIndex}].error`]: true });
  },

  onCoverError() { this.setData({ 'trip.coverError': true }); },
  editTrip() { if (this.data.trip) wx.navigateTo({ url: `/pages/trip/editor?id=${encodeURIComponent(this.tripId)}` }); },
  uploadPhotos() { this.editTrip(); },
  writeNote() { wx.navigateTo({ url: `/pages/notes/editor?trip=${encodeURIComponent(this.tripId)}` }); },

  openCountry(event) {
    const name = event.currentTarget.dataset.name;
    if (name) wx.navigateTo({ url: `/pages/atlas/country?name=${encodeURIComponent(name)}` });
  },

  openNavigation(event) {
    const id = event.currentTarget.dataset.id;
    if (id) wx.redirectTo({ url: `/pages/trip/detail?id=${encodeURIComponent(id)}` });
  },

  randomTrip() {
    const candidates = content.listTrips().filter((trip) => trip.kind === 'trip' && trip.id !== this.tripId);
    if (!candidates.length) return;
    const selected = candidates[Math.floor(Math.random() * candidates.length)];
    wx.redirectTo({ url: `/pages/trip/detail?id=${encodeURIComponent(selected.id)}` });
  },

  deleteTrip() {
    if (!this.data.trip) return;
    wx.showModal({
      title: '删除这段旅行？',
      content: '标题、文字和相册都会从目录中移除，此操作无法撤销。',
      confirmText: '删除', confirmColor: '#b85f4d',
      success: (result) => {
        if (!result.confirm) return;
        try {
          content.deleteTrip(this.tripId);
          const app = getApp();
          if (app && typeof app.synchronize === 'function') app.synchronize().catch(() => {});
          wx.showToast({ title: '已删除', icon: 'success' });
          wx.switchTab({ url: '/pages/trips/index' });
        } catch (error) { wx.showModal({ title: '删除失败', content: error.message || '暂时无法删除，请重试。', showCancel: false }); }
      }
    });
  },

  goHome() { wx.switchTab({ url: '/pages/trips/index' }); },
  onShareAppMessage() {
    const trip = this.data.trip;
    return { title: trip ? `${trip.title}｜我们的足迹` : '我们的足迹', path: `/pages/trip/detail?id=${encodeURIComponent(this.tripId || '')}`, imageUrl: trip ? trip.coverPath : '' };
  }
});
