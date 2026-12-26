import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import Vue from "../../final-frontend/node_modules/vue/index.js";
const read = (f) => readFileSync("scripts/atelier/" + f, "utf8");
const useCart = new Function("Vue", read("cart.js") + ";return useCart")(Vue);
const useOrders = new Function("Vue", read("orders.js") + ";return useOrders")(
  Vue,
);
const products = JSON.parse(read("catalog.json"));
test("No16 gộp theo cỡ, số lượng, xóa và giỏ trống", () => {
  const cart = Vue.reactive([
    { id: 15, size: "M", qty: 1 },
    { id: 15, size: "L", qty: 1 },
    { id: 2, size: "", qty: 1 },
  ]);
  const s = useCart({ products, cart }),
    [m, l, bag] = cart;
  assert.equal(s.available(bag), 9);
  assert.equal(s.cartSum.value, 2170000);
  for (const v of ["", "-2", "1.2", "1e0", "0", "3"]) {
    s.edit(m, v);
    assert.equal(m.qty, 1);
    assert.equal(s.blocked.value, true);
  }
  s.edit(m, "2");
  assert.equal(m.qty, 2);
  assert.equal(l.qty, 1);
  assert.equal(s.blocked.value, false);
  s.shortage.value = true;
  assert.equal(s.available(m), 1);
  assert.equal(s.blocked.value, true);
  s.edit(m, 1);
  assert.equal(s.blocked.value, false);
  s.edit(l, "0");
  s.remove(l);
  assert.equal(s.blocked.value, false);
  s.remove(m);
  s.remove(bag);
  assert.equal(s.cartSum.value, 0);
  assert.equal(s.blocked.value, true);
});
test("No08 trạng thái, thứ tự, tổng qua trang, ngày, 5 trường từ khóa", () => {
  const orders = Array.from({ length: 14 }, (_, i) => ({
    code: "CODE" + (i + 10),
    name: "An " + i,
    email: "qa" + i + "@example.test",
    receiver: "Lan " + i,
    phone: "0000" + i,
    count: 1,
    status: i < 11 ? 1 : [2, 3, 9][i - 11],
    date: "2026-12-" + (i + 10) + " 23:59",
    total: 100,
  })).reverse();
  const s = useOrders({ orders }),
    q = s.query;
  assert.equal(s.matched.value.length, 12);
  assert.equal(s.revenue.value, 1200);
  assert.equal(s.rows.value[0].code, "CODE10");
  s.orderPage.value = 2;
  assert.equal(s.rows.value.length, 2);
  q.states = [];
  assert.equal(s.orderPage.value, 1);
  assert.equal(s.matched.value.length, 14);
  assert.equal(s.revenue.value, 1300);
  q.states = [9];
  assert.equal(s.revenue.value, 0);
  s.clearOrders();
  q.from = "2026-12-10";
  q.to = q.from;
  assert.equal(s.matched.value.length, 1);
  q.from = "2026-12-11";
  assert.ok(s.orderError.value);
  s.clearOrders();
  for (const t of ["code10", "An 0", "QA0@", "Lan 0", "00000"]) {
    q.q = t;
    assert.equal(s.matched.value.length, 1);
  }
  q.q = "nothing";
  assert.equal(s.orderPages.value, 1);
  assert.equal(s.revenue.value, 0);
});
test("khách không thấy tồn suy ra từ giỏ thành viên", () => {
  const useShop = new Function(
    "Vue",
    readFileSync("scripts/atelier/shop.js", "utf8") + ";return useShop",
  )(Vue);
  const p = { id: 15, sizes: { M: 2 }, total: 2 },
    member = Vue.ref(true);
  const s = useShop({
    products: [p],
    cart: Vue.reactive([{ id: 15, size: "M", qty: 2 }]),
    member,
  });
  s.chosen[15] = "M";
  assert.equal(s.left(p), 0);
  member.value = false;
  assert.equal(s.left(p), 2);
  assert.equal(s.add(p), false);
  member.value = true;
  assert.equal(s.left(p), 0);
});
