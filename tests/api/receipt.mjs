import assert from "node:assert/strict";
import { client } from "./client.mjs";
assert.equal(process.env.TEST_DB, "isolated");
const base = process.env.API_URL;
assert.match(base, /^http:\/\/127\.0\.0\.1:\d+$/);
const marker = await fetch(base + "/session.php", { redirect: "error" });
assert.equal(marker.headers.get("X-Winter-Test"), "isolated");
if (process.env.WINTER_QA_ID)
  assert.equal(marker.headers.get("X-Winter-Stack"), process.env.WINTER_QA_ID);

const mail = process.env.MAIL_URL;
assert.match(mail, /^http:\/\/127\.0\.0\.1:\d+$/);
const buyer = await client(),
  admin = await client();
await admin("login.php", { login: "admin001", password: "Admin123!" });
await buyer("login.php", { login: "user1@example.test", password: "User123!" });
await buyer("admin/order.php", undefined, 403);
await admin("shop/cart.php", undefined, 403);
await admin("admin/products.php?min=0", undefined, 422);
for (const [stock, ok] of [
  ["out", (n) => n === 0],
  ["low", (n) => n > 0 && n <= 10],
  ["available", (n) => n > 10],
]) {
  const { items } = await admin(
    "admin/products.php?per_page=20&stock=" + stock,
  );
  assert.ok(items.length && items.every((i) => ok(i.quantity)));
}
assert.equal((await buyer("shop/cart.php")).count, 0);
const revenue = async () =>
  Number((await admin("admin/report.php")).kpi.revenue);
const baseline = await revenue();
const ivory = async () => (await buyer("shop/products.php?q=Ivory")).items[0];
const item = await ivory();
assert.equal(item.price, 690000);
await buyer("shop/cart.php", {
  action: "add",
  product_id: item.id,
  quantity: 1,
});
const address = {
  receiver_name: "QA",
  phone: "0900000000",
  address: "QA Mailpit",
};
const preview = await buyer("shop/checkout.php", { ...address, preview: true });
const result = await buyer("shop/checkout.php", {
  ...address,
  version: preview.version,
});
assert.ok(result.mail_sent);
assert.equal(result.total, item.price);
const { id, order_code: code } = result;
const detail = () => admin("admin/order.php?id=" + id);
const first = await detail();
assert.equal(first.total_amount, item.price);
assert.equal(first.user_id, 1);
assert.equal(first.items[0].product_id, item.id);
assert.equal(first.created, result.created);
for (const [path, key] of [
  ["users", 1],
  ["products", item.id],
])
  await admin("admin/" + path + ".php", { id: key, action: "delete" }, 409);
for (const status of [1, 2]) {
  const changed = await admin("admin/order.php", {
    id,
    status,
    action: "next",
    note: "QA",
  });
  assert.equal(changed.status, status + 1);
  assert.ok(changed.mail_sent);
}
assert.deepEqual(
  (await detail()).history.map((x) => x.to_status),
  [1, 2, 3],
);
assert.equal((await ivory()).quantity, item.quantity - 1);
const mailbox = async (path) =>
  (await fetch(mail + "/api/v1/" + path, { redirect: "error" })).json();
const list = (await mailbox("messages?limit=100")).messages.filter((m) =>
  m.Subject.includes(code),
);
const completed = await admin(
  "admin/order.php?status=3&q=" + encodeURIComponent(code),
);
assert.equal(completed.items.length, 1);
assert.equal(Number(completed.amount), 690000);
assert.equal(await revenue(), baseline + 690000);
assert.deepEqual(
  list.map((m) => m.Subject).sort(),
  [
    "[Mini Shop] Xác nhận đơn hàng " + code,
    "[Mini Shop] Đơn " + code + " đang được giao",
    "[Mini Shop] Đơn " + code + " đã giao thành công",
  ].sort(),
);
assert.ok(list.every((m) => m.To[0].Address === "user1@example.test"));
const receipt = list.find((m) =>
  m.Subject.startsWith("[Mini Shop] Xác nhận đơn hàng "),
);
assert.ok(receipt);
const { Text } = await mailbox("message/" + receipt.ID);
for (const key of [
  code,
  item.name,
  first.created,
  item.name + ": 690000 × 1 = 690000 đ",
  "Tổng cộng: 690000 đ",
  address.address,
])
  assert.ok(Text.includes(key));
console.log(
  "PASS stock ranges, permissions, protected user and product, Ivory 690000, three events, one deduction and three Mailpit messages",
);
