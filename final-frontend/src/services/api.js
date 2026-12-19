import { reactive } from 'vue';
export const state = reactive({ actor: null, csrf: '', message: '', count: 0 });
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
  if (!result.success) {
    if (res.status === 401 && path !== 'login.php' && state.actor) {
      state.actor = null;
      state.count = 0;
      location.hash = '/login';
      await api('session.php');
    }
    throw Object.assign(Error(result.message), { errors: result.errors, code: res.status });
  }
  if (result.data?.csrf) {
    state.actor = result.data.actor;
    state.csrf = result.data.csrf;
    if (path === 'login.php' || path === 'logout.php') sessionChanges?.postMessage('changed');
  }
  return result.data;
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
