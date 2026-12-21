<script setup>
import { ref, onUnmounted } from 'vue';
import FormField from './FormField.vue';
defineProps({ required: Boolean, src: String, disabled: Boolean, error: String, readonly: Boolean });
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
  <div>
    <FormField v-show="!readonly" label="Ảnh · JPG, PNG, GIF đến 2 MB" :error="error" v-slot="attrs">
      <input
        v-bind="attrs"
        :required="required"
        :disabled="disabled || readonly"
        type="file"
        accept=".gif,.png,.jpg,.jpeg"
        @change="select"
      />
    </FormField>
    <strong v-if="readonly">Avatar</strong>
    <img v-if="image || src" :src="image || src" alt="Ảnh xem trước" width="110" />
    <span v-else-if="readonly"> — Không chọn ảnh</span>
  </div>
</template>
