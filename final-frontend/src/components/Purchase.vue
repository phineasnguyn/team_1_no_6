<script setup>
defineProps({ product: { type: Object, required: true }, disabled: Boolean, pending: Boolean });
const quantity = defineModel({ type: [String, Number] });
defineEmits(['buy']);
</script>
<template>
  <form novalidate class="buy" @submit.prevent="$emit('buy')">
    <input
      type="number"
      :aria-label="'Số lượng ' + product.name"
      placeholder="1"
      min="1"
      :max="product.quantity"
      :value="quantity ?? 1"
      @input="quantity = $event.target.value"
      :disabled="disabled || !product.quantity"
      required
    /><button :disabled="disabled || pending || !product.quantity">Thêm vào giỏ</button>
  </form>
</template>
