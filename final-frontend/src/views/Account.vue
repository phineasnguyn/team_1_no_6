<script setup>
import { reactive, ref, watch, onBeforeUnmount } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { api, formData } from '../services/api';
import PhotoField from '../components/PhotoField.vue';
const route = useRoute();
const isRegister = route.name === 'register',
  activate = route.name === 'activate',
  forgot = route.name === 'forgot';
const a = reactive({}),
  busy = ref(false),
  step = ref(1),
  error = ref(''),
  emailError = ref(''),
  message = ref('');
const expired = ref(false);
const navigating = ref(false);

if (activate) {
  // A new hash can arrive before the router finishes checking the session.
  const syncAddress = () => {
    navigating.value = window.location.hash.slice(1) !== route.fullPath;
  };
  window.addEventListener('hashchange', syncAddress);
  onBeforeUnmount(() => window.removeEventListener('hashchange', syncAddress));
  // Normalizing an alias can finish on the same fullPath without another hashchange.
  const stopSync = useRouter().afterEach(syncAddress);
  onBeforeUnmount(stopSync);

  watch(
    () => (Object.keys(route.query).some((key) => key.startsWith('token[')) ? null : route.query.token),
    async (token, _previous, onCleanup) => {
      if (route.name !== 'activate') return;
      let current = true;
      onCleanup(() => {
        current = false;
      });
      message.value = '';
      error.value = '';
      expired.value = false;
      busy.value = true;
      try {
        if (typeof token !== 'string' || !/^[a-f0-9]{64}$/.test(token)) {
          error.value = 'Liên kết kích hoạt không hợp lệ hoặc đã được sử dụng.';
          return;
        }
        await api('user/activate.php?token=' + encodeURIComponent(token));
        if (current) message.value = 'Kích hoạt tài khoản thành công. Bạn có thể đăng nhập.';
      } catch (e) {
        if (!current) return;
        expired.value = e.code === 410;
        error.value =
          expired.value || e.code === 422
            ? e.message
            : 'Không thể kết nối để kích hoạt tài khoản. Vui lòng thử lại.';
      } finally {
        if (current) busy.value = false;
      }
    },
    { immediate: true },
  );
}

async function submit() {
  // The URL may already have changed while the router is verifying the next session.
  if (window.location.hash.slice(1) !== route.fullPath) return;
  if (activate || busy.value || step.value === 3) return;
  busy.value = true;
  error.value = '';
  emailError.value = '';
  try {
    if (isRegister) {
      await api('user/register.php', formData({ ...a, preview: step.value === 1 ? 1 : 0 }));
      if (step.value === 1) {
        step.value = 2;
        return;
      }
      message.value = 'Kiểm tra email và mở liên kết kích hoạt trong 24 giờ.';
    } else if (forgot) {
      await api('user/forgot.php', a);
      message.value =
        'Đã ghi nhận yêu cầu. Nếu email đã đăng ký, mật khẩu mới sẽ được gửi sau khi quản trị viên xác nhận.';
    } else return;
    step.value = 3;
  } catch (e) {
    if (forgot && e.errors?.email) emailError.value = e.errors.email;
    else error.value = e.message;
    step.value = 1;
  } finally {
    busy.value = false;
  }
}
</script>
<template>
  <div class="auth">
    <img src="/api/web/collection/13.jpg" alt="Áo khoác mùa đông" />
    <form class="stack" :novalidate="forgot" @submit.prevent="submit">
      <p class="kicker">The Winter Prince</p>
      <h1 v-if="activate">Kích hoạt</h1>
      <h1 v-else-if="isRegister">{{ step === 2 ? 'Xác nhận thông tin' : 'Đăng ký' }}</h1>
      <h1 v-else-if="forgot">Quên mật khẩu</h1>
      <p v-if="activate && (busy || navigating)" role="status">Đang kích hoạt…</p>
      <template v-else>
        <p v-if="message">{{ message }}</p>
        <p role="alert" class="error" v-if="error">{{ error }}</p>
        <RouterLink v-if="expired" to="/register">Đăng ký lại</RouterLink>
      </template>
      <template v-if="(isRegister || forgot) && step < 3">
        <fieldset :disabled="step === 2" class="stack">
          <div class="login-field">
            <label for="account-email">Email</label>
            <span v-if="emailError" id="forgot-error" role="alert">{{ emailError }}</span>
            <input
              id="account-email"
              type="email"
              v-model="a.email"
              maxlength="100"
              required
              autocomplete="email"
              :disabled="forgot && busy"
              :aria-invalid="emailError ? 'true' : undefined"
              :aria-describedby="emailError ? 'forgot-error' : undefined"
              @input="emailError = ''"
            />
          </div>
          <template v-if="isRegister">
            <label>Tên hiển thị<input v-model="a.name" maxlength="50" required /></label>
            <label
              >Mật khẩu<input
                type="password"
                minlength="8"
                maxlength="32"
                v-model="a.password"
                autocomplete="new-password"
                required
            /></label>
            <label
              >Nhập lại mật khẩu<input
                type="password"
                v-model="a.confirm"
                autocomplete="new-password"
                required
            /></label>
            <PhotoField @select="a.avatar = $event" />
          </template>
        </fieldset>
        <button :disabled="busy">
          {{ isRegister ? (step === 1 ? 'Xác nhận' : 'Đăng ký') : 'Gửi yêu cầu' }}
        </button>
        <button v-if="step === 2" type="button" class="plain" @click="step = 1">Sửa lại</button>
      </template>
      <RouterLink to="/login">← Đăng nhập</RouterLink>
    </form>
  </div>
</template>
