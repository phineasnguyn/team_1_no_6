function useOrders({ orders }) {
  const { ref, reactive, computed, watch } = Vue;
  const initial = () => ({
    q: "",
    from: "",
    to: "",
    states: [1, 2],
    limit: 10,
  });
  const query = reactive(initial()),
    orderPage = ref(1);
  const clearOrders = () => {
    Object.assign(query, initial());
    orderPage.value = 1;
  };
  watch(
    query,
    () => {
      orderPage.value = 1;
    },
    { flush: "sync" },
  );
  const orderError = computed(() =>
    query.from && query.to && query.from > query.to
      ? "Ngày đặt từ phải trước hoặc bằng ngày đặt đến."
      : "",
  );
  const matched = computed(() => {
    if (orderError.value) return [];
    const { q, states, from, to } = query;
    const term = q.trim().toLowerCase();
    return orders
      .filter((o) => {
        const day = o.date.slice(0, 10);
        return (
          (!states.length || states.includes(o.status)) &&
          (!from || from <= day) &&
          (!to || day <= to) &&
          [o.name, o.email, o.code, o.receiver, o.phone].some((s) =>
            s.toLowerCase().includes(term),
          )
        );
      })
      .sort((a, b) => a.date.localeCompare(b.date));
  });
  const revenue = computed(() =>
    matched.value.reduce((sum, o) => sum + (o.status === 9 ? 0 : o.total), 0),
  );
  const orderPages = computed(() =>
    Math.max(1, Math.ceil(matched.value.length / query.limit)),
  );
  const rows = computed(() =>
    matched.value.slice(
      (orderPage.value - 1) * query.limit,
      orderPage.value * query.limit,
    ),
  );
  return {
    query,
    orderError,
    matched,
    revenue,
    orderPage,
    orderPages,
    rows,
    clearOrders,
  };
}
// Invented local examples only, with non-dialable telephone placeholders.
function sampleOrders(products) {
  const names = [
    "Hà My",
    "Minh An",
    "Gia Linh",
    "Bảo Anh",
    "Khánh Vy",
    "Thảo Nguyên",
    "Minh Khang",
    "Quỳnh Chi",
  ];
  return Array.from({ length: 18 }, (_, i) => {
    const p = products[[14, 10, 1, 13, 12, 4, 15, 2, 0][i % 9]];
    const size = Object.keys(p.sizes || {}).find((k) => p.sizes[k] > 0) || "";
    const count = Math.min((i % 3) + 1, p.sizes?.[size] ?? p.total);
    const day = String(2 + i).padStart(2, "0");
    return {
      code: "WP-26" + day + "0" + ((i % 8) + 1),
      date: "2026-12-" + day + " " + (i % 2 ? "14:30" : "09:15"),
      name: names[i % 8],
      email: "sample" + (i + 1) + "@example.test",
      receiver: names[(i + 2) % 8],
      phone: "000 000 00" + day,
      product: p.name,
      size,
      count,
      total: p.price_vnd * count,
      status: [1, 2, 1, 3, 2, 9][i % 6],
    };
  });
}
