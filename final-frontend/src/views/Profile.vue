<script setup>
import { ref } from 'vue';
import { state, api, photo, formData, notify } from '../services/api';
import PhotoField from '../components/PhotoField.vue';
const name = ref(state.actor?.name),
  avatar = ref(),
  credentials = ref({}),
  error = ref(''),
  busy = ref(false),
  instance = ref(0);
async function save(change) {
  busy.value = true;
  error.value = '';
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
    notify(change ? 'Đã đổi mật khẩu.' : 'Đã cập nhật hồ sơ.');
  } catch (e) {
    error.value = e.message;
  } finally {
    busy.value = false;
  }
}
</script>
<template>
  <section class="wrap" v-if="state.actor">
    <RouterLink to="/home">← Trang chủ</RouterLink>
    <h1>Hồ sơ</h1>
    <p role="alert" class="error" v-if="error">{{ error }}</p>
    <div class="pair">
      <form class="panel stack" @submit.prevent="save(false)">
        <h2>Thông tin tài khoản</h2>
        <label>Email<input :value="state.actor.email" readonly /></label>
        <label>Tên hiển thị<input v-model.trim="name" maxlength="50" required /></label>
        <PhotoField :key="instance" :src="photo(state.actor.avatar)" @select="avatar = $event" />
        <button :disabled="busy">Cập nhật hồ sơ</button>
      </form>
      <form class="panel stack" @submit.prevent="save(true)">
        <h2>Đổi mật khẩu</h2>
        <label
          >Mật khẩu hiện tại<input
            v-model="credentials.current"
            required
            type="password"
            autocomplete="current-password"
        /></label>
        <label
          >Mật khẩu mới<input
            v-model="credentials.password"
            required
            minlength="8"
            maxlength="32"
            type="password"
            autocomplete="new-password"
        /></label>
        <small>Dùng 8–32 ký tự, gồm cả chữ và số.</small>
        <label
          >Nhập lại mật khẩu mới<input
            v-model="credentials.confirm"
            required
            type="password"
            autocomplete="new-password"
        /></label>
        <button :disabled="busy">Đổi mật khẩu</button>
      </form>
    </div>
  </section>
</template>
