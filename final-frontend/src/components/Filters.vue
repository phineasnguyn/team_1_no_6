<script setup>
const props = defineProps({ model: Object, categories: Array, admin: Boolean });
const fields = props.model;
defineEmits(['search', 'clear']);
</script>
<template>
  <form class="filters" @submit.prevent="$emit('search')">
    <select v-model="fields.category_id" aria-label="Danh mục">
      <option value="">Tất cả danh mục</option>
      <option v-for="c in categories" :key="c.id" :value="c.id">{{ c.name }}</option>
    </select>
    <input
      type="number"
      v-model="fields.min"
      :min="admin ? 1 : 0"
      placeholder="Giá từ"
      aria-label="Giá từ"
    />
    <input
      type="number"
      v-model="fields.max"
      :min="admin ? 1 : 0"
      placeholder="Giá đến"
      aria-label="Giá đến"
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
