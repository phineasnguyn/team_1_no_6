<script setup>
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import { RouterLink, useRoute } from 'vue-router';
import { UserRound, ChevronDown, ShoppingBag, Snowflake } from '@lucide/vue';
import { photo, state } from '../services/api';

const emit = defineEmits(['logout']);

const route = useRoute();
const menuOpen = ref(false);
const accountEl = ref(null);
const triggerEl = ref(null);
const imgErr = ref(false);

const isRoot = computed(() => route.path === '/');
const isUser = computed(() => state.actor?.role === 'user');

const avatarSrc = computed(() => {
  const raw = state.actor?.avatar;
  if (!raw || imgErr.value) return '';
  return photo(raw) || '';
});

function toggleMenu() {
  menuOpen.value = !menuOpen.value;
}

function closeMenu() {
  menuOpen.value = false;
}

function onLogout() {
  menuOpen.value = false;
  emit('logout');
}

function onOutsidePress(event) {
  if (!menuOpen.value) return;
  if (accountEl.value && !accountEl.value.contains(event.target)) {
    menuOpen.value = false;
  }
}

function onKeydown(event) {
  if (event.key === 'Escape' && menuOpen.value) {
    event.preventDefault();
    menuOpen.value = false;
    triggerEl.value?.focus();
  }
}

watch(
  () => route.fullPath,
  () => {
    menuOpen.value = false;
  },
);

watch(
  () => state.csrf,
  () => {
    menuOpen.value = false;
  },
);

watch(
  () => state.actor,
  (actor) => {
    imgErr.value = false;
    if (!actor) menuOpen.value = false;
  },
);

watch(
  () => state.actor?.avatar,
  () => {
    imgErr.value = false;
  },
);

onMounted(() => {
  if (typeof document === 'undefined') return;
  document.addEventListener('mousedown', onOutsidePress);
  document.addEventListener('click', onOutsidePress);
  document.addEventListener('keydown', onKeydown);
});

onBeforeUnmount(() => {
  if (typeof document === 'undefined') return;
  document.removeEventListener('mousedown', onOutsidePress);
  document.removeEventListener('click', onOutsidePress);
  document.removeEventListener('keydown', onKeydown);
});
</script>

<template>
  <header class="mast">
    <RouterLink to="/" class="brand logo">
      <Snowflake class="brand-icon" :size="18" :stroke-width="1.6" aria-hidden="true" />
      <span class="brand-title">The Winter Prince</span>
    </RouterLink>

    <nav class="mast-nav" aria-label="Điều hướng chính">
      <RouterLink to="/?page=1" class="mast-link">Cửa hàng</RouterLink>
      <RouterLink v-if="state.actor" to="/home" class="mast-link">Trang chủ</RouterLink>
    </nav>

    <div id="mast-search" class="mast-search"></div>

    <div class="right">
      <template v-if="!state.actor">
        <RouterLink v-if="isRoot" to="/register" class="mast-link">Đăng ký</RouterLink>
        <RouterLink to="/login" class="mast-link mast-login">Đăng nhập</RouterLink>
      </template>

      <template v-else>
        <RouterLink v-if="isUser" to="/cart" class="bag-link" aria-label="Giỏ hàng">
          <ShoppingBag :size="18" :stroke-width="1.7" aria-hidden="true" />
          <span class="bag-count">{{ state.count ?? 0 }}</span>
        </RouterLink>

        <div ref="accountEl" class="account">
          <button
            ref="triggerEl"
            type="button"
            class="plain account-btn"
            :aria-expanded="menuOpen ? 'true' : 'false'"
            @click="toggleMenu"
          >
            <img v-if="avatarSrc" :src="avatarSrc" alt="" class="avatar" @error="imgErr = true" />
            <UserRound v-else class="avatar avatar-fallback" :size="32" aria-hidden="true" />
            <span class="account-name">{{ state.actor.name }}</span>
            <ChevronDown
              class="chevron"
              :class="{ open: menuOpen }"
              :size="14"
              :stroke-width="1.75"
              aria-hidden="true"
            />
          </button>

          <div v-if="menuOpen" class="dropdown">
            <div class="dropdown-head">
              <span class="dropdown-actor">{{ state.actor.name }}</span>
              <small class="dropdown-login">Đăng nhập · {{ state.actor.login_at }}</small>
            </div>

            <RouterLink v-if="isUser" to="/profile" class="dropdown-item" @click="closeMenu">
              My Profile · Hồ sơ
            </RouterLink>

            <RouterLink v-if="isUser" to="/orders" class="dropdown-item" @click="closeMenu">
              Đơn hàng của tôi
            </RouterLink>

            <button type="button" class="plain dropdown-item dropdown-logout" @click="onLogout">
              Đăng xuất
            </button>
          </div>
        </div>
      </template>
    </div>
  </header>
</template>

<style scoped>
header.mast {
  --mast-ink: var(--ink, #102136);
  --mast-cream: var(--cream, #f6f3ec);
  --mast-line: var(--line, rgba(16, 33, 54, 0.14));
  --mast-gutter: var(--gutter, 5vw);

  position: relative;
  z-index: 4;
  box-sizing: border-box;
  width: 100%;
  display: grid;
  grid-template-columns: auto auto minmax(0, 1fr) auto;
  grid-template-areas: 'brand nav search right';
  align-items: center;
  column-gap: 1.5rem;
  row-gap: 0.65rem;
  padding: 1.15rem var(--mast-gutter);
  background: var(--mast-cream);
  color: var(--mast-ink);
  border-bottom: 1px solid var(--mast-line);
}

header.mast:has(+ main .editorial) {
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  background: transparent;
  color: #ffffff;
  border-bottom-color: rgba(255, 255, 255, 0.2);
}

header.mast > nav,
header.mast > nav:first-child {
  display: flex;
}

.brand {
  grid-area: brand;
  display: inline-flex;
  align-items: center;
  gap: 0.5rem;
  color: inherit;
  text-decoration: none;
  white-space: nowrap;
}

.brand-icon {
  flex-shrink: 0;
}

.brand-title {
  font-family: 'Times New Roman', Times, Georgia, serif;
  font-size: clamp(22px, 2vw, 34px);
  font-weight: 500;
  letter-spacing: 0.04em;
  line-height: 1.1;
}

.mast-nav {
  grid-area: nav;
  display: flex;
  align-items: center;
  flex-wrap: nowrap;
  gap: 1.15rem;
  min-width: 0;
}

.mast-search {
  grid-area: search;
  min-width: 0;
  width: 100%;
  display: flex;
  align-items: center;
  justify-content: flex-end;
}

.mast-search :deep(form) {
  width: 100%;
  max-width: 22rem;
  min-width: 0;
}

.right {
  grid-area: right;
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: 0.9rem;
  min-width: 0;
}

.mast-link {
  color: inherit;
  text-decoration: none;
  font-size: 0.875rem;
  font-weight: 500;
  letter-spacing: 0.02em;
  line-height: 1.25;
  padding: 0.25rem 0.1rem;
  border-bottom: 1px solid transparent;
  white-space: nowrap;
  transition:
    border-color 0.18s ease,
    opacity 0.18s ease;
}

.mast-link:hover,
.mast-link.router-link-active {
  border-bottom-color: currentColor;
}

.mast-login {
  padding: 0.35rem 0.75rem;
  border: 1px solid currentColor;
  border-radius: 999px;
}

.mast-login:hover {
  opacity: 0.82;
}

.bag-link {
  display: inline-flex;
  align-items: center;
  gap: 0.35rem;
  color: inherit;
  text-decoration: none;
  padding: 0.3rem 0.45rem;
  border-radius: 999px;
  white-space: nowrap;
}

.bag-count {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 1.2rem;
  height: 1.2rem;
  padding: 0 0.3rem;
  border-radius: 999px;
  font-size: 0.72rem;
  font-weight: 600;
  line-height: 1;
  background: var(--mast-ink);
  color: var(--mast-cream);
}

header.mast:has(+ main .editorial) .bag-count {
  background: #ffffff;
  color: var(--mast-ink);
}

.account {
  position: relative;
  display: inline-flex;
  align-items: center;
  min-width: 0;
}

.account > button.plain.account-btn {
  display: inline-flex;
  align-items: center;
  gap: 0.45rem;
  padding: 0.2rem 0.35rem;
  margin: 0;
  background: transparent;
  border: 1px solid transparent;
  border-radius: 999px;
  color: inherit;
  font: inherit;
  cursor: pointer;
  min-width: 0;
  max-width: 100%;
}

.avatar {
  width: 32px;
  height: 32px;
  border-radius: 50%;
  object-fit: cover;
  flex-shrink: 0;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  border: 1px solid currentColor;
}

.avatar-fallback {
  font-family: 'Times New Roman', Times, Georgia, serif;
  font-size: 0.85rem;
  font-weight: 600;
  background: rgba(16, 33, 54, 0.08);
}

header.mast:has(+ main .editorial) .avatar-fallback {
  background: rgba(255, 255, 255, 0.16);
}

header.mast .account-name {
  display: inline-block;
  max-width: 9rem;
  min-width: 2.25rem;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-size: 0.85rem;
  font-weight: 500;
  line-height: 1.25;
}

.chevron {
  flex-shrink: 0;
  transition: transform 0.18s ease;
}

.chevron.open {
  transform: rotate(180deg);
}

.dropdown {
  position: absolute;
  top: calc(100% + 0.5rem);
  right: 0;
  z-index: 30;
  min-width: 13.5rem;
  max-width: min(18rem, calc(100vw - 1rem));
  padding: 0.45rem;
  display: flex;
  flex-direction: column;
  gap: 0.15rem;
  background: var(--mast-cream);
  color: var(--mast-ink);
  border: 1px solid var(--mast-line);
  border-radius: 0.5rem;
  box-shadow: 0 12px 28px rgba(16, 33, 54, 0.14);
}

.dropdown-head {
  display: flex;
  flex-direction: column;
  gap: 0.15rem;
  padding: 0.45rem 0.6rem 0.55rem;
  margin-bottom: 0.2rem;
  border-bottom: 1px solid var(--mast-line);
}

.dropdown-actor {
  font-size: 0.85rem;
  font-weight: 600;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.dropdown-login {
  font-size: 0.75rem;
  opacity: 0.72;
  word-break: break-word;
}

.dropdown-item {
  display: flex;
  align-items: center;
  width: 100%;
  box-sizing: border-box;
  padding: 0.5rem 0.6rem;
  border: 0;
  border-radius: 0.35rem;
  background: transparent;
  color: var(--mast-ink);
  text-decoration: none;
  text-align: left;
  font: inherit;
  font-size: 0.85rem;
  cursor: pointer;
}

.dropdown-item:hover {
  background: rgba(16, 33, 54, 0.07);
}

.dropdown-logout {
  margin-top: 0.15rem;
  border-top: 1px solid var(--mast-line);
  border-radius: 0 0 0.35rem 0.35rem;
  padding-top: 0.55rem;
}

.brand:focus-visible,
.mast-link:focus-visible,
.bag-link:focus-visible,
.account > button.plain.account-btn:focus-visible {
  outline: 2px solid currentColor;
  outline-offset: 2px;
  border-radius: 0.25rem;
}

.dropdown-item:focus-visible {
  outline: 2px solid var(--mast-ink);
  outline-offset: -2px;
}

@media (max-width: 1020px) {
  header.mast {
    grid-template-columns: minmax(0, 1fr) auto;
    grid-template-areas:
      'brand right'
      'nav search';
    padding: 0.9rem var(--mast-gutter);
    column-gap: 0.85rem;
    row-gap: 0.55rem;
  }

  .mast-search :deep(form) {
    max-width: 100%;
  }

  header.mast .account-name {
    max-width: 6.5rem;
  }
}

@media (max-width: 680px) {
  header.mast {
    grid-template-columns: auto minmax(0, 1fr);
    grid-template-areas:
      'brand brand'
      'nav right'
      'search search';
    padding: 0.7rem 0.65rem;
    column-gap: 0.45rem;
    row-gap: 0.45rem;
  }

  .mast-search:empty {
    display: none;
  }

  .brand-title {
    font-size: 1.45rem;
  }

  .mast-nav {
    gap: 0.55rem;
  }

  .right {
    gap: 0.4rem;
  }

  .mast-link {
    font-size: 0.8rem;
  }

  .mast-login {
    padding: 0.25rem 0.55rem;
  }

  .bag-link {
    padding: 0.2rem 0.3rem;
    gap: 0.25rem;
  }

  .account > button.plain.account-btn {
    gap: 0.3rem;
    padding: 0.15rem 0.2rem;
  }

  header.mast .account-name {
    display: inline-block;
    max-width: 5.2rem;
    font-size: 0.78rem;
  }
}
.brand .brand-title {
  display: inline;
  padding: 0;
  background: none;
  color: inherit;
  letter-spacing: -0.035em;
}
.mast-search:empty {
  display: none;
}
.mast-nav .mast-link,
.mast-login {
  min-height: 40px;
  display: inline-flex;
  align-items: center;
}
header.mast:has(+ main .editorial) {
  background: linear-gradient(#08142688, transparent);
  border: 0;
}
@media (max-width: 365px) {
  .mast-nav {
    gap: 6px;
  }
  .mast-link {
    font-size: 11px;
  }
  .right {
    gap: 1px;
  }
  .account .chevron {
    display: none;
  }
  .bag-link {
    padding: 0;
  }
}
</style>
