const notesStore = require('../../utils/notes');
const content = require('../../utils/content');
const dateUtils = require('../../utils/date');
const tabSwipe = require('../../utils/tabSwipe');

Page({
  data: {
    notes: [],
    query: '',
    resultCount: 0,
    totalCount: 0,
    loadError: ''
  },

  onShow() { this.loadNotes(); },

  loadNotes() {
    try {
      const tripTitles = {};
      content.listTrips().forEach((trip) => { tripTitles[trip.id] = trip.title; });
      this.allNotes = notesStore.listNotes().map((note) => ({
        ...note,
        dateLabel: dateUtils.displayDate(note.date),
        tripTitle: tripTitles[note.tripId] || '',
        photos: note.photos.map((photo) => ({ ...photo, error: false }))
      }));
      this.setData({ totalCount: this.allNotes.length, loadError: '' });
      this.applyFilters();
    } catch (error) {
      this.allNotes = [];
      this.setData({ notes: [], resultCount: 0, totalCount: 0, loadError: error.message || '随记读取失败' });
    }
  },

  applyFilters() {
    const q = this.data.query.trim().toLocaleLowerCase();
    const result = (this.allNotes || []).filter((note) =>
      !q || `${note.date} ${note.location} ${note.text} ${note.tripTitle}`.toLocaleLowerCase().includes(q));
    this.setData({ notes: result, resultCount: result.length });
  },

  onSearchInput(event) { this.setData({ query: event.detail.value }); this.applyFilters(); },
  clearSearch() { this.setData({ query: '' }); this.applyFilters(); },
  createNote() { wx.navigateTo({ url: '/pages/notes/editor' }); },
  openSettings() { wx.navigateTo({ url: '/pages/settings/index' }); },
  onTabTouchStart(event) { tabSwipe.start(this, event); },
  onTabTouchEnd(event) { tabSwipe.end(this, event, 2); },

  editNote(event) {
    const id = event.currentTarget.dataset.id;
    if (id) wx.navigateTo({ url: `/pages/notes/editor?id=${encodeURIComponent(id)}` });
  },

  openTrip(event) {
    const id = event.currentTarget.dataset.id;
    if (id) wx.navigateTo({ url: `/pages/trip/detail?id=${encodeURIComponent(id)}` });
  },

  previewPhoto(event) {
    const noteIndex = Number(event.currentTarget.dataset.noteIndex);
    const photoIndex = Number(event.currentTarget.dataset.photoIndex);
    const note = this.data.notes[noteIndex];
    if (!note || !note.photos[photoIndex]) return;
    wx.previewImage({ current: note.photos[photoIndex].path, urls: note.photos.map((photo) => photo.path) });
  },

  onPhotoError(event) {
    const noteIndex = Number(event.currentTarget.dataset.noteIndex);
    const photoIndex = Number(event.currentTarget.dataset.photoIndex);
    this.setData({ [`notes[${noteIndex}].photos[${photoIndex}].error`]: true });
  },

  onShareAppMessage() { return { title: '随记｜留标', path: '/pages/notes/index' }; }
});
