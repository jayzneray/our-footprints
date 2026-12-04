const catalog = require('../../utils/content');
const tabSwipe = require('../../utils/tabSwipe');

Page({
  data: {
    mode: 'world',
    countries: [],
    provinces: [],
    stats: catalog.stats()
  },

  onLoad() {
    const countries = catalog.countrySummary().map((country) => ({ ...country, coverError: false }));
    const cities = catalog.chinaCities().map((city) => ({ ...city, coverError: false }));
    const provinceNames = [...new Set(cities.map((city) => city.province))];
    const provinces = provinceNames.map((name) => {
      const provinceCities = cities.filter((city) => city.province === name);
      return {
        name,
        cover: provinceCities.find((city) => city.cover)?.cover || '',
        coverError: false,
        cities: provinceCities,
        cityNames: provinceCities.map((city) => city.name).join(' · '),
        photoCount: provinceCities.reduce((sum, city) => sum + city.photos.length, 0)
      };
    });
    this.setData({ countries, provinces });
  },

  setMode(event) {
    const mode = event.currentTarget.dataset.mode;
    if (['world', 'china'].includes(mode)) this.setData({ mode });
  },

  openCountry(event) {
    const name = event.currentTarget.dataset.name;
    if (name) wx.navigateTo({ url: `/pages/atlas/country?name=${encodeURIComponent(name)}` });
  },

  openProvince(event) {
    const name = event.currentTarget.dataset.name;
    if (name) wx.navigateTo({ url: `/pages/atlas/province?name=${encodeURIComponent(name)}` });
  },

  openChina() {
    wx.navigateTo({ url: '/pages/trip/detail?id=china-diary' });
  },

  onCountryCoverError(event) {
    const index = Number(event.currentTarget.dataset.index);
    this.setData({ [`countries[${index}].coverError`]: true });
  },

  onProvinceCoverError(event) {
    const index = Number(event.currentTarget.dataset.index);
    this.setData({ [`provinces[${index}].coverError`]: true });
  },

  onTabTouchStart(event) { tabSwipe.start(this, event); },
  onTabTouchEnd(event) { tabSwipe.end(this, event, 1); },

  onShareAppMessage() {
    return { title: '留标｜国际旅行与国内旅行', path: '/pages/atlas/index' };
  }
});
