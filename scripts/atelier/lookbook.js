function useLookbook({ products = [], member, canAdd, add, go, tell } = {}) {
  const featured = Vue.ref(null);
  const find = (x) => {
    const id = x && typeof x === "object" ? x.id : x;
    return id == null
      ? null
      : (Vue.unref(products) || []).find((p) => p && p.id === id) || null;
  };
  const looks = [19, 18, 20, 11, 15].map(find).filter(Boolean);
  const modal = () =>
    typeof document !== "undefined" && document.getElementById("piece");

  function showProduct(p) {
    const cur = find(p);
    if (!cur) {
      featured.value = null;
      if (modal()?.open) modal().close();
      return;
    }
    featured.value = cur;
    Vue.nextTick(() => {
      const d = modal();
      if (featured.value && d && !d.open) d.showModal();
    });
  }

  function buyLook() {
    const p = find(featured.value);
    if (!p || !(p.total > 0) || !canAdd(p)) return;
    if (!member.value) {
      member.value = true;
      tell("Đã bật đăng nhập thử, vui lòng bấm lại.");
      return;
    }
    if (add(p)) {
      const d = modal();
      if (d) d.close();
      featured.value = null;
      go("cart");
    }
  }

  return { looks, featured, showProduct, buyLook };
}
