<script setup>
import { ref, onUnmounted } from 'vue';
defineProps({ required: Boolean, src: String, disabled: Boolean });
const emit = defineEmits(['select']);
const image = ref('');
function select(e) {
  const file = e.target.files[0];
  URL.revokeObjectURL(image.value);
  image.value = file ? URL.createObjectURL(file) : '';
  emit('select', file);
}
onUnmounted(() => URL.revokeObjectURL(image.value));
</script>
<template>
  <label
    >Ảnh · JPG, PNG, GIF đến 2 MB
    <input
      :required="required"
      :disabled="disabled"
      type="file"
      accept=".gif,.png,.jpg,.jpeg"
      @change="select"
    />
    <img v-if="image || src" :src="image || src" alt="Ảnh xem trước" width="110" />
  </label>
</template>
