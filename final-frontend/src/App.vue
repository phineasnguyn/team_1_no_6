<script setup>
import { useRouter } from 'vue-router';
import { ArrowUpRight } from '@lucide/vue';
import SiteHeader from './components/SiteHeader.vue';
import { api, state, notify } from './services/api';
const router = useRouter();
async function logout() {
  const token = state.csrf;
  const current = () => token === state.csrf;
  try {
    if (!(await api('logout.php', {}, current))) return;
    state.count = 0;

    router.push('/login');
  } catch (e) {
    if (current()) notify(e.message);
  }
}
</script>
<template>
  <div v-show="!state.verifyingSession" class="shell">
    <SiteHeader @logout="logout" />
    <main :class="{ 'admin-space': $route.meta.role === 'admin' }">
      <RouterView
        v-if="!state.changingSession"
        :key="
          ['/orders', '/profile'].includes($route.matched[0]?.path)
            ? $route.path + ':' + state.actor?.role + ':' + state.actor?.id
            : $route.matched[0]?.path === '/admin/categories' || $route.path === '/admin/products'
              ? $route.fullPath
              : $route.path
        "
      />
    </main>
    <div class="toast" v-if="state.message" role="status">{{ state.message }}</div>
    <footer>
      <span class="logo">The Winter Prince</span><span>Hà Nội, Việt Nam &nbsp; / &nbsp; © 2026</span
      ><RouterLink class="line" to="/?page=1">Cửa hàng <ArrowUpRight :size="16" /></RouterLink>
    </footer>
  </div>
</template>
