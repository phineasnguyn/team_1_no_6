<script setup>
import FormField from '../components/FormField.vue';
import ZoomPhoto from '../components/ZoomPhoto.vue';
import { computed, ref, reactive, onMounted, onBeforeUnmount } from 'vue';
import { api, state, price, photo } from '../services/api';
const data = ref({ items: [] }),
  step = ref(0),
  err = ref(''),
  busy = ref(false),
  a = reactive({ receiver_name: state.actor?.name }),
  order = ref({});
const buyer = state.actor?.id;
let mounted = true;
onBeforeUnmount(() => {
  mounted = false;
});
const current = () => mounted && state.actor?.role === 'user' && state.actor.id === buyer;
const blocked = computed(() => data.value.items.some((p) => !p.visible_flag || p.quantity > p.stock));
const errors = ref({});
const rowError = ref(null);
function stockWarning(p) {
  if (!p.visible_flag) return 'Sản phẩm đã ẩn';
  if (p.quantity <= p.stock) return '';
  const message = 'Chỉ còn ' + p.stock + ' sản phẩm.';
  return rowError.value?.id === p.product_id && rowError.value.message === message ? '' : message;
}
async function enter(p, input) {
  const qty = Number(input.value);
  if (qty === p.quantity) {
    rowError.value = null;
    input.value = p.quantity;
    return;
  }
  await update(p, null, qty);
  input.value =
    data.value.items.find((item) => item.product_id === p.product_id)?.quantity ?? p.quantity;
}
async function update(p, delta, direct) {
  if (!current() || busy.value) return;
  if (delta === 0 && !window.confirm('Bạn có chắc chắn muốn xóa ' + p.name + ' khỏi giỏ hàng?')) return;
  const quantity = p ? (direct ?? p.quantity + delta) : undefined;
  rowError.value = null;
  busy.value = true;
  err.value = '';
  try {
    data.value = await api(
      'shop/cart.php',
      p
        ? {
            action: delta === 0 ? 'delete' : 'set',
            product_id: p.product_id,
            quantity,
          }
        : undefined,
    );
    if (current()) state.count = data.value.count;
  } catch (e) {
    if (!current()) return;
    if (!p) {
      err.value = e.message;
      return;
    }
    let message = e.errors?.quantity ?? e.message;
    if ([404, 422].includes(e.code)) {
      try {
        const fresh = await api('shop/cart.php');
        if (!current()) return;
        data.value = fresh;
        state.count = fresh.count;
        const line = fresh.items.find((item) => item.product_id === p.product_id);
        if (line && e.errors?.quantity && Number.isSafeInteger(quantity) && quantity > 0) {
          message =
            quantity > line.stock
              ? 'Chỉ còn ' + line.stock + ' sản phẩm.'
              : 'Tồn kho đã thay đổi. Vui lòng thử lại.';
        }
      } catch (reloadError) {
        err.value = reloadError.message;
      }
    }
    if (data.value.items.some((item) => item.product_id === p.product_id)) {
      rowError.value = { id: p.product_id, message };
    } else err.value = e.message;
  } finally {
    busy.value = false;
  }
}
onMounted(() => update());
async function begin() {
  await update();
  if (!err.value && !blocked.value && data.value.items.length) step.value = 1;
}
async function submit() {
  if (!current() || busy.value || ![1, 2].includes(step.value)) return;
  errors.value = {};
  for (const key of Object.keys(a)) a[key] = a[key].trim();
  err.value = '';
  busy.value = true;
  try {
    if (step.value === 1) {
      data.value = await api('shop/checkout.php', { ...a, preview: true });
      step.value = 2;
    } else {
      order.value = await api('shop/checkout.php', { ...a, version: data.value.version });
      if (!current()) return;
      step.value = 3;
      state.count = 0;
    }
  } catch (e) {
    if (e.code === 422 && Object.keys(e.errors || {}).length) {
      step.value = 1;
      errors.value = e.errors;
      return;
    }
    if (e.code === 409 && current()) {
      step.value = 0;
      busy.value = false;
      await update();
    }
    err.value = e.message;
  } finally {
    busy.value = false;
  }
}
</script>
<template>
  <section class="wrap">
    <RouterLink to="/">← Tiếp tục mua hàng</RouterLink>
    <h1>{{ ['Giỏ hàng', 'Thông tin nhận hàng', 'Xác nhận đơn hàng', 'Đặt hàng thành công'][step] }}</h1>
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
            <tr v-for="p in data.items" :key="p.product_id">
              <td><ZoomPhoto :src="photo(p.avatar)" :alt="p.name" /></td>
              <td>
                {{ p.name }}
                <p v-if="stockWarning(p)" class="error">{{ stockWarning(p) }}</p>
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
                    :aria-invalid="rowError?.id === p.product_id"
                    :aria-describedby="
                      rowError?.id === p.product_id ? 'quantity-error-' + p.product_id : undefined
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
                  v-if="rowError?.id === p.product_id"
                  :id="'quantity-error-' + p.product_id"
                  class="error"
                  role="alert"
                >
                  {{ rowError.message }}
                </p>
              </td>
              <td>{{ price(p.price * p.quantity) }}</td>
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
