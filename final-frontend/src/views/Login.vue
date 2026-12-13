<script setup>
import { ref, reactive } from 'vue';
import { useRouter, useRoute } from 'vue-router';
import { api, state } from '../services/api';
const a = reactive({ login: '', password: '' }),
  error = ref(''),
  busy = ref(false),
  router = useRouter(),
  route = useRoute();
async function submit() {
  busy.value = true;
  try {
    await api('login.php', a);
    router.push(
      state.actor.role === 'user' && route.query.shop
        ? { path: '/', query: JSON.parse(sessionStorage.getItem('filters') || '{}') }
        : '/home',
    );
  } catch (e) {
    error.value = e.message;
    a.password = '';
  } finally {
    busy.value = false;
  }
}
</script>
<template>
  <div class="auth">
    <img src="/api/web/collection/0.jpg" alt="Áo khoác xanh trong bộ sưu tập mùa đông" />
    <form @submit.prevent="submit" class="stack">
      <p class="kicker">The Winter Prince</p>
      <h1>Đăng nhập</h1>
      <label
        >Email hoặc tên quản trị<input required minlength="4" autocomplete="username" v-model="a.login"
      /></label>
      <label
        >Mật khẩu<input
          required
          minlength="6"
          type="password"
          autocomplete="current-password"
          v-model="a.password"
      /></label>
      <p class="error" role="alert" v-if="error">{{ error }}</p>
      <button :disabled="busy">Đăng nhập</button>
      <div class="heading">
        <RouterLink to="/forgot">Quên mật khẩu?</RouterLink
        ><RouterLink to="/register">Đăng ký ↗</RouterLink>
      </div>
    </form>
  </div>
</template>
