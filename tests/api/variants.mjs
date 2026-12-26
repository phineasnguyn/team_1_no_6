// Fresh sample DB only. Writes orders, changes stock and sends to local Mailpit.
import assert from "node:assert/strict";
import { client } from "./client.mjs";
assert.equal(process.env.TEST_DB, "isolated");
assert.equal(process.env.DB_NAME, "winter_test");
assert.match(process.env.API_URL, /^http:\/\/127\.0\.0\.1:\d+$/);
assert.match(process.env.MAIL_URL, /^http:\/\/127\.0\.0\.1:\d+$/);
const header = await fetch(process.env.API_URL + "/session.php", {
  redirect: "error",
});
assert.equal(header.headers.get("x-winter-test"), "isolated");
const messages = async () =>
  (
    await (
      await fetch(process.env.MAIL_URL + "/api/v1/messages", {
        redirect: "error",
      })
    ).json()
  ).messages;
await messages();
async function session(login, password = "User123!") {
  const api = await client();
  await api("login.php", { login, password });
  return api;
}
const admin = await session("admin001", "Admin123!");
const buyers = await Promise.all([
  session("user1@example.test"),
  session("user2@example.test"),
]);
const get = (id) => admin("admin/products.php?id=" + id);
const edit = (p, sizes, status = 200, extra = {}) =>
  admin(
    "admin/products.php",
    {
      ...p,
      avatar: undefined,
      original_quantity: p.quantity,
      original_sizes: p.sizes,
      sizes,
      ...extra,
    },
    status,
  );
const stock = async (id, code, n, total) => {
  const p = await get(id);
  assert.equal(p.quantity, total);
  assert.equal(p.sizes.find((s) => s.size_code === code).quantity, n);
  assert.equal(
    p.sizes.reduce((a, s) => a + s.quantity, 0),
    total,
  );
};
const cart = "shop/cart.php",
  pay = "shop/checkout.php",
  manage = "admin/order.php";
const ship = { receiver_name: "QA", phone: "0900000000", address: "QA local" };
for (const b of buyers) assert.equal((await b(cart)).count, 0);
const p = await get(11);
await stock(11, "M", 5, 14);
const size = (size_code, quantity) => ({ size_code, quantity });
for (const bad of [
  [size("S", 1), size("S", 0)],
  [size("XL", -1)],
  [size("xx", 1)],
  [size("S", 1.5)],
  [size("S", 99999), size("M", 1)],
  {},
  null,
]) {
  await edit(p, bad, 422, { preview: true });
}
const moved = p.sizes.map((s) =>
  size(
    s.size_code,
    s.quantity + (s.size_code === "M" ? 1 : s.size_code === "L" ? -1 : 0),
  ),
);
await edit(p, moved, 200, { temp_min: -5, temp_max: 0 });
await stock(11, "M", 6, 14);
assert.ok(
  (await admin("admin/products.php?temp=0")).items.some((v) => v.id === 11),
);
await edit(p, p.sizes, 409);
await edit(await get(11), p.sizes, 200, {
  temp_min: p.temp_min,
  temp_max: p.temp_max,
});
await stock(11, "M", 5, 14);
const line = (product_id, size_code, action = "add") => ({
  product_id,
  size_code,
  action,
  quantity: 1,
});
for (const it of [
  line(11),
  line(11, "XXL"),
  line(11, "m"),
  line(1, "M"),
  line(10, "M"),
  line(11, null),
]) {
  await buyers[0](cart, it, 422);
}
await buyers[0](cart, line(1));
await edit(await get(1), [size("S", 1)], 409);
await buyers[0](cart, line(1, "", "delete"));
console.log(
  "PASS validation, stale split with constant total, temperature and legacy cart",
);
async function race(calls) {
  const result = await Promise.allSettled(calls);
  const lost = result.filter((r) => r.status === "rejected");
  for (const { reason } of lost)
    if (
      reason.code !== "ERR_ASSERTION" ||
      reason.actual !== 409 ||
      reason.expected !== 200
    )
      throw reason;
  assert.equal(lost.length, 1);
  const winner = result.findIndex((r) => r.status === "fulfilled");
  return [winner, result[winner].value];
}
const versions = await Promise.all(
  buyers.map(async (b) => {
    await b(cart, line(8, "S"));
    return (await b(pay, { ...ship, preview: true })).version;
  }),
);
const [w, order] = await race(
  buyers.map((b, i) => b(pay, { ...ship, version: versions[i] })),
);
await stock(8, "S", 0, 6);
await buyers[1 - w](cart, line(8, "S", "delete"));
const milano = await get(8);
await edit(
  milano,
  milano.sizes.filter((s) => s.size_code !== "S"),
  409,
);
const cancel = { id: order.id, cancel_reason: "Đặt nhầm" };
await race([
  buyers[w]("shop/order_cancel.php", cancel),
  admin(manage, { ...cancel, status: 1, action: "cancel" }),
]);
await stock(8, "S", 1, 7);
console.log(
  "PASS last unit and cancellation races, stock restored exactly once",
);
const buyer = buyers[0];
await buyer(cart, line(11, "M"));
const old = await buyer(pay, { ...ship, preview: true });
await buyer(cart, line(11, "L"));
await buyer(pay, { ...ship, version: old.version }, 409);
const checkout = await buyer(pay, { ...ship, preview: true });
const { id, order_code, mail_sent } = await buyer(pay, {
  ...ship,
  version: checkout.version,
});
assert.equal(mail_sent, true);
const receipt = (await messages()).find((m) => m.Subject.includes(order_code));
const mail = await (
  await fetch(process.env.MAIL_URL + "/api/v1/message/" + receipt.ID)
).json();
for (const c of ["L", "M"]) {
  assert.ok(mail.Text.includes("Cỡ " + c));
  await stock(11, c, 4, 12);
}
for (const status of [1, 2])
  await admin(manage, { id, status, action: "next", note: "QA" });
const saved = await buyer("shop/orders.php?id=" + id);
assert.deepEqual(
  saved.items.map((s) => s.size_code),
  ["L", "M"],
);
const report = await admin("admin/report.php");
for (const c of ["L", "M"]) {
  const r = report.size_breakdown.find(
    (r) => r.product_id === 11 && r.size_code === c,
  );
  assert.deepEqual([+r.stock, +r.sold, +r.amount], [4, 1, +p.price]);
}
assert.equal(
  +report.size_breakdown.find((r) => r.product_id === 8 && r.size_code === "S")
    .sold,
  0,
);
console.log(
  "PASS two sizes, stale preview, receipt Mailpit, delivery, history and sales by size",
);
// A return after replenishment may bring actual stock above the admin input limit.
const initial = await get(8);
await buyer(cart, line(8, "S"));
const again = await buyer(pay, { ...ship, preview: true });
const last = await buyer(pay, { ...ship, version: again.version });
await edit(await get(8), [size("S", 99999)]);
await buyer("shop/order_cancel.php", {
  id: last.id,
  cancel_reason: "Đặt nhầm",
});
await stock(8, "S", 100000, 100000);
await edit(await get(8), initial.sizes);
await stock(8, "S", 1, 7);
console.log("PASS correct original inventory after a late return above 99999");
