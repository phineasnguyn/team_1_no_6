import assert from "node:assert/strict";
import { client } from "./client.mjs";
const bad = process.env.MAIL_FAILURE_API;
assert.ok(bad && process.env.TEST_DB === "isolated");
assert.equal(bad, process.env.API_URL);
assert.match(bad, /^http:\/\/127\.0\.0\.1:\d+$/);
const marker = await fetch(bad + "/session.php", { redirect: "error" });
assert.equal(marker.headers.get("X-Winter-Test"), "isolated");
const guest = await client(bad),
  admin = await client(bad),
  buyer = await client(bad);
await admin("login.php", { login: "admin001", password: "Admin123!" });
const email = "rollback-" + Date.now() + "@example.test";
const account = async (mail) =>
  (await admin("admin/users.php?q=" + encodeURIComponent(mail))).items[0];
await guest(
  "user/register.php",
  { email, name: "SMTP test", password: "Valid1234", confirm: "Valid1234" },
  503,
);
assert.equal(await account(email), undefined);
const login = "user2@example.test";
await guest("user/forgot.php", { email: login });
await admin("admin/users.php", { id: 2, action: "reset" }, 503);
assert.equal((await account(login)).reset_requested, 1);
await buyer("login.php", { login, password: "User123!" });
await buyer("shop/cart.php", { action: "add", product_id: 14, quantity: 1 });
const address = {
  receiver_name: "QA",
  phone: "0900000000",
  address: "QA SMTP",
};
const { version } = await buyer("shop/checkout.php", {
  ...address,
  preview: true,
});
const result = await buyer("shop/checkout.php", { ...address, version });
assert.equal(result.mail_sent, false);
assert.equal((await admin("admin/order.php?id=" + result.id)).status, 1);
await admin("admin/order.php", {
  action: "cancel",
  id: result.id,
  status: 1,
  cancel_reason: "QA",
});
console.log(
  "PASS SMTP offline · registration and password rollback, order retained after commit",
);
