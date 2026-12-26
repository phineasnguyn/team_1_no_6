<script setup>
import { ref, reactive, onMounted, onBeforeUnmount } from 'vue';
import { api, params, notify } from '../services/api';
import { useRoute, useRouter } from 'vue-router';
import Pager from '../components/Pager.vue';
const path = 'admin/categories.php';
const filters = reactive({ q: '', per_page: 10 });
const keyword = ref('');
const data = ref({});
const step = ref(0);
const draft = ref({});
const summary = ref({});
const errors = ref({});
const error = ref('');
const busy = ref(false);
let latestRequest = 0;
async function load(page = 1, q = filters.q) {
  const request = ++latestRequest;
  error.value = '';
  try {
    const result = await api(path + '?' + params({ ...filters, q, page }));
    if (request !== latestRequest) return;
    // Deleting the last row can remove the current page.
    if (page > result.pagination.total_pages) return load(result.pagination.total_pages, q);
    // Only an accepted search can replace the filter used for paging and deletion.
    filters.q = q;
    data.value = result;
  } catch (e) {
    if (request === latestRequest) {
      error.value = e.errors?.q ? 'Từ khóa tìm kiếm không được vượt quá 100 ký tự.' : e.message;
    }
  }
}
function search() {
  load(1, keyword.value);
}
const route = useRoute(),
  router = useRouter();
// RouterView is keyed by fullPath. Never let an earlier editor affect its replacement.
const initialId = route.query.id;
const initialFullPath = route.fullPath;
const opening = ref(initialId !== undefined);
const leaving = ref(false);
const atRoute = () =>
  route.fullPath === initialFullPath && window.location.hash.slice(1) === initialFullPath;
function syncAddress() {
  // Back may also cancel a navigation before the session guard has settled.
  const returning = leaving.value && atRoute();
  leaving.value = !atRoute();
  if (returning && opening.value) openCategory();
}
onBeforeUnmount(() => {
  latestRequest++;
  window.removeEventListener('hashchange', syncAddress);
});
onMounted(() => {
  window.addEventListener('hashchange', syncAddress);
  if (opening.value) openCategory();
  else load();
});
async function openCategory() {
  const request = ++latestRequest;
  const current = () => request === latestRequest && atRoute();
  try {
    if (typeof initialId !== 'string' || !initialId.trim()) throw Error('Mã danh mục không hợp lệ.');
    const detail = await api(path + '?id=' + encodeURIComponent(initialId), undefined, current);
    if (!current()) return;
    edit(detail);
    opening.value = false;
  } catch (e) {
    if (!current()) return;
    notify(e.message);
    await router.replace(route.path);
  }
}
function edit(item) {
  if (!atRoute()) return;
  draft.value = item ? { ...item } : { name: '', sort_order: '', visible_flag: 1 };
  errors.value = {};
  error.value = '';
  step.value = 1;
}
function back() {
  error.value = '';
  step.value = step.value === 2 ? 1 : 0;
  if (!step.value && route.query.id) router.replace(route.path);
}
async function submit() {
  if (!atRoute() || busy.value) return;
  busy.value = true;
  error.value = '';
  errors.value = {};
  try {
    const preview = step.value === 1;
    const result = await api(path, { ...draft.value, preview });
    if (preview) {
      summary.value = result;
      step.value = 2;
    } else {
      step.value = 3;
      await load();
    }
  } catch (e) {
    errors.value = e.errors || {};
    if (!errors.value.name && !errors.value.sort_order) error.value = e.message;
    step.value = 1;
  } finally {
    busy.value = false;
  }
}
async function remove(item) {
  if (
    !atRoute() ||
    busy.value ||
    !window.confirm('Bạn có chắc chắn muốn xóa danh mục ' + item.name + '?')
  )
    return;
  busy.value = true;
  try {
    await api(path, { action: 'delete', id: item.id });
    await load(data.value.pagination.page);
    notify('Đã xóa danh mục');
  } catch (e) {
    if (e.code === 404) await load(data.value.pagination.page);
    error.value = e.message;
  } finally {
    busy.value = false;
  }
}
</script>
<template>
  <section class="wrap">
    <RouterLink to="/home">← Quản trị</RouterLink>
    <h1>Danh mục</h1>
    <p class="error" v-if="error" role="alert">{{ error }}</p>
    <p v-if="opening || leaving" role="status">Đang tải danh mục…</p>
    <template v-else-if="!step">
      <div class="heading">
        <form class="line" @submit.prevent="search">
          <input v-model="keyword" placeholder="Tên danh mục" aria-label="Tên danh mục" /><button>
            Tìm kiếm
          </button>
        </form>
        <button :disabled="busy" @click="edit()">+ Thêm danh mục</button>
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
                ><button class="plain" :disabled="busy" @click="remove(it)">Xóa</button>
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
    <div v-else class="panel stack category-panel">
      <ol class="category-steps" aria-label="Tiến trình">
        <li
          v-for="(label, i) in ['Nhập liệu', 'Xác nhận', 'Hoàn tất']"
          :key="label"
          :aria-current="step === i + 1 ? 'step' : undefined"
          :class="{ reached: step >= i + 1 }"
        >
          {{ i + 1 }} · {{ label }}
        </li>
      </ol>
      <form v-if="step < 3" class="stack" novalidate @submit.prevent="submit">
        <h2>{{ step === 1 ? 'Nhập thông tin' : 'Xác nhận thông tin' }}</h2>
        <fieldset v-if="step === 1" :disabled="busy" class="stack">
          <div class="category-field">
            <label for="category-name">Tên danh mục</label>
            <input
              id="category-name"
              v-model="draft.name"
              required
              :aria-invalid="errors.name ? 'true' : undefined"
              :aria-describedby="errors.name ? 'name-error' : undefined"
              @input="delete errors.name"
            />
            <span v-if="errors.name" id="name-error" role="alert">{{ errors.name }}</span>
          </div>
          <div class="category-field">
            <label for="category-order">Thứ tự hiển thị</label>
            <input
              id="category-order"
              type="number"
              min="0"
              max="999"
              step="1"
              required
              v-model="draft.sort_order"
              :aria-invalid="errors.sort_order ? 'true' : undefined"
              :aria-describedby="errors.sort_order ? 'order-error' : undefined"
              @input="delete errors.sort_order"
            />
            <span v-if="errors.sort_order" id="order-error" role="alert">{{ errors.sort_order }}</span>
          </div>
          <label class="line">
            <input type="checkbox" v-model="draft.visible_flag" :true-value="1" :false-value="0" />
            Hiển thị
          </label>
        </fieldset>
        <dl v-else class="category-summary">
          <div>
            <dt>Tên danh mục</dt>
            <dd>{{ summary.name }}</dd>
          </div>
          <div>
            <dt>Thứ tự hiển thị</dt>
            <dd>{{ summary.sort_order }}</dd>
          </div>
          <div>
            <dt>Trạng thái</dt>
            <dd>{{ summary.visible_flag ? 'Hiển thị' : 'Đang ẩn' }}</dd>
          </div>
        </dl>
        <div class="line">
          <button type="button" class="outline" :disabled="busy" @click="back">
            {{ step === 2 ? 'Sửa lại' : 'Hủy' }}
          </button>
          <button :disabled="busy">
            {{ step === 1 ? 'Xác nhận' : draft.id ? 'Lưu danh mục' : 'Đăng ký' }}
          </button>
        </div>
      </form>
      <template v-else>
        <h2>Hoàn tất</h2>
        <p role="status">
          {{ draft.id ? 'Đã lưu danh mục thành công.' : 'Bạn đã đăng ký thành công danh mục.' }}
        </p>
        <div class="line">
          <RouterLink class="outline" to="/home">Trở về trang chủ</RouterLink>
          <button @click="back">Về danh sách</button>
        </div>
      </template>
    </div>
  </section>
</template>
