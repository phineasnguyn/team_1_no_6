import { createApp } from 'vue';
import { createRouter, createWebHashHistory } from 'vue-router';
import App from './App.vue';
import Shop from './views/Shop.vue';
import Login from './views/Login.vue';
import Categories from './views/Categories.vue';
import Home from './views/Home.vue';
import { state, api, notify, sessionChanges } from './services/api';
import './style.css';
import './details.css';
import './nordic.css';
import './commerce.css';
import './selection.css';
import Account from './views/Account.vue';
import Users from './views/Users.vue';
import Products from './views/Products.vue';
import Cart from './views/Cart.vue';
import Orders from './views/Orders.vue';
import Profile from './views/Profile.vue';
const accountRoutes = ['register', 'activate', 'forgot'];
const routes = [
  { path: '/admin/report', component: () => import('./views/Report.vue'), meta: { role: 'admin' } },
  { path: '/orders', component: Orders, meta: { role: 'user' } },
  { path: '/profile', component: Profile, meta: { role: 'user' } },
  ...accountRoutes.map((name) => ({ name, path: '/' + name, component: Account })),
  { path: '/cart', component: Cart, meta: { role: 'user' } },
  { path: '/admin/products', component: Products, meta: { role: 'admin' } },
  { path: '/admin/users', component: Users, meta: { role: 'admin' } },
  { path: '/admin/orders', component: Orders, meta: { role: 'admin' } },
  { path: '/', component: Shop },
  { path: '/login', name: 'login', component: Login },
  { path: '/home', component: Home, meta: { role: 'member' } },
  { path: '/admin/categories', component: Categories, meta: { role: 'admin' } },
  { path: '/:catchAll(.*)', redirect: '/' },
];
const router = createRouter({
  history: createWebHashHistory(),
  routes,
  scrollBehavior: (to, from) => (to.fullPath === from.fullPath ? false : { top: 0 }),
});
let navigation = 0;
// A session change can arrive before Shop mounts or while a filter URL is pending.
let pending;
router.afterEach((to) => {
  if (pending !== to) return;
  pending = undefined;
  state.checkingShop = false;
  state.changingSession = false;
  state.verifyingSession = false;
});
function sessionChanged(event) {
  const current = router.currentRoute.value;
  const to = pending ?? current;
  const shop = to.matched[0]?.path === '/';
  const cart = to.matched[0]?.path === '/cart';
  // A mounted Cart verifies its own buyer. During navigation it cannot hear the signal yet.
  if (cart && !pending && event.type !== 'pageshow') return;
  const register = to.name === 'register';
  if (register || (!shop && (event.type !== 'message' || event.data === 'credentials'))) {
    if (!register && !to.meta.role && !current.meta.role) return;
    // Hide the shell until the last guard settles. Keep the current form mounted.
    state.verifyingSession = true;
    return router.replace({ path: to.path, query: to.query, hash: to.hash, force: true });
  }
  if (shop || cart) {
    state.changingSession = !!current.meta.role;
    state.checkingShop = true;
    state.actor = null;
    state.count = 0;
    state.message = '';
    // On focus alone keep the draft until PHP confirms whether the session changed.
    if (event.type === 'message') state.csrf = '';
    // Reuse the guard for the latest requested destination, including its filters.
    return router.replace({ path: to.path, query: to.query, hash: to.hash, force: true });
  }
  if (!to.meta.role && !current.meta.role) return;
  state.changingSession = true;
  state.message = '';
  return router.replace({ path: '/home', force: true });
}
if (sessionChanges) sessionChanges.addEventListener('message', sessionChanged);
else window.addEventListener('focus', sessionChanged);
window.addEventListener('pageshow', (event) => {
  if (event.persisted) sessionChanged(event);
});
router.beforeEach(async (to) => {
  pending = to;
  state.checkingShop = to.matched[0]?.path === '/' || router.currentRoute.value.path === '/';
  const turn = ++navigation;
  const current = () => turn === navigation;
  // Normalize only the account path. The activation query must survive the redirect.
  if (accountRoutes.includes(to.name) && to.path !== '/' + to.name) {
    return { name: to.name, query: to.query, hash: to.hash, replace: true };
  }
  try {
    const prev = state.actor;
    const previousToken = state.csrf;
    const signedIn = !!prev;
    const session = await api('session.php', undefined, current);
    if (!current()) return;
    if (!session?.csrf) throw Error('Invalid session');
    const same = prev?.id === state.actor?.id && prev?.role === state.actor?.role;
    // Two different guest sessions both have a null actor. Do not share a registration draft.
    if (to.name === 'register' && !state.actor && previousToken !== state.csrf) {
      state.changingSession = true;
    }
    if (state.verifyingSession && !same && to.name !== 'register') {
      state.changingSession = true;
      state.message = '';
      state.count = 0;
      return state.actor ? '/home' : '/login';
    }
    if ((signedIn || session.revoked) && !state.actor) {
      state.count = 0;
      if (to.name !== 'login') return { name: 'login', replace: true };
    }
    if (to.name === 'register' && state.actor) {
      return state.actor.role === 'user' ? '/profile' : '/home';
    }
    if (state.actor?.role === 'admin' && (to.name === 'login' || to.meta.role === 'user')) {
      return '/home';
    }
    state.count = 0;
    if (state.actor?.role === 'user') {
      try {
        const cart = await api('shop/cart.php', undefined, current);
        if (!current()) return;
        state.count = cart.count;
      } catch (error) {
        // A cart outage does not revoke a session verified by session.php.
        if (!current()) return;
        if (error.code === 403 || error.code === 401 || !state.actor) throw error;
        notify('Chưa thể cập nhật số lượng trong giỏ hàng.');
      }
    }
    if (
      to.meta.role &&
      (!state.actor || (to.meta.role !== 'member' && state.actor.role !== to.meta.role))
    )
      return '/login';
  } catch (error) {
    if (!current()) return;
    // Without a verified session, never mount a protected view.
    state.actor = null;
    state.csrf = '';
    state.count = 0;
    if (error.code === 401) return to.name === 'login' ? undefined : { name: 'login', replace: true };
    notify('Mất kết nối API. Kiểm tra dịch vụ PHP và MySQL.');
    if (to.meta.role || to.name === 'register') return '/login';
  }
});
createApp(App).use(router).mount('#app');
