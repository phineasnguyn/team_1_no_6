<script setup>
import { ref, reactive, onMounted } from 'vue';
import { api, params, notify } from '../services/api';
import Pager from '../components/Pager.vue';
const path = 'admin/categories.php';
const filters = reactive({ q: '', per_page: 10 });
const data = ref({}),
  step = ref(0),
  a = ref({}),
  error = ref(''),
  busy = ref(false);
async function load(page = 1) {
  try {
    error.value = '';
    data.value = await api(path + '?' + params({ ...filters, page }));
  } catch (e) {
    error.value = e.message;
  }
}
import { useRoute, useRouter } from 'vue-router';
const route = useRoute(),
  router = useRouter();
onMounted(async () => {
  await load();
  if (route.query.id) {
    try {
      edit(await api(path + '?id=' + encodeURIComponent(route.query.id)));
    } catch (e) {
      notify(e.message);
      router.replace(route.path);
    }
  }
});
function edit(item) {
  a.value = item ? { ...item } : { name: '', sort_order: 0, visible_flag: 1 };
  error.value = '';
  step.value = 1;
}
async function submit() {
  busy.value = true;
  error.value = '';
  try {
    await api(path, { ...a.value, preview: step.value === 1 });
    step.value++;
    if (step.value === 3) await load();
  } catch (e) {
    error.value = e.message;
    step.value = 1;
  } finally {
    busy.value = false;
  }
}
async function remove(item) {
  if (!window.confirm('Xóa danh mục ' + item.name + '?')) return;
  try {
    await api(path, { action: 'delete', id: item.id });
    await load();
    notify('Đã xóa danh mục');
  } catch (e) {
    error.value = e.message;
  }
}
</script>
<template>
  <section class="wrap">
    <RouterLink to="/home">← Quản trị</RouterLink>
    <h1>Danh mục</h1>
    <p class="error" v-if="error" role="alert">{{ error }}</p>
    <template v-if="!step">
      <div class="heading">
        <form class="line" @submit.prevent="load()">
          <input v-model="filters.q" placeholder="Tên danh mục" aria-label="Tên danh mục" /><button>
            Tìm kiếm
          </button>
        </form>
        <button @click="edit()">+ Thêm danh mục</button>
      </div>
      <p>{{ data.pagination?.total }} danh mục</p>
      <div class="table">
        <table>
          <thead>
            <tr>
              <th>STT</th>
              <th>Danh mục</th>
              <th>Thứ tự</th>
              <th>Sản phẩm</th>
              <th>Trạng thái</th>
              <th>Thao tác</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="(it, i) in data.items" :key="it.id">
              <td>{{ data.pagination.offset + i + 1 }}</td>
              <td>{{ it.name }}</td>
              <td>{{ it.sort_order }}</td>
              <td>{{ it.product_count }}</td>
              <td>{{ it.visible_flag ? 'Hiển thị' : 'Đang ẩn' }}</td>
              <td>
                <button class="plain" @click="$router.push({ query: { id: it.id } })">Sửa</button
                ><button class="plain" @click="remove(it)">Xóa</button>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
      <Pager
        :p="data.pagination"
        @page="load"
        @size="
          filters.per_page = $event;
          load();
        "
    /></template>
    <form class="stack panel" v-else-if="step < 3" @submit.prevent="submit">
      <h2>{{ step === 1 ? 'Nhập thông tin' : 'Xác nhận thông tin' }}</h2>
      <fieldset :disabled="step === 2" class="stack">
        <label>Tên danh mục<input required maxlength="50" v-model="a.name" /></label>
        <label
          >Thứ tự hiển thị<input type="number" min="0" max="999" required v-model.number="a.sort_order"
        /></label>
        <label class="line"
          ><input type="checkbox" v-model="a.visible_flag" :true-value="1" :false-value="0" /> Hiển
          thị</label
        >
      </fieldset>
      <div class="line">
        <button
          type="button"
          class="outline"
          @click="
            step--;
            if (!step) $router.replace($route.path);
            error = '';
          "
        >
          {{ step === 2 ? 'Sửa lại' : 'Hủy' }}</button><button :disabled="busy">
          {{ step === 2 ? 'Lưu danh mục' : 'Xác nhận' }}
        </button>
      </div>
    </form>
    <div v-else>
      <p>Đã lưu danh mục thành công.</p>
      <button
        @click="
          step = 0;
          $router.replace($route.path);
        "
      >
        Về danh sách
      </button>
    </div>
  </section>
</template>
