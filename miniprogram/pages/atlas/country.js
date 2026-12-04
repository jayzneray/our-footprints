const catalog = require('../../utils/content');

Page({
  data: { country: null, map: null, message: '' },

  onLoad(options) {
    const name = options.name || '';
    const country = catalog.getCountry(name);
    if (!country) {
      this.setData({ message: '没有找到这个国家的档案。' });
      return;
    }
    const markers = country.stops.filter((stop) => stop.lat != null && stop.lng != null).map((stop, index) => ({
      id: index + 1,
      latitude: Number(stop.lat),
      longitude: Number(stop.lng),
      iconPath: '/assets/marker.png',
      width: 26,
      height: 26,
      anchor: { x: 0.5, y: 0.5 },
      callout: { content: stop.city, color: '#f5f0e8', fontSize: 12, bgColor: '#29231c', borderRadius: 8, padding: 8, display: 'BYCLICK' }
    }));
    const map = markers.length ? {
      latitude: markers.reduce((sum, marker) => sum + marker.latitude, 0) / markers.length,
      longitude: markers.reduce((sum, marker) => sum + marker.longitude, 0) / markers.length,
      scale: Math.max(3, catalog.mapScale(markers, 5)),
      markers
    } : null;
    country.photos = country.photos.map((photo, index) => ({ ...photo, id: `${photo.key}-${index}`, error: false }));
    this.setData({ country, map });
    wx.setNavigationBarTitle({ title: `${country.name} · 国家档案` });
  },

  openTrip(event) {
    const id = event.currentTarget.dataset.id;
    if (id) wx.navigateTo({ url: `/pages/trip/detail?id=${encodeURIComponent(id)}` });
  },

  previewPhoto(event) {
    const index = Number(event.currentTarget.dataset.index);
    const photos = this.data.country ? this.data.country.photos : [];
    if (!photos[index]) return;
    wx.previewImage({
      current: photos[index].large,
      urls: photos.map((photo) => photo.large),
      fail() { wx.showToast({ title: '照片暂时无法打开', icon: 'none' }); }
    });
  },

  onPhotoError(event) {
    const index = Number(event.currentTarget.dataset.index);
    this.setData({ [`country.photos[${index}].error`]: true });
  },

  goBack() { wx.navigateBack({ fail() { wx.switchTab({ url: '/pages/atlas/index' }); } }); },

  onShareAppMessage() {
    const country = this.data.country;
    return { title: country ? `${country.name}｜我们的足迹` : '我们的足迹', path: country ? `/pages/atlas/country?name=${encodeURIComponent(country.name)}` : '/pages/atlas/index' };
  }
});
