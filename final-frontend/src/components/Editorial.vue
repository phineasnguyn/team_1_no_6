<script setup>
import { reactive } from 'vue';
import { photo, price } from '../services/api';
import { ArrowUpRight, ArrowDown } from '@lucide/vue';

defineProps({
  pieces: {
    type: Array,
    default: () => [],
  },
});

const emit = defineEmits(['detail', 'browse']);

const failed = reactive(new Set());
function hasLandscape(piece) {
  return piece.landscape && !failed.has(piece.landscape);
}

function handleImageError(event, piece) {
  const src = event.currentTarget.currentSrc;
  if (hasLandscape(piece) && src && new URL(src).pathname === '/api/web/collection/' + piece.landscape) {
    failed.add(piece.landscape);
  }
}

function padIndex(n) {
  return String(n).padStart(2, '0');
}
</script>

<template>
  <section v-if="pieces && pieces.length" class="editorial" aria-label="Bộ sưu tập mùa đông">
    <div
      v-for="(p, index) in pieces"
      :key="p.id ?? index"
      class="spread"
      :class="{ 'spread--first': index === 0 }"
    >
      <button
        type="button"
        class="feature"
        :class="{ 'has-landscape': hasLandscape(p) }"
        :aria-label="'Xem sản phẩm ' + p.name"
        @click="emit('detail', p, $event.currentTarget)"
      >
        <picture :key="hasLandscape(p) ? p.landscape : p.avatar">
          <source
            v-if="hasLandscape(p)"
            media="(min-width: 740px)"
            :srcset="'/api/web/collection/' + p.landscape"
          />
          <img
            class="feature-photo"
            :style="hasLandscape(p) ? { '--focus-y': p.focusY + '%' } : null"
            :src="photo(p.avatar)"
            :alt="p.name"
            :loading="index === 0 ? 'eager' : 'lazy'"
            :fetchpriority="index === 0 ? 'high' : 'auto'"
            decoding="async"
            @error="handleImageError($event, p)"
          />
        </picture>
        <span class="feature-scrim" aria-hidden="true"></span>

        <span class="feature-copy">
          <span class="eyebrow">
            <span v-if="hasLandscape(p)" class="styling">Gợi ý phối đồ</span>
            <span class="season">BỘ SƯU TẬP MÙA ĐÔNG</span>
            <span class="sep" aria-hidden="true"></span>
            <span class="index">{{ padIndex(index + 1) }} / {{ padIndex(pieces.length) }}</span>
            <template v-if="p.category">
              <span class="sep" aria-hidden="true"></span>
              <span class="category">{{ p.category }}</span>
            </template>
          </span>

          <span class="title">{{ p.name }}</span>

          <span class="meta">
            <span class="editorial-price">{{ price(p.price) }}</span>
          </span>

          <span class="cta-pill">
            <span>Xem sản phẩm</span>
            <ArrowUpRight class="cta-icon" :size="16" :stroke-width="1.75" aria-hidden="true" />
          </span>
        </span>
      </button>

      <button v-if="index === 0" type="button" class="browse-link" @click="emit('browse')">
        <span class="browse-label">Tất cả sản phẩm</span>
        <ArrowDown class="browse-icon" :size="16" :stroke-width="1.75" aria-hidden="true" />
      </button>
    </div>
  </section>
</template>

<style scoped>
.editorial {
  position: relative;
  display: block;
  width: 100%;
  margin: 0;
  padding: 0;
  background-color: #0a1322;
  color: #ffffff;
}

.spread {
  position: relative;
  width: 100%;
  min-height: max(580px, 86svh);
  overflow: hidden;
  background-color: #0a1322;
}

.spread + .spread {
  border-top: 1px solid rgba(255, 255, 255, 0.08);
}

.feature {
  appearance: none;
  -webkit-appearance: none;
  position: relative;
  display: flex;
  flex-direction: column;
  justify-content: flex-end;
  align-items: flex-start;
  box-sizing: border-box;
  width: 100%;
  min-height: inherit;
  margin: 0;
  padding: 176px clamp(1.125rem, 5vw, 4.5rem) clamp(1.75rem, 5.5vh, 3.75rem);
  border: 0;
  border-radius: 0;
  background: transparent;
  color: #ffffff;
  font-family: inherit;
  text-align: left;
  cursor: pointer;
  overflow: hidden;
  box-shadow: none;
  transform: none;
  -webkit-tap-highlight-color: transparent;
}

.feature:hover,
.feature:active {
  border: 0;
  border-radius: 0;
  background: transparent;
  color: #ffffff;
  box-shadow: none;
  transform: none;
}

.feature:focus {
  outline: none;
}

.feature:focus-visible {
  outline: 2px solid #ffffff;
  outline-offset: -6px;
}

.feature-photo {
  position: absolute;
  inset: 0;
  z-index: 0;
  display: block;
  width: 100%;
  max-width: none;
  height: 100%;
  max-height: none;
  margin: 0;
  padding: 0;
  border: 0;
  border-radius: 0;
  object-fit: cover;
  object-position: center 14%;
  pointer-events: none;
  user-select: none;
}

.feature-scrim {
  position: absolute;
  inset: 0;
  z-index: 1;
  pointer-events: none;
  background:
    linear-gradient(
      180deg,
      rgba(9, 17, 30, 0.34) 0%,
      rgba(9, 17, 30, 0.06) 28%,
      rgba(9, 17, 30, 0.22) 55%,
      rgba(8, 16, 29, 0.78) 82%,
      rgba(6, 13, 24, 0.92) 100%
    ),
    radial-gradient(85% 75% at 0% 100%, rgba(6, 14, 27, 0.72) 0%, rgba(6, 14, 27, 0) 72%);
}

.spread--first .feature-scrim {
  background:
    linear-gradient(
      180deg,
      rgba(8, 16, 28, 0.56) 0%,
      rgba(8, 16, 28, 0.22) 125px,
      rgba(8, 16, 28, 0.06) 210px,
      rgba(8, 16, 28, 0.24) 56%,
      rgba(8, 16, 29, 0.8) 82%,
      rgba(6, 13, 24, 0.93) 100%
    ),
    radial-gradient(85% 75% at 0% 100%, rgba(6, 14, 27, 0.74) 0%, rgba(6, 14, 27, 0) 72%);
}

.styling {
  display: none;
}

@media (min-width: 740px) {
  .has-landscape .season {
    display: none;
  }
  .has-landscape .styling {
    display: inline;
  }
  .feature.has-landscape .feature-photo {
    object-position: center var(--focus-y);
  }
  .feature.has-landscape .feature-scrim {
    background:
      radial-gradient(38% 45% at 100% 100%, rgba(6, 13, 24, 0.56), transparent 80%),
      linear-gradient(to top, rgba(6, 13, 24, 0.55), transparent 40%),
      radial-gradient(78% 82% at 0% 100%, rgba(6, 14, 27, 0.94), transparent 88%),
      linear-gradient(to bottom, rgba(8, 16, 28, 0.7), transparent 26%);
  }
}

.feature-copy {
  position: relative;
  z-index: 2;
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 0.65rem;
  width: 100%;
  max-width: min(40rem, calc(100% - 13.5rem));
}

.eyebrow,
.category,
.title {
  max-width: 100%;
  overflow-wrap: anywhere;
}
.eyebrow {
  display: inline-flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.55rem;
  font-size: 0.75rem;
  font-weight: 500;
  letter-spacing: 0.16em;
  line-height: 1.4;
  text-transform: uppercase;
  color: rgba(241, 245, 249, 0.86);
}

.index {
  font-variant-numeric: tabular-nums;
  color: #ffffff;
}

.category {
  color: rgba(226, 232, 240, 0.82);
}

.sep {
  display: inline-block;
  width: 16px;
  height: 1px;
  background-color: rgba(255, 255, 255, 0.42);
}

.title {
  display: block;
  font-size: clamp(1.75rem, 4.2vw, 3.35rem);
  font-weight: 600;
  line-height: 1.1;
  letter-spacing: -0.022em;
  color: #ffffff;
  overflow-wrap: break-word;
  word-break: break-word;
  text-shadow: 0 2px 18px rgba(6, 12, 24, 0.35);
}

.meta {
  display: inline-flex;
  align-items: baseline;
  margin-top: 0.1rem;
}

.editorial-price {
  font-size: clamp(1.05rem, 1.6vw, 1.3rem);
  font-weight: 500;
  letter-spacing: 0.01em;
  line-height: 1.35;
  font-variant-numeric: tabular-nums;
  color: rgba(248, 250, 252, 0.96);
}

.cta-pill {
  display: inline-flex;
  align-items: center;
  gap: 0.5rem;
  margin-top: 0.55rem;
  padding: 0.65rem 1.3rem;
  border: 1px solid rgba(255, 255, 255, 0.78);
  border-radius: 999px;
  background-color: rgba(255, 255, 255, 0.06);
  color: #ffffff;
  font-size: 0.875rem;
  font-weight: 500;
  letter-spacing: 0.02em;
  line-height: 1.2;
}

.cta-icon {
  flex-shrink: 0;
}

.feature:hover .cta-pill,
.feature:focus-visible .cta-pill {
  background-color: #ffffff;
  border-color: #ffffff;
  color: #0a1322;
}

.browse-link {
  appearance: none;
  -webkit-appearance: none;
  position: absolute;
  right: clamp(1.125rem, 5vw, 4.5rem);
  bottom: clamp(1.5rem, 5.5vh, 3.75rem);
  z-index: 3;
  display: inline-flex;
  align-items: center;
  gap: 0.45rem;
  min-height: 44px;
  margin: 0;
  padding: 0.4rem 0.15rem;
  border: 0;
  border-radius: 0;
  background: transparent;
  color: #ffffff;
  font-family: inherit;
  font-size: 0.875rem;
  font-weight: 500;
  letter-spacing: 0.04em;
  line-height: 1.2;
  cursor: pointer;
  box-shadow: none;
  transform: none;
  -webkit-tap-highlight-color: transparent;
}

.browse-label {
  padding-bottom: 0.22rem;
  border-bottom: 1px solid rgba(255, 255, 255, 0.65);
}

.browse-icon {
  flex-shrink: 0;
  opacity: 0.92;
}

.browse-link:hover,
.browse-link:active {
  border: 0;
  border-radius: 0;
  background: transparent;
  color: #ffffff;
  box-shadow: none;
  transform: none;
}

.browse-link:hover .browse-label,
.browse-link:focus-visible .browse-label {
  border-bottom-color: #ffffff;
}

.browse-link:focus {
  outline: none;
}

.browse-link:focus-visible {
  outline: 2px solid #ffffff;
  outline-offset: 4px;
  border-radius: 2px;
}

@media (prefers-reduced-motion: no-preference) {
  .feature-photo {
    transition: transform 0.9s cubic-bezier(0.22, 1, 0.36, 1);
    will-change: transform;
  }

  .feature:hover .feature-photo,
  .feature:focus-visible .feature-photo {
    transform: scale(1.035);
  }

  .cta-pill {
    transition:
      background-color 0.22s ease,
      border-color 0.22s ease,
      color 0.22s ease;
  }

  .cta-icon,
  .browse-icon {
    transition: transform 0.22s ease;
  }

  .feature:hover .cta-icon,
  .feature:focus-visible .cta-icon {
    transform: translate(2px, -2px);
  }

  .browse-link:hover .browse-icon,
  .browse-link:focus-visible .browse-icon {
    transform: translateY(3px);
  }
}

@media (max-width: 639px) {
  .feature {
    padding-top: 164px;
    padding-bottom: 1.5rem;
  }

  .spread--first .feature {
    padding-bottom: 4.5rem;
  }

  .feature-copy {
    max-width: 100%;
    gap: 0.5rem;
  }

  .browse-link {
    right: 1.125rem;
    bottom: 0.85rem;
  }
}
</style>
