<script setup>
import { useId } from 'vue';
defineProps({ label: String, error: String });
defineEmits(['clear']);
const id = useId();
</script>
<template>
  <div class="form-field" @input="$emit('clear')">
    <label :for="id">{{ label }}</label>
    <slot
      v-bind="{
        id,
        'aria-invalid': error ? 'true' : undefined,
        'aria-describedby': error ? id + '-error' : undefined,
      }"
    />
    <span v-if="error" role="alert" class="error" :id="id + '-error'">{{ error }}</span>
  </div>
</template>
<style scoped>
.form-field {
  display: grid;
  gap: 8px;
  min-width: 0;
}
.form-field :deep([aria-invalid='true']) {
  border-color: #9d301f;
}
.form-field .error {
  margin: 0;
  padding: 6px 10px;
  font-size: 14px;
}
</style>
