<script setup>
import ReportChart from '../components/ReportChart.vue';
import { ref, reactive, onMounted } from 'vue';
import { api, params, price } from '../services/api';
const f = reactive({}),
  r = ref(null),
  error = ref(''),
  busy = ref(false);
async function load() {
  error.value = '';
  busy.value = true;
  try {
    r.value = await api('admin/report.php?' + params(f));
    f.from = r.value.months[0];
    f.to = r.value.months.at(-1);
  } catch (e) {
    error.value = e.message;
  } finally {
    busy.value = false;
  }
}
onMounted(load);
</script>
<template>
  <section class="wrap">
    <RouterLink to="/home">← Quản trị</RouterLink>
    <div class="heading">
      <h1>Báo cáo bán hàng</h1>
      <form class="line" @submit.prevent="load">
        <label>Từ tháng<input type="month" v-model="f.from" required /></label>
        <label>Đến tháng<input type="month" v-model="f.to" required /></label>
        <button :disabled="busy">Xem</button>
      </form>
    </div>
    <p role="alert" v-if="error" class="error">{{ error }}</p>
    <template v-if="r">
      <div class="metrics">
        <div>
          <small>Doanh thu</small><strong>{{ price(r.kpi.revenue) }}</strong>
        </div>
        <div>
          <small>Đơn đặt</small><strong>{{ r.kpi.placed }}</strong>
        </div>
        <div>
          <small>Tỷ lệ hủy</small><strong>{{ r.kpi.cancel_rate }}%</strong>
        </div>
        <div>
          <small>Giá trị trung bình</small><strong>{{ price(r.kpi.average) }}</strong>
        </div>
        <RouterLink to="/admin/orders"
          ><small>Cần xử lý ngay ↗</small><strong>{{ r.kpi.pending }}</strong></RouterLink
        >
      </div>
      <p>Doanh thu ghi nhận khi giao thành công. Số đơn tính theo ngày đặt.</p>
      <div class="pair">
        <ReportChart :months="r.months" :values="r.revenue" revenue />
        <ReportChart :months="r.months" :values="r.orders" />
      </div>
      <details>
        <summary>Số liệu theo tháng</summary>
        <div class="table">
          <table>
            <thead>
              <tr>
                <th>Tháng</th>
                <th>Doanh thu</th>
                <th>Số đơn</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="(m, i) in r.months" :key="m">
                <td>{{ m }}</td>
                <td>{{ price(r.revenue[i]) }}</td>
                <td>{{ r.orders[i] }}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </details>
      <div class="pair">
        <div>
          <h2>Top 5 bán chạy</h2>
          <div class="table">
            <table>
              <thead>
                <tr>
                  <th>Sản phẩm</th>
                  <th>Đã bán</th>
                  <th>Doanh thu</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="p in r.top_products" :key="p.id">
                  <td>{{ p.name }}</td>
                  <td>{{ p.sold }}</td>
                  <td>{{ price(p.amount) }}</td>
                </tr>
              </tbody>
            </table>
            <p v-if="!r.top_products.length">Chưa có sản phẩm bán ra trong kỳ.</p>
          </div>
        </div>
        <div>
          <h2>Sắp hết hàng</h2>
          <div class="table">
            <table>
              <thead>
                <tr>
                  <th>Sản phẩm</th>
                  <th>Còn lại</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="p in r.low_stock" :key="p.id">
                  <td>{{ p.name }}</td>
                  <td>{{ p.quantity || 'Hết hàng' }}</td>
                  <td><RouterLink :to="'/admin/products?id=' + p.id">Sửa ↗</RouterLink></td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </template>
  </section>
</template>
