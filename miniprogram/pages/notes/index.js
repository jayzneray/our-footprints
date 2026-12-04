const notesStore = require('../../utils/notes');
const content = require('../../utils/content');
const backup = require('../../utils/backup');
const dateUtils = require('../../utils/date');
const tabSwipe = require('../../utils/tabSwipe');

Page({
  data: {
    notes: [],
    query: '',
    scope: 'all',
    resultCount: 0,
    totalCount: 0,
    showBackup: false,
    loadError: ''
  },

  onShow() { this.loadNotes(); },

  onPullDownRefresh() { this.loadNotes(); wx.stopPullDownRefresh(); },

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
    const result = (this.allNotes || []).filter((note) => {
      if (this.data.scope === 'linked' && !note.tripId) return false;
      if (this.data.scope === 'unlinked' && note.tripId) return false;
      return !q || `${note.date} ${note.location} ${note.text} ${note.tripTitle}`.toLocaleLowerCase().includes(q);
    });
    this.setData({ notes: result, resultCount: result.length });
  },

  onSearchInput(event) { this.setData({ query: event.detail.value }); this.applyFilters(); },
  clearSearch() { this.setData({ query: '' }); this.applyFilters(); },
  setScope(event) { this.setData({ scope: event.currentTarget.dataset.value }); this.applyFilters(); },
  toggleBackup() { this.setData({ showBackup: !this.data.showBackup }); },
  createTrip() { wx.navigateTo({ url: '/pages/trip/editor' }); },
  createNote() { wx.navigateTo({ url: '/pages/notes/editor' }); },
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

  exportMarkdown() { this.exportFile('md'); },
  exportJson() { this.exportFile('json'); },

  exportFile(format) {
    try {
      const data = backup.createBackup();
      const content = format === 'md' ? backup.markdown(data) : JSON.stringify(data, null, 2);
      const fileName = `our-footprints-${new Date().toISOString().slice(0, 10)}.${format}`;
      const filePath = `${wx.env.USER_DATA_PATH}/${fileName}`;
      wx.getFileSystemManager().writeFileSync(filePath, content, 'utf8');
      if (typeof wx.shareFileMessage === 'function') {
        wx.shareFileMessage({
          filePath,
          fileName,
          success() { wx.showToast({ title: '备份文件已分享', icon: 'success' }); },
          fail: (error) => {
            if (error.errMsg && error.errMsg.includes('cancel')) {
              wx.showToast({ title: '文件已保存，未分享', icon: 'none' });
              return;
            }
            this.copyFallback(content, '当前环境不能分享文件');
          }
        });
      } else this.copyFallback(content, '当前环境不支持文件分享');
    } catch (error) {
      wx.showModal({ title: '导出失败', content: error.message || '微信暂时无法写入备份文件，请重试。', showCancel: false });
    }
  },

  copyFallback(content, reason) {
    wx.setClipboardData({
      data: content,
      success() {
        wx.showModal({ title: '备份内容已复制', content: `${reason}，已将完整内容复制到剪贴板，可粘贴到文件传输助手或文本文件保存。JSON 不包含照片文件本身。`, showCancel: false });
      },
      fail() {
        wx.showModal({ title: '备份已保存但未分享', content: `${reason}。文件已保存在微信本机存储中，请稍后重试分享。`, showCancel: false });
      }
    });
  },

  importJson() {
    if (typeof wx.chooseMessageFile !== 'function') {
      wx.showModal({ title: '当前环境不能导入', content: '请在手机微信中，先把 JSON 备份发到文件传输助手，再从聊天文件中选择。', showCancel: false });
      return;
    }
    wx.chooseMessageFile({
      count: 1,
      type: 'file',
      extension: ['json'],
      success: (result) => {
        const file = result.tempFiles && result.tempFiles[0];
        if (!file) return;
        try {
          const content = wx.getFileSystemManager().readFileSync(file.path || file.tempFilePath, 'utf8');
          const data = backup.validateBackup(JSON.parse(content));
          wx.showModal({
            title: '导入并合并备份？',
            content: `备份包含 ${data.trips.length} 段本机旅行、${(data.contributions || []).length} 段原旅行补充、${data.notes.length} 篇随记。同 ID 记录会更新，不会删除现有内容。JSON 不携带照片文件。`,
            confirmText: '导入',
            success: (modal) => {
              if (!modal.confirm) return;
              try {
                const result = backup.importBackup(data);
                this.loadNotes();
                wx.showToast({ title: `已导入 ${result.tripCount + result.contributionCount + result.noteCount} 条`, icon: 'success' });
              } catch (error) {
                wx.showModal({ title: '导入失败', content: error.message || '备份暂时无法写入，请重试。', showCancel: false });
              }
            }
          });
        } catch (error) {
          wx.showModal({ title: '无法读取备份', content: error instanceof SyntaxError ? 'JSON 文件格式有误，请选择未修改过的备份文件。' : (error.message || '文件读取失败。'), showCancel: false });
        }
      },
      fail: (error) => {
        if (!error.errMsg || !error.errMsg.includes('cancel')) wx.showModal({ title: '未能打开聊天文件', content: '请先把 JSON 备份发到文件传输助手，再重试导入。', showCancel: false });
      }
    });
  },

  onShareAppMessage() { return { title: '记录｜留标', path: '/pages/notes/index' }; }
});
