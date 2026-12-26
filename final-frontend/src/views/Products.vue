<script setup>
import SizeEditor from '../components/SizeEditor.vue';
import ZoomPhoto from '../components/ZoomPhoto.vue';
import { ref, reactive, onMounted, onBeforeUnmount, nextTick } from 'vue';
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
  initial = { q: '', category_id: '', min: '', max: '', temp: '', stock: '' },
  f = reactive({ ...initial, per_page: 10 }),
  a = ref({}),
  data = ref({}),
  step = ref(0),
  busy = ref(false),
  err = ref('');
const errors = ref({}),
  review = ref(null);
const read = pagedList(url);
const filterForm = ref(null);
const pagerVersion = ref(0);
let latestSearch = 0;
async function load(page = 1, refresh = false, size = f.per_page) {
  const turn = ++latestSearch;
  if (!refresh) {
    const message = filterForm.value?.priceError();
    if (message) {
      // Restore the displayed page size when a draft prevents the change.
      if (size !== f.per_page) pagerVersion.value++;
      err.value = message;
      return;
    }
    f.per_page = size;
  }
  data.value = { categories: data.value.categories };
  try {
    err.value = '';
    const result = await read(refresh ? null : f, page, () => turn === latestSearch);
    if (result) data.value = result;
    return result;
  } catch (e) {
    err.value = e.message;
  }
}
async function clear() {
  filterForm.value?.resetIncomplete();
  Object.assign(f, initial);
  await nextTick();
  load();
}
function edit(p) {
  errors.value = {};
  a.value = p
    ? {
        ...p,
        sizes: p.sizes ?? [],
        original_sizes: JSON.stringify(p.sizes ?? []),
        original_quantity: p.quantity,
        old: p.avatar,
        avatar: null,
      }
    : { category_id: '', sizes: [] };
  step.value = 1;
  err.value = '';
}
const initialId = route.query.id;
const initialPath = route.fullPath;
const opening = ref(initialId !== undefined);
const leaving = ref(false);
const atRoute = () => route.fullPath === initialPath && window.location.hash.slice(1) === initialPath;
let confirmed;
let latestOpening = 0;
function syncAddress() {
  // Back can restore this editor before Vue Router finishes checking the next session.
  const returning = leaving.value && atRoute();
  leaving.value = !atRoute();
  if (returning && opening.value) openProduct();
}
onMounted(() => {
  window.addEventListener('hashchange', syncAddress);
  if (opening.value) openProduct();
  else load();
});
onBeforeUnmount(() => {
  latestOpening++;
  latestSearch++;
  window.removeEventListener('hashchange', syncAddress);
});
async function openProduct() {
  const turn = ++latestOpening;
  const current = () => atRoute() && turn === latestOpening;
  try {
    if (typeof initialId !== 'string' || !initialId.trim()) throw Error('Mã sản phẩm không hợp lệ.');
    const list = await load();
    if (!current()) return;
    if (!list?.categories) throw Error(err.value || 'Không tải được danh mục.');
    const detail = await api(url + '?id=' + encodeURIComponent(initialId), undefined, current);
    if (!current()) return;
    if (String(detail?.id) !== initialId) throw Error('Sản phẩm không khớp mã cần sửa.');
    edit(detail);
    opening.value = false;
  } catch (e) {
    if (!current()) return;
    notify(e.message);
    await router.replace(route.path);
  }
}
async function remove(p) {
  if (!atRoute() || !window.confirm('Xóa ' + p.name + '?')) return;
  try {
    await api(url, { id: p.id, action: 'delete' });
    notify('Đã xóa sản phẩm');
    if (data.value.pagination) await load(data.value.pagination.page, true);
  } catch (e) {
    err.value = e.message;
  }
}
async function back() {
  if (busy.value || leaving.value || !atRoute()) return;
  err.value = '';
  if (step.value === 2) {
    step.value = 1;
  } else if (initialId === undefined) {
    step.value = 0;
  } else {
    leaving.value = true;
    try {
      await router.replace(route.path);
    } finally {
      leaving.value = !atRoute();
    }
  }
}
async function submit() {
  if (
    busy.value ||
    leaving.value ||
    opening.value ||
    ![1, 2].includes(step.value) ||
    !atRoute() ||
    String(step.value === 1 ? a.value.id : confirmed?.id) !== String(initialId)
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
      confirmed = {
        sizes: JSON.stringify(a.value.sizes),
        original_sizes: a.value.original_sizes,
        temp_min: a.value.temp_min ?? '',
        temp_max: a.value.temp_max ?? '',
        id,
        original_quantity,
        name,
        category_id,
        description,
        price,
        quantity: a.value.sizes.length
          ? a.value.sizes.reduce((sum, s) => sum + Number(s.quantity), 0)
          : quantity,
        avatar,
      };
      review.value = await api(url, formData({ ...confirmed, preview: 1 }));
    } else {
      await api(url, formData({ ...confirmed, preview: 0 }));
      confirmed = null;
    }
    step.value++;
    // Editing leaves this route. Only creation needs a refresh in the same view.
    if (step.value === 3 && initialId === undefined) void load();
  } catch (e) {
    errors.value = e.errors || {};
    if (
      ![
        'name',
        'category_id',
        'description',
        'quantity',
        'price',
        'avatar',
        'temp_min',
        'temp_max',
        'sizes',
      ].some((k) => errors.value[k])
    )
      err.value = e.message;
    step.value = 1;
  } finally {
    busy.value = false;
  }
}
</script>
<template>
  <p v-if="leaving" class="wrap" role="status">Đang chuyển trang…</p>
  <section v-show="!leaving" class="wrap">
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
      <Filters
        ref="filterForm"
        :model="f"
        :categories="data.categories"
        admin
        @search="load()"
        @clear="clear"
      />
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
              <td>
                {{ p.name }}
                <div v-if="p.temp_min != null">
                  <small>{{ p.temp_min }}–{{ p.temp_max }} °C</small>
                </div>
              </td>
              <td>{{ p.category }}</td>
              <td>{{ price(p.price) }}</td>
              <td>
                {{ p.quantity }} <small v-if="p.sizes?.length">· {{ p.sizes.length }} cỡ</small>
              </td>
              <td>{{ p.updated?.slice(0, 16) ?? '—' }}</td>
              <td>
                <button class="plain" @click="$router.push({ query: { id: p.id } })">Sửa</button
                ><button class="plain" @click="remove(p)">Xóa</button>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
      <Pager :key="pagerVersion" :p="data.pagination" @page="load" @size="load(1, false, $event)" />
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
        <SizeEditor
          v-model="a.sizes"
          :error="errors.sizes"
          @clear="
            delete errors.sizes;
            delete errors.quantity;
          "
        />
        <FormField
          v-if="!a.sizes.length"
          label="Số lượng"
          :error="errors.quantity"
          @clear="delete errors.quantity"
          v-slot="attrs"
          ><input v-bind="attrs" type="number" v-model="a.quantity" required min="0" max="99999"
        /></FormField>
        <fieldset class="climate">
          <legend>Nhiệt độ gợi ý (°C) · Không bắt buộc</legend>
          <FormField
            v-for="(label, key) in { temp_min: 'Từ (°C)', temp_max: 'Đến (°C)' }"
            :key="key"
            :label="label"
            :error="errors[key]"
            @clear="delete errors[key]"
            v-slot="attrs"
            ><input v-bind="attrs" v-model.trim="a[key]" type="text" placeholder="—"
          /></FormField>
        </fieldset>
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
        <template v-if="review.sizes?.length"
          ><dt>Tồn kho theo cỡ</dt>
          <dd>{{ review.sizes.map((s) => s.size_code + ' × ' + s.quantity).join(' · ') }}</dd></template
        >
        <dt>Số lượng</dt>
        <dd>{{ review.quantity }}</dd>
        <template v-if="review.temp_min != null"
          ><dt>Nhiệt độ gợi ý</dt>
          <dd>{{ review.temp_min }}–{{ review.temp_max }} °C</dd></template
        >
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
        <button type="button" :disabled="busy" class="outline" @click="back">
          {{ step === 1 ? 'Hủy' : 'Sửa lại' }}</button><button :disabled="busy">
          {{ step === 1 ? 'Xác nhận' : 'Lưu sản phẩm' }}
        </button>
      </div>
    </form>
    <div v-else>
      <p>Đã lưu sản phẩm.</p>
      <button @click="back">Về danh sách</button>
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
.climate {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 12px;
}
.climate legend {
  margin-bottom: 10px;
  font-size: 0.9rem;
}
</style>
