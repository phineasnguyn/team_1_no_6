<script setup>
import Purchase from '../components/Purchase.vue';
import ZoomPhoto from '../components/ZoomPhoto.vue';
import { computed, ref, reactive, onMounted, onBeforeUnmount, watch } from 'vue';
import { useRouter, useRoute } from 'vue-router';
import { Search, ArrowUpRight, X, ZoomIn } from '@lucide/vue';
import WinterAtlas from '../components/WinterAtlas.vue';
import { cities, daylight, atlasFits } from '../services/winterAtlas';
import Editorial from '../components/Editorial.vue';
import { campaignConfig, editorialItems } from '../services/editorial';
import { api, params, photo, price, state, notify } from '../services/api';
import { shopQuery } from '../services/shopQuery';
import Pager from '../components/Pager.vue';
const route = useRoute(),
  router = useRouter();
const data = ref({ items: [] }),
  error = ref(''),
  busy = ref(false);
import Filters from '../components/Filters.vue';
const initial = { q: '', category_id: '', min: '', max: '', temp: '', sort: '', per_page: 10 };
const filterForm = ref(null);
const detail = ref(null),
  selected = ref(null),
  detailError = ref('');
let opening = 0;
const pieces = computed(() => {
  if (Object.keys(route.query).length || error.value) return [];
  const config = campaignConfig(
    {
      DEV: import.meta.env.DEV,
      PROD: import.meta.env.PROD,
      VITE_LOCAL_EDITORIAL: import.meta.env.DEV ? import.meta.env.VITE_LOCAL_EDITORIAL : '',
      VITE_DEMO_ORIGIN: import.meta.env.VITE_DEMO_ORIGIN,
      VITE_DEMO_EDITORIAL: import.meta.env.VITE_DEMO_EDITORIAL,
    },
    window.location.origin,
  );
  return editorialItems(data.value.items, config);
});
const referencePhotos = computed(() => pieces.value.some((item) => !/^\d+\.jpg$/.test(item.avatar)));
function showProduct(product, trigger) {
  // WebKit does not focus a clicked button before the dialog saves its return target.
  trigger.focus({ preventScroll: true });
  opening++;
  detailError.value = '';
  selected.value = product;
  detail.value.showModal();
}
watch([() => route.fullPath, () => state.csrf, data], () => detail.value?.close());

const filters = reactive({ ...initial, ...shopQuery(route.query) }),
  qty = ref({}),
  chosen = ref({}),
  adding = ref(false),
  canShop = computed(() => !state.checkingShop && !!state.csrf);
let buyer = 0;
watch(
  () => state.csrf,
  () => {
    buyer++;
    adding.value = false;
    qty.value = {};
    chosen.value = {};
  },
  { flush: 'sync' },
);

function refreshBuyer() {
  return router.replace({ path: route.path, query: route.query, hash: route.hash, force: true });
}
function clear() {
  filterForm.value.resetIncomplete();
  Object.assign(filters, initial);
  load();
}
async function add(p, fromDetail = false) {
  if (p.sizes?.length && !p.sizes.some((s) => s.size_code === chosen.value[p.id] && s.quantity)) return;
  if (!canShop.value || busy.value || adding.value || !p.quantity) return;
  if (!state.actor) {
    return router.push({ name: 'login', query: { shop: '1', ...shopQuery(route.query) } });
  }
  const view = opening;
  const sameDetail = () => fromDetail && detail.value?.open && opening === view;
  if (fromDetail) detailError.value = '';
  adding.value = true;
  const request = buyer;
  const current = () => request === buyer;
  try {
    const result = await api(
      'shop/cart.php',
      {
        action: 'add',
        product_id: p.id,
        ...(p.sizes?.length ? { size_code: chosen.value[p.id] } : {}),
        quantity: qty.value[p.id] ?? 1,
      },
      current,
    );
    if (!current()) return;
    state.count = result.count;
    if (sameDetail()) detail.value.close();
    notify(
      'Đã thêm ' + p.name + (p.sizes?.length ? ' · Cỡ ' + chosen.value[p.id] : '') + ' vào giỏ hàng.',
    );
  } catch (e) {
    if (!current()) return;
    if (e.code === 403) {
      notify('Chưa thêm sản phẩm. Vui lòng kiểm tra lại giỏ hàng.');
      return refreshBuyer();
    }
    if (sameDetail()) detailError.value = e.message;
    else notify(e.message);
  } finally {
    if (current()) adding.value = false;
  }
}
const filterKey = () => params({ ...filters, page: undefined });
let applied = filterKey();
const atlasDraft = ref(0);
const atlasMode = ref(daylight(new Date().getHours()));
// Follow the existing No15 grid. A narrow row never has two spare cells.
const narrow = window.matchMedia('(max-width: 820px)');
const medium = window.matchMedia('(max-width: 1020px)');
const gridColumns = ref(0);
function measureGrid() {
  gridColumns.value = narrow.matches ? 2 : medium.matches ? 3 : 4;
}
onMounted(() => {
  measureGrid();
  for (const query of [medium, narrow]) query.addEventListener('change', measureGrid);
});
onBeforeUnmount(() => {
  for (const query of [medium, narrow]) query.removeEventListener('change', measureGrid);
});
const showAtlas = computed(
  () =>
    !busy.value &&
    data.value.temperature_counts &&
    filterKey() === applied &&
    atlasFits(data.value.items.length, gridColumns.value),
);
function applyAtlasTemperature(degree) {
  filters.temp = String(degree);
  load();
}
let latestRequest = 0;
let internalUrl;
async function load(page = 1, scroll = true) {
  const request = ++latestRequest;
  const key = filterKey();
  busy.value = true;
  error.value = '';
  try {
    const inputError = filterForm.value?.priceError();
    if (inputError) throw Error(inputError);
    // A pager click can also submit a changed filter.
    const valid = !Array.isArray(page) && /^[1-9]\d*$/.test(page) && Number(page) <= 1000000;
    const requested = valid && key === applied ? Number(page) : 1;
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
    applied = key;
    filters.page = submitted.page;
    atlasDraft.value =
      submitted.temp === '' ? cities[(submitted.page - 1) % cities.length].temp : Number(submitted.temp);
    data.value = result;
    if (scroll || !valid || submitted.page !== requested) {
      const target = router.resolve('/?' + params(submitted)).fullPath;
      internalUrl = target;
      try {
        await router.replace(target);
      } finally {
        if (internalUrl === target) internalUrl = undefined;
      }
      if (scroll && request === latestRequest) window.scrollTo(0, 0);
    }
  } catch (e) {
    if (request === latestRequest) {
      data.value = { items: [], categories: data.value.categories };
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
    filterForm.value?.resetIncomplete();
    Object.assign(filters, initial, shopQuery(route.query));
    applied = filterKey();
    load(filters.page, false);
  },
  { flush: 'sync' },
);
onBeforeUnmount(() => {
  buyer++;
  latestRequest++;
});
function browse() {
  router.push('/?page=1');
}
</script>
<template>
  <Teleport to="#mast-search"
    ><form class="search" @submit.prevent="load()">
      <input
        type="search"
        v-model.trim="filters.q"
        placeholder="Tìm sản phẩm"
        aria-label="Tìm sản phẩm"
      /><button class="plain" aria-label="Tìm kiếm"><Search :size="19" /></button></form
  ></Teleport>
  <Editorial
    :class="{ 'reference-photos': referencePhotos }"
    :pieces="pieces"
    @detail="showProduct"
    @browse="browse"
  />
  <section class="wrap" id="shop">
    <p v-if="!state.checkingShop && !state.csrf" class="error" role="alert">
      Chưa xác minh được phiên đăng nhập.
      <button @click="refreshBuyer">Thử lại</button>
    </p>
    <p v-if="state.actor?.role === 'user'" class="shop-greeting">Xin chào {{ state.actor.name }}</p>
    <div class="heading">
      <h1>
        Cửa hàng <sup>{{ data.pagination?.total }}</sup>
      </h1>
    </div>
    <Filters
      ref="filterForm"
      :model="filters"
      :categories="data.categories"
      @search="load()"
      @clear="clear"
    />
    <p v-if="error" class="error" role="alert">{{ error }}</p>
    <p v-else-if="busy">Đang tải…</p>
    <p v-else-if="!data.items.length">
      Không tìm thấy sản phẩm.
      <button @click="clear">Xem lại</button>
    </p>
    <div class="grid">
      <article v-for="(p, i) in data.items" :key="p.id">
        <div class="product">
          <ZoomPhoto :src="photo(p.avatar)" :alt="p.name" /><ZoomIn
            class="magnifier"
            aria-hidden="true"
          /><span v-if="!p.quantity">Hết hàng</span>
          <em v-if="p.temp_min != null" class="weather">Gợi ý {{ p.temp_min }}–{{ p.temp_max }} °C</em>
        </div>
        <small
          >{{ String(data.pagination.offset + i + 1).padStart(2, '0') }} · {{ p.category }} ·
          {{ p.quantity ? 'Còn ' + p.quantity : 'Hết hàng' }}</small
        >
        <h3>
          <button class="plain piece-name" type="button" @click="showProduct(p, $event.currentTarget)">
            {{ p.name }} <ArrowUpRight :size="16" aria-hidden="true" />
          </button>
        </h3>
        <div class="price">{{ price(p.price) }}</div>
        <Purchase
          v-if="state.actor?.role !== 'admin'"
          :product="p"
          v-model="qty[p.id]"
          v-model:size="chosen[p.id]"
          :disabled="!canShop"
          :pending="busy || adding"
          @buy="add(p)"
        />
      </article>
      <WinterAtlas
        v-if="showAtlas"
        :key="'atlas-' + data.pagination.page"
        v-model:mode="atlasMode"
        v-model:draft="atlasDraft"
        :page="data.pagination.page"
        :pages="data.pagination.total_pages"
        :temp="filters.temp === '' ? null : Number(filters.temp)"
        :counts="data.temperature_counts"
        @apply="applyAtlasTemperature"
        @page="load"
      />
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
  <dialog
    class="piece"
    ref="detail"
    aria-labelledby="piece-title"
    @close="!$event.target.open && (selected = null)"
    @click.self="detail.close()"
  >
    <button
      type="button"
      class="plain dismiss"
      aria-label="Đóng chi tiết"
      @click="detail.close()"
      autofocus
    >
      <X />
    </button>
    <div v-if="selected" class="piece-body">
      <ZoomPhoto :src="photo(selected.avatar)" :alt="selected.name" />
      <div class="piece-info">
        <p class="kicker">{{ selected.category }}</p>
        <h2 id="piece-title">{{ selected.name }}</h2>
        <strong class="price">{{ price(selected.price) }}</strong>
        <span v-if="selected.temp_min != null" class="weather"
          >Gợi ý mặc khi {{ selected.temp_min }}–{{ selected.temp_max }} °C</span
        >
        <p v-if="selected.description">{{ selected.description }}</p>
        <p v-if="selected.sizes?.length && selected.quantity">
          Tổng tồn · {{ selected.quantity }} sản phẩm
        </p>
        <p v-else>
          {{ selected.quantity ? 'Còn ' + selected.quantity + ' sản phẩm' : 'Hết hàng' }}
        </p>
        <Purchase
          v-if="state.actor?.role !== 'admin'"
          :product="selected"
          v-model="qty[selected.id]"
          v-model:size="chosen[selected.id]"
          :disabled="!canShop"
          :pending="busy || adding"
          @buy="add(selected, true)"
        />
        <p v-if="detailError" class="error" role="alert">{{ detailError }}</p>
      </div>
    </div>
  </dialog>
</template>
<style scoped>
.reference-photos :deep(.feature-photo) {
  object-position: 18% top;
}

@media (max-width: 1020px) {
  :global(header.mast:has(+ main .editorial.reference-photos)) {
    position: relative;
    background: var(--ink);
  }

  .reference-photos :deep(.spread--first) {
    min-height: max(510px, calc(95svh - 10rem));
  }
}

.piece-info .weather {
  color: var(--ink);
  font-size: 0.9rem;
  letter-spacing: 0.015em;
  font-variant-numeric: tabular-nums;
}
</style>
