function useCampaign({ products, filters, reset, go, screen }) {
  const term = Vue.ref("");
  const menu = Vue.ref(false);
  if (screen)
    Vue.watch(screen, () => {
      menu.value = false;
    });
  const list = Array.isArray(products) ? products : products?.value || [];
  const looks = [21, 22, 23]
    .map((id) =>
      list.find((p) => p?.id === id && p.campaign === true && !p.privateOnly),
    )
    .filter(Boolean);
  const openShop = (id) => {
    reset();
    filters.category = id || "";
    term.value = "";
    go("shop");
  };
  const searchShop = () => {
    reset();
    filters.q = (term.value || "").trim();
    go("shop");
  };
  return { term, menu, looks, openShop, searchShop };
}

function useLookbook(context = {}) {
  const { products = [], member, canAdd, add, go, tell } = context;
  const featured = Vue.ref(null);
  const find = (x) => {
    const id = x && typeof x === "object" ? x.id : x;
    return id == null
      ? null
      : (Vue.unref(products) || []).find((p) => p && p.id === id) || null;
  };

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

  return { ...useCampaign(context), featured, showProduct, buyLook };
}
