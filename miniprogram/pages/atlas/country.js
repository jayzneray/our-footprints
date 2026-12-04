const catalog = require('../../utils/content');

Page({
  data: { country: null, message: '' },

  onLoad(options) {
    let name = options.name || '';
    try { name = decodeURIComponent(name); } catch (error) {}
    const country = catalog.getCountry(name);
    if (!country) {
      this.setData({ message: '没有找到这个国家的旅行。' });
      return;
    }
    country.photos = country.photos.map((photo, index) => ({ ...photo, id: `${photo.key}-${index}`, error: false }));
    this.setData({ country });
    wx.setNavigationBarTitle({ title: `${country.name} · 国际旅行` });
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
    return { title: country ? `${country.name}｜留标` : '留标', path: country ? `/pages/atlas/country?name=${encodeURIComponent(country.name)}` : '/pages/atlas/index' };
  }
});
