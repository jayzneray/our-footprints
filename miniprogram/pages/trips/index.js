const content = require('../../utils/content');
const preferences = require('../../utils/preferences');
const cloud = require('../../utils/cloud');
const tabSwipe = require('../../utils/tabSwipe');

Page({
  data: {
    stats: content.stats(),
    trips: [],
    years: content.years(),
    countryNames: ['所有国家'].concat(content.countrySummary().map((country) => country.name)),
    query: '', year: '', who: '', country: '', countryIndex: 0,
    sort: 'date', scope: 'all', showFilters: false,
    resultCount: 0, localCount: 0, continueTrip: null,
    musicPlaying: false, loadError: ''
  },

  onLoad() { this.audio = null; },
  onShow() { this.loadTrips(); },
  onUnload() { if (this.audio) this.audio.destroy(); },

  onPullDownRefresh() {
    const done = () => { this.loadTrips(); wx.stopPullDownRefresh(); };
    if (!cloud.configured()) { done(); return; }
    cloud.synchronizeAll().then(done).catch((error) => {
      this.setData({ loadError: '云端刷新失败，已显示本机版本' });
      done();
    });
  },

  loadTrips() {
    let all = [];
    let loadError = '';
    try { all = content.listTrips(); }
    catch (error) { loadError = error.message || '旅行读取失败'; }
    this.allTrips = all;
    const progress = preferences.progress();
    const continueTrip = progress ? content.getTrip(progress.id) : null;
    this.setData({
      stats: content.stats(),
      years: content.years(),
      localCount: all.filter((trip) => trip.custom).length,
      loadError,
      continueTrip: continueTrip ? { id: continueTrip.id, title: continueTrip.title, coverUrl: continueTrip.thumbUrl } : null
    });
    this.applyFilters();
  },

  applyFilters() {
    const { query, year, who, country, sort, scope } = this.data;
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
      return true;
    });
    if (sort === 'days') result.sort((a, b) => (b.dayCount || 0) - (a.dayCount || 0));
    result = result.map((trip) => ({ ...trip, favorite: favoriteIds.includes(trip.id), coverError: false }));
    this.setData({ trips: result, resultCount: result.length });
  },

  onSearchInput(event) { this.setData({ query: event.detail.value }); this.applyFilters(); },
  clearSearch() { this.setData({ query: '' }); this.applyFilters(); },
  toggleFilters() { this.setData({ showFilters: !this.data.showFilters }); },
  setScope(event) { this.setData({ scope: event.currentTarget.dataset.value }); this.applyFilters(); },
  setYear(event) { this.setData({ year: event.currentTarget.dataset.value }); this.applyFilters(); },
  setWho(event) { this.setData({ who: event.currentTarget.dataset.value }); this.applyFilters(); },
  onCountryChange(event) {
    const countryIndex = Number(event.detail.value);
    this.setData({ countryIndex, country: countryIndex ? this.data.countryNames[countryIndex] : '' });
    this.applyFilters();
  },
  setSort(event) { this.setData({ sort: event.currentTarget.dataset.value }); this.applyFilters(); },
  clearFilters() { this.setData({ query: '', year: '', who: '', country: '', countryIndex: 0, sort: 'date', scope: 'all' }); this.applyFilters(); },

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
  openNotes() { wx.switchTab({ url: '/pages/notes/index' }); },
  openSync() { wx.navigateTo({ url: '/pages/settings/index' }); },
  onCoverError(event) { this.setData({ [`trips[${Number(event.currentTarget.dataset.index)}].coverError`]: true }); },
  onTabTouchStart(event) { tabSwipe.start(this, event); },
  onTabTouchEnd(event) { tabSwipe.end(this, event, 0); },

  toggleMusic() {
    if (this.data.musicPlaying && this.audio) {
      this.audio.pause(); this.setData({ musicPlaying: false }); return;
    }
    if (!this.audio) {
      this.audio = wx.createInnerAudioContext();
      this.audio.src = content.catalog.audio.main;
      this.audio.loop = true;
      this.audio.onError(() => { this.setData({ musicPlaying: false }); wx.showToast({ title: '音乐暂时无法播放', icon: 'none' }); });
    }
    this.audio.play(); this.setData({ musicPlaying: true });
  },

  onShareAppMessage() { return { title: '留标', path: '/pages/trips/index' }; }
});
