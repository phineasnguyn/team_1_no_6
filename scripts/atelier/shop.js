function useShop({
  products = [],
  cart = [],
  member = { value: false },
  tell = () => {},
} = {}) {
  const { reactive, ref, computed, watch } = Vue;
  const list = () =>
    Array.isArray(products) ? products : products?.value || [];
  const init = () => ({
    q: "",
    category: "",
    min: "",
    max: "",
    temp: "",
    sort: "new",
    limit: 10,
  });
  const filters = reactive(init());
  const page = ref(1);
  const chosen = reactive({});
  const qty = reactive({});

  for (const p of list()) {
    chosen[p.id] = "";
    qty[p.id] = 1;
  }

  watch(
    filters,
    () => {
      page.value = 1;
    },
    { deep: true, flush: "sync" },
  );

  const trim = (v) => String(v ?? "").trim();

  const filterError = computed(() => {
    const min = trim(filters.min),
      max = trim(filters.max),
      temp = trim(filters.temp);
    if (min && !/^\d+$/.test(min)) return "Giá từ phải là số nguyên dương.";
    if (max && !/^\d+$/.test(max)) return "Giá đến phải là số nguyên dương.";
    if (min && max && Number(min) > Number(max))
      return "Giá từ phải nhỏ hơn hoặc bằng giá đến.";
    if (temp && !/^[+-]?\d+$/.test(temp)) return "Nhiệt độ phải là số nguyên.";
    return "";
  });

  const results = computed(() => {
    if (filterError.value) return [];
    const q = trim(filters.q).toLowerCase();
    const cat = trim(filters.category);
    const min = trim(filters.min),
      max = trim(filters.max),
      temp = trim(filters.temp);
    const tNum = temp ? Number(temp) : null;

    return list()
      .filter((p) => {
        if (q) {
          const n = String(p.name ?? "").toLowerCase(),
            d = String(p.description ?? "").toLowerCase();
          if (!n.includes(q) && !d.includes(q)) return false;
        }
        if (
          cat &&
          (!/^\d+$/.test(cat) || Number(p.category_id) !== Number(cat))
        )
          return false;
        if (min && p.price_vnd < Number(min)) return false;
        if (max && p.price_vnd > Number(max)) return false;
        if (tNum !== null) {
          const r = p.test_range_c;
          if (!Array.isArray(r) || r.length < 2 || tNum < r[0] || tNum > r[1])
            return false;
        }
        return true;
      })
      .sort((a, b) => {
        if (filters.sort === "low")
          return a.price_vnd - b.price_vnd || b.id - a.id;
        if (filters.sort === "high")
          return b.price_vnd - a.price_vnd || b.id - a.id;
        if (filters.sort === "name")
          return (
            String(a.name ?? "").localeCompare(String(b.name ?? ""), "vi") ||
            b.id - a.id
          );
        return b.id - a.id;
      });
  });

  const lim = () => Math.max(1, Number(filters.limit) || 10);
  const pages = computed(() =>
    Math.max(1, Math.ceil(results.value.length / lim())),
  );
  const items = computed(() => {
    const n = lim(),
      s = (page.value - 1) * n;
    return results.value.slice(s, s + n);
  });

  function reset() {
    Object.assign(filters, init());
    page.value = 1;
  }

  function stock(p) {
    if (!p) return 0;
    if (p.sizes === null || p.sizes === undefined) return Number(p.total) || 0;
    const s = chosen[p.id];
    return s && Object.prototype.hasOwnProperty.call(p.sizes, s)
      ? Number(p.sizes[s]) || 0
      : 0;
  }

  function left(p) {
    const total = stock(p);
    if (total <= 0) return 0;
    if (!member.value) return total;
    const size = p.sizes ? chosen[p.id] || "" : "";
    const used = cart.reduce(
      (n, it) =>
        it.id === p.id && (it.size || "") === size
          ? n + (Number(it.qty) || 0)
          : n,
      0,
    );
    return Math.max(0, total - used);
  }

  function getQty(id) {
    const raw = id in qty ? qty[id] : 1;
    if (typeof raw === "number")
      return Number.isInteger(raw) && raw >= 1 ? raw : 0;
    return typeof raw === "string" && /^[1-9]\d*$/.test(raw.trim())
      ? Number(raw.trim())
      : 0;
  }

  function stepQty(p, delta) {
    if (!left(p)) return;
    const value = getQty(p.id);
    qty[p.id] = value ? Math.min(left(p), Math.max(1, value + delta)) : 1;
  }

  function canAdd(p) {
    if (!p) return false;
    const n = getQty(p.id);
    return n >= 1 && n <= left(p);
  }

  function add(p) {
    if (!member || !member.value) {
      if (tell) tell("Vui lòng đăng nhập thành viên để mua hàng.");
      return false;
    }
    if (!canAdd(p)) return false;
    const n = getQty(p.id);
    const size = p.sizes ? chosen[p.id] : "";
    const hit = cart.find((it) => it.id === p.id && (it.size || "") === size);
    if (hit) hit.qty += n;
    else cart.push({ id: p.id, size, qty: n });
    qty[p.id] = 1;
    if (tell) tell("Đã thêm sản phẩm vào giỏ hàng.");
    return true;
  }

  return {
    filters,
    filterError,
    results,
    page,
    pages,
    items,
    reset,
    chosen,
    qty,
    stock,
    left,
    stepQty,
    canAdd,
    add,
  };
}
