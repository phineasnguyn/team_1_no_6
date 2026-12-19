<script setup>
import ZoomPhoto from '../components/ZoomPhoto.vue';
import { computed, ref, watch, onMounted, onBeforeUnmount } from 'vue';
import { api, state, price, photo, sessionChanges } from '../services/api';
const data = ref({ items: [] }),
  step = ref(0),
  err = ref(''),
  busy = ref(false),
  a = ref({}),
  order = ref({});
const blocked = computed(() => data.value.items.some((p) => !p.visible_flag || p.quantity > p.stock));
const rowError = ref(null);
const buyer = computed(() => (state.actor?.role === 'user' ? state.actor.id : null));
const checking = ref(false);
let generation = 0;
let validation = 0;
let reloadNeeded = false;
function clearBuyer() {
  reloadNeeded = true;
  generation++;
  step.value = 0;
  data.value = { items: [] };
  order.value = {};
  a.value = {};
  rowError.value = null;
  busy.value = false;
  err.value = '';
  state.count = 0;
}
function loadBuyer() {
  clearBuyer();
  if (buyer.value) {
    reloadNeeded = false;
    a.value = { receiver_name: state.actor.name };
    update();
  }
}
// A response from an earlier visit must be ignored even after switching A → B → A.
watch([buyer, () => state.csrf], loadBuyer, { immediate: true });
async function verifyBuyer() {
  const turn = ++validation;
  const request = generation;
  const current = () => turn === validation && request === generation;
  checking.value = true;
  try {
    await api('session.php', undefined, current);
    if (turn !== validation) return;
    if (!buyer.value) location.hash = '/login';
    else if (reloadNeeded) loadBuyer();
  } catch {
    if (!current()) return;
    clearBuyer();
    err.value = 'Không thể xác minh người mua. Vui lòng tải lại trang.';
  } finally {
    if (turn === validation) checking.value = false;
  }
}
onMounted(() => {
  window.addEventListener('focus', verifyBuyer);
  sessionChanges?.addEventListener('message', verifyBuyer);
});
onBeforeUnmount(() => {
  validation++;
  sessionChanges?.removeEventListener('message', verifyBuyer);
  generation++;
  window.removeEventListener('focus', verifyBuyer);
});
async function enter(p, input) {
  const qty = Number(input.value);
  if (qty === p.quantity) return;
  await update(p, null, qty);
  if (rowError.value) input.value = p.quantity;
}
async function update(p, delta, direct) {
  const request = generation;
  if (!buyer.value || busy.value || (delta === 0 && !window.confirm('Xóa ' + p.name + '?'))) return;
  rowError.value = null;
  busy.value = true;
  err.value = '';
  try {
    const result = await api(
      'shop/cart.php',
      p
        ? {
            action: delta === 0 ? 'delete' : 'set',
            product_id: p.product_id,
            quantity: direct ?? p.quantity + delta,
          }
        : undefined,
      () => request === generation,
    );
    if (request !== generation) return;
    data.value = result;
    state.count = data.value.count;
  } catch (e) {
    if (request !== generation) return;
    if (e.code === 403) {
      clearBuyer();
      await verifyBuyer();
      return;
    }
    if (p) rowError.value = { id: p.product_id, message: e.message };
    else err.value = e.message;
  } finally {
    if (request === generation) busy.value = false;
  }
}
async function begin() {
  if (busy.value || checking.value || !buyer.value) return;
  const request = generation;
  await update();
  if (request === generation && !err.value && !blocked.value && data.value.items.length) step.value = 1;
}
async function submit() {
  if (busy.value || checking.value || !buyer.value || ![1, 2].includes(step.value)) return;
  const request = generation;
  const preview = step.value === 1;
  err.value = '';
  busy.value = true;
  try {
    const result = await api(
      'shop/checkout.php',
      {
        ...a.value,
        ...(preview ? { preview: true } : { version: data.value.version }),
      },
      () => request === generation,
    );
    if (request !== generation) return;
    if (preview) {
      data.value = result;
      step.value = 2;
    } else {
      order.value = result;
      step.value = 3;
      state.count = 0;
    }
  } catch (e) {
    if (request !== generation) return;
    if (e.code === 403) {
      clearBuyer();
      await verifyBuyer();
      return;
    }
    if (e.code === 409) {
      step.value = 0;
      busy.value = false;
      await update();
    }
    if (request === generation) err.value = e.message;
  } finally {
    if (request === generation) busy.value = false;
  }
}
</script>
<template>
  <p v-if="checking" role="status">Đang kiểm tra phiên…</p>
  <section v-else class="wrap">
    <RouterLink to="/">← Tiếp tục mua hàng</RouterLink>
    <h1>{{ ['Giỏ hàng', 'Thông tin nhận hàng', 'Xác nhận đơn hàng', 'Đặt hàng thành công'][step] }}</h1>
    <p v-if="err" class="error" role="alert">{{ err }}</p>
    <div v-if="step === 3" class="stack panel">
      <h2>{{ order.order_code }}</h2>
      <p>{{ price(order.total) }}</p>
      <p>{{ order.mail_sent ? 'Đã gửi email xác nhận.' : 'Chưa gửi được email xác nhận.' }}</p>
    </div>
    <template v-else-if="data.items.length">
      <div class="table">
        <table>
          <thead>
            <tr>
              <th>Ảnh</th>
              <th>Sản phẩm</th>
              <th>Đơn giá</th>
              <th>Số lượng</th>
              <th>Thành tiền</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="p in data.items" :key="p.product_id">
              <td><ZoomPhoto :src="photo(p.avatar)" :alt="p.name" /></td>
              <td>
                {{ p.name }}
                <p class="error" v-if="!p.visible_flag || p.quantity > p.stock">
                  {{ p.visible_flag ? 'Chỉ còn ' + p.stock : 'Sản phẩm đã ẩn' }}
                </p>
              </td>
              <td>{{ price(p.price) }}</td>
              <td>
                <div class="line">
                  <button
                    v-if="!step"
                    class="outline"
                    @click="update(p, -1, Math.min(p.stock, p.quantity - 1))"
                    :disabled="p.quantity === 1 || busy || p.stock === 0"
                  >
                    −</button
                  ><span v-if="step">{{ p.quantity }}</span
                  ><input
                    v-else
                    class="amount"
                    type="number"
                    :value="p.quantity"
                    min="1"
                    :max="p.stock"
                    :aria-label="'Số lượng ' + p.name"
                    @change="enter(p, $event.target)"
                    :disabled="busy"
                  /><button
                    class="outline"
                    v-if="!step"
                    @click="update(p, 1)"
                    :disabled="busy || p.quantity >= p.stock"
                  >
                    +
                  </button>
                </div>
                <p v-if="rowError?.id === p.product_id" class="error" role="alert">
                  {{ rowError.message }}
                </p>
              </td>
              <td>{{ price(p.price * p.quantity) }}</td>
              <td><button v-if="!step" class="plain" @click="update(p, 0)">Xóa</button></td>
            </tr>
          </tbody>
        </table>
      </div>
      <div class="heading">
        <h2>Tổng cộng · {{ price(data.total) }}</h2>
        <button v-if="!step" :disabled="blocked || busy" @click="begin">Đặt hàng</button>
      </div>
      <form v-if="step" class="stack panel" @submit.prevent="submit">
        <fieldset :disabled="step === 2" class="stack">
          <label>Người nhận<input required maxlength="50" v-model="a.receiver_name" /></label>
          <label
            >Số điện thoại<input type="tel" required pattern="0[0-9]{9,10}" v-model="a.phone"
          /></label>
          <label>Địa chỉ giao hàng<input required maxlength="250" v-model="a.address" /></label>
          <label>Ghi chú<textarea maxlength="500" v-model="a.note"></textarea></label>
        </fieldset>
        <p>Thanh toán khi nhận hàng</p>
        <div class="line">
          <button type="button" class="outline" :disabled="busy" @click="step--">
            {{ step === 2 ? 'Sửa lại' : 'Về giỏ hàng' }}</button><button :disabled="busy">
            {{ step === 1 ? 'Xác nhận' : 'Đặt hàng ngay' }}
          </button>
        </div>
      </form></template
    >
    <p v-else>Giỏ hàng chưa có sản phẩm.</p>
  </section>
</template>
