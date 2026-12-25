import { peer } from "./qa-peer.mjs";
import { client } from "./client.mjs";
import assert from "node:assert/strict";
assert.equal(process.env.TEST_DB, "isolated");
const base = process.env.API_URL;
assert.match(base, /^http:\/\/127\.0\.0\.1:\d+$/);
const marker = await fetch(base + "/session.php", { redirect: "error" });
assert.equal(marker.headers.get("X-Winter-Test"), "isolated");
if (process.env.WINTER_QA_ID)
  assert.equal(marker.headers.get("X-Winter-Stack"), process.env.WINTER_QA_ID);
const second = await peer(base);
const a = await client(),
  b = await client(second),
  guest = await client(),
  endpoint = "admin/categories.php",
  cred = { login: "admin001", password: "Admin123!" };
for (const call of [a, b]) await call("login.php", cred);
const item = { name: "QA" + Date.now(), sort_order: 90, visible_flag: 1 };
for (const call of [a, b])
  assert.equal(
    (await call(endpoint, { ...item, preview: true })).preview,
    true,
  );
const both = await Promise.allSettled([a(endpoint, item), b(endpoint, item)]);
const found = (await a(endpoint + "?q=" + item.name)).items;
try {
  assert.equal(found.length, 1);
  assert.equal(both.filter((r) => r.status === "fulfilled").length, 1);
  assert.match(both.find((r) => r.status === "rejected").reason.message, /422/);
  console.log("PASS two previews, simultaneous submit 200+422, one row");
} finally {
  for (const c of found)
    if (c.name === item.name) await a(endpoint, { action: "delete", id: c.id });
}
const original = await a(endpoint + "?id=2");
const { name, sort_order, id, visible_flag } = original;
assert.equal(visible_flag, 1);
await a(endpoint, { id, name, sort_order, preview: true }, 422);
await a(endpoint, { id, name, sort_order }, 422);
assert.equal((await b(endpoint + "?id=2")).visible_flag, 1);
const view = async () =>
  (await guest("shop/products.php?q=Ivory")).pagination.total;
assert.equal(await view(), 1);
try {
  const edited = {
    name: "QA" + Date.now(),
    sort_order: 123,
    id,
    visible_flag: 0,
  };
  await a(endpoint, { ...edited, preview: true });
  assert.equal(await view(), 1);
  await a(endpoint, edited);
  const after = await b(endpoint + "?id=2");
  for (const k of Object.keys(edited)) assert.equal(after[k], edited[k]);
  assert.equal(await view(), 0);
  await a(endpoint, { ...edited, name: "" }, 422);
} finally {
  await a(endpoint, { name, sort_order, id, visible_flag });
}
assert.equal(await view(), 1);
console.log(
  "PASS B04 preview, rename, sort, hide and restore Ivory, empty name 422",
);
