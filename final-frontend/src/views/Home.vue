<script setup>
import { state } from '../services/api';
</script>
<template>
  <section class="wrap" v-if="state.actor">
    <p class="kicker">{{ state.actor.role === 'admin' ? 'Quản trị cửa hàng' : 'Tài khoản của bạn' }}</p>
    <h1>Xin chào, {{ state.actor.name }}</h1>
    <div class="tiles">
      <template v-if="state.actor.role === 'admin'"
        ><RouterLink to="/admin/categories">Quản lý danh mục ↗</RouterLink>
        <RouterLink to="/admin/products">Quản lý sản phẩm ↗</RouterLink>
        <RouterLink to="/admin/users">Quản lý tài khoản ↗</RouterLink>
        <RouterLink to="/admin/orders">Quản lý đơn hàng ↗</RouterLink
        ><RouterLink to="/admin/report">Báo cáo bán hàng ↗</RouterLink></template
      >
      <template v-else
        ><RouterLink to="/cart">Giỏ hàng ↗</RouterLink><RouterLink to="/profile">Hồ sơ ↗</RouterLink
        ><RouterLink to="/orders">Đơn hàng của tôi ↗</RouterLink></template
      ><RouterLink to="/">Xem bộ sưu tập ↗</RouterLink>
    </div>
  </section>
</template>
