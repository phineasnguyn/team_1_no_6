import { createApp } from 'vue';
import { createRouter, createWebHashHistory } from 'vue-router';
import App from './App.vue';
import Shop from './views/Shop.vue';
import Login from './views/Login.vue';
import Categories from './views/Categories.vue';
import Home from './views/Home.vue';
import { state, api } from './services/api';
import './style.css';
const routes = [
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
  try {
    await api('session.php');
    if (state.actor?.role === 'admin' && to.name === 'login') {
      return '/home';
    }
    if (
      to.meta.role &&
      (!state.actor || (to.meta.role !== 'member' && state.actor.role !== to.meta.role))
    )
      return '/login';
  } catch {
    // Without a verified session, never mount a protected view.
    state.actor = null;
    state.count = 0;
    state.message = 'Mất kết nối API. Kiểm tra dịch vụ PHP và MySQL.';
    if (to.meta.role) return '/login';
  }
});
createApp(App).use(router).mount('#app');
