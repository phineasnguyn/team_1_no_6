<script setup>
import ReportChart from '../components/ReportChart.vue';
import { computed, ref, reactive, onMounted, watch } from 'vue';
import { api, params, price } from '../services/api';
const f = reactive({}),
  r = ref(null),
  error = ref('');
let request = 0;
const active = ref(null);
const sameRange = (range) => range.from === f.from && range.to === f.to;
const duplicate = computed(() => !!active.value && sameRange(active.value));
watch(f, () => {
  error.value = '';
});

async function load(initial = false) {
  if (duplicate.value) return;
  const id = ++request;
  const range = { ...f };
  error.value = '';
  if (!initial && (!range.from || !range.to)) {
    active.value = null;
    error.value = 'Hãy chọn tháng.';
    return;
  }
  active.value = range;
  try {
    const result = await api('admin/report.php?' + params(range));
    if (id !== request) return;
    r.value = result;
    if (initial) {
      f.from ??= result.months[0];
      f.to ??= result.months.at(-1);
    }
  } catch (e) {
    if (id === request && sameRange(range)) error.value = e.message;
  } finally {
    if (id === request) active.value = null;
  }
}
onMounted(() => load(true));
</script>
<template>
  <section class="wrap">
    <RouterLink to="/home">← Quản trị</RouterLink>
    <div class="heading">
      <h1>Báo cáo bán hàng</h1>
      <form class="line" novalidate @submit.prevent="load()">
        <label>Từ tháng<input type="month" v-model="f.from" required /></label>
        <label>Đến tháng<input type="month" v-model="f.to" required /></label>
        <button :disabled="duplicate">Xem</button>
      </form>
    </div>
    <p role="alert" v-if="error" class="error">{{ error }}</p>
    <p v-if="active" role="status">Đang tải báo cáo…</p>
    <template v-if="r">
      <p aria-live="polite">
        <strong>Kỳ đang hiển thị từ {{ r.months[0] }} đến {{ r.months.at(-1) }}</strong>
      </p>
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
      <p>
        Doanh thu ghi nhận khi giao thành công. Số đơn tính theo ngày đặt. Đơn cần xử lý và tồn kho là số
        liệu hiện tại.
      </p>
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
      <details v-if="r.size_breakdown?.length">
        <summary>Doanh thu và tồn kho theo cỡ</summary>
        <p>
          Đã bán và doanh thu tính theo ngày giao thành công trong kỳ. Tồn kho là số lượng hiện tại. Hàng
          không chia cỡ vẫn nằm trong tổng chung.
        </p>
        <div class="table item-lines">
          <table>
            <thead>
              <tr>
                <th>Sản phẩm</th>
                <th>Cỡ</th>
                <th>Còn lại</th>
                <th>Đã bán</th>
                <th>Doanh thu</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="p in r.size_breakdown" :key="p.product_id + '-' + p.size_code">
                <td>{{ p.name }}</td>
                <td data-label="Cỡ">{{ p.size_code }}</td>
                <td data-label="Còn lại">{{ p.stock }}</td>
                <td data-label="Đã bán">{{ p.sold }}</td>
                <td data-label="Doanh thu">{{ price(p.amount) }}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </details>
    </template>
  </section>
</template>
