const cloud = require('../../utils/cloud');

Page({
  data: { envId: '', key: '', configured: false, busy: false, message: '' },

  onLoad() {
    const current = cloud.config();
    this.setData({ envId: current.envId, key: current.key, configured: !!current.envId });
  },

  onInput(event) {
    const field = event.currentTarget.dataset.field;
    if (['envId', 'key'].includes(field)) this.setData({ [field]: event.detail.value });
  },

  async connect() {
    if (this.data.busy) return;
    this.setData({ busy: true, message: '' });
    try {
      await cloud.saveConfig(this.data.envId, this.data.key);
      this.setData({ configured: true, busy: false });
      wx.showToast({ title: '已连接', icon: 'success' });
    } catch (error) {
      this.setData({ busy: false, message: error.message || '连接失败' });
    }
  },

  async synchronize() {
    if (this.data.busy) return;
    this.setData({ busy: true, message: '' });
    try {
      await cloud.synchronizeAll();
      this.setData({ busy: false });
      wx.showToast({ title: '同步完成', icon: 'success' });
    } catch (error) {
      this.setData({ busy: false, message: error.message || '同步失败' });
    }
  },

  disable() {
    cloud.clearConfig();
    this.setData({ envId: '', key: '', configured: false, message: '' });
    wx.showToast({ title: '已关闭同步', icon: 'none' });
  }
});
