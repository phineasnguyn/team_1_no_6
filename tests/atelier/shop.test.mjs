import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import Vue from "../../final-frontend/node_modules/vue/index.js";
const read = (f) => readFileSync("scripts/atelier/" + f, "utf8");
const useShop = new Function("Vue", read("shop.js") + ";return useShop")(Vue);
const products = JSON.parse(read("catalog.json"))
  .filter((p) => p.category_id <= 7)
  .map((p) => ({ ...p, description: "Phom thoải mái" }));
function create() {
  const cart = Vue.reactive([]),
    member = Vue.ref(true);
  return {
    cart,
    member,
    ...useShop({ products, cart, member, tell: () => {} }),
  };
}
test("mẫu 16 công khai, tồn và ẩn", () => {
  assert.equal(products.length, 16);
  for (const p of products.filter((p) => p.sizes))
    assert.equal(
      Object.values(p.sizes).reduce((s, n) => s + n, 0),
      p.total,
    );
  assert.equal(products.filter((p) => p.sizes).length, 11);
  assert.ok(
    !readFileSync("output/atelier/Nordic-Atelier.html", "utf8").includes(
      "mẫu nội bộ",
    ),
  );
});
test("No15 lọc, sắp xếp và phân trang", async () => {
  const {
    items,
    results,
    page,
    pages,
    filters: f,
    filterError,
    reset,
  } = create();
  assert.deepEqual(
    [items.value.length, pages.value, items.value[0].id],
    [10, 2, 16],
  );
  page.value = 2;
  assert.equal(items.value[0].id, 6);
  f.temp = "18";
  await Vue.nextTick();
  assert.equal(page.value, 1);
  assert.deepEqual(
    results.value.map((p) => p.id),
    [16, 15, 14, 10, 8],
  );
  f.q = "  PHOM ";
  assert.equal(results.value.length, 5);
  f.category = "2";
  assert.equal(results.value[0].id, 15);
  f.min = "800000";
  f.max = "700000";
  assert.ok(filterError.value);
  reset();
  f.q = "ivory";
  assert.equal(results.value.length, 1);
  f.q = "";
  f.sort = "low";
  assert.equal(results.value[0].id, 1);
  f.min = "1.2";
  assert.ok(filterError.value);
  reset();
  f.temp = "-1";
  assert.equal(results.value.length, 0);
});
test("No15 cỡ, số lượng gộp, khách và hết hàng", () => {
  const s = create(),
    p = products[14];
  s.add(p);
  s.chosen[p.id] = "S";
  s.add(p);
  assert.equal(s.cart.length, 0);
  s.chosen[p.id] = "M";
  s.member.value = false;
  s.add(p);
  assert.equal(s.cart.length, 0);
  s.member.value = true;
  for (const n of [-1, 0, 3, "1.5", "1e0", ""]) {
    s.qty[p.id] = n;
    s.add(p);
    assert.equal(s.cart.length, 0);
  }
  s.qty[p.id] = 1;
  s.add(p);
  s.add(p);
  s.add(p);
  assert.equal(s.cart[0].qty, 2);
  assert.equal(s.left(p), 0);
  s.chosen[p.id] = "L";
  s.add(p);
  s.add(products[3]);
  s.add(products[0]);
  assert.equal(s.cart.length, 3);
  assert.equal(s.cart[2].size, "");
});
