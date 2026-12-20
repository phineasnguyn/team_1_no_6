import { peer } from "./qa-peer.mjs";
// Use only a disposable T4 QA stack. Successful cases leave orders for receipt checks.
import { client } from "./client.mjs";
import assert from "node:assert/strict";
assert.equal(process.env.TEST_DB, "isolated");
const api = new URL(process.env.API_URL);
assert.equal(api.pathname + api.search + api.hash, "/");
assert.ok(["localhost", "127.0.0.1"].includes(api.hostname));
const session = await fetch(new URL("/session.php", api), {
  redirect: "error",
  signal: AbortSignal.timeout(5000),
});
assert.equal(session.headers.get("X-Winter-Test"), "isolated");
const peerUrl = await peer(api.origin);
const [admin, ...buyers] = await Promise.all([
  client(api.origin),
  client(api.origin),
  client(peerUrl),
]);
await admin("login.php", { login: "admin001", password: "Admin123!" });
for (const [i, buy] of buyers.entries()) {
  await buy("login.php", {
    login: "user" + (i + 1) + "@example.test",
    password: "User123!",
  });
  assert.equal((await buy("shop/cart.php")).count, 0);
}
const product = () => admin("admin/products.php?id=2");
const original = await product();
const save = async (patch) => {
  const current = await product();
  await admin("admin/products.php", {
    ...current,
    original_quantity: current.quantity,
    ...patch,
  });
};
const category = await admin("admin/categories.php?id=" + original.category_id);
assert.equal(category.visible_flag, 1);
const address = {
  receiver_name: "QA buyer",
  address: "QA delivery",
  phone: "0900000000",
  note: "QA stock",
};
const item = (buyer, action, quantity = 1) =>
  buyer("shop/cart.php", { action, quantity, product_id: 2 });
const preview = async (buyer) =>
  (await buyer("shop/checkout.php", { ...address, preview: true })).version;
const submit = (buyer, version, changes = {}, status = 200) =>
  buyer("shop/checkout.php", { ...address, version, ...changes }, status);
const [first, second] = buyers;
await save({ quantity: 8 });
await item(first, "add");
const code = await preview(first);
for (const field of Object.keys(address)) {
  await submit(
    first,
    code,
    { [field]: field === "phone" ? "0900000001" : "changed" },
    409,
  );
}
await item(first, "set", 2);
await submit(first, code, {}, 409);
await item(first, "set", 1);
try {
  await save({ price: original.price + 1 });
  await submit(first, code, {}, 409);
  await save({ price: original.price, name: "QA " + Date.now() });
  await submit(first, code, {}, 409);
  await save({ name: original.name });
  await admin("admin/categories.php", { ...category, visible_flag: 0 });
  await submit(first, code, {}, 409);
} finally {
  await admin("admin/categories.php", category);
  await save({ price: original.price, name: original.name });
}
assert.equal((await product()).quantity, 8);
assert.equal((await first("shop/cart.php")).count, 1);
console.log(
  "PASS changed shipping, cart, price, name and hidden category rejected",
);
await item(second, "add");
const offers = await Promise.all(buyers.map(preview));
assert.notEqual(
  offers[0],
  offers[1],
  "Each confirmed cart belongs to a specific buyer",
);
await submit(second, offers[0], {}, 409);
const both = await Promise.all(buyers.map((buy, i) => submit(buy, offers[i])));
assert.notEqual(both[0].id, both[1].id);
assert.equal((await product()).quantity, 6);
for (const [i, buy] of buyers.entries()) {
  assert.equal((await buy("shop/cart.php")).count, 0);
  const order = await admin("admin/order.php?id=" + both[i].id);
  assert.equal(order.items[0].quantity, 1);
  assert.equal(order.items[0].product_id, 2);
  assert.equal(order.status, 1);
}
console.log("PASS 8 units, two buyers, two orders, 6 remain");
await item(first, "add");
await submit(first, offers[0], {}, 409);
assert.equal((await product()).quantity, 6);
const snapshot = await first("shop/checkout.php", {
  ...address,
  preview: true,
});
assert.equal(snapshot.count, 1);
assert.ok(!("cart_id" in snapshot.items[0]));
assert.ok(!("cart_id" in (await first("shop/cart.php")).items[0]));
await item(first, "delete");
console.log("PASS stale confirmation rejected for a new identical cart");
