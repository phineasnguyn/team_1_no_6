<script setup>
import ZoomPhoto from '../components/ZoomPhoto.vue';
import { ref, reactive, onMounted } from 'vue';
import { api, price, photo, formData, notify } from '../services/api';
import { useRoute, useRouter } from 'vue-router';
import { pagedList } from '../services/pagination';
import Pager from '../components/Pager.vue';
import PhotoField from '../components/PhotoField.vue';
import FormField from '../components/FormField.vue';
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
const errors = ref({}),
  review = ref(null);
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
  errors.value = {};
  a.value = p
    ? { ...p, original_quantity: p.quantity, old: p.avatar, avatar: null }
    : { category_id: '' };
  step.value = 1;
  err.value = '';
}
const opening = ref(route.query.id !== undefined);
let confirmed;
onMounted(async () => {
  await load();
  if (opening.value) {
    try {
      edit(await api(url + '?id=' + encodeURIComponent(route.query.id)));
      opening.value = false;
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
  if (
    busy.value ||
    opening.value ||
    ![1, 2].includes(step.value) ||
    window.location.hash.slice(1) !== route.fullPath
  )
    return;
  errors.value = {};
  busy.value = true;
  err.value = '';
  try {
    if (step.value === 1) {
      const { id, original_quantity, name, category_id, description, price, quantity, avatar } = a.value;
      if (avatar?.size > 2 * 1024 * 1024) {
        errors.value.avatar = 'Avatar không vượt quá 2MB.';
        return;
      }
      confirmed = { id, original_quantity, name, category_id, description, price, quantity, avatar };
      review.value = await api(url, formData({ ...confirmed, preview: 1 }));
    } else {
      await api(url, formData({ ...confirmed, preview: 0 }));
      confirmed = null;
    }
    step.value++;
    if (step.value === 3) await load();
  } catch (e) {
    errors.value = e.errors || {};
    if (
      !['name', 'category_id', 'description', 'quantity', 'price', 'avatar'].some((k) => errors.value[k])
    )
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
      <button v-if="!step && !opening" @click="edit()">+ Thêm sản phẩm</button>
    </div>
    <p class="error" role="alert" v-if="err">{{ err }}</p>
    <p v-if="opening" role="status">Đang tải sản phẩm…</p>
    <template v-else-if="!step">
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
    <form novalidate class="stack panel" v-else-if="step < 3" @submit.prevent="submit">
      <h2>{{ step === 1 ? (a.id ? 'Sửa sản phẩm' : 'Thêm sản phẩm') : 'Xác nhận thông tin' }}</h2>
      <fieldset v-show="step === 1" class="stack" :disabled="busy || step === 2">
        <FormField label="Tên sản phẩm" :error="errors.name" @clear="delete errors.name" v-slot="attrs"
          ><input v-bind="attrs" v-model="a.name" required
        /></FormField>
        <FormField
          label="Danh mục"
          :error="errors.category_id"
          @clear="delete errors.category_id"
          v-slot="attrs"
          ><select v-bind="attrs" v-model="a.category_id" required>
            <option disabled value="">Chọn danh mục</option>
            <option v-for="c in data.categories" :key="c.id" :value="c.id">{{ c.name }}</option>
          </select></FormField
        >
        <FormField
          label="Mô tả"
          :error="errors.description"
          @clear="delete errors.description"
          v-slot="attrs"
        >
          <textarea v-bind="attrs" v-model="a.description" required></textarea>
        </FormField>
        <FormField
          label="Số lượng"
          :error="errors.quantity"
          @clear="delete errors.quantity"
          v-slot="attrs"
          ><input v-bind="attrs" type="number" v-model="a.quantity" required min="0" max="99999"
        /></FormField>
        <FormField label="Giá bán (đ)" :error="errors.price" @clear="delete errors.price" v-slot="attrs"
          ><input v-bind="attrs" type="number" v-model="a.price" required min="1000" max="100000000"
        /></FormField>
      </fieldset>
      <dl v-if="step === 2 && review" class="stack">
        <dt>Tên sản phẩm</dt>
        <dd>{{ review.name }}</dd>
        <dt>Danh mục</dt>
        <dd>{{ review.category }}</dd>
        <dt>Mô tả</dt>
        <dd>{{ review.description }}</dd>
        <dt>Số lượng</dt>
        <dd>{{ review.quantity }}</dd>
        <dt>Giá bán</dt>
        <dd>{{ price(review.price) }}</dd>
      </dl>
      <PhotoField
        :required="!a.id"
        :readonly="step === 2"
        :disabled="busy"
        :error="errors.avatar"
        :src="photo(a.old)"
        @select="
          a.avatar = $event;
          delete errors.avatar;
        "
      />
      <div class="line">
        <button
          type="button"
          :disabled="busy"
          class="outline"
          @click="
            err = '';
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
<style scoped>
dd {
  margin: 0;
  overflow-wrap: anywhere;
  white-space: pre-wrap;
}
dt {
  font-weight: 600;
}
</style>
