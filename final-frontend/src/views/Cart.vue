<script setup>
import ZoomPhoto from '../components/ZoomPhoto.vue';
import { computed, ref, reactive, onMounted } from 'vue';
import { api, state, price, photo } from '../services/api';
const data = ref({ items: [] }),
  step = ref(0),
  err = ref(''),
  busy = ref(false),
  a = reactive({ receiver_name: state.actor?.name }),
  order = ref({});
const blocked = computed(() => data.value.items.some((p) => !p.visible_flag || p.quantity > p.stock));
const rowError = ref(null);
async function enter(p, input) {
  const qty = Number(input.value);
  if (qty === p.quantity) return;
  await update(p, null, qty);
  if (rowError.value) input.value = p.quantity;
}
async function update(p, delta, direct) {
  rowError.value = null;
  if (busy.value || (delta === 0 && !window.confirm('Xóa ' + p.name + '?'))) return;
  busy.value = true;
  err.value = '';
  try {
    data.value = await api(
      'shop/cart.php',
      p
        ? {
            action: delta === 0 ? 'delete' : 'set',
            product_id: p.product_id,
            quantity: direct ?? p.quantity + delta,
          }
        : undefined,
    );
    state.count = data.value.count;
  } catch (e) {
    if (p) rowError.value = { id: p.product_id, message: e.message };
    else err.value = e.message;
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
  err.value = '';
  busy.value = true;
  try {
    if (step.value === 1) {
      data.value = await api('shop/checkout.php', { ...a, preview: true });
      step.value = 2;
    } else {
      order.value = await api('shop/checkout.php', { ...a, version: data.value.version });
      step.value = 3;
      state.count = 0;
    }
  } catch (e) {
    if (e.code === 409) {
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
          <button type="button" class="outline" @click="step--">
            {{ step === 2 ? 'Sửa lại' : 'Về giỏ hàng' }}</button><button :disabled="busy">
            {{ step === 1 ? 'Xác nhận' : 'Đặt hàng ngay' }}
          </button>
        </div>
      </form></template
    >
    <p v-else>Giỏ hàng chưa có sản phẩm.</p>
  </section>
</template>
