<script setup>
import ZoomPhoto from '../components/ZoomPhoto.vue';
import { ref, reactive, onMounted, onBeforeUnmount, watch } from 'vue';
import { useRouter, useRoute } from 'vue-router';
import { Search, ArrowDownRight } from '@lucide/vue';
import { api, params, photo, price, state, notify } from '../services/api';
import Pager from '../components/Pager.vue';
const route = useRoute(),
  router = useRouter();
const data = ref({ items: [] }),
  error = ref(''),
  busy = ref(false);
import Filters from '../components/Filters.vue';
const initial = { q: '', category_id: '', min: '', max: '', sort: '', per_page: 10 };
const filters = reactive({ ...initial, ...route.query }),
  qty = reactive({}),
  adding = ref(false);
function clear() {
  Object.assign(filters, initial);
  load();
}
async function add(p) {
  if (!state.actor) {
    sessionStorage.setItem('filters', JSON.stringify(filters));
    return router.push('/login?shop=1');
  }
  adding.value = true;
  try {
    state.count = (
      await api('shop/cart.php', { action: 'add', product_id: p.id, quantity: qty[p.id] ?? 1 })
    ).count;
    notify('Đã thêm ' + p.name + ' vào giỏ hàng');
  } catch (e) {
    notify(e.message);
  } finally {
    adding.value = false;
  }
}
let appliedKeyword = filters.q;
let latestRequest = 0;
let internalUrl;
async function load(page = 1, scroll = true) {
  const request = ++latestRequest;
  const keyword = filters.q;
  busy.value = true;
  error.value = '';
  try {
    // A pager click can also submit a newly typed keyword.
    const valid = !Array.isArray(page) && /^[1-9]\d*$/.test(page) && Number(page) <= 1000000;
    const requested = valid && keyword === appliedKeyword ? Number(page) : 1;
    // Reuse exactly the submitted filters even if the user is typing again.
    const submitted = { ...filters, page: requested };
    const fetchPage = () => api('shop/products.php?' + params(submitted));
    let result = await fetchPage();
    if (request !== latestRequest) return;
    if (requested > result.pagination.total_pages) {
      submitted.page = result.pagination.total_pages;
      result = await fetchPage();
      if (request !== latestRequest) return;
      if (submitted.page > result.pagination.total_pages) {
        throw Error('Danh sách vừa thay đổi. Vui lòng thử lại.');
      }
    }
    appliedKeyword = keyword;
    filters.page = submitted.page;
    data.value = result;
    if (scroll || !valid || submitted.page !== requested) {
      const target = router.resolve('/?' + params(submitted)).fullPath;
      internalUrl = target;
      try {
        await router.replace(target);
      } finally {
        if (internalUrl === target) internalUrl = undefined;
      }
      if (scroll && request === latestRequest) document.getElementById('shop')?.scrollIntoView();
    }
  } catch (e) {
    if (request === latestRequest) {
      data.value = { items: [] };
      error.value =
        e instanceof TypeError ? 'Không thể tải sản phẩm. Hãy kiểm tra kết nối và thử lại.' : e.message;
    }
  } finally {
    if (request === latestRequest) busy.value = false;
  }
}
onMounted(() => load(filters.page, false));
// A new hash query can reuse this view. Ignore our own canonical URL.
watch(
  () => route.fullPath,
  (url) => {
    if (route.path !== '/' || url === internalUrl) return;
    for (const key of Object.keys(filters)) delete filters[key];
    Object.assign(filters, initial, route.query);
    appliedKeyword = filters.q;
    load(filters.page, false);
  },
  { flush: 'sync' },
);
onBeforeUnmount(() => {
  latestRequest++;
});
function browse() {
  document.getElementById('shop').scrollIntoView({ behavior: 'smooth' });
}
</script>
<template>
  <section class="hero">
    <div class="intro">
      <p class="kicker">Bộ sưu tập &nbsp; / &nbsp; Thu Đông 26</p>
      <h1>Winter<br /><em>in the City</em></h1>
      <button class="cream" @click="browse">Khám phá bộ sưu tập <ArrowDownRight :size="18" /></button>
    </div>
    <div class="cover">
      <img src="/api/web/collection/14.jpg" alt="Trench coat nâu camel dáng dài" /><span
        >N° 01 &nbsp; — &nbsp; THE TRENCH</span
      >
    </div>
  </section>
  <section class="wrap" id="shop">
    <div class="heading">
      <h2>
        Bộ sưu tập <sup>{{ data.pagination?.total }}</sup>
      </h2>
      <form class="search" @submit.prevent="load()">
        <input
          type="search"
          v-model.trim="filters.q"
          placeholder="Tìm sản phẩm"
          aria-label="Tìm sản phẩm"
        /><button class="plain" aria-label="Tìm kiếm"><Search :size="19" /></button>
      </form>
    </div>
    <Filters :model="filters" :categories="data.categories" @search="load()" @clear="clear" />
    <p v-if="error" class="error" role="alert">{{ error }}</p>
    <p v-else-if="busy">Đang tải…</p>
    <p v-else-if="!data.items.length">
      Không tìm thấy sản phẩm.
      <button
        @click="
          filters.q = '';
          load();
        "
      >
        Xem lại
      </button>
    </p>
    <div class="grid">
      <article v-for="(p, i) in data.items" :key="p.id">
        <div class="product">
          <ZoomPhoto :src="photo(p.avatar)" :alt="p.name" /><span v-if="!p.quantity">Hết hàng</span>
        </div>
        <small
          >{{ String(data.pagination.offset + i + 1).padStart(2, '0') }} · {{ p.category }} ·
          {{ p.quantity ? 'Còn ' + p.quantity : 'Hết hàng' }}</small
        >
        <h3>{{ p.name }}</h3>
        <div>{{ price(p.price) }}</div>
        <form class="buy" v-if="state.actor?.role !== 'admin'" @submit.prevent="add(p)">
          <input
            type="number"
            :aria-label="'Số lượng ' + p.name"
            placeholder="1"
            min="1"
            :max="p.quantity"
            :value="qty[p.id] ?? 1"
            @input="qty[p.id] = $event.target.value"
            :disabled="!p.quantity"
            required
          /><button class="outline" :disabled="adding || !p.quantity">Thêm vào giỏ</button>
        </form>
      </article>
    </div>
    <Pager
      :p="data.pagination"
      @page="load"
      @size="
        filters.per_page = $event;
        load();
      "
    />
  </section>
</template>
