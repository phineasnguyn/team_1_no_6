<script setup>
import { ref, onBeforeUnmount } from 'vue';
import { useRouter } from 'vue-router';
import { ShoppingBag, UserRound, LogOut, ChevronDown, ArrowUpRight } from '@lucide/vue';
import { api, state, photo, notify, sessionChanges } from './services/api';
const router = useRouter();
const menu = ref(false);
const changingSession = ref(false);
let refresh = 0;
async function sessionChanged() {
  const route = router.currentRoute.value;
  // The cart has its own buyer check and can recover in place.
  if (!route.meta.role || route.matched[0]?.path === '/cart') return;
  const turn = ++refresh;
  changingSession.value = true;
  menu.value = false;
  state.message = '';
  try {
    await router.replace({ path: '/home', force: true });
  } finally {
    if (turn === refresh) changingSession.value = false;
  }
}
sessionChanges?.addEventListener('message', sessionChanged);
onBeforeUnmount(() => sessionChanges?.removeEventListener('message', sessionChanged));
async function logout() {
  try {
    await api('logout.php', {});
    state.count = 0;
    menu.value = false;
    router.push('/login');
  } catch (e) {
    notify(e.message);
  }
}
</script>
<template>
  <div @click="menu = false" class="shell">
    <div class="ribbon">THE WINTER PRINCE <span>✳</span> HÀ NỘI &nbsp; • &nbsp; MÙA ĐÔNG 2026</div>
    <header>
      <nav>
        <RouterLink to="/">Cửa hàng</RouterLink
        ><RouterLink v-if="state.actor" to="/home">Trang chủ</RouterLink>
        <RouterLink v-else-if="$route.path === '/'" to="/register">Đăng ký</RouterLink>
      </nav>
      <RouterLink class="logo" to="/">The Winter Prince</RouterLink>
      <nav class="right">
        <RouterLink v-if="state.actor?.role === 'user'" class="line" to="/cart" aria-label="Giỏ hàng"
          ><ShoppingBag :size="19" />{{ state.count }}</RouterLink
        >

        <RouterLink class="line" to="/login" v-if="!state.actor"
          ><UserRound :size="18" /> Đăng nhập</RouterLink
        >
        <div class="account" v-else @keydown.esc="menu = false">
          <button class="plain" @click.stop="menu = !menu" :aria-expanded="menu">
            <img v-if="state.actor.avatar" class="avatar" :src="photo(state.actor.avatar)" alt="" />
            <UserRound v-else class="avatar fallback" :size="32" aria-hidden="true" />
            <span class="account-name">{{ state.actor.name }}</span>
            <ChevronDown :size="15" aria-hidden="true" />
          </button>
          <div class="dropdown" v-if="menu">
            <small>Đăng nhập · {{ state.actor.login_at }}</small>
            <template v-if="state.actor.role === 'user'"
              ><RouterLink to="/profile">My Profile · Hồ sơ</RouterLink
              ><RouterLink to="/orders">Đơn hàng của tôi</RouterLink></template
            >
            <button class="plain" @click="logout"><LogOut :size="16" />Đăng xuất</button>
          </div>
        </div>
      </nav>
    </header>
    <main>
      <RouterView
        v-if="!changingSession"
        :key="
          ['/orders', '/profile'].includes($route.matched[0]?.path)
            ? $route.path + ':' + state.actor?.role + ':' + state.actor?.id
            : ['/admin/categories', '/admin/products'].includes($route.path)
              ? $route.fullPath
              : $route.path
        "
      />
    </main>
    <div class="toast" v-if="state.message" role="status">{{ state.message }}</div>
    <footer>
      <span class="logo">The Winter Prince</span><span>Hà Nội, Việt Nam &nbsp; / &nbsp; © 2026</span
      ><RouterLink class="line" to="/">Cửa hàng <ArrowUpRight :size="16" /></RouterLink>
    </footer>
  </div>
</template>
<style scoped>
.account-name {
  max-width: min(20vw, 12rem);
}
</style>
