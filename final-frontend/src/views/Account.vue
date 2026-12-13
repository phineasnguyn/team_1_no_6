<script setup>
import { computed, reactive, ref, onMounted } from 'vue';
import { useRoute } from 'vue-router';
import { api, formData } from '../services/api';
import PhotoField from '../components/PhotoField.vue';
const route = useRoute();
const isRegister = computed(() => route.path === '/register'),
  activate = route.path === '/activate';
const a = reactive({}),
  busy = ref(false),
  step = ref(1),
  error = ref(''),
  message = ref('');
async function submit() {
  busy.value = true;
  error.value = '';
  try {
    if (activate) {
      await api('user/activate.php?token=' + encodeURIComponent(route.query.token || ''));
      message.value = 'Kích hoạt thành công. Bạn có thể đăng nhập.';
    } else if (isRegister.value) {
      await api('user/register.php', formData({ ...a, preview: step.value === 1 ? 1 : 0 }));
      if (step.value === 1) {
        step.value = 2;
        return;
      }
      message.value = 'Kiểm tra email và mở liên kết kích hoạt trong 24 giờ.';
    } else {
      await api('user/forgot.php', a);
      message.value =
        'Đã ghi nhận yêu cầu. Nếu email đã đăng ký, mật khẩu mới sẽ được gửi sau khi quản trị viên xác nhận.';
    }
    step.value = 3;
  } catch (e) {
    error.value = e.message;
    step.value = 1;
  } finally {
    busy.value = false;
  }
}
onMounted(() => {
  if (activate) submit();
});
</script>
<template>
  <div class="auth">
    <img src="/api/web/collection/13.jpg" alt="Áo khoác mùa đông" />
    <form class="stack" @submit.prevent="submit">
      <p class="kicker">The Winter Prince</p>
      <h1>
        {{
          activate
            ? 'Kích hoạt'
            : isRegister
              ? step === 2
                ? 'Xác nhận thông tin'
                : 'Đăng ký'
              : 'Quên mật khẩu'
        }}
      </h1>
      <p v-if="message">{{ message }}</p>
      <p role="alert" class="error" v-if="error">{{ error }}</p>
      <template v-if="!activate && step < 3">
        <fieldset :disabled="step === 2" class="stack">
          <label
            >Email<input type="email" v-model="a.email" maxlength="100" required autocomplete="email"
          /></label>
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
      <RouterLink v-if="activate && error" to="/register">Đăng ký lại</RouterLink>
      <RouterLink to="/login">← Đăng nhập</RouterLink>
    </form>
  </div>
</template>
