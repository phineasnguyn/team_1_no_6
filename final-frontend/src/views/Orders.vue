<script setup>
import { reactive, ref, watch, nextTick } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import Pager from '../components/Pager.vue';
import { api, notify, price, params } from '../services/api';
const admin = useRoute().meta.role === 'admin';
const url = admin ? 'admin/order.php' : 'shop/orders.php',
  route = useRoute(),
  router = useRouter();
const labels = { 1: 'Mới đặt', 2: 'Đang giao', 3: 'Hoàn tất', 9: 'Đã hủy' };
const f = reactive({ per_page: 10, page: 1 }),
  statuses = ref(admin ? ['1', '2'] : []);
const chosen = ref(''),
  reason = ref(''),
  reasons = ['Đặt nhầm', 'Muốn đổi sản phẩm', 'Muốn đổi địa chỉ', 'Tìm được giá tốt hơn', 'Khác'];
const data = ref({}),
  order = ref(null),
  err = ref(''),
  busy = ref(false);
const dialog = ref(null),
  op = ref(''),
  note = ref('');
let version = 0;
let pendingCancel;
function startCancel(id) {
  pendingCancel = id;
  router.push({ query: { id } });
}
async function load(page = f.page) {
  const request = ++version;
  err.value = '';
  try {
    f.page = page;
    const id = route.query.id;
    const result = await api(
      url +
        '?' +
        params(
          id ? { id } : { ...f, status: (admin ? statuses.value.join(',') : chosen.value) || 'all' },
        ),
    );
    if (request !== version) return;
    if (id) {
      order.value = result;
      if (pendingCancel === result.id && result.status === 1) {
        await nextTick();
        open('cancel');
      }
      pendingCancel = null;
    } else {
      data.value = result;
      order.value = null;
    }
  } catch (e) {
    if (e.code === 404) {
      notify(e.message);
      router.replace(route.path);
    } else err.value = e.message;
  }
}
watch(
  () => route.query.id,
  () => load(),
  { immediate: true },
);
function open(action) {
  op.value = action;
  note.value = '';
  reason.value = '';
  dialog.value.showModal();
}
async function change() {
  busy.value = true;
  try {
    const { id, status } = order.value;
    const result = await api(admin ? url : 'shop/order_cancel.php', {
      id,
      status,
      action: op.value,
      note: note.value,
      cancel_reason: admin ? note.value : reason.value,
      reason_detail: note.value,
    });
    notify(result.mail_sent ? 'Đã cập nhật đơn và gửi email.' : 'Đã cập nhật đơn. Chưa gửi được email.');
    await load();
  } catch (e) {
    notify(e.message);
    await load();
  } finally {
    dialog.value?.close();
    busy.value = false;
  }
}
</script>
<template>
  <section class="wrap">
    <RouterLink :to="order ? $route.path : '/home'"
      >← {{ order ? 'Về danh sách' : 'Trang chủ' }}</RouterLink
    >
    <p v-if="err" class="error" role="alert">{{ err }}</p>
    <template v-if="!order"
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
          <label>Từ ngày<input type="date" v-model="f.from" /></label
          ><label>Đến ngày<input type="date" v-model="f.to" /></label> <button>Tìm đơn</button>
        </div>
        <div class="line">
          <label class="tick" v-for="(label, k) in labels" :key="k"
            ><input type="checkbox" v-model="statuses" :value="k" />{{ label }}</label
          >
        </div>
      </form>
      <p>{{ data.pagination?.total }} đơn · Tổng tiền (trừ đơn hủy) {{ price(data.amount || 0) }}</p>
      <div class="table">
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
              <td>
                <RouterLink :to="{ query: { id: o.id } }">{{ o.order_code }}</RouterLink>
              </td>
              <td>{{ o.created.slice(0, 16) }}</td>
              <td v-if="admin">{{ o.name }}<br />{{ o.email }}</td>
              <td v-if="admin">{{ o.receiver_name }}<br />{{ o.phone }}</td>
              <td>{{ o.units }}</td>
              <td>{{ price(o.total_amount) }}</td>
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
    <template v-else>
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
              <th v-if="admin">Tồn kho</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="p in order.items" :key="p.id">
              <td>{{ p.product_name }}</td>
              <td>{{ price(p.price) }}</td>
              <td>{{ p.quantity }}</td>
              <td>{{ price(p.price * p.quantity) }}</td>
              <td v-if="admin">{{ p.stock }}</td>
            </tr>
          </tbody>
        </table>
      </div>
      <div class="heading">
        <h2>{{ price(order.total_amount) }}</h2>
        <div class="line" v-if="order.status === 1 || (admin && order.status === 2)">
          <button v-if="admin" @click="open('next')">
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
      <dialog ref="dialog">
        <form @submit.prevent="change" class="stack">
          <h2>{{ op === 'cancel' ? 'Hủy đơn' : labels[order.status + 1] }}</h2>
          <label v-if="!admin"
            >Lý do hủy<select required v-model="reason">
              <option disabled value="">Chọn lý do</option>
              <option v-for="r in reasons" :key="r">{{ r }}</option>
            </select></label
          >
          <label v-if="admin || reason === 'Khác'"
            >{{ op === 'cancel' ? 'Lý do hủy' : 'Ghi chú'
            }}<textarea v-model.trim="note" maxlength="255" :required="op === 'cancel'"></textarea>
          </label>
          <div class="line">
            <button class="outline" type="button" @click="dialog.close()">Quay lại</button
            ><button :disabled="busy">{{ op === 'cancel' ? 'Xác nhận hủy' : 'Xác nhận' }}</button>
          </div>
        </form>
      </dialog>
    </template>
  </section>
</template>
