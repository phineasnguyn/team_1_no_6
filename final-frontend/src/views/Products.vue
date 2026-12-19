<script setup>
import ZoomPhoto from '../components/ZoomPhoto.vue';
import { ref, reactive, onMounted } from 'vue';
import { api, price, photo, formData, notify } from '../services/api';
import { useRoute, useRouter } from 'vue-router';
import { pagedList } from '../services/pagination';
import Pager from '../components/Pager.vue';
import PhotoField from '../components/PhotoField.vue';
import Filters from '../components/Filters.vue';
const router = useRouter(),
  route = useRoute(),
  url = 'admin/products.php',
  initial = { q: '', category_id: '', min: '', max: '', stock: '' },
  f = reactive({ ...initial, per_page: 10 }),
  a = ref({}),
  data = ref({}),
  step = ref(0),
  busy = ref(false),
  err = ref('');
const read = pagedList(url);
async function load(page = 1, refresh = false) {
  data.value = { categories: data.value.categories };
  try {
    err.value = '';
    const result = await read(refresh ? null : f, page);
    if (result) data.value = result;
  } catch (e) {
    err.value = e.message;
  }
}
function clear() {
  Object.assign(f, initial);
  load();
}
function edit(p) {
  a.value = p
    ? { ...p, original_quantity: p.quantity, old: p.avatar, avatar: null }
    : { category_id: '' };
  step.value = 1;
  err.value = '';
}
onMounted(async () => {
  await load();
  if (route.query.id) {
    try {
      edit(await api(url + '?id=' + encodeURIComponent(route.query.id)));
    } catch (e) {
      notify(e.message);
      router.replace(route.path);
    }
  }
});
async function remove(p) {
  if (!window.confirm('Xóa ' + p.name + '?')) return;
  try {
    await api(url, { id: p.id, action: 'delete' });
    notify('Đã xóa sản phẩm');
    if (data.value.pagination) await load(data.value.pagination.page, true);
  } catch (e) {
    err.value = e.message;
  }
}
async function submit() {
  busy.value = true;
  err.value = '';
  try {
    await api(url, formData({ ...a.value, preview: step.value === 1 ? 1 : 0 }));
    step.value++;
    if (step.value === 3) await load();
  } catch (e) {
    err.value = e.message;
    step.value = 1;
  } finally {
    busy.value = false;
  }
}
</script>
<template>
  <section class="wrap">
    <RouterLink to="/home">← Quản trị</RouterLink>
    <div class="heading">
      <h1>Sản phẩm</h1>
      <button v-if="!step" @click="edit()">+ Thêm sản phẩm</button>
    </div>
    <p class="error" v-if="err">{{ err }}</p>
    <template v-if="!step">
      <form class="line" @submit.prevent="load()">
        <input
          type="search"
          placeholder="Tên hoặc mô tả"
          v-model="f.q"
          aria-label="Tên hoặc mô tả"
        /><button>Tìm</button>
      </form>
      <Filters :model="f" :categories="data.categories" admin @search="load()" @clear="clear" />
      <p>{{ data.pagination?.total }} sản phẩm</p>
      <div class="table">
        <table>
          <thead>
            <tr>
              <th>STT</th>
              <th>Ảnh</th>
              <th>Tên</th>
              <th>Danh mục</th>
              <th>Giá</th>
              <th>Tồn</th>
              <th>Cập nhật</th>
              <th>Thao tác</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="(p, i) in data.items" :key="p.id">
              <td>{{ String(data.pagination.offset + i + 1).padStart(2, '0') }}</td>
              <td><ZoomPhoto :src="photo(p.avatar)" :alt="p.name" /></td>
              <td>{{ p.name }}</td>
              <td>{{ p.category }}</td>
              <td>{{ price(p.price) }}</td>
              <td>{{ p.quantity }}</td>
              <td>{{ p.updated?.slice(0, 16) ?? '—' }}</td>
              <td>
                <button class="plain" @click="$router.push({ query: { id: p.id } })">Sửa</button
                ><button class="plain" @click="remove(p)">Xóa</button>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
      <Pager
        :p="data.pagination"
        @page="load"
        @size="
          (n) => {
            f.per_page = n;
            load();
          }
        "
      />
    </template>
    <form class="stack panel" v-else-if="step < 3" @submit.prevent="submit">
      <h2>{{ step === 1 ? (a.id ? 'Sửa sản phẩm' : 'Thêm sản phẩm') : 'Xác nhận thông tin' }}</h2>
      <fieldset class="stack" :disabled="step === 2">
        <label>Tên sản phẩm<input v-model="a.name" maxlength="100" required /></label>
        <label
          >Danh mục<select v-model="a.category_id" required>
            <option disabled value="">Chọn danh mục</option>
            <option v-for="c in data.categories" :key="c.id" :value="c.id">{{ c.name }}</option>
          </select></label
        >
        <label>Mô tả<textarea v-model="a.description" maxlength="1000" required></textarea></label>
        <label>Số lượng<input type="number" v-model="a.quantity" required min="0" max="99999" /></label>
        <label
          >Giá bán (đ)<input type="number" v-model="a.price" required min="1000" max="100000000"
        /></label>
        <PhotoField :required="!a.id" :src="photo(a.old)" @select="a.avatar = $event" />
      </fieldset>
      <div class="line">
        <button
          type="button"
          class="outline"
          @click="
            step--;
            if (!step) $router.replace($route.path);
          "
        >
          {{ step === 1 ? 'Hủy' : 'Sửa lại' }}</button><button :disabled="busy">
          {{ step === 1 ? 'Xác nhận' : 'Lưu sản phẩm' }}
        </button>
      </div>
    </form>
    <div v-else>
      <p>Đã lưu sản phẩm.</p>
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
