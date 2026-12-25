import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
import test from "node:test";
import Vue from "../../final-frontend/node_modules/vue/index.js";
const read = (f) => readFileSync("scripts/atelier/" + f, "utf8");
test("chỉ đưa sản phẩm công khai vào bộ ảnh, đúng mã và đúng giỏ", async () => {
  const modal = {
    open: false,
    showModal() {
      this.open = true;
    },
    close() {
      this.open = false;
    },
  };
  const use = new Function(
    "Vue",
    "document",
    read("lookbook.js") + ";return useLookbook",
  )(Vue, { getElementById: (id) => (id === "piece" ? modal : null) });
  const products = [21, 22, 23, 0, 11, 15].map((id) => ({
    id,
    name: "Mẫu " + id,
    campaign: id !== 11,
    privateOnly: id === 22 || id === 0,
    total: 1,
  }));
  let added = [],
    dest = "",
    valid = false;
  const member = Vue.ref(false);
  const s = use({
    products,
    member,
    canAdd: () => valid,
    add: (p) => !!added.push(p.id),
    go: (k) => (dest = k),
    tell: () => {},
  });
  assert.deepEqual(
    Vue.unref(s.looks).map((p) => p.id),
    [21, 23],
  );
  s.showProduct({ id: 17 });
  await Vue.nextTick();
  assert.equal(modal.open, false);
  s.showProduct({ id: 21, name: "sai" });
  await Vue.nextTick();
  assert.equal(s.featured.value.name, "Mẫu 21");
  assert.equal(modal.open, true);
  s.buyLook();
  assert.equal(added.length, 0);
  valid = true;
  s.buyLook();
  assert.equal(member.value, true);
  assert.equal(added.length, 0);
  s.buyLook();
  assert.deepEqual(added, [21]);
  assert.equal(dest, "cart");
  assert.equal(modal.open, false);
  s.showProduct({ id: 17 });
  s.buyLook();
  assert.deepEqual(added, [21]);
  assert.equal(s.featured.value, null);
});
test("không nhúng sản phẩm ẩn hay liên kết Drive trong bản duyệt", () => {
  const html = readFileSync(
    process.env.ATELIER_PHOTOS
      ? "output/atelier/Nordic-Private.html"
      : "output/atelier/Nordic-Atelier.html",
    "utf8",
  );
  assert.ok(!/drive\.google\.com|drive\.usercontent|mẫu nội bộ/i.test(html));
  assert.ok(
    html.includes('id="piece"') &&
      html.includes('class="campaign"') &&
      html.includes('class="feature"'),
  );
});
