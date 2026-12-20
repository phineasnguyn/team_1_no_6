<script setup>
import { reactive, ref, watch, nextTick, onBeforeUnmount } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { pagedList } from '../services/pagination';
import Pager from '../components/Pager.vue';
import { api, notify, price, params } from '../services/api';
const url = 'admin/order.php',
  route = useRoute(),
  router = useRouter();
const read = pagedList(url);
let listPage = 1;
const dateErrors = ref({});
const labels = { 1: 'Mới đặt', 2: 'Đang giao', 3: 'Hoàn tất', 9: 'Đã hủy' };
const f = reactive({ per_page: 10 }),
  statuses = ref(['1', '2']);
const data = ref({}),
  order = ref(null),
  err = ref(''),
  busy = ref(false),
  loading = ref(false);
const dialog = ref(null),
  confirmation = ref(null),
  note = ref('');
let version = 0;
let waitingForRoute = false;
const atRoute = () => window.location.hash.slice(1) === route.fullPath;
const current = (request) => request === version && atRoute();
function closeDialog() {
  dialog.value?.close();
  confirmation.value = null;
  note.value = '';
}
function resetView() {
  version++;
  closeDialog();
  busy.value = false;
  loading.value = true;
  order.value = null;
  data.value = {};
  err.value = '';
}
// The URL can change while the navigation guard is still checking the session.
function onHashChange() {
  if (!atRoute()) {
    waitingForRoute = true;
    resetView();
  } else if (waitingForRoute) {
    load();
  }
}
window.addEventListener('hashchange', onHashChange);
onBeforeUnmount(() => {
  version++;
  window.removeEventListener('hashchange', onHashChange);
});
async function load(page = listPage) {
  waitingForRoute = false;
  resetView();
  const request = version;
  const id = route.query.id;
  try {
    dateErrors.value = {};
    if (id !== undefined && (typeof id !== 'string' || !/^[1-9]\d*$/.test(id))) {
      throw Error('Mã đơn hàng không hợp lệ.');
    }
    const result = id
      ? await api(url + '?' + params({ id }))
      : await read({ ...f, status: statuses.value.join(',') || 'all' }, page, () => current(request));
    if (!current(request)) return;
    if (id) {
      if (String(result.id) !== id) throw Error('Chi tiết không khớp mã đơn hàng.');
      order.value = result;
    } else {
      data.value = result;
      listPage = result.pagination.page;
    }
  } catch (e) {
    if (!current(request)) return;
    if (e.code === 404) {
      notify(e.message);
      router.replace(route.path);
    } else {
      err.value = e.message;
      dateErrors.value = e.errors ?? {};
    }
  } finally {
    if (current(request)) loading.value = false;
  }
}
watch(
  () => route.fullPath,
  () => load(),
  { immediate: true },
);
async function open(action) {
  if (busy.value || loading.value || !atRoute() || !order.value) return;
  const { id, status } = order.value;
  const request = version;
  confirmation.value = { id, status, action, request };
  note.value = '';
  await nextTick();
  if (current(request) && confirmation.value) dialog.value.showModal();
}
async function change() {
  if (busy.value || loading.value || !dialog.value?.open || !confirmation.value) return;
  const { id, status, action, request } = confirmation.value;
  if (
    !current(request) ||
    id !== order.value?.id ||
    status !== order.value.status ||
    String(id) !== route.query.id
  ) {
    closeDialog();
    return;
  }
  busy.value = true;
  try {
    const result = await api(url, { id, status, action, note: note.value, cancel_reason: note.value });
    if (!current(request)) return;
    notify(result.mail_sent ? 'Đã cập nhật đơn và gửi email.' : 'Đã cập nhật đơn. Chưa gửi được email.');
  } catch (e) {
    if (!current(request)) return;
    notify(e.message);
  }
  await load();
}
</script>
<template>
  <section class="wrap">
    <RouterLink :to="$route.query.id !== undefined ? $route.path : '/home'"
      >← {{ $route.query.id !== undefined ? 'Về danh sách' : 'Trang chủ' }}</RouterLink
    >
    <p v-if="loading">Đang tải đơn hàng…</p>
    <p v-if="err" id="order-error" class="error" role="alert">{{ err }}</p>
    <template v-if="!loading && $route.query.id === undefined"
      ><h1>Đơn hàng</h1>
      <form class="stack" @submit.prevent="load(1)">
        <div class="filters">
          <input
            type="search"
            v-model="f.q"
            placeholder="Mã đơn, email, tên, SĐT"
            aria-label="Tìm đơn"
          />
          <label
            >Từ ngày<input
              type="date"
              v-model="f.from"
              :aria-invalid="!!dateErrors.from"
              :aria-describedby="dateErrors.from ? 'order-error' : undefined" /></label
          ><label
            >Đến ngày<input
              type="date"
              v-model="f.to"
              :aria-invalid="!!dateErrors.to"
              :aria-describedby="dateErrors.to ? 'order-error' : undefined"
          /></label>
          <button>Tìm đơn</button>
        </div>
        <div class="line">
          <label class="tick" v-for="(label, k) in labels" :key="k"
            ><input type="checkbox" v-model="statuses" :value="k" />{{ label }}</label
          >
        </div>
      </form>
      <p v-if="data.pagination">
        {{ data.pagination?.total }} đơn · Tổng tiền (trừ đơn hủy) {{ price(data.amount || 0) }}
      </p>
      <div class="table">
        <table>
          <thead>
            <tr>
              <th>Mã đơn</th>
              <th>Ngày đặt</th>
              <th>Khách hàng</th>
              <th>Người nhận</th>
              <th>Số SP</th>
              <th>Tổng tiền</th>
              <th>Trạng thái</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="o in data.items" :key="o.id">
              <td>
                <RouterLink :to="{ query: { id: o.id } }">{{ o.order_code }}</RouterLink>
              </td>
              <td>{{ o.created.slice(0, 16) }}</td>
              <td>{{ o.name }}<br />{{ o.email }}</td>
              <td>{{ o.receiver_name }}<br />{{ o.phone }}</td>
              <td>{{ o.units }}</td>
              <td>{{ price(o.total_amount) }}</td>
              <td>
                <span :class="'status s' + o.status">{{ labels[o.status] }}</span>
              </td>
              <td><RouterLink :to="{ query: { id: o.id } }">Chi tiết ↗</RouterLink></td>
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
            load(1);
          }
        "
    /></template>
    <template v-else-if="order">
      <div class="heading">
        <h1>{{ order.order_code }}</h1>
        <span :class="'status s' + order.status">{{ labels[order.status] }}</span>
      </div>
      <p>{{ order.created }} · {{ order.name }} · {{ order.email }}</p>
      <p>Giao tới {{ order.receiver_name }} · {{ order.phone }} · {{ order.address }}</p>
      <p v-if="order.note">{{ order.note }}</p>
      <p v-if="order.cancel_reason">
        {{ order.cancelled_by === 2 ? 'Cửa hàng' : 'Khách hàng' }} đã hủy · {{ order.cancel_reason }}
      </p>
      <div class="table">
        <table>
          <thead>
            <tr>
              <th>Sản phẩm</th>
              <th>Đơn giá</th>
              <th>Số lượng</th>
              <th>Thành tiền</th>
              <th>Tồn kho</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="p in order.items" :key="p.id">
              <td>{{ p.product_name }}</td>
              <td>{{ price(p.price) }}</td>
              <td>{{ p.quantity }}</td>
              <td>{{ price(p.price * p.quantity) }}</td>
              <td>{{ p.stock }}</td>
            </tr>
          </tbody>
        </table>
      </div>
      <div class="heading">
        <h2>{{ price(order.total_amount) }}</h2>
        <div class="line" v-if="order.status <= 2">
          <button @click="open('next')">
            {{ order.status === 1 ? 'Xác nhận giao hàng' : 'Hoàn tất' }}</button><button
            class="outline"
            @click="open('cancel')"
          >
            Hủy đơn
          </button>
        </div>
      </div>
      <h2>Lịch sử trạng thái</h2>
      <p v-for="(event, i) in order.history" :key="i">
        {{ event.created }} · {{ event.actor }} · {{ labels[event.from_status] || '—' }} →
        <b>{{ labels[event.to_status] }}</b> {{ event.note }}
      </p>
      <dialog ref="dialog" @cancel="closeDialog">
        <form @submit.prevent="change" class="stack">
          <h2>
            {{ confirmation?.action === 'cancel' ? 'Hủy đơn' : labels[order.status + 1] }} ·
            {{ order.order_code }}
          </h2>
          <label
            >{{ confirmation?.action === 'cancel' ? 'Lý do hủy' : 'Ghi chú'
            }}<textarea
              v-model.trim="note"
              maxlength="255"
              :required="confirmation?.action === 'cancel'"
            ></textarea>
          </label>
          <div class="line">
            <button class="outline" type="button" @click="closeDialog">Quay lại</button
            ><button :disabled="busy">
              {{ confirmation?.action === 'cancel' ? 'Xác nhận hủy' : 'Xác nhận' }}
            </button>
          </div>
        </form>
      </dialog>
    </template>
  </section>
</template>
