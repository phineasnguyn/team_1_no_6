<script setup>
import ZoomPhoto from '../components/ZoomPhoto.vue';
import { onMounted, reactive, ref } from 'vue';
import { api, photo, notify } from '../services/api';
import { pagedList } from '../services/pagination';
import Pager from '../components/Pager.vue';
const url = 'admin/users.php',
  f = reactive({ q: '', status: '', per_page: 10 }),
  data = ref({}),
  err = ref(''),
  labels = ['Chưa kích hoạt', 'Hoạt động', 'Bị khóa'],
  actions = { lock: 'Khóa', unlock: 'Mở khóa', reset: 'Cấp lại mật khẩu', delete: 'Xóa' };
const read = pagedList(url);
async function load(page = 1, refresh = false) {
  data.value = {};
  try {
    err.value = '';
    const result = await read(refresh ? null : { ...f, reset: f.reset ? 1 : '' }, page);
    if (result) data.value = result;
  } catch (e) {
    err.value = e.message;
  }
}
const resetting = ref(false),
  receipt = ref('');
async function act(u, action) {
  const reset = action === 'reset';
  const prompt = reset
    ? 'Cấp lại mật khẩu cho ' + u.email + '? Mật khẩu mới sẽ được gửi qua email.'
    : actions[action] + ' ' + u.email + '?';
  if (resetting.value || !window.confirm(prompt)) return;
  receipt.value = '';
  if (reset) resetting.value = true;
  err.value = '';
  try {
    await api(url, { id: u.id, action });
    if (reset) receipt.value = 'Đã gửi mật khẩu mới tới ' + u.email + '.';
    else notify(actions[action] + ' thành công');
    if (data.value.pagination) await load(data.value.pagination.page, true);
  } catch (e) {
    if (reset && [404, 409].includes(e.code)) {
      notify(e.message);
      if (data.value.pagination) await load(data.value.pagination.page, true);
    } else err.value = e.message;
  } finally {
    if (reset) resetting.value = false;
  }
}
onMounted(() => load());
</script>
<template>
  <section class="wrap">
    <RouterLink to="/home">← Quản trị</RouterLink>
    <h1>Người dùng</h1>
    <p v-if="receipt" role="status">{{ receipt }}</p>
    <form class="filters" @submit.prevent="load()">
      <input v-model="f.q" placeholder="Email hoặc tên" aria-label="Email hoặc tên" /><select
        v-model="f.status"
        aria-label="Trạng thái"
      >
        <option value="">Tất cả</option>
        <option v-for="(s, i) in labels" :key="i" :value="i">{{ s }}</option></select
      ><label class="line"><input type="checkbox" v-model="f.reset" /> Yêu cầu reset</label
      ><button>Tìm kiếm</button>
    </form>
    <p v-if="err" class="error" role="alert">{{ err }}</p>
    <p>{{ data.pagination?.total }} tài khoản</p>
    <div class="table">
      <table>
        <thead>
          <tr>
            <th>Ảnh</th>
            <th>Khách hàng</th>
            <th>Trạng thái</th>
            <th>Ngày tạo</th>
            <th>Xử lý</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="u in data.items" :key="u.id">
            <td>
              <ZoomPhoto v-if="u.avatar" :src="photo(u.avatar)" :alt="u.name" /><span v-else>{{
                u.name[0]
              }}</span>
            </td>
            <td>
              {{ u.name }}<br /><small>{{ u.email }}</small>
            </td>
            <td>
              {{ labels[u.status]
              }}<small v-if="u.reset_requested && u.status === 2"
                ><br />Chờ mở khóa để cấp lại mật khẩu</small
              >
            </td>
            <td>{{ u.created.slice(0, 16) }}</td>
            <td>
              <button
                class="plain"
                :disabled="resetting"
                v-if="u.status"
                @click="act(u, u.status === 1 ? 'lock' : 'unlock')"
              >
                {{ u.status === 1 ? 'Khóa' : 'Mở khóa' }}
              </button>
              <button
                class="plain"
                v-if="u.reset_requested && u.status === 1"
                :disabled="resetting"
                @click="act(u, 'reset')"
              >
                Cấp lại mật khẩu
              </button>
              <button class="plain" :disabled="resetting" @click="act(u, 'delete')">Xóa</button>
            </td>
          </tr>
        </tbody>
      </table>
    </div>
    <Pager
      :p="data.pagination"
      @page="load"
      @size="
        (n) => {
          f.per_page = n;
          load();
        }
      "
    />
  </section>
</template>
