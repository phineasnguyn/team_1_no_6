<script setup>
import { ref, watch } from 'vue';
import { state } from '../services/api';
defineProps({ src: String, alt: String });
const modal = ref(null);
// The dialog is teleported outside the shell hidden during a session check.
watch(
  () => state.verifyingSession,
  (checking) => {
    if (checking && modal.value?.open) modal.value.close();
  },
);
</script>
<template>
  <button type="button" class="photo" :aria-label="'Xem ảnh ' + alt" @click="modal.showModal()">
    <img :src="src" :alt="alt" loading="lazy" />
  </button>
  <Teleport to="body"
    ><dialog ref="modal" aria-label="Xem ảnh" class="zoom" @click.self="modal.close()">
      <button class="close" type="button" aria-label="Đóng ảnh" @click="modal.close()">×</button>
      <img v-if="src" :src="src" :alt="alt" loading="lazy" />
      <button type="button" class="plain" @click="modal.close()">Đóng</button>
    </dialog></Teleport
  >
</template>
