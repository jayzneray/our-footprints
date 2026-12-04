const catalog = require('../../utils/content');

Page({
  data: { name: '', cities: [], photoCount: 0, message: '' },

  onLoad(options) {
    let name = options.name || '';
    try { name = decodeURIComponent(name); } catch (error) {}
    const cities = catalog.chinaCities()
      .filter((city) => city.province === name)
      .map((city) => ({ ...city, coverError: false }));
    if (!cities.length) {
      this.setData({ message: '没有找到这个省份的旅行。' });
      return;
    }
    this.setData({ name, cities, photoCount: cities.reduce((sum, city) => sum + city.photos.length, 0) });
    wx.setNavigationBarTitle({ title: `${name} · 国内旅行` });
  },

  previewCity(event) {
    const index = Number(event.currentTarget.dataset.index);
    const city = this.data.cities[index];
    if (!city || !city.photos.length) return;
    wx.previewImage({
      current: city.photos[0].large,
      urls: city.photos.map((photo) => photo.large),
      fail() { wx.showToast({ title: '照片暂时无法打开', icon: 'none' }); }
    });
  },

  onCityCoverError(event) {
    const index = Number(event.currentTarget.dataset.index);
    this.setData({ [`cities[${index}].coverError`]: true });
  },

  openChina() { wx.navigateTo({ url: '/pages/trip/detail?id=china-diary' }); },
  goBack() { wx.navigateBack({ fail() { wx.switchTab({ url: '/pages/atlas/index' }); } }); },

  onShareAppMessage() {
    return { title: `${this.data.name || '国内旅行'}｜留标`, path: `/pages/atlas/province?name=${encodeURIComponent(this.data.name)}` };
  }
});
