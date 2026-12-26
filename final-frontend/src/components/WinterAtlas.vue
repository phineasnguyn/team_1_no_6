<script setup>
import '../atlas.css';
import { computed, nextTick, ref } from 'vue';
import { cities, scene, route, postmark } from '../services/winterAtlas';

const props = defineProps({
  page: { type: Number, default: 1 },
  pages: { type: Number, default: 10 },
  temp: Number,
  counts: { type: Object, default: () => ({}) },
  mode: { type: String, default: 'day' },
});

const emit = defineEmits(['update:mode', 'apply', 'page']);

const city = computed(() => cities[(props.page - 1) % cities.length]);
const draft = defineModel('draft', { type: Number, required: true });
const total = computed(() => props.counts?.[draft.value] ?? 0);

const back = ref(false);
const stamp = ref(null);
const closeButton = ref(null);

async function flip(show) {
  back.value = show;
  await nextTick();
  const target = back.value ? closeButton.value : stamp.value;
  target?.focus();
}

function choose(event) {
  if (
    event?.type === 'keydown' &&
    event.key !== 'Enter' &&
    event.key !== ' ' &&
    event.key !== 'Spacebar' &&
    event.code !== 'Space'
  ) {
    return;
  }
  const stop = event?.target?.closest?.('[data-stop]');
  if (!stop) return;
  if (event.type === 'keydown') event.preventDefault();
  const raw = stop.getAttribute('data-stop');
  const next = raw === null || raw.trim() === '' ? NaN : Number(raw);
  if (!Number.isInteger(next) || next < 1 || (props.pages != null && next > props.pages)) {
    return;
  }
  if (next === props.page) {
    flip(false);
    return;
  }
  emit('page', next);
}

function toggleMode() {
  emit('update:mode', props.mode === 'night' ? 'day' : 'night');
}

function apply() {
  emit('apply', Number(draft.value));
}
</script>
<template>
  <aside
    class="winter-atlas"
    :aria-label="'Winter Atlas · ' + city.name"
    @keydown.esc="back && flip(false)"
  >
    <div class="d-card" :data-mode="mode" :data-side="back ? 'back' : 'front'">
      <div class="d-head">
        <div class="d-meta">
          <span class="d-brand">Winter Atlas</span>
          <span class="d-page">
            · {{ String(page).padStart(2, '0') }} / {{ String(pages).padStart(2, '0') }}</span
          >
        </div>
        <button v-if="!back" type="button" class="plain d-mode" @click="toggleMode">
          {{ mode === 'night' ? '☀  Xem ban ngày' : '☾  Xem cực quang' }}
        </button>
      </div>
      <!-- Only local prints from static city records and numeric page indices are rendered as SVG. -->
      <section v-if="!back" class="d-front">
        <figure
          class="d-scene"
          aria-hidden="true"
          v-html="scene(((page - 1) % cities.length) + 1, mode)"
        ></figure>
        <div class="d-post">
          <div class="d-info">
            <p class="d-country">{{ city.country }}</p>
            <h2 class="d-city">{{ city.name }}</h2>
            <p class="d-note">{{ mode === 'night' ? city.nightNote : city.note }}</p>
          </div>
          <button
            ref="stamp"
            class="plain d-stamp"
            type="button"
            aria-label="Mở bản đồ Winter Atlas"
            @click="flip(true)"
          >
            <span class="d-stamp-art" aria-hidden="true" v-html="postmark(page)"></span>
            <span class="d-stamp-txt">Bản đồ ↗</span>
          </button>
        </div>
        <div class="d-panel">
          <div class="d-bar">
            <span class="d-temp">{{ draft }} °C</span>
            <input
              v-model.number="draft"
              class="d-range"
              type="range"
              :min="Math.min(-10, temp ?? 0)"
              :max="Math.max(30, temp ?? 0)"
              :aria-valuetext="draft + ' °C'"
              aria-label="Nhiệt độ gợi ý phối đồ"
            />
          </div>
          <button class="d-apply" type="button" @click="apply">
            Xem <span aria-live="polite">{{ total }} mẫu</span> →
          </button>
        </div>
      </section>
      <section v-else class="d-back">
        <div class="d-back-head">
          <span class="d-back-title">{{ city.name }}</span>
          <button ref="closeButton" type="button" class="plain d-back-btn" @click="flip(false)">
            ← Bưu thiếp
          </button>
        </div>
        <div class="d-map" @click="choose" @keydown="choose" v-html="route(page, pages)"></div>
        <p>Chọn một thành phố để đến trang tương ứng.</p>
      </section>
    </div>
  </aside>
</template>
