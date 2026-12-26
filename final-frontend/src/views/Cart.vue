<script setup>
import FormField from '../components/FormField.vue';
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
const errors = ref({});
const rowError = ref(null);
function lineKey(p) {
  return p.size_code ? p.product_id + '-' + p.size_code : p.product_id;
}
function lineName(p) {
  return p.name + (p.size_code ? ' · Cỡ ' + p.size_code : '');
}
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
  errors.value = {};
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
function stockWarning(p) {
  if (!p.visible_flag) return 'Sản phẩm đã ẩn';
  if (p.quantity <= p.stock) return '';
  const message = 'Chỉ còn ' + p.stock + ' sản phẩm.';
  return rowError.value?.id === lineKey(p) && rowError.value.message === message ? '' : message;
}
async function enter(p, input) {
  const qty = Number(input.value);
  if (qty === p.quantity) {
    rowError.value = null;
    input.value = p.quantity;
    return;
  }
  await update(p, null, qty);
  input.value = data.value.items.find((item) => lineKey(item) === lineKey(p))?.quantity ?? p.quantity;
}
async function update(p, delta, direct) {
  const request = generation;
  const current = () => request === generation;
  const quantity = p ? (direct ?? p.quantity + delta) : undefined;
  if (
    !buyer.value ||
    busy.value ||
    (delta === 0 && !window.confirm('Bạn có chắc chắn muốn xóa ' + lineName(p) + ' khỏi giỏ hàng?'))
  )
    return;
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
            ...(p.size_code ? { size_code: p.size_code } : {}),
            quantity,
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
      // A denied read must not trigger another automatic read for the same session.
      if (!p) {
        reloadNeeded = false;
        err.value = e.message;
      }
      await verifyBuyer();
      return;
    }
    if (!p) {
      err.value = e.message;
      return;
    }
    let message = e.errors?.quantity ?? e.message;
    if ([404, 422].includes(e.code)) {
      try {
        const fresh = await api('shop/cart.php', undefined, current);
        if (!current()) return;
        data.value = fresh;
        state.count = fresh.count;
        const line = fresh.items.find((item) => lineKey(item) === lineKey(p));
        if (line && e.errors?.quantity && Number.isSafeInteger(quantity) && quantity > 0) {
          message =
            quantity > line.stock
              ? 'Chỉ còn ' + line.stock + ' sản phẩm.'
              : 'Tồn kho đã thay đổi. Vui lòng thử lại.';
        }
      } catch (reloadError) {
        if (!current()) return;
        err.value = reloadError.message;
      }
    }
    if (data.value.items.some((item) => lineKey(item) === lineKey(p))) {
      rowError.value = { id: lineKey(p), message };
    } else err.value = e.message;
  } finally {
    if (current()) busy.value = false;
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
  errors.value = {};
  for (const key of Object.keys(a.value)) a.value[key] = a.value[key].trim();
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
    if (e.code === 422 && Object.keys(e.errors || {}).length) {
      step.value = 1;
      errors.value = e.errors;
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
  <section v-else class="wrap checkout-flow">
    <RouterLink to="/?page=1">← Tiếp tục mua hàng</RouterLink>
    <h1>{{ ['Giỏ hàng', 'Thông tin nhận hàng', 'Xác nhận đơn hàng', 'Đặt hàng thành công'][step] }}</h1>
    <ol class="steps" aria-label="Các bước đặt hàng">
      <li
        v-for="(label, i) of ['Giỏ hàng', 'Giao nhận', 'Xác nhận', 'Hoàn tất']"
        :key="label"
        :aria-current="step === i ? 'step' : undefined"
      >
        <span>0{{ i + 1 }}</span
        >{{ label }}
      </li>
    </ol>
    <p v-if="err" class="error" role="alert">{{ err }}</p>
    <div v-if="step === 3" class="stack panel">
      <h2>{{ order.order_code }}</h2>
      <RouterLink :to="'/orders?id=' + order.id">Xem đơn hàng ↗</RouterLink>
      <p>{{ price(order.total) }}</p>
      <p>
        {{
          order.mail_sent
            ? 'Email xác nhận đã được gửi tới ' + order.email + '.'
            : 'Chưa gửi được email xác nhận.'
        }}
      </p>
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
            <tr v-for="p in data.items" :key="lineKey(p)">
              <td><ZoomPhoto :src="photo(p.avatar)" :alt="lineName(p)" /></td>
              <td>
                {{ p.name }} <span v-if="p.size_code" class="size-tag">Cỡ {{ p.size_code }}</span>
                <p v-if="stockWarning(p)" class="error">{{ stockWarning(p) }}</p>
              </td>
              <td data-label="Đơn giá">{{ price(p.price) }}</td>
              <td data-label="Số lượng">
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
                    :aria-label="'Số lượng ' + lineName(p)"
                    :aria-invalid="rowError?.id === lineKey(p)"
                    :aria-describedby="
                      rowError?.id === lineKey(p) ? 'quantity-error-' + lineKey(p) : undefined
                    "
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
                <p
                  v-if="rowError?.id === lineKey(p)"
                  :id="'quantity-error-' + lineKey(p)"
                  class="error"
                  role="alert"
                >
                  {{ rowError.message }}
                </p>
              </td>
              <td data-label="Thành tiền">{{ price(p.price * p.quantity) }}</td>
              <td>
                <button v-if="!step" class="plain" :disabled="busy" @click="update(p, 0)">Xóa</button>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
      <div class="heading">
        <h2>Tổng cộng · {{ price(data.total) }}</h2>
        <button v-if="!step" :disabled="blocked || busy" @click="begin">Đặt hàng</button>
      </div>
      <form v-if="step" class="stack panel" novalidate @submit.prevent="submit">
        <fieldset v-if="step === 1" :disabled="busy" class="stack">
          <FormField
            label="Người nhận"
            :error="errors.receiver_name"
            @clear="delete errors.receiver_name"
            v-slot="attrs"
            ><input v-bind="attrs" required v-model="a.receiver_name"
          /></FormField>
          <FormField
            label="Số điện thoại"
            :error="errors.phone"
            @clear="delete errors.phone"
            v-slot="attrs"
            ><input v-bind="attrs" type="tel" required v-model="a.phone"
          /></FormField>
          <FormField
            label="Địa chỉ giao hàng"
            :error="errors.address"
            @clear="delete errors.address"
            v-slot="attrs"
            ><input v-bind="attrs" required v-model="a.address"
          /></FormField>
          <FormField label="Ghi chú" :error="errors.note" @clear="delete errors.note" v-slot="attrs">
            <textarea v-bind="attrs" v-model="a.note"></textarea>
          </FormField>
        </fieldset>
        <dl v-else class="stack">
          <dt>Người nhận</dt>
          <dd>{{ a.receiver_name }}</dd>
          <dt>Số điện thoại</dt>
          <dd>{{ a.phone }}</dd>
          <dt>Địa chỉ giao hàng</dt>
          <dd>{{ a.address }}</dd>
          <dt>Ghi chú</dt>
          <dd>{{ a.note || '—' }}</dd>
        </dl>
        <p>Thanh toán khi nhận hàng</p>
        <div class="line">
          <button
            type="button"
            class="outline"
            :disabled="busy"
            @click="
              step--;
              err = '';
              errors = {};
            "
          >
            {{ step === 2 ? 'Sửa lại' : 'Về giỏ hàng' }}</button><button :disabled="busy">
            {{ step === 1 ? 'Xác nhận' : 'Đặt hàng ngay' }}
          </button>
        </div>
      </form></template
    >
    <p v-else>Giỏ hàng chưa có sản phẩm.</p>
  </section>
</template>
<style scoped>
dd,
.panel p {
  margin: 0;
  overflow-wrap: anywhere;
  white-space: pre-wrap;
}
dt {
  font-weight: 600;
}
</style>
