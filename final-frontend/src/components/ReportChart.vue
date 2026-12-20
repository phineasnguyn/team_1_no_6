<script setup>
import { ref, onMounted, onBeforeUnmount, watch } from 'vue';
import Chart from 'chart.js/auto';
const props = defineProps({ months: Array, values: Array, revenue: Boolean });
const canvas = ref(null);
const title = props.revenue ? 'Doanh thu · triệu đồng' : 'Số đơn đặt';
let chart;
function render() {
  chart?.destroy();
  chart = new Chart(canvas.value, {
    type: props.revenue ? 'bar' : 'line',
    data: {
      labels: props.months.map((m) => m.slice(5) + '/' + m.slice(2, 4)),
      datasets: [
        {
          label: title,
          data: props.values.map((v) => (props.revenue ? v / 1000000 : v)),
          backgroundColor: props.revenue ? '#233b57' : '#ad7144',
          borderColor: '#ad7144',
          pointRadius: 3,
          tension: 0.2,
          borderRadius: 4,
        },
      ],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      animation: false,
      plugins: { legend: { display: false } },
      scales: {
        y: { beginAtZero: true, ticks: { precision: props.revenue ? 2 : 0 } },
        x: { grid: { display: false } },
      },
    },
  });
}
onMounted(render);
watch(() => props.values, render, { flush: 'post' });
onBeforeUnmount(() => chart?.destroy());
</script>
<template>
  <section>
    <h3>{{ title }}</h3>
    <div class="plot">
      <canvas ref="canvas" role="img" :aria-label="title + ' · dữ liệu trong bảng theo tháng'"></canvas>
    </div>
  </section>
</template>
<style scoped>
.plot {
  height: 268px;
  position: relative;
  margin-top: 18px;
}
section {
  padding: 24px 16px;
  background: white;
  border: 1px solid #e2e2df;
}
</style>
