<script setup>
defineProps({ p: Object });
defineEmits(['page', 'size']);
</script>
<template>
  <div v-if="p" class="pager">
    <button class="outline" :disabled="p.page <= 1" @click="$emit('page', p.page - 1)">Trước</button
    ><span>{{ p.page }} / {{ p.total_pages }}</span
    ><button class="outline" :disabled="p.page >= p.total_pages" @click="$emit('page', p.page + 1)">
      Sau</button
    ><select
      aria-label="Số dòng mỗi trang"
      :value="p.per_page"
      @change="$emit('size', +$event.target.value)"
    >
      <option value="10">10 / trang</option>
      <option value="20">20 / trang</option>
    </select>
  </div>
</template>
