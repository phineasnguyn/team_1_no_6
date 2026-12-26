<script setup>
import { computed } from 'vue';

const rows = defineModel({ type: Array, required: true });
const props = defineProps({ error: String });
const emit = defineEmits(['clear']);
const SIZE_RE = /^(?:XXS|XS|S|M|L|XL|XXL|3XL|4XL|[1-5]\d)$/;

const commit = (next) => {
  rows.value = next;
  emit('clear');
};
const addRow = () => commit([...rows.value, { size_code: '', quantity: 0 }]);
const addPreset = () => commit(['S', 'M', 'L', 'XL'].map((size_code) => ({ size_code, quantity: 0 })));
const removeRow = (i) => commit(rows.value.filter((_, idx) => idx !== i));
const setSize = (i, e) => {
  const size_code = e.target.value.toUpperCase().trim();
  e.target.value = size_code;
  commit(rows.value.map((r, idx) => (idx === i ? { ...r, size_code } : r)));
};
const setQty = (i, v) => {
  const t = String(v).trim();
  commit(rows.value.map((r, idx) => (idx === i ? { ...r, quantity: t === '' ? '' : Number(t) } : r)));
};

const counts = computed(() =>
  rows.value.reduce((m, r) => {
    const c = String(r?.size_code ?? '')
      .trim()
      .toUpperCase();
    if (c) m[c] = (m[c] || 0) + 1;
    return m;
  }, {}),
);

const issues = computed(() =>
  rows.value.map((r) => {
    const c = String(r?.size_code ?? '')
      .trim()
      .toUpperCase();
    const q = r?.quantity,
      empty = String(q ?? '').trim() === '',
      n = Number(q),
      err = [];
    if (!c) err.push('Nhập cỡ (XXS–4XL, 10–59)');
    else if (!SIZE_RE.test(c)) err.push('Chọn cỡ XXS–4XL hoặc 10–59');
    else if (counts.value[c] > 1) err.push('Trùng mã cỡ');
    if (empty || typeof q === 'boolean' || !Number.isInteger(n) || n < 0 || n > 99999)
      err.push('Tồn kho phải là số nguyên 0–99999');
    return err.join(' · ');
  }),
);

const total = computed(() =>
  rows.value.reduce((s, r) => {
    const q = r?.quantity,
      n = Number(q);
    return (
      s +
      (String(q ?? '').trim() !== '' &&
      typeof q !== 'boolean' &&
      Number.isInteger(n) &&
      n >= 0 &&
      n <= 99999
        ? n
        : 0)
    );
  }, 0),
);

const alertText = computed(() => {
  const bad = issues.value.filter(Boolean).length;
  return [props.error, bad ? `Có ${bad} dòng cỡ chưa hợp lệ.` : ''].filter(Boolean).join(' — ');
});
</script>

<template>
  <fieldset class="se size-editor">
    <legend class="se-legend">Tồn kho theo cỡ</legend>
    <p v-if="alertText" role="alert" class="se-alert">{{ alertText }}</p>
    <p v-if="!rows.length" class="se-note">Chưa chia theo cỡ — vẫn dùng ô tồn kho chung hiện có.</p>
    <div v-if="rows.length" class="se-row se-head" aria-hidden="true">
      <span>Mã cỡ</span><span>Tồn kho</span>
    </div>
    <div v-for="(row, i) in rows" :key="i" class="se-item" role="group" :aria-label="`Dòng cỡ ${i + 1}`">
      <div class="se-row">
        <input
          type="text"
          class="se-in se-code"
          :value="row.size_code"
          maxlength="4"
          placeholder="S, XL, 42"
          autocapitalize="characters"
          :aria-label="`Mã cỡ dòng ${i + 1}`"
          :aria-invalid="!!issues[i]"
          @input="setSize(i, $event)"
        />
        <input
          type="number"
          class="se-in"
          :value="row.quantity"
          min="0"
          max="99999"
          step="1"
          inputmode="numeric"
          placeholder="0"
          :aria-label="`Số lượng tồn dòng ${i + 1}`"
          :aria-invalid="!!issues[i]"
          @input="setQty(i, $event.target.value)"
        />
        <button
          type="button"
          class="se-btn se-del"
          :aria-label="`Xóa cỡ dòng ${i + 1}`"
          @click="removeRow(i)"
        >
          Xóa
        </button>
      </div>
      <small v-if="issues[i]" class="se-hint">{{ issues[i] }}</small>
    </div>
    <div class="se-bar">
      <div class="se-acts">
        <button type="button" class="se-btn se-pri" @click="addRow">+ Thêm cỡ</button>
        <button v-if="!rows.length" type="button" class="se-btn" @click="addPreset">Thêm S–XL</button>
      </div>
      <span v-if="rows.length" class="se-total" aria-live="polite"
        >Tổng tồn <strong>{{ total }}</strong></span
      >
    </div>
  </fieldset>
</template>

<style scoped>
.se-head {
  margin-block: 0.35rem;
  font-size: 0.8rem;
  color: var(--muted);
  font-weight: 600;
}
.se-row.se-head {
  grid-template-columns: minmax(0, 5.2rem) 1fr;
}
.se .se-row button.se-del {
  min-width: 44px;
  padding-inline: 6px;
}

.se {
  min-width: 0;
  width: 100%;
  box-sizing: border-box;
  margin: 0;
  padding: 0.75rem;
  border: 1px solid var(--line);
  border-radius: 8px;
  background: var(--cream);
  color: var(--ink);
}
.se-legend {
  padding: 0 0.35rem;
  font-weight: 600;
  font-size: 0.92rem;
  color: var(--ink);
}
.se-alert {
  margin: 0 0 0.5rem;
  padding: 0.4rem 0.55rem;
  border-radius: 6px;
  background: #fdf0ef;
  border: 1px solid #e0a8a5;
  color: #8c2320;
  font-size: 0.82rem;
}
.se-note {
  margin: 0 0 0.55rem;
  font-size: 0.83rem;
  color: var(--muted);
}
.se-item {
  min-width: 0;
  margin-bottom: 0.45rem;
}
.se-row {
  display: grid;
  grid-template-columns: minmax(0, 5.2rem) minmax(0, 1fr) auto;
  gap: 0.35rem;
  align-items: center;
  min-width: 0;
}
.se-in {
  min-width: 0;
  width: 100%;
  box-sizing: border-box;
  padding: 0.38rem 0.45rem;
  border: 1px solid var(--line);
  border-radius: 6px;
  background: var(--paper);
  color: var(--ink);
  font-size: 0.88rem;
}
.se-in:focus {
  outline: 2px solid var(--ink);
  outline-offset: 1px;
}
.se-code {
  text-transform: uppercase;
  font-weight: 600;
}
.se-hint {
  display: block;
  margin-top: 0.18rem;
  color: #8c2320;
  font-size: 0.76rem;
}
.se-bar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 0.4rem;
  margin-top: 0.5rem;
}
.se-acts {
  display: flex;
  flex-wrap: wrap;
  gap: 0.35rem;
}
.se-btn {
  padding: 0.36rem 0.65rem;
  border: 1px solid var(--ink);
  border-radius: 6px;
  background: #f2ece1;
  color: var(--ink);
  font-size: 0.83rem;
  font-weight: 500;
  cursor: pointer;
}
.se-pri {
  background: var(--ink);
  color: var(--cream);
}
.se-del {
  border-color: var(--line);
  background: transparent;
  color: var(--muted);
  padding: 0.36rem 0.5rem;
}
.se-total {
  font-size: 0.85rem;
  color: var(--ink);
}
</style>
