function useCart({ products, cart }) {
  const drafts = Vue.reactive({});
  const shortage = Vue.ref(false);
  const reduced = Vue.ref(null);
  const productOf = (line) => products.find((p) => p.id === line.id);
  const lineKey = (line) => line.id + "-" + line.size;
  const normal = (line) => {
    const p = productOf(line);
    return p.sizes ? (p.sizes[line.size] ?? 0) : p.total;
  };
  // Freeze the simulated stock, otherwise every correction moves the limit.
  Vue.watch(
    shortage,
    (on) => {
      const first = cart[0];
      if (!on && reduced.value) delete drafts[reduced.value.key];
      reduced.value =
        on && first
          ? { key: lineKey(first), limit: Math.max(0, first.qty - 1) }
          : null;
    },
    { flush: "sync" },
  );
  function available(line) {
    return reduced.value?.key === lineKey(line)
      ? reduced.value.limit
      : normal(line);
  }
  const subtotal = (line) => line.qty * productOf(line).price_vnd;
  const cartSum = Vue.computed(() =>
    cart.reduce((sum, line) => sum + subtotal(line), 0),
  );
  const blocked = Vue.computed(
    () =>
      !cart.length ||
      cart.some(
        (line) =>
          line.qty > available(line) || line.qty < 1 || lineKey(line) in drafts,
      ),
  );
  function edit(line, raw) {
    const key = lineKey(line);
    if (!/^[1-9]\d*$/.test(String(raw)) || Number(raw) > available(line)) {
      drafts[key] = String(raw);
      return;
    }
    line.qty = Number(raw);
    delete drafts[key];
  }
  function remove(line) {
    const i = cart.indexOf(line);
    if (i < 0) return;
    if (reduced.value?.key === lineKey(line)) shortage.value = false;
    cart.splice(i, 1);
    delete drafts[lineKey(line)];
  }
  return {
    productOf,
    lineKey,
    available,
    subtotal,
    cartSum,
    blocked,
    drafts,
    edit,
    remove,
    shortage,
  };
}
