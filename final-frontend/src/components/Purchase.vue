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
    <span aria-live="polite">{{ size ? 'Cỡ ' + size + ' · Còn ' + stock : 'Chọn cỡ' }}</span>
    <button
      type="button"
      v-for="s in product.sizes"
      :key="s.size_code"
      :aria-pressed="s.size_code === size"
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
<style scoped>
.sizes {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin: 12px 0;
}
.sizes span {
  width: 100%;
  font-size: 0.85rem;
}
.sizes button[type='button'] {
  min-width: 40px;
  min-height: 40px;
  padding: 4px 9px;
  border: 1px solid #8593a3;
  color: #162f4f;
  background: transparent;
  border-radius: 3px;
}
.sizes button[aria-pressed='true'],
.sizes button:enabled:hover {
  color: #fff;
  background: #162f4f;
}
.sizes button:disabled {
  text-decoration: line-through;
  opacity: 0.55;
}
</style>
