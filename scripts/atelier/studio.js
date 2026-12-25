function useStudio() {
  const en = ENABLED;
  const screens = [
    ["system", "Thiết kế", "01"],
    ["shop", "Cửa hàng", "15"],
    ["cart", "Giỏ hàng", "16"],
    ["orders", "Quản lý đơn", "08"],
  ]
    .filter((s) => en.includes(s[0]))
    .map(([k, l, n]) => ({ key: k, label: l, no: n }));
  const keys = screens.map((s) => s.key);
  const home = keys.includes("system") ? "system" : keys[0] || "system";
  const colors = [
    ["Giấy mộc", "#FAF8F5", "Nền trang chính"],
    ["Mực than", "#1E2022", "Chữ và tiêu đề"],
    ["Thông sẫm", "#2C4A3E", "Điểm nhấn chính"],
    ["Sương mai", "#E7EEE8", "Nền thẻ phụ"],
    ["Đất nung", "#873D28", "Nhãn nổi bật"],
    ["Rêu trầm", "#59645C", "Chữ chú thích"],
  ].map(([n, h, u]) => ({ name: n, hex: h, usage: u }));
  const h0 = location.hash.replace(/^#\/?/, "");
  const screen = Vue.ref(keys.includes(h0) ? h0 : home);
  const notice = Vue.ref(""),
    preview = Vue.ref(null);
  let timer = 0;
  function tell(text) {
    clearTimeout(timer);
    notice.value = String(text || "");
    if (notice.value)
      timer = setTimeout(() => {
        notice.value = "";
      }, 2800);
  }
  function go(key) {
    const next = keys.includes(key) ? key : home;
    document.querySelectorAll("dialog[open]").forEach((d) => d.close());
    tell("");
    screen.value = next;
    if (location.hash !== "#" + next) location.hash = "#" + next;
    Vue.nextTick(() => {
      window.scrollTo(0, 0);
      const m = document.getElementById("main");
      if (m) {
        if (m.tabIndex < 0) m.tabIndex = -1;
        m.focus({ preventScroll: true });
      }
    });
  }
  function zoom(item) {
    preview.value = item || null;
    if (item)
      Vue.nextTick(() => {
        const d = document.getElementById("zoom");
        if (d?.showModal && !d.open) d.showModal();
      });
  }
  function copyColor(hex) {
    const v = String(hex || ""),
      p = () => window.prompt("Sao chép mã màu:", v);
    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(v).then(() => tell("Đã sao chép " + v), p);
    } else p();
  }
  const onHash = () => {
    const k = location.hash.replace(/^#\/?/, "");
    if (!keys.includes(k) || screen.value !== k) go(k);
  };
  if (h0 && !keys.includes(h0)) history.replaceState(null, "", "#" + home);
  window.addEventListener("hashchange", onHash);
  if (Vue.getCurrentInstance?.()) {
    Vue.onUnmounted?.(() => {
      clearTimeout(timer);
      window.removeEventListener("hashchange", onHash);
    });
  }
  return {
    screen,
    screens,
    go,
    notice,
    tell,
    preview,
    zoom,
    copyColor,
    colors,
  };
}
