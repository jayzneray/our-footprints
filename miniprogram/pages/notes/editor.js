const notesStore = require('../../utils/notes');
const content = require('../../utils/content');
const dateUtils = require('../../utils/date');
const privacy = require('../../utils/privacy');
const MAX_PHOTOS = 3;

Page({
  data: {
    id: '', date: '', location: '', text: '', tripId: '', tripIndex: 0,
    tripNames: ['不关联旅行'], photos: [], today: '', saving: false, adding: false,
    privacyVisible: false
  },

  onLoad(options) {
    const id = options.id || '';
    const today = dateUtils.todayLocal();
    this.noteId = id || notesStore.createNoteId();
    this.originalPhotos = [];
    this.newPhotos = [];
    this.saved = false;
    this.tripChoices = [{ id: '', title: '不关联旅行' }]
      .concat(content.listTrips().map((trip) => ({ id: trip.id, title: trip.title })));
    this.setData({ id, today, date: today, tripNames: this.tripChoices.map((trip) => trip.title) });
    wx.setNavigationBarTitle({ title: id ? '编辑随记' : '写随记' });
    if (id) this.loadNote(id, today);
    else if (options.trip) this.prefillTrip(options.trip, today);
  },

  loadNote(id, today) {
    try {
      const note = notesStore.getNote(id);
      if (!note) {
        wx.showModal({ title: '没有找到这篇随记', content: '它可能已经被删除。', showCancel: false, success: () => this.goBack() });
        return;
      }
      this.originalPhotos = note.photos.map((photo) => ({ ...photo }));
      this.setData({
        date: note.date || today,
        location: note.location,
        text: note.text,
        tripId: note.tripId,
        tripIndex: Math.max(0, this.tripChoices.findIndex((trip) => trip.id === note.tripId)),
        photos: note.photos.map((photo) => ({ ...photo, error: false }))
      });
    } catch (error) {
      wx.showModal({ title: '暂时无法编辑', content: error.message || '随记读取失败，请重试。', showCancel: false, success: () => this.goBack() });
    }
  },

  prefillTrip(tripId, today) {
    const trip = content.getTrip(tripId) || this.tripChoices.find((item) => item.id === tripId);
    const tripIndex = Math.max(0, this.tripChoices.findIndex((item) => item.id === tripId));
    const source = content.getTrip(tripId);
    this.setData({
      tripId: trip ? tripId : '',
      tripIndex,
      date: source && /^\d{4}-\d{2}-\d{2}$/.test(source.start || '') ? source.start : today,
      location: source ? (source.routeLabel || source.countries.join('、')) : ''
    });
  },

  onUnload() { if (!this.saved) notesStore.removeUnusedPhotos(this.newPhotos || []); },

  onFieldInput(event) {
    const field = event.currentTarget.dataset.field;
    if (['location', 'text'].includes(field)) this.setData({ [field]: event.detail.value });
  },

  onDateChange(event) { this.setData({ date: event.detail.value }); },

  onTripChange(event) {
    const tripIndex = Number(event.detail.value);
    this.setData({ tripIndex, tripId: this.tripChoices[tripIndex].id });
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
    if (remaining <= 0) { wx.showToast({ title: '每篇随记最多 3 张', icon: 'none' }); return; }
    this.setData({ adding: true });
    wx.chooseMedia({
      count: remaining,
      mediaType: ['image'],
      sourceType: ['album', 'camera'],
      sizeType: ['compressed'],
      camera: 'back',
      success: async (result) => {
        wx.showLoading({ title: '正在保存照片', mask: true });
        try {
          const saved = await notesStore.savePhotos(result.tempFiles || [], this.noteId);
          this.newPhotos = this.newPhotos.concat(saved.photos);
          this.setData({ photos: this.data.photos.concat(saved.photos.map((photo) => ({ ...photo, error: false }))), adding: false });
          wx.hideLoading();
          if (saved.failures) wx.showModal({ title: '部分照片未添加', content: `${saved.failures} 张照片未能保存，其余照片已添加。`, showCancel: false });
          else if (saved.photos.length) wx.showToast({ title: `已添加 ${saved.photos.length} 张`, icon: 'none' });
        } catch (error) {
          this.setData({ adding: false }); wx.hideLoading();
          wx.showModal({ title: '照片未能保存', content: '已填写的内容仍在当前页面，请重试。', showCancel: false });
        }
      },
      fail: (error) => {
        this.setData({ adding: false });
        if (!error.errMsg || !error.errMsg.includes('cancel')) wx.showToast({ title: '未能打开相册，请检查隐私授权', icon: 'none' });
      }
    });
  },

  removePhoto(event) {
    const id = event.currentTarget.dataset.id;
    this.setData({ photos: this.data.photos.filter((photo) => photo.id !== id) });
  },

  previewPhoto(event) {
    const index = Number(event.currentTarget.dataset.index);
    if (!this.data.photos[index]) return;
    wx.previewImage({ current: this.data.photos[index].path, urls: this.data.photos.map((photo) => photo.path) });
  },

  onPhotoError(event) { this.setData({ [`photos[${Number(event.currentTarget.dataset.index)}].error`]: true }); },

  saveNote() {
    if (this.data.saving || this.data.adding) return;
    if (!this.data.text.trim() && !this.data.photos.length) {
      wx.showToast({ title: '写一句，或添加一张照片', icon: 'none' });
      return;
    }
    this.setData({ saving: true });
    try {
      const note = notesStore.upsertNote({
        id: this.noteId,
        date: this.data.date || dateUtils.todayLocal(),
        location: this.data.location.trim(),
        text: this.data.text.trim(),
        tripId: this.data.tripId,
        photos: this.data.photos
      });
      const kept = new Set(note.photos.map((photo) => photo.path));
      const removed = this.originalPhotos.filter((photo) => !kept.has(photo.path));
      this.saved = true;
      notesStore.removeUnusedPhotos(removed);
      wx.showToast({ title: '随记已保存', icon: 'success' });
      this.goBack();
    } catch (error) {
      this.setData({ saving: false });
      wx.showModal({ title: '保存失败', content: `${error.message || '微信暂时无法保存'}。内容仍保留在当前页面，请重试。`, showCancel: false });
    }
  },

  deleteNote() {
    if (!this.data.id) return;
    wx.showModal({
      title: '删除这篇随记？',
      content: '正文和未被其他随记引用的本机照片将被移除，此操作无法撤销。',
      confirmText: '删除', confirmColor: '#b85f4d',
      success: (result) => {
        if (!result.confirm) return;
        try {
          notesStore.deleteNote(this.noteId);
          this.saved = true;
          wx.showToast({ title: '已删除', icon: 'success' });
          this.goBack();
        } catch (error) { wx.showModal({ title: '删除失败', content: error.message || '请重试。', showCancel: false }); }
      }
    });
  },

  goBack() { wx.navigateBack({ delta: 1, fail() { wx.switchTab({ url: '/pages/notes/index' }); } }); }
});
