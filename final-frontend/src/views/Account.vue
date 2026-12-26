<script setup>
import { reactive, ref, watch, onBeforeUnmount } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { api, formData, state } from '../services/api';
import FormField from '../components/FormField.vue';
import PhotoField from '../components/PhotoField.vue';
const route = useRoute();
const isRegister = route.name === 'register',
  activate = route.name === 'activate',
  forgot = route.name === 'forgot';
const a = reactive({}),
  busy = ref(false),
  step = ref(1),
  error = ref(''),
  errors = ref({}),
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
  if (isRegister && (state.verifyingSession || state.actor)) return;
  if (activate || busy.value || step.value === 3) return;
  busy.value = true;
  error.value = '';
  errors.value = {};
  try {
    if (isRegister) {
      const oversized = a.avatar?.size > 2 * 1024 * 1024;
      if (oversized) errors.value.avatar = 'Avatar không vượt quá 2MB.';
      a.name = a.name?.trim();
      a.email = a.email?.trim();
      // Keep PHP validation for the other fields without sending an oversized upload.
      await api(
        'user/register.php',
        formData({
          ...a,
          avatar: oversized ? null : a.avatar,
          preview: oversized || step.value === 1 ? 1 : 0,
        }),
      );
      if (oversized) return;
      if (step.value === 1) {
        step.value = 2;
        return;
      }
      message.value =
        'Đăng ký thành công. Email kích hoạt đã được gửi tới ' +
        a.email +
        '. Vui lòng mở liên kết trong vòng 24 giờ.';
      a.password = a.confirm = '';
      a.avatar = null;
    } else if (forgot) {
      await api('user/forgot.php', a);
      message.value =
        'Đã ghi nhận yêu cầu. Nếu email đã đăng ký, mật khẩu mới sẽ được gửi sau khi quản trị viên xác nhận.';
    } else return;
    step.value = 3;
  } catch (e) {
    Object.assign(errors.value, e.errors);
    if (!Object.keys(e.errors || {}).length) error.value = e.message;
    step.value = 1;
  } finally {
    busy.value = false;
  }
}
</script>
<template>
  <div class="auth">
    <img src="/api/web/collection/13.jpg" alt="Áo khoác mùa đông" />
    <form class="stack" novalidate @submit.prevent="submit">
      <p class="kicker">The Winter Prince</p>
      <h1 v-if="activate">Kích hoạt</h1>
      <h1 v-else-if="isRegister">{{ step === 2 ? 'Xác nhận thông tin' : 'Đăng ký' }}</h1>
      <h1 v-else-if="forgot">Quên mật khẩu</h1>
      <p v-if="activate && (busy || navigating)" role="status">Đang kích hoạt…</p>
      <template v-else>
        <p v-if="message" class="receipt">{{ message }}</p>
        <p role="alert" class="error" v-if="error">{{ error }}</p>
        <RouterLink v-if="expired" to="/register">Đăng ký lại</RouterLink>
      </template>
      <template v-if="(isRegister || forgot) && step < 3">
        <fieldset v-show="step === 1" :disabled="busy || step === 2" class="stack">
          <FormField label="Email" :error="errors.email" @clear="delete errors.email" v-slot="attrs"
            ><input
              v-bind="attrs"
              type="email"
              v-model="a.email"
              :maxlength="forgot ? 100 : undefined"
              required
              autocomplete="email"
          /></FormField>
          <template v-if="isRegister">
            <FormField
              label="Tên hiển thị"
              :error="errors.name"
              @clear="delete errors.name"
              v-slot="attrs"
              ><input v-bind="attrs" v-model="a.name" required
            /></FormField>
            <FormField
              label="Mật khẩu"
              :error="errors.password"
              @clear="delete errors.password"
              v-slot="attrs"
              ><input
                v-bind="attrs"
                type="password"
                v-model="a.password"
                autocomplete="new-password"
                required
            /></FormField>
            <small>Dùng 8–32 ký tự, có chữ và số. Chấp nhận chữ tiếng Việt, tối đa 72 byte UTF-8.</small>
            <FormField
              label="Nhập lại mật khẩu"
              :error="errors.confirm"
              @clear="delete errors.confirm"
              v-slot="attrs"
              ><input
                v-bind="attrs"
                type="password"
                v-model="a.confirm"
                autocomplete="new-password"
                required
            /></FormField>
          </template>
        </fieldset>
        <dl v-if="isRegister && step === 2" class="stack">
          <dt>Email</dt>
          <dd>{{ a.email }}</dd>
          <dt>Tên hiển thị</dt>
          <dd>{{ a.name }}</dd>
          <dt>Mật khẩu</dt>
          <dd>••••••••</dd>
          <dt>Nhập lại mật khẩu</dt>
          <dd>••••••••</dd>
        </dl>
        <PhotoField
          v-if="isRegister"
          :disabled="busy"
          :readonly="step === 2"
          :error="errors.avatar"
          @select="
            a.avatar = $event;
            delete errors.avatar;
          "
        />
        <button :disabled="busy">
          {{ isRegister ? (step === 1 ? 'Xác nhận' : 'Đăng ký') : 'Gửi yêu cầu' }}
        </button>
        <button v-if="step === 2" :disabled="busy" type="button" class="plain" @click="step = 1">
          Sửa lại
        </button>
      </template>
      <RouterLink to="/login">← Đăng nhập</RouterLink>
    </form>
  </div>
</template>
<style scoped>
dd,
.receipt {
  overflow-wrap: anywhere;
}
dd {
  margin: 0;
}
dt {
  font-weight: 600;
}
</style>
