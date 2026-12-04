const content = require('../../utils/content');
const cloud = require('../../utils/cloud');
const dateUtils = require('../../utils/date');
const privacy = require('../../utils/privacy');
const MAX_PHOTOS = 120;

function editablePhoto(photo) {
  return {
    ...photo,
    id: photo.id || photo.key,
    key: photo.key || photo.id,
    path: photo.path || photo.src,
    displayPath: photo.thumb || photo.path || photo.src,
    error: false
  };
}

Page({
  data: {
    id: '',
    existing: false,
    title: '',
    start: '',
    end: '',
    location: '',
    summary: '',
    photos: [],
    days: [],
    today: '',
    saving: false,
    adding: false,
    maxPhotos: MAX_PHOTOS,
    canRestore: false,
    syncConfigured: false,
    syncReady: false,
    privacyVisible: false
  },

  onLoad(options) {
    const id = options.id || '';
    const today = dateUtils.todayLocal();
    this.tripId = id || content.createTripId();
    this.originalPhotos = [];
    this.newPhotos = [];
    this.saved = false;
    const sync = cloud.config();
    this.setData({ id, today, start: today, end: today, syncConfigured: !!sync.envId, syncReady: !!(sync.envId && sync.key) });
    wx.setNavigationBarTitle({ title: id ? '管理旅行' : '记一段旅行' });
    if (!id) return;
    try {
      const trip = content.getTrip(id);
      if (!trip) {
        wx.showModal({ title: '没有找到这段旅行', content: '它可能已经被删除。', showCancel: false, success: () => this.goBack() });
        return;
      }
      this.originalPhotos = trip.photos.map((photo) => ({ ...photo }));
      this.setData({
        existing: true,
        title: trip.title,
        start: trip.start || today,
        end: trip.end || trip.start || today,
        location: trip.location || (trip.stops || []).filter((stop) => !stop.area).map((stop) => stop.city).filter((city, index, all) => all.indexOf(city) === index).join('、'),
        summary: trip.summary || '',
        photos: trip.photos.map(editablePhoto),
        days: (trip.days || []).filter((day) => !day.draft).map((day) => ({ ...day, title: day.title || '', text: day.text || '' })),
        canRestore: !trip.custom
      });
    } catch (error) {
      wx.showModal({ title: '暂时无法编辑', content: error.message || '行程读取失败，请重试。', showCancel: false, success: () => this.goBack() });
    }
  },

  onUnload() {
    if (!this.saved) content.removeUnusedPhotos(this.newPhotos || []);
  },

  onFieldInput(event) {
    let field = event.currentTarget.dataset.field;
    if (field === 'description') field = 'summary';
    if (!['title', 'location', 'summary'].includes(field)) return;
    this.setData({ [field]: event.detail.value });
  },

  onDateChange(event) {
    const field = event.currentTarget.dataset.field || 'start';
    if (!['start', 'end'].includes(field)) return;
    this.setData({ [field]: event.detail.value });
  },

  onDayInput(event) {
    const index = Number(event.currentTarget.dataset.index);
    const field = event.currentTarget.dataset.field;
    if (!['title', 'text', 'city'].includes(field)) return;
    this.setData({ [`days[${index}].${field}`]: event.detail.value });
  },

  onDayDateChange(event) {
    const index = Number(event.currentTarget.dataset.index);
    this.setData({ [`days[${index}].date`]: event.detail.value });
  },

  addDay() {
    const days = this.data.days.concat({ day: this.data.days.length + 1, date: this.data.start, city: this.data.location.split(/[、，·]/)[0] || '', title: '', text: '', photoKeys: [] });
    this.setData({ days });
  },

  removeDay(event) {
    const index = Number(event.currentTarget.dataset.index);
    this.setData({ days: this.data.days.filter((day, dayIndex) => dayIndex !== index) });
  },

  showPrivacyModal() { this.setData({ privacyVisible: true }); },

  onPrivacyAgree() {
    privacy.settle(true, 'privacy-agree');
    this.setData({ privacyVisible: false });
  },

  onPrivacyReject() {
    privacy.settle(false);
    this.setData({ privacyVisible: false });
  },

  choosePhotos() {
    if (this.data.adding || this.data.saving) return;
    const remaining = MAX_PHOTOS - this.data.photos.length;
    if (remaining <= 0) { wx.showToast({ title: `每段旅行最多 ${MAX_PHOTOS} 张`, icon: 'none' }); return; }
    this.setData({ adding: true });
    wx.chooseMedia({
      count: Math.min(9, remaining), mediaType: ['image'], sourceType: ['album', 'camera'], sizeType: ['compressed'], camera: 'back',
      success: async (result) => {
        wx.showLoading({ title: '正在加入相册', mask: true });
        try {
          const saved = await content.savePhotos(result.tempFiles || [], this.tripId);
          this.newPhotos = this.newPhotos.concat(saved.photos);
          const photos = saved.photos.map((photo) => editablePhoto({
            ...photo,
            key: photo.id,
            src: photo.path,
            thumb: photo.path,
            large: photo.path,
            place: this.data.location.split(/[、，·]/)[0] || '旅行途中',
            country: this.data.location.includes('中国') ? '中国' : ''
          }));
          this.setData({ photos: this.data.photos.concat(photos), adding: false });
          wx.hideLoading();
          if (saved.failures) wx.showModal({ title: '部分照片未添加', content: `${saved.failures} 张未能加入，其余照片已在相册中。`, showCancel: false });
          else if (saved.photos.length) wx.showToast({ title: `已上传 ${saved.photos.length} 张`, icon: 'none' });
        } catch (error) {
          this.setData({ adding: false }); wx.hideLoading();
          wx.showModal({ title: '照片未能加入', content: '已填写的内容仍在当前页面，请重试。', showCancel: false });
        }
      },
      fail: (error) => {
        this.setData({ adding: false });
        if (!error.errMsg || error.errMsg.indexOf('cancel') < 0) wx.showToast({ title: '未能打开相册，请检查隐私授权', icon: 'none' });
      }
    });
  },

  removePhoto(event) {
    const id = event.currentTarget.dataset.id;
    this.setData({ photos: this.data.photos.filter((photo) => photo.id !== id && photo.key !== id) });
  },

  setCover(event) {
    const id = event.currentTarget.dataset.id;
    const selected = this.data.photos.find((photo) => photo.id === id || photo.key === id);
    if (!selected || this.data.photos[0] === selected) return;
    this.setData({ photos: [selected].concat(this.data.photos.filter((photo) => photo !== selected)) });
    wx.showToast({ title: '已设为封面', icon: 'none' });
  },

  movePhoto(event) {
    const index = Number(event.currentTarget.dataset.index);
    const direction = Number(event.currentTarget.dataset.direction);
    const target = index + direction;
    if (target < 0 || target >= this.data.photos.length) return;
    const photos = this.data.photos.slice();
    const selected = photos[index];
    photos[index] = photos[target];
    photos[target] = selected;
    this.setData({ photos });
  },

  previewPhoto(event) {
    const index = Number(event.currentTarget.dataset.index);
    const photo = this.data.photos[index];
    if (!photo) return;
    wx.previewImage({ current: photo.large || photo.path, urls: this.data.photos.map((item) => item.large || item.path) });
  },

  onPhotoError(event) {
    const index = Number(event.currentTarget.dataset.index);
    this.setData({ [`photos[${index}].error`]: true });
  },

  async saveTrip() {
    if (this.data.saving || this.data.adding) return;
    const start = this.data.start || dateUtils.todayLocal();
    const end = this.data.end || start;
    const title = this.data.title.trim() || dateUtils.defaultTitle(start);
    this.setData({ saving: true, title, start, end });
    let saved;
    try {
      saved = content.saveTrip(this.tripId, {
        title,
        start,
        end,
        location: this.data.location.trim(),
        summary: this.data.summary.trim(),
        photos: this.data.photos,
        days: this.data.days.map((day, index) => ({ ...day, day: index + 1 })),
        coverKey: this.data.photos.length ? this.data.photos[0].key : ''
      });
      const kept = new Set(saved.photos.map((photo) => photo.path));
      const removed = this.originalPhotos.filter((photo) => !kept.has(photo.path));
      this.saved = true;
      content.removeUnusedPhotos(removed);
    } catch (error) {
      this.setData({ saving: false });
      wx.showModal({ title: '保存失败', content: `${error.message || '微信暂时无法保存'}。文字和照片仍保留在当前页面，请重试。`, showCancel: false });
      return;
    }

    let synced = false;
    if (this.data.syncReady) {
      try {
        const result = await cloud.synchronizeTrip(this.tripId);
        synced = !!result.synced;
        if (synced) content.removeUnusedPhotos(this.newPhotos);
      } catch (error) {
        synced = false;
      }
    }
    this.setData({ saving: false });
    wx.showToast({ title: synced ? '已同步到官网' : '修改已保存', icon: synced ? 'success' : 'none' });
    this.goBack();
  },

  restoreOriginal() {
    if (!this.data.canRestore) return;
    wx.showModal({
      title: '恢复原站版本？',
      content: '这段旅行的标题、正文和相册会恢复到最初版本。当前修改将被移除。',
      confirmText: '恢复原版本', confirmColor: '#b85f4d',
      success: async (result) => {
        if (!result.confirm) return;
        try {
          content.restoreTrip(this.tripId);
          if (this.data.syncReady) await cloud.resetTrip(this.tripId);
          this.saved = true;
          wx.showToast({ title: '已恢复原版本', icon: 'success' });
          this.goBack();
        } catch (error) {
          wx.showModal({ title: '暂时无法恢复', content: error.message || '请稍后重试。', showCancel: false });
        }
      }
    });
  },

  openSync() { wx.navigateTo({ url: '/pages/settings/index' }); },

  goBack() {
    wx.navigateBack({ delta: 1, fail() { wx.reLaunch({ url: '/pages/trips/index' }); } });
  }
});
