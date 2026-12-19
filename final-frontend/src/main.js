import { createApp } from 'vue';
import { createRouter, createWebHashHistory } from 'vue-router';
import App from './App.vue';
import Shop from './views/Shop.vue';
import Login from './views/Login.vue';
import Categories from './views/Categories.vue';
import Home from './views/Home.vue';
import { state, api } from './services/api';
import './style.css';
import './details.css';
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
  scrollBehavior: () => ({ top: 0 }),
});
router.beforeEach(async (to) => {
  // Normalize only the account path. The activation query must survive the redirect.
  if (accountRoutes.includes(to.name) && to.path !== '/' + to.name) {
    return { name: to.name, query: to.query, hash: to.hash, replace: true };
  }
  try {
    const signedIn = !!state.actor;
    const session = await api('session.php');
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
        state.count = (await api('shop/cart.php')).count;
      } catch (error) {
        // A cart outage does not revoke a session verified by session.php.
        if (error.code === 401 || !state.actor) throw error;
        state.message = 'Chưa thể cập nhật số lượng trong giỏ hàng.';
      }
    }
    if (
      to.meta.role &&
      (!state.actor || (to.meta.role !== 'member' && state.actor.role !== to.meta.role))
    )
      return '/login';
  } catch (error) {
    // Without a verified session, never mount a protected view.
    state.actor = null;
    state.count = 0;
    if (error.code === 401) return to.name === 'login' ? undefined : { name: 'login', replace: true };
    state.message = 'Mất kết nối API. Kiểm tra dịch vụ PHP và MySQL.';
    if (to.meta.role || to.name === 'register') return '/login';
  }
});
createApp(App).use(router).mount('#app');
