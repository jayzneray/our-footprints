/**
 * 微信《隐私保护指引》授权。
 *
 * wx.chooseMedia（相册 / 相机）属于隐私接口：真机上用户未同意指引时，
 * 微信会挂起接口并触发 wx.onNeedPrivacyAuthorization，需要页面展示自定义
 * 弹窗，用户点击 open-type="agreePrivacyAuthorization" 的按钮后再 resolve，
 * 被挂起的接口才会继续执行。开发者工具默认跳过这一步，所以模拟器一直正常。
 *
 * 平台侧仍需在公众平台配置《用户隐私保护指引》并声明相册/相机，
 * 否则本模块不会被触发（行为与旧版一致，不会造成回归）。
 */
let pendingResolve = null;

function supported() {
  return typeof wx !== 'undefined' && typeof wx.onNeedPrivacyAuthorization === 'function';
}

/** app.js onLaunch 调用一次，注册全局监听 */
function setup() {
  if (!supported()) return;
  wx.onNeedPrivacyAuthorization((resolve) => {
    pendingResolve = resolve;
    const stack = typeof getCurrentPages === 'function' ? getCurrentPages() : [];
    const page = stack[stack.length - 1];
    if (page && typeof page.showPrivacyModal === 'function') {
      page.showPrivacyModal();
      return;
    }
    // 没有可承载弹窗的页面时不让接口永久挂起
    settle(false);
  });
}

/**
 * 页面弹窗按钮调用。buttonId 必须与 wxml 里
 * open-type="agreePrivacyAuthorization" 按钮的 id 一致。
 */
function settle(agree, buttonId) {
  const resolve = pendingResolve;
  pendingResolve = null;
  if (resolve) resolve({ event: agree ? 'agree' : 'disagree', buttonId: buttonId || 'privacy-agree' });
}

function hasPending() { return !!pendingResolve; }

module.exports = { setup, settle, hasPending, supported };
