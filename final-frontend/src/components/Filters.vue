<script setup>
import { ref } from 'vue';
const min = ref(null),
  max = ref(null);
// Unfinished number input (e.g. "1e") and an empty field both expose value="".
function priceError() {
  const minEl = min.value;
  const maxEl = max.value;
  for (const [el, label] of [
    [minEl, 'Giá từ'],
    [maxEl, 'Giá đến'],
  ]) {
    const raw = el.value.trim();
    const invalidAdmin =
      props.admin && raw !== '' && (!/^\d+$/.test(raw) || Number(raw) < 1 || Number(raw) > 2147483647);
    if (el.validity.badInput || invalidAdmin) {
      el.focus();
      return label + ' phải là số nguyên dương.';
    }
  }
  if (props.admin && minEl.valueAsNumber > maxEl.valueAsNumber) {
    minEl.focus();
    return 'Giá từ phải nhỏ hơn hoặc bằng giá đến.';
  }
}
function resetIncomplete() {
  for (const el of [min.value, max.value]) if (el.validity.badInput) el.value = '';
}
defineExpose({ priceError, resetIncomplete });
const props = defineProps({ model: Object, categories: Array, admin: Boolean });
const fields = props.model;
defineEmits(['search', 'clear']);
</script>
<template>
  <form class="filters product-filters" novalidate @submit.prevent="$emit('search')">
    <select v-model="fields.category_id" aria-label="Danh mục">
      <option value="">Tất cả danh mục</option>
      <option v-for="c in categories" :key="c.id" :value="c.id">{{ c.name }}</option>
    </select>
    <input
      type="number"
      ref="min"
      v-model="fields.min"
      :min="admin ? 1 : 0"
      placeholder="Giá từ"
      aria-label="Giá từ"
    />
    <input
      type="number"
      ref="max"
      v-model="fields.max"
      :min="admin ? 1 : 0"
      placeholder="Giá đến"
      aria-label="Giá đến"
    />
    <input
      type="text"
      v-model.trim="fields.temp"
      placeholder="Nhiệt độ (°C)"
      aria-label="Nhiệt độ (°C)"
      title="Gợi ý phối đồ theo nhiệt độ từ -50 đến 60 °C"
    />
    <select v-if="admin" v-model="fields.stock" aria-label="Tồn kho">
      <option value="">Mọi mức kho</option>
      <option value="available">Còn hàng</option>
      <option value="low">Sắp hết</option>
      <option value="out">Hết hàng</option>
    </select>
    <select v-else v-model="fields.sort" aria-label="Sắp xếp">
      <option value="">Mới nhất</option>
      <option value="asc">Giá tăng dần</option>
      <option value="desc">Giá giảm dần</option>
      <option value="name">Tên A → Z</option>
    </select>
    <button>Lọc</button><button type="button" class="plain" @click="$emit('clear')">Xóa lọc</button>
  </form>
</template>
