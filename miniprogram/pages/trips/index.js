const content = require('../../utils/content');
const preferences = require('../../utils/preferences');
const tabSwipe = require('../../utils/tabSwipe');
const COVERS = require('../../data/covers');
const WORLD_MAP = require('../../data/world-map');
const poster = require('../../utils/poster');

// 与 tools/generate_miniprogram_worldmap.py 的投影参数完全一致，
// 否则金色标记会偏离地图上的真实位置。
const PROJ = { lngMin: -25, lngMax: 145, latMax: 72, latMin: -12 };

// 标准地理中心坐标，仅用于目录里没有 stops 的国家（冰岛）
const COORD_FALLBACK = { '冰岛': { lat: 64.1466, lng: -21.9426 } };

function projectPoint(lat, lng) {
  const x = ((lng - PROJ.lngMin) / (PROJ.lngMax - PROJ.lngMin)) * 100;
  const y = ((PROJ.latMax - lat) / (PROJ.latMax - PROJ.latMin)) * 100;
  return {
    x: Math.max(3, Math.min(97, x)).toFixed(2),
    y: Math.max(4, Math.min(96, y)).toFixed(2)
  };
}

function firstVisitMap(trips) {
  const first = {};
  trips.forEach((trip) => {
    (trip.countries || []).forEach((name) => {
      if (trip.start && (!first[name] || trip.start < first[name])) first[name] = trip.start;
    });
  });
  return first;
}

// 每个国家 = 一个「留下的标记」，按首次到访顺序依次点亮
function buildMarks(countries, trips) {
  const first = firstVisitMap(trips);
  const ordered = countries.slice().sort((a, b) =>
    (first[a.name] || '9999').localeCompare(first[b.name] || '9999')
  );
  return ordered.map((country, index) => {
    let lat = Number(country.latitude);
    let lng = Number(country.longitude);
    const fallback = COORD_FALLBACK[country.name];
    if ((!lat || !lng) && fallback) { lat = fallback.lat; lng = fallback.lng; }
    const point = projectPoint(lat, lng);
    const visit = first[country.name] || '';
    // 只存代表照的 key，避免把 base64 大图塞进首屏 setData
    const coverTrip = (trips || []).find((trip) => (trip.countries || []).includes(country.name) && COVERS[trip.id]);
    return {
      index,
      name: country.name,
      x: point.x,
      y: point.y,
      delay: index * 75,
      coverKey: coverTrip ? coverTrip.id : '',
      cityCount: country.cityCount || 0,
      photoCount: country.photoCount || 0,
      tripCount: country.tripCount || 0,
      firstLabel: visit ? `首次 ${visit.slice(0, 7).replace('-', '.')}` : '生活合集'
    };
  });
}

Page({
  data: {
    stats: content.stats(),
    displayCountries: 0,
    displayCities: 0,
    displayEntries: 0,
    worldMap: WORLD_MAP,
    marks: [],
    selected: -1,
    selectedMark: null,
    trips: [],
    years: content.years(),
    countryNames: ['所有国家'].concat(content.countrySummary().map((country) => country.name)),
    query: '', year: '', who: '', country: '', countryIndex: 0,
    sort: 'date', scope: 'all', region: 'all', showFilters: false,
    resultCount: 0, localCount: 0, loadError: '',
    posterVisible: false, posterBusy: false, posterPath: ''
  },

  onShow() {
    const first = !this._loaded;
    this._loaded = true;
    this.loadTrips(first);
  },

  loadTrips(animate) {
    let all = [];
    let loadError = '';
    try { all = content.listTrips(); }
    catch (error) { loadError = error.message || '旅行读取失败'; }
    // 封面内联进代码包：零网络，不依赖静态资源是否被编译进包
    this.allTrips = all.map((trip) => ({ ...trip, coverInline: COVERS[trip.id] || '' }));
    const stats = content.stats();
    const marks = buildMarks(content.countrySummary(), all);
    this.setData({
      stats, marks,
      years: content.years(),
      localCount: all.filter((trip) => trip.custom).length,
      loadError,
      selected: -1,
      selectedMark: null
    });
    if (animate) this.animateStats(stats);
    else this.setData({ displayCountries: stats.countries, displayCities: stats.cities, displayEntries: stats.entries });
    this.applyFilters();
  },

  animateStats(stats) {
    clearInterval(this._statTimer);
    const start = Date.now();
    const duration = 720;
    this._statTimer = setInterval(() => {
      const progress = Math.min(1, (Date.now() - start) / duration);
      const eased = 1 - Math.pow(1 - progress, 3);
      this.setData({
        displayCountries: Math.round(stats.countries * eased),
        displayCities: Math.round(stats.cities * eased),
        displayEntries: Math.round(stats.entries * eased)
      });
      if (progress >= 1) clearInterval(this._statTimer);
    }, 32);
  },

  onUnload() { clearInterval(this._statTimer); },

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

  onMarkTap(event) {
    const index = Number(event.currentTarget.dataset.index);
    const mark = this.data.marks[index];
    if (!mark) return;
    this.setData({ selected: index, selectedMark: { ...mark, cover: COVERS[mark.coverKey] || '' } });
  },
  clearMark() { this.setData({ selected: -1, selectedMark: null }); },
  openCountry(event) {
    const name = event.currentTarget.dataset.name || (this.data.selectedMark || {}).name;
    if (name) wx.navigateTo({ url: `/pages/atlas/country?name=${encodeURIComponent(name)}` });
  },

  toggleFavorite(event) {
    const id = event.currentTarget.dataset.id;
    try {
      const active = preferences.toggleFavorite(id);
      wx.showToast({ title: active ? '已收藏' : '已取消收藏', icon: 'none' });
      this.applyFilters();
    } catch (error) { wx.showToast({ title: '收藏未能保存', icon: 'none' }); }
  },

  // 足迹海报：一次生成静态长图，不做动画
  openPoster() {
    if (this.data.posterBusy) return;
    // 弹层里的 canvas 要等渲染完成才能取到节点
    this.setData({ posterVisible: true, posterBusy: true, posterPath: '' }, () => {
      const run = () => this.buildPoster();
      if (wx.nextTick) wx.nextTick(run); else setTimeout(run, 60);
    });
  },

  buildPoster(retry) {
    const query = wx.createSelectorQuery ? wx.createSelectorQuery() : null;
    if (!query) { this.setData({ posterBusy: false }); return; }
    query.select('#posterCanvas').fields({ node: true, size: true }).exec((res) => {
      const canvas = res && res[0] && res[0].node;
      if (!canvas) {
        // 弹层刚挂载时节点可能还没进渲染树，等一帧再取一次
        if (!retry) { setTimeout(() => this.buildPoster(true), 120); return; }
        this.setData({ posterBusy: false });
        wx.showToast({ title: '画布未就绪，请重试', icon: 'none' });
        return;
      }
      const now = new Date();
      const date = `${now.getFullYear()}.${String(now.getMonth() + 1).padStart(2, '0')}.${String(now.getDate()).padStart(2, '0')}`;
      const seen = {};
      const covers = (this.data.marks || [])
        .filter((mark) => {
          if (!COVERS[mark.coverKey] || seen[mark.coverKey]) return false;
          seen[mark.coverKey] = true;
          return true;
        })
        .slice(0, 4)
        .map((mark) => COVERS[mark.coverKey]);
      poster.render(canvas, {
        worldMap: WORLD_MAP,
        stats: this.data.stats,
        marks: this.data.marks || [],
        covers,
        date
      }).then(() => poster.exportImage(canvas))
        .then((filePath) => this.setData({ posterPath: filePath, posterBusy: false }))
        .catch(() => {
          this.setData({ posterBusy: false });
          wx.showToast({ title: '海报生成失败', icon: 'none' });
        });
    });
  },

  closePoster() { this.setData({ posterVisible: false }); },

  savePoster() {
    const path = this.data.posterPath;
    if (!path) return;
    wx.saveImageToAlbum({
      filePath: path,
      success: () => wx.showToast({ title: '已存到相册', icon: 'success' }),
      fail: (error) => {
        const message = (error && error.errMsg) || '';
        if (/auth|deny|permission/i.test(message)) {
          wx.showModal({
            title: '需要相册权限',
            content: '开启后就能把足迹海报存到相册，发朋友圈或抖音。',
            confirmText: '去设置',
            success: (result) => { if (result.confirm && wx.openSetting) wx.openSetting(); }
          });
        } else {
          wx.showToast({ title: '保存失败，请重试', icon: 'none' });
        }
      }
    });
  },

  noop() {},

  createTrip() { wx.navigateTo({ url: '/pages/trip/editor' }); },
  openTrip(event) {
    const id = event.currentTarget.dataset.id;
    if (id) wx.navigateTo({ url: `/pages/trip/detail?id=${encodeURIComponent(id)}` });
  },
  openSync() { wx.navigateTo({ url: '/pages/settings/index' }); },
  // 内联封面失败 → 降级远程缩略图；远程也失败 →「留标」品牌占位
  onCoverError(event) {
    const index = Number(event.currentTarget.dataset.index);
    const trip = this.data.trips[index];
    if (!trip) return;
    const key = `trips[${index}]`;
    if (trip.coverInline) { this.setData({ [`${key}.coverInline`]: '' }); return; }
    this.setData({ [`${key}.coverError`]: true });
  },
  onTabTouchStart(event) { tabSwipe.start(this, event); },
  onTabTouchEnd(event) { tabSwipe.end(this, event, 0); },

  onShareAppMessage() { return { title: '留标', path: '/pages/trips/index' }; }
});
