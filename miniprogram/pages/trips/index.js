const content = require('../../utils/content');
const preferences = require('../../utils/preferences');
const tabSwipe = require('../../utils/tabSwipe');

// 点亮网格：前 N 个大点是国家，其余小点是城市，数量全部来自真实统计
function buildMarks(stats) {
  const total = Math.min(Math.max(stats.cities || 0, 0), 140);
  const countries = Math.max(stats.countries || 0, 0);
  return Array.from({ length: total }, (_, i) => ({
    id: i,
    big: i < countries,
    opacity: (0.42 + (i % 7) * 0.08).toFixed(2)
  }));
}

Page({
  data: {
    stats: content.stats(),
    marks: [],
    trips: [],
    years: content.years(),
    countryNames: ['所有国家'].concat(content.countrySummary().map((country) => country.name)),
    query: '', year: '', who: '', country: '', countryIndex: 0,
    sort: 'date', scope: 'all', region: 'all', showFilters: false,
    resultCount: 0, localCount: 0, loadError: ''
  },

  onShow() { this.loadTrips(); },

  loadTrips() {
    let all = [];
    let loadError = '';
    try { all = content.listTrips(); }
    catch (error) { loadError = error.message || '旅行读取失败'; }
    this.allTrips = all;
    const stats = content.stats();
    this.setData({
      stats,
      marks: buildMarks(stats),
      years: content.years(),
      localCount: all.filter((trip) => trip.custom).length,
      loadError
    });
    this.applyFilters();
  },

  applyFilters() {
    const { query, year, who, country, sort, scope, region } = this.data;
    const q = query.trim().toLocaleLowerCase();
    const favoriteIds = preferences.favorites();
    let result = (this.allTrips || []).filter((trip) => {
      if (q && !trip.searchText.includes(q)) return false;
      if (year && trip.yearLabel !== year) return false;
      if (who && trip.whoClass !== who) return false;
      if (country && !(trip.countries || []).includes(country)) return false;
      if (scope === 'favorites' && !favoriteIds.includes(trip.id)) return false;
      if (scope === 'china' && trip.id !== 'china-diary') return false;
      if (scope === 'local' && !trip.custom) return false;
      if (region === 'world' && trip.isChina) return false;
      if (region === 'china' && !trip.isChina) return false;
      return true;
    });
    if (sort === 'days') result.sort((a, b) => (b.dayCount || 0) - (a.dayCount || 0));
    result = result.map((trip) => ({ ...trip, favorite: favoriteIds.includes(trip.id), coverError: false }));
    this.setData({ trips: result, resultCount: result.length });
  },

  onSearchInput(event) { this.setData({ query: event.detail.value }); this.applyFilters(); },
  clearSearch() { this.setData({ query: '' }); this.applyFilters(); },
  toggleFilters() { this.setData({ showFilters: !this.data.showFilters }); },
  setRegion(event) { this.setData({ region: event.currentTarget.dataset.value }); this.applyFilters(); },
  setScope(event) { this.setData({ scope: event.currentTarget.dataset.value }); this.applyFilters(); },
  setYear(event) { this.setData({ year: event.currentTarget.dataset.value }); this.applyFilters(); },
  setWho(event) { this.setData({ who: event.currentTarget.dataset.value }); this.applyFilters(); },
  onCountryChange(event) {
    const countryIndex = Number(event.detail.value);
    this.setData({ countryIndex, country: countryIndex ? this.data.countryNames[countryIndex] : '' });
    this.applyFilters();
  },
  setSort(event) { this.setData({ sort: event.currentTarget.dataset.value }); this.applyFilters(); },
  clearFilters() { this.setData({ query: '', year: '', who: '', country: '', countryIndex: 0, sort: 'date', scope: 'all', region: 'all' }); this.applyFilters(); },

  toggleFavorite(event) {
    const id = event.currentTarget.dataset.id;
    try {
      const active = preferences.toggleFavorite(id);
      wx.showToast({ title: active ? '已收藏' : '已取消收藏', icon: 'none' });
      this.applyFilters();
    } catch (error) { wx.showToast({ title: '收藏未能保存', icon: 'none' }); }
  },

  createTrip() { wx.navigateTo({ url: '/pages/trip/editor' }); },
  openTrip(event) {
    const id = event.currentTarget.dataset.id;
    if (id) wx.navigateTo({ url: `/pages/trip/detail?id=${encodeURIComponent(id)}` });
  },
  openSync() { wx.navigateTo({ url: '/pages/settings/index' }); },
  // 本地封面缺失时自动降级到远程缩略图，仍失败才显示「留标」占位
  onCoverError(event) {
    const index = Number(event.currentTarget.dataset.index);
    const trip = this.data.trips[index];
    if (!trip) return;
    const key = `trips[${index}]`;
    if (trip.coverLocal) { this.setData({ [`${key}.coverLocal`]: '' }); return; }
    this.setData({ [`${key}.coverError`]: true });
  },
  onTabTouchStart(event) { tabSwipe.start(this, event); },
  onTabTouchEnd(event) { tabSwipe.end(this, event, 0); },

  onShareAppMessage() { return { title: '留标', path: '/pages/trips/index' }; }
});
