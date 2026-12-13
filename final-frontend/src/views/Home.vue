<script setup>
import { state } from '../services/api';
</script>
<template>
  <section class="wrap" v-if="state.actor">
    <p class="kicker">{{ state.actor.role === 'admin' ? 'Quản trị cửa hàng' : 'Tài khoản của bạn' }}</p>
    <h1>Xin chào, {{ state.actor.name }}</h1>
    <div class="tiles">
      <template v-if="state.actor.role === 'admin'"
        ><RouterLink to="/admin/categories">Quản lý danh mục ↗</RouterLink></template
      >
      <RouterLink to="/">Xem bộ sưu tập ↗</RouterLink>
    </div>
  </section>
</template>
