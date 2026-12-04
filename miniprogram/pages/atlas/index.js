const catalog = require('../../utils/content');

function makeMarker(place, index) {
  return {
    id: index + 1,
    latitude: Number(place.latitude != null ? place.latitude : place.lat),
    longitude: Number(place.longitude != null ? place.longitude : place.lng),
    iconPath: '/assets/marker.png',
    width: 26,
    height: 26,
    anchor: { x: 0.5, y: 0.5 },
    callout: {
      content: place.name || place.city,
      color: '#f5f0e8',
      fontSize: 12,
      bgColor: '#29231c',
      borderRadius: 8,
      padding: 8,
      display: 'BYCLICK',
      textAlign: 'center'
    }
  };
}

Page({
  data: {
    mode: 'world',
    countries: [],
    cities: [],
    provinces: [],
    map: { latitude: 30, longitude: 25, scale: 3, markers: [] },
    selectedCountry: null,
    selectedCity: null,
    stats: catalog.stats
  },

  onLoad() {
    const countries = catalog.countrySummary().map((country) => ({ ...country, coverError: false }));
    const worldMarkers = countries.filter((country) => country.latitude && country.longitude).map((country, index) => makeMarker({ ...country, markerId: country.markerId }, country.markerId - 1));
    const cities = catalog.chinaCities().map((city) => ({ ...city, coverError: false }));
    const chinaMarkers = cities.map((city, index) => makeMarker(city, index));
    const provinceNames = [...new Set(cities.map((city) => city.province))];
    const provinces = provinceNames.map((name) => ({ name, cities: cities.filter((city) => city.province === name) }));
    this.worldMap = { latitude: 30, longitude: 25, scale: 3, markers: worldMarkers };
    const validChinaMarkers = chinaMarkers.filter((marker) => marker.latitude && marker.longitude);
    this.chinaMap = {
      latitude: validChinaMarkers.reduce((sum, marker) => sum + marker.latitude, 0) / Math.max(1, validChinaMarkers.length),
      longitude: validChinaMarkers.reduce((sum, marker) => sum + marker.longitude, 0) / Math.max(1, validChinaMarkers.length),
      scale: catalog.mapScale(validChinaMarkers, 4),
      markers: chinaMarkers
    };
    this.setData({ countries, cities, provinces, map: this.worldMap });
  },

  setMode(event) {
    const mode = event.currentTarget.dataset.mode;
    if (!['world', 'china'].includes(mode)) return;
    this.setData({ mode, map: mode === 'world' ? this.worldMap : this.chinaMap, selectedCountry: null, selectedCity: null });
  },

  onMarkerTap(event) {
    const id = Number(event.detail.markerId);
    if (this.data.mode === 'world') {
      const country = this.data.countries.find((item) => item.markerId === id);
      if (!country) return;
      const archive = catalog.getCountry(country.name);
      this.setData({ selectedCountry: { ...country, trips: archive ? archive.trips : [] }, selectedCity: null });
    } else {
      const city = this.data.cities[id - 1];
      if (city) this.setData({ selectedCity: city, selectedCountry: null });
    }
  },

  openCountry(event) {
    const name = event.currentTarget.dataset.name;
    if (name) wx.navigateTo({ url: `/pages/atlas/country?name=${encodeURIComponent(name)}` });
  },

  openTrip(event) {
    const id = event.currentTarget.dataset.id;
    if (id) wx.navigateTo({ url: `/pages/trip/detail?id=${encodeURIComponent(id)}` });
  },

  openChina() {
    wx.navigateTo({ url: '/pages/trip/detail?id=china-diary' });
  },

  previewCity(event) {
    const index = Number(event.currentTarget.dataset.index);
    const city = this.data.cities[index];
    if (!city || !city.photos.length) return;
    this.previewPhotos(city.photos, 0);
  },

  previewSelectedCity() {
    if (this.data.selectedCity) this.previewPhotos(this.data.selectedCity.photos, 0);
  },

  previewPhotos(photos, current) {
    wx.previewImage({
      current: photos[current].large,
      urls: photos.map((photo) => photo.large),
      fail() { wx.showToast({ title: '照片暂时无法打开', icon: 'none' }); }
    });
  },

  onCountryCoverError(event) {
    const index = Number(event.currentTarget.dataset.index);
    this.setData({ [`countries[${index}].coverError`]: true });
  },

  onCityCoverError(event) {
    const provinceIndex = Number(event.currentTarget.dataset.provinceIndex);
    const cityIndex = Number(event.currentTarget.dataset.cityIndex);
    this.setData({ [`provinces[${provinceIndex}].cities[${cityIndex}].coverError`]: true });
  },

  onShareAppMessage() {
    return { title: '我们的足迹｜17 个国家与国内日记', path: '/pages/atlas/index' };
  }
});
