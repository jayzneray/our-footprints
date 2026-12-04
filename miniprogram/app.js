const cloud = require('./utils/cloud');
const privacy = require('./utils/privacy');

App({
  onLaunch() {
    privacy.setup();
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
