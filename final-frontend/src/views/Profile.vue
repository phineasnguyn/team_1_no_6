<script setup>
import { reactive, ref, watch } from 'vue';
import { useRouter } from 'vue-router';
import { state, api, photo, formData } from '../services/api';
import PhotoField from '../components/PhotoField.vue';
import FormField from '../components/FormField.vue';

const router = useRouter();
const name = ref(state.actor?.name);
const avatar = ref(null);
const credentials = ref({});
const busy = ref(false);
const instance = ref(0);
const feedback = () => reactive({ errors: {}, error: '', success: '' });
const info = feedback();
const security = feedback();
// Invalidate only the password form on rotation. The name and selected photo belong to the same user.
watch(
  () => state.csrf,
  () => {
    credentials.value = {};
    security.errors = {};
    security.error = security.success = '';
  },
  { flush: 'sync' },
);
const fields = [
  ['current', 'Mật khẩu hiện tại'],
  ['password', 'Mật khẩu mới'],
  ['confirm', 'Nhập lại mật khẩu mới'],
];

function clear(form, key) {
  delete form.errors[key];
  form.error = form.success = '';
}
async function save(change) {
  if (busy.value || state.verifyingSession) return;
  const route = router.currentRoute.value;
  const token = state.csrf;
  const form = change ? security : info;
  busy.value = true;
  form.errors = {};
  form.error = form.success = '';
  if (!change && avatar.value?.size > 2 * 1024 * 1024) {
    form.errors.avatar = 'Avatar không vượt quá 2MB.';
    busy.value = false;
    return;
  }
  try {
    await api(
      'user/profile.php',
      change
        ? { ...credentials.value, action: 'password' }
        : formData({ name: name.value, avatar: avatar.value }),
    );
    if (change) credentials.value = {};
    else {
      avatar.value = null;
      name.value = state.actor.name;
      instance.value++;
    }
    form.success = change ? 'Đã đổi mật khẩu.' : 'Đã cập nhật hồ sơ.';
  } catch (e) {
    if (token !== state.csrf) return;
    if (e.code === 403 && router.currentRoute.value === route && !state.verifyingSession) {
      // A missed signal must not leave the next manual submission using the same stale token.
      state.verifyingSession = true;
      await router.replace({ path: route.path, query: route.query, hash: route.hash, force: true });
      form.error =
        token === state.csrf ? e.message : 'Phiên đã thay đổi. Vui lòng kiểm tra thông tin rồi gửi lại.';
    } else if (e.code === 422 && Object.keys(e.errors || {}).length) form.errors = e.errors;
    else form.error = e.message;
  } finally {
    busy.value = false;
  }
}
</script>
<template>
  <section class="wrap" v-if="state.actor">
    <RouterLink to="/home">← Trang chủ</RouterLink>
    <h1>Hồ sơ</h1>
    <div class="pair">
      <form class="panel stack" novalidate @submit.prevent="save(false)">
        <h2>Thông tin tài khoản</h2>
        <label>Email<input :value="state.actor.email" readonly /></label>
        <FormField
          label="Tên hiển thị"
          :error="info.errors.name"
          @clear="clear(info, 'name')"
          v-slot="attrs"
        >
          <input v-bind="attrs" v-model="name" required :disabled="busy" />
        </FormField>
        <PhotoField
          :key="instance"
          :disabled="busy"
          :error="info.errors.avatar"
          :src="photo(state.actor.avatar)"
          @select="
            avatar = $event;
            clear(info, 'avatar');
          "
        />
        <p v-if="info.error" role="alert" class="error">{{ info.error }}</p>
        <p v-if="info.success" role="status">{{ info.success }}</p>
        <button :disabled="busy">Cập nhật hồ sơ</button>
      </form>
      <form class="panel stack" novalidate @submit.prevent="save(true)">
        <h2>Đổi mật khẩu</h2>
        <FormField
          v-for="[key, label] of fields"
          :key="key"
          :label="label"
          :error="security.errors[key]"
          @clear="clear(security, key)"
          v-slot="attrs"
        >
          <input
            v-bind="attrs"
            v-model="credentials[key]"
            type="password"
            :autocomplete="key === 'current' ? 'current-password' : 'new-password'"
            required
            :disabled="busy"
          />
        </FormField>
        <small>Dùng 8–32 ký tự, có chữ và số. Chấp nhận chữ tiếng Việt, tối đa 72 byte UTF-8.</small>
        <p v-if="security.error" role="alert" class="error">{{ security.error }}</p>
        <p v-if="security.success" role="status">{{ security.success }}</p>
        <button :disabled="busy">Đổi mật khẩu</button>
      </form>
    </div>
  </section>
</template>
