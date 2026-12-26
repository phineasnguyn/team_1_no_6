import { reactive } from 'vue';
export const state = reactive({
  actor: null,
  csrf: '',
  message: '',
  count: 0,
  verifyingSession: false,
  changingSession: false,
  checkingShop: false,
});
let timer;
export function notify(message) {
  state.message = message;
  clearTimeout(timer);
  timer = setTimeout(() => (state.message = ''), 4200);
}
export const price = (n) => new Intl.NumberFormat('vi-VN').format(n) + ' ₫';
export const photo = (name) =>
  name ? '/api/web/' + (/^\d+\.jpg$/.test(name) ? 'collection/' : 'avatar/') + name : '';
// Broadcast only a signal. Each tab must ask PHP who owns the current session.
export const sessionChanges =
  typeof BroadcastChannel === 'function' ? new BroadcastChannel('winter-session') : null;
export async function api(path, body, accept = () => true) {
  const sessionToken = state.csrf;
  const headers = { Accept: 'application/json' };
  let opts = { headers, credentials: 'same-origin' };
  if (body !== undefined) {
    headers['X-CSRF-Token'] = state.csrf;
    opts.method = 'POST';
    if (body instanceof FormData) opts.body = body;
    else {
      headers['Content-Type'] = 'application/json';
      opts.body = JSON.stringify(body);
    }
  }
  const res = await fetch('/api/' + path, opts);
  if (!res.headers.get('content-type')?.includes('application/json'))
    throw Error('Máy chủ chưa sẵn sàng. Vui lòng thử lại.');
  const result = await res.json();
  if (!accept()) return;
  const sessionState = res.headers.get('X-Session-State');
  const revoked = sessionState === 'revoked';
  const lostSession =
    state.actor && (sessionState === 'guest' || (res.status === 401 && path !== 'login.php'));
  // Even a successful public GET can be the first request after a lock.
  if (path !== 'session.php' && sessionToken === state.csrf && (revoked || lostSession)) {
    state.actor = null;
    state.count = 0;
    location.hash = '/login';
    await api('session.php', undefined, accept);
    throw Object.assign(Error('Phiên đã thay đổi. Vui lòng đăng nhập lại.'), { code: 401 });
  }
  if (!result.success) {
    throw Object.assign(Error(result.message), { errors: result.errors, code: res.status });
  }
  if (
    path === 'user/profile.php' &&
    (sessionToken !== state.csrf || result.data?.actor?.id !== state.actor?.id)
  ) {
    throw Error('Phiên đã thay đổi. Vui lòng tải lại hồ sơ.');
  }
  if (result.data?.csrf) {
    state.actor = result.data.actor;
    state.csrf = result.data.csrf;
    if (
      path === 'user/profile.php' &&
      body?.action === 'password' &&
      sessionToken !== result.data.csrf
    ) {
      sessionChanges?.postMessage('credentials');
    }
    if (path === 'login.php' || path === 'logout.php') sessionChanges?.postMessage('changed');
  }
  return path === 'session.php' && revoked ? { ...result.data, revoked: true } : result.data;
}
export function formData(object) {
  const data = new FormData();
  for (const [k, v] of Object.entries(object)) if (v !== null && v !== undefined) data.append(k, v);
  return data;
}
export function params(values) {
  return new URLSearchParams(
    Object.entries(values).filter(([, v]) => v !== '' && v !== undefined && v !== null),
  ).toString();
}
