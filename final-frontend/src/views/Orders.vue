<script setup>
import { reactive, ref, watch, nextTick, onBeforeUnmount } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { pagedList } from '../services/pagination';
import Pager from '../components/Pager.vue';
import { api, notify, price, params } from '../services/api';
const admin = useRoute().meta.role === 'admin';
const url = admin ? 'admin/order.php' : 'shop/orders.php',
  route = useRoute(),
  router = useRouter();
const read = pagedList(url);
const labels = { 1: 'Mới đặt', 2: 'Đang giao', 3: 'Hoàn tất', 9: 'Đã hủy' };
const f = reactive({ per_page: 10 }),
  statuses = ref(admin ? ['1', '2'] : []);
const chosen = ref(''),
  reason = ref(''),
  reasons = ['Đặt nhầm', 'Muốn đổi sản phẩm', 'Muốn đổi địa chỉ', 'Tìm được giá tốt hơn', 'Khác'];
const data = ref({}),
  order = ref(null),
  err = ref(''),
  dateErrors = ref({}),
  loading = ref(false),
  busy = ref(false);
const dialog = ref(null),
  confirmation = ref(null),
  reasonError = ref(''),
  note = ref('');
let version = 0;
let listPage = 1;
let pendingCancel;
let waitingForRoute = false;
const atRoute = () => window.location.hash.slice(1) === route.fullPath;
const current = (request) => request === version && atRoute();

function closeDialog() {
  dialog.value?.close();
  confirmation.value = null;
  note.value = '';
  reason.value = '';
  reasonError.value = '';
}
function resetView() {
  version++;
  closeDialog();
  busy.value = false;
  loading.value = true;
  order.value = null;
  data.value = {};
  err.value = '';
  dateErrors.value = {};
}
// A pasted hash or Back can precede the router's asynchronous session check.
function onHashChange() {
  if (!atRoute()) {
    waitingForRoute = true;
    pendingCancel = null;
    resetView();
  } else if (waitingForRoute) {
    // Back can cancel a pending navigation without changing route.fullPath.
    load();
  }
}
window.addEventListener('hashchange', onHashChange);
onBeforeUnmount(() => {
  version++;
  window.removeEventListener('hashchange', onHashChange);
});
function startCancel(id) {
  pendingCancel = id;
  router.push({ query: { id } });
}
async function load(page = listPage) {
  waitingForRoute = false;
  resetView();
  const request = version;
  const id = route.query.id;
  const autoCancel = pendingCancel;
  pendingCancel = null;
  try {
    if (id !== undefined && (typeof id !== 'string' || !/^[1-9]\d*$/.test(id))) {
      throw Error('Mã đơn hàng không hợp lệ.');
    }
    const result = id
      ? await api(url + '?' + params({ id }))
      : await read(
          { ...f, status: (admin ? statuses.value.join(',') : chosen.value) || 'all' },
          page,
          () => current(request),
        );
    if (!current(request)) return;
    if (id) {
      if (String(result.id) !== id) throw Error('Chi tiết không khớp mã đơn hàng.');
      order.value = result;
    } else {
      listPage = result.pagination?.page ?? 1;
      data.value = result;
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
  if (order.value && autoCancel === order.value.id) {
    if (order.value.status !== 1) {
      notify('Đơn hàng đã được cửa hàng xử lý, không thể hủy.');
      return router.replace(route.path);
    }
    await nextTick();
    if (current(request)) open('cancel', true);
  }
}
watch(
  () => route.fullPath,
  () => load(),
  { immediate: true },
);
async function open(action, fromList = false) {
  if (loading.value || busy.value || !atRoute() || !order.value) return;
  const { id, status } = order.value;
  const request = version;
  confirmation.value = { id, status, action, request, fromList };
  await nextTick();
  if (current(request) && confirmation.value) dialog.value.showModal();
}
// Match PHP cancellationReason and mb_strlen. HTML maxlength counts UTF-16 code units.
const blank = (char) => char === '\0' || /[\s\u0085\u200b]/u.test(char);
function cleanReason(text) {
  let first = 0,
    end = text.length;
  while (first < end && blank(text[first])) first++;
  while (end > first && blank(text[end - 1])) end--;
  return text.slice(first, end);
}
function reasonLengthError(text) {
  return Array.from(cleanReason(text)).length > 255 ? 'Lý do hủy không được vượt quá 255 ký tự.' : '';
}
async function change() {
  if (busy.value || loading.value || !dialog.value?.open || !confirmation.value) return;
  const { id, status, action, request, fromList } = confirmation.value;
  if (
    !current(request) ||
    id !== order.value?.id ||
    status !== order.value.status ||
    String(id) !== route.query.id
  ) {
    closeDialog();
    return;
  }
  const customReason = action === 'cancel' && (admin || reason.value === 'Khác');
  if (customReason) {
    note.value = cleanReason(note.value);
    reasonError.value = reasonLengthError(note.value);
    if (reasonError.value) return;
    if (!note.value) {
      reasonError.value = 'Vui lòng nhập lý do hủy.';
      return;
    }
  }
  busy.value = true;
  let refreshList = fromList;
  try {
    const result = await api(admin ? url : 'shop/order_cancel.php', {
      id,
      status,
      action,
      note: admin ? note.value : '',
      cancel_reason: admin ? note.value : reason.value,
      reason_detail: !admin && customReason ? note.value : '',
    });
    if (!current(request)) return;
    notify(result.mail_sent ? 'Đã cập nhật đơn và gửi email.' : 'Đã cập nhật đơn. Chưa gửi được email.');
  } catch (e) {
    if (!current(request)) return;
    const message = e.errors?.[admin ? 'cancel_reason' : 'reason_detail'];
    if (customReason && e.code === 422 && message) {
      if (dialog.value?.open) reasonError.value = message;
      busy.value = false;
      return;
    }
    notify(e.message);
    refreshList = fromList && (e.code === 409 || e.code === 404);
  }
  if (refreshList) {
    closeDialog();
    await router.replace(route.path);
    // The route watcher refreshes the retained page unless navigation was cancelled.
    if (!current(request)) return;
  }
  await load();
}
</script>
<template>
  <section class="wrap orders" :class="{ 'my-orders': !admin }">
    <RouterLink :to="$route.query.id !== undefined ? $route.path : '/home'"
      >←
      {{ $route.query.id !== undefined ? 'Về danh sách' : admin ? 'Quản trị' : 'Trang chủ' }}</RouterLink
    >
    <p v-if="loading">Đang tải đơn hàng…</p>
    <p v-if="err" id="order-error" class="error" role="alert">{{ err }}</p>
    <template v-if="$route.query.id === undefined"
      ><h1>{{ admin ? 'Đơn hàng' : 'Đơn hàng của tôi' }}</h1>
      <label v-if="!admin"
        >Trạng thái<select v-model="chosen" @change="load(1)">
          <option value="">Tất cả</option>
          <option v-for="(label, k) in labels" :key="k" :value="k">{{ label }}</option>
        </select></label
      >
      <form v-if="admin" class="stack" @submit.prevent="load(1)">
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
      <p v-if="!loading && !err">
        {{ data.pagination?.total }} đơn · Tổng tiền (trừ đơn hủy)
        <strong class="order-amount">{{ price(data.amount || 0) }}</strong>
      </p>
      <div v-if="!loading && !err" class="table order-list">
        <table>
          <thead>
            <tr>
              <th>Mã đơn</th>
              <th>Ngày đặt</th>
              <th v-if="admin">Khách hàng</th>
              <th v-if="admin">Người nhận</th>
              <th>Số SP</th>
              <th>Tổng tiền</th>
              <th>Trạng thái</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="o in data.items" :key="o.id">
              <td data-label="Mã đơn">
                <RouterLink :to="{ query: { id: o.id } }">{{ o.order_code }}</RouterLink>
              </td>
              <td data-label="Ngày đặt">{{ o.created.slice(0, 16) }}</td>
              <td v-if="admin">{{ o.name }}<br />{{ o.email }}</td>
              <td v-if="admin">{{ o.receiver_name }}<br />{{ o.phone }}</td>
              <td data-label="Số SP">{{ o.units }}</td>
              <td data-label="Tổng tiền">{{ price(o.total_amount) }}</td>
              <td>
                <span :class="'status s' + o.status">{{ labels[o.status] }}</span>
              </td>
              <td>
                <RouterLink :to="{ query: { id: o.id } }">Chi tiết ↗</RouterLink
                ><button v-if="!admin && o.status === 1" class="plain" @click="startCancel(o.id)">
                  Hủy đơn
                </button>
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
      <div class="table item-lines">
        <table>
          <thead>
            <tr>
              <th>Sản phẩm</th>
              <th>Đơn giá</th>
              <th>Số lượng</th>
              <th>Thành tiền</th>
              <th v-if="admin">Tồn kho</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="p in order.items" :key="p.id">
              <td>
                {{ p.product_name }}
                <span v-if="p.size_code" class="size-tag">Cỡ {{ p.size_code }}</span>
              </td>
              <td data-label="Đơn giá">{{ price(p.price) }}</td>
              <td data-label="Số lượng">{{ p.quantity }}</td>
              <td data-label="Thành tiền">{{ price(p.price * p.quantity) }}</td>
              <td v-if="admin" data-label="Tồn kho">{{ p.stock }}</td>
            </tr>
          </tbody>
        </table>
      </div>
      <div class="heading">
        <h2>{{ price(order.total_amount) }}</h2>
        <div class="line" v-if="order.status === 1 || (admin && order.status === 2)">
          <button v-if="admin" :disabled="busy" @click="open('next')">
            {{ order.status === 1 ? 'Xác nhận giao hàng' : 'Hoàn tất' }}</button><button
            class="outline"
            :disabled="busy"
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
        <form v-if="confirmation" @submit.prevent="change" class="stack">
          <h2>
            {{ confirmation.action === 'cancel' ? 'Hủy đơn' : labels[confirmation.status + 1] }} ·
            {{ order.order_code }}
          </h2>
          <label v-if="!admin"
            >Lý do hủy<select
              required
              v-model="reason"
              :disabled="busy"
              @change="reasonError = $event.target.value === 'Khác' ? reasonLengthError(note) : ''"
            >
              <option disabled value="">Chọn lý do</option>
              <option v-for="r in reasons" :key="r">{{ r }}</option>
            </select></label
          >
          <label v-if="admin || reason === 'Khác'"
            >{{ confirmation.action === 'cancel' ? 'Lý do hủy' : 'Ghi chú'
            }}<textarea
              v-model.trim="note"
              :disabled="busy"
              :maxlength="confirmation.action === 'cancel' ? undefined : 255"
              :required="confirmation.action === 'cancel'"
              :aria-invalid="!!reasonError"
              :aria-describedby="reasonError ? 'reason-error' : undefined"
              @input="
                reasonError =
                  confirmation.action === 'cancel' ? reasonLengthError($event.target.value) : ''
              "
              @invalid="reasonError = 'Vui lòng nhập lý do hủy.'"
            ></textarea>
          </label>
          <p v-if="reasonError" id="reason-error" role="alert" class="error">{{ reasonError }}</p>
          <div class="line">
            <button class="outline" type="button" @click="closeDialog">Quay lại</button
            ><button :disabled="busy">
              {{ confirmation.action === 'cancel' ? 'Xác nhận hủy' : 'Xác nhận' }}
            </button>
          </div>
        </form>
      </dialog>
    </template>
  </section>
</template>
