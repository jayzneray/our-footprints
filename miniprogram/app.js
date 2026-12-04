const cloud = require('./utils/cloud');

App({
  onLaunch() {
    if (!cloud.configured()) return;
    cloud.init();
    cloud.synchronizeAll().catch((error) => {
      console.warn('[footprints sync]', error.message || error);
    });
  },

  synchronize() {
    return cloud.synchronizeAll();
  }
});
