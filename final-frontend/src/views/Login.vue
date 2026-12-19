<script setup>
import { ref, reactive, nextTick } from 'vue';
import { useRouter, useRoute } from 'vue-router';
import { api, state } from '../services/api';
const a = reactive({ login: '', password: '' }),
  error = ref(''),
  errors = ref({}),
  busy = ref(false),
  router = useRouter(),
  route = useRoute();
function clearError(field) {
  delete errors.value[field];
  error.value = '';
}
function showInputErrors() {
  // A native constraint can block the request while the other field is whitespace.
  const login = a.login.trim();
  if (!login) errors.value.login = 'Hãy nhập login id';
  else if ([...login].length < 4) errors.value.login = 'Hãy nhập login id tối thiểu 4 ký tự';
  else if ([...login].length > 100) errors.value.login = 'Login id không được vượt quá 100 ký tự.';

  if (!a.password.trim()) errors.value.password = 'Hãy nhập password';
  else if ([...a.password].length < 6) errors.value.password = 'Hãy nhập mật khẩu tối thiểu 6 ký tự';
}
async function showFailure(form) {
  a.password = '';
  await nextTick();
  form.elements.namedItem(errors.value.login ? 'login' : 'password').focus();
}
async function submit({ currentTarget: form }) {
  if (busy.value) return;
  error.value = '';
  errors.value = {};
  if (!form.checkValidity()) {
    showInputErrors();
    return showFailure(form);
  }
  busy.value = true;
  try {
    await api('login.php', a);
    router.push(
      state.actor.role === 'user' && route.query.shop
        ? { path: '/', query: JSON.parse(sessionStorage.getItem('filters') || '{}') }
        : '/home',
    );
  } catch (e) {
    errors.value = e.errors || {};
    if (!errors.value.login && !errors.value.password) error.value = e.message;
    return showFailure(form);
  } finally {
    busy.value = false;
  }
}
</script>
<template>
  <div class="auth">
    <img src="/api/web/collection/0.jpg" alt="Áo khoác xanh trong bộ sưu tập mùa đông" />
    <form novalidate @submit.prevent="submit" class="stack">
      <p class="kicker">The Winter Prince</p>
      <h1>Đăng nhập</h1>
      <p class="error" role="alert" v-if="error">{{ error }}</p>
      <div class="login-field">
        <label for="login-id">Email hoặc tên quản trị</label>
        <span v-if="errors.login" id="login-error" role="alert">{{ errors.login }}</span>
        <input
          id="login-id"
          name="login"
          autocomplete="username"
          v-model="a.login"
          required
          minlength="4"
          :disabled="busy"
          :aria-invalid="errors.login ? 'true' : undefined"
          :aria-describedby="errors.login ? 'login-error' : undefined"
          @input="clearError('login')"
        />
      </div>
      <div class="login-field">
        <label for="login-password">Mật khẩu</label>
        <span v-if="errors.password" id="password-error" role="alert">{{ errors.password }}</span>
        <input
          id="login-password"
          name="password"
          type="password"
          autocomplete="current-password"
          v-model="a.password"
          required
          minlength="6"
          :disabled="busy"
          :aria-invalid="errors.password ? 'true' : undefined"
          :aria-describedby="errors.password ? 'password-error' : undefined"
          @input="clearError('password')"
        />
      </div>
      <button :disabled="busy">Đăng nhập</button>
      <div class="heading">
        <RouterLink to="/forgot">Quên mật khẩu?</RouterLink
        ><RouterLink to="/register">Đăng ký ↗</RouterLink>
      </div>
    </form>
  </div>
</template>
