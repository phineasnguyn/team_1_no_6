import assert from "node:assert/strict";
const base = process.env.API_URL || "http://127.0.0.1:8000";
let cookie = "",
  csrf;
async function call(url, body, status = 200) {
  const r = await fetch(base + "/" + url, {
    method: body ? "POST" : "GET",
    headers: {
      Cookie: cookie,
      "X-CSRF-Token": csrf || "",
      "Content-Type": "application/json",
    },
    body: JSON.stringify(body),
  });
  const data = await r.json();
  cookie = r.headers.get("Set-Cookie")?.split(";")[0] || cookie;
  csrf = data.data?.csrf || csrf;
  assert.equal(r.status, status, url + " " + data.message);
  return data.data;
}
await call("session.php");
await call("admin/categories.php", undefined, 401);
await call(
  "login.php",
  { login: "locked@example.test", password: "User123!" },
  403,
);
await call("login.php", { login: "user1@example.test", password: "User123!" });
await call("admin/categories.php", undefined, 403);
await call("logout.php", {});
await call("login.php", { login: "admin001", password: "Admin123!" });
assert.equal((await call("admin/categories.php")).pagination.per_page, 10);
await call(
  "admin/categories.php",
  { name: "Đồ len", sort_order: 0, visible_flag: 1 },
  422,
);
await call("admin/categories.php", { id: 1, action: "delete" }, 409);
assert.equal(
  (await call("shop/products.php?q=" + encodeURIComponent("nội bộ"))).items
    .length,
  0,
);
console.log(
  "PASS T2 · sessions, restrictions, duplicate name, hidden category, pagination",
);
