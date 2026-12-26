<script setup>
import { computed } from 'vue';
const props = defineProps({
  product: { type: Object, required: true },
  disabled: Boolean,
  pending: Boolean,
});
const quantity = defineModel({ type: [String, Number] });
const size = defineModel('size', { type: String, default: '' });
const stock = computed(() =>
  props.product.sizes?.length
    ? (props.product.sizes.find((s) => s.size_code === size.value)?.quantity ?? 0)
    : props.product.quantity,
);
function choose(code) {
  if (size.value !== code) quantity.value = 1;
  size.value = code;
}
defineEmits(['buy']);
</script>
<template>
  <div v-if="product.sizes?.length" class="sizes" role="group" :aria-label="'Cỡ ' + product.name">
    <span aria-live="polite">{{
      !product.quantity ? 'Hết tất cả các cỡ' : size ? 'Cỡ ' + size + ' · Còn ' + stock : 'Chọn cỡ'
    }}</span>
    <button
      type="button"
      v-for="s in product.sizes"
      :key="s.size_code"
      :aria-pressed="s.size_code === size"
      :title="s.quantity ? 'Còn ' + s.quantity + ' sản phẩm' : 'Hết cỡ ' + s.size_code"
      :disabled="disabled || pending || !s.quantity"
      @click="choose(s.size_code)"
    >
      {{ s.size_code }}
    </button>
  </div>
  <form novalidate class="buy" @submit.prevent="$emit('buy')">
    <input
      type="number"
      :aria-label="'Số lượng ' + product.name"
      placeholder="1"
      min="1"
      :max="stock"
      :value="quantity ?? 1"
      @input="quantity = $event.target.value"
      :disabled="disabled || !stock"
      required
    /><button :disabled="disabled || pending || !stock">Thêm vào giỏ</button>
  </form>
</template>
