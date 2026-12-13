<script setup>
import { ref, reactive, onMounted } from 'vue';
import { useRouter, useRoute } from 'vue-router';
import { Search, ArrowDownRight } from '@lucide/vue';
import { api, params, photo, price } from '../services/api';
import Pager from '../components/Pager.vue';
const route = useRoute(),
  router = useRouter();
const data = ref({ items: [] }),
  error = ref(''),
  busy = ref(false);
const filters = reactive({ q: '', per_page: 10, ...route.query });
async function load(page = 1, scroll = true) {
  busy.value = true;
  error.value = '';
  try {
    filters.page = page;
    const query = params(filters);
    data.value = await api('shop/products.php?' + query);
    if (scroll) {
      await router.replace('/?' + query);
      document.getElementById('shop')?.scrollIntoView();
    }
  } catch (e) {
    error.value = e.message;
  } finally {
    busy.value = false;
  }
}
onMounted(() => load(+filters.page || 1, false));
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
      <article v-for="p in data.items" :key="p.id">
        <div class="product">
          <img :src="photo(p.avatar)" :alt="p.name" loading="lazy" /><span v-if="!p.quantity"
            >Hết hàng</span
          >
        </div>
        <small>{{ p.category }} · {{ p.quantity ? 'Còn ' + p.quantity : 'Hết hàng' }}</small>
        <h3>{{ p.name }}</h3>
        <div>{{ price(p.price) }}</div>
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
