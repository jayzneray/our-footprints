const assert = require('node:assert/strict');
const test = require('node:test');

let handler = null;
global.wx = {
  onNeedPrivacyAuthorization(fn) { handler = fn; }
};
let currentPage = null;
global.getCurrentPages = () => (currentPage ? [currentPage] : []);

const privacy = require('../utils/privacy.js');

test('隐私授权：触发时让当前页面展示弹窗，同意后按按钮 id resolve', () => {
  privacy.setup();
  assert.ok(handler, '应注册 onNeedPrivacyAuthorization');
  let shown = 0;
  currentPage = { showPrivacyModal() { shown += 1; } };
  let result = null;
  handler((r) => { result = r; });
  assert.strictEqual(shown, 1, '应展示一次弹窗');
  assert.strictEqual(privacy.hasPending(), true);
  privacy.settle(true, 'privacy-agree');
  assert.deepStrictEqual(result, { event: 'agree', buttonId: 'privacy-agree' });
  assert.strictEqual(privacy.hasPending(), false);
});

test('隐私授权：拒绝时 resolve disagree，接口不会永久挂起', () => {
  let result = null;
  handler((r) => { result = r; });
  privacy.settle(false);
  assert.deepStrictEqual(result, { event: 'disagree', buttonId: 'privacy-agree' });
  assert.strictEqual(privacy.hasPending(), false);
});

test('隐私授权：没有可展示弹窗的页面时自动收尾，不阻塞接口', () => {
  currentPage = null;
  let result = null;
  handler((r) => { result = r; });
  assert.deepStrictEqual(result, { event: 'disagree', buttonId: 'privacy-agree' });
  assert.strictEqual(privacy.hasPending(), false);
});

test('隐私授权：重复 settle 不会重复 resolve', () => {
  let calls = 0;
  handler(() => { calls += 1; });
  privacy.settle(true, 'privacy-agree');
  privacy.settle(true, 'privacy-agree');
  assert.strictEqual(calls, 1);
});
