import { client } from "./client.mjs";
import assert from "node:assert/strict";
const admin = await client(),
  user = await client();
await admin("login.php", { login: "admin001", password: "Admin123!" });
await user("login.php", { login: "user1@example.test", password: "User123!" });
await user("admin/report.php", undefined, 403);
await admin("user/profile.php", undefined, 403);
await admin("admin/order.php?from=invalid", undefined, 422);
await admin("admin/products.php?min=0", undefined, 422);
for (const [stock, predicate] of [
  ["out", (n) => n === 0],
  ["low", (n) => n > 0 && n <= 10],
  ["available", (n) => n > 10],
]) {
  const data = await admin("admin/products.php?per_page=20&stock=" + stock);
  assert.ok(
    data.items.length && data.items.every((i) => predicate(i.quantity)),
  );
}
for (const q of [
  "from=2025-01&to=2027-01",
  "from=2024-13&to=2025-05",
  "from=2026-01&to=2025-12",
  "from=2025-01",
])
  await admin("admin/report.php?" + q, undefined, 422);
const empty = await admin("admin/report.php?from=2000-01&to=2001-12");
assert.equal(empty.months.length, 24);
assert.equal(empty.kpi.average, 0);
assert.ok(
  empty.orders.every((v) => v === 0) && empty.revenue.every((v) => v === 0),
);
const r = await admin("admin/report.php");
assert.equal(r.months.length, 12);
assert.equal(r.top_products.length, 5);
assert.ok(
  r.low_stock.every(
    (p, i) =>
      p.quantity <= 10 && (!i || r.low_stock[i - 1].quantity <= p.quantity),
  ),
);
assert.equal(
  r.revenue.reduce((a, b) => a + b),
  r.kpi.revenue,
);
assert.equal(
  r.orders.reduce((a, b) => a + b),
  r.kpi.placed,
);
assert.ok(r.kpi.revenue >= 68869000);
const my = await user("shop/orders.php?user_id=2&per_page=20");
assert.ok(my.items.length && my.items.every((o) => o.user_id === 1));
const orders = await admin("admin/order.php?status=1,2");
assert.equal(r.kpi.pending, orders.pagination.total);
await admin("admin/users.php", { id: 1, action: "delete" }, 409);
await admin("admin/products.php", { id: 3, action: "delete" }, 409);
console.log(
  "PASS report, month limits, KPI, inventory ranges, profile roles, ownership and delete restrictions",
);
