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
  return status === 200 ? data.data : data;
}
await call("session.php");
await call("admin/categories.php", undefined, 401);
const empty = { login: "Hãy nhập login id", password: "Hãy nhập password" };
const short = {
  login: "Hãy nhập login id tối thiểu 4 ký tự",
  password: "Hãy nhập mật khẩu tối thiểu 6 ký tự",
};
for (const [body, expected] of [
  [{}, empty],
  [{ login: "    ", password: "      " }, empty],
  [{ login: "abc", password: "12345" }, short],
  [{ login: "  abc  ", password: "123456" }, { login: short.login }],
  [{ login: "abcd", password: "12345" }, { password: short.password }],
  [
    { login: "a".repeat(101), password: "123456" },
    { login: "Login id không được vượt quá 100 ký tự." },
  ],
]) {
  const result = await call("login.php", body, 422);
  assert.deepEqual(result.errors, expected);
}
const invalidLogin = "Tài khoản hoặc mật khẩu không đúng.";
const boundary = await call(
  "login.php",
  { login: "abcd", password: "123456" },
  401,
);
assert.equal(boundary.message, invalidLogin);
assert.deepEqual(boundary.errors, {});
const mistaken = await call(
  "login.php",
  { login: "user1@example.test", password: "Incorrect!" },
  401,
);
assert.equal(mistaken.message, invalidLogin);
assert.deepEqual(mistaken.errors, {});
for (const [login, message] of [
  [
    "pending@example.test",
    "Tài khoản chưa được kích hoạt. Vui lòng kiểm tra email.",
  ],
  [
    "locked@example.test",
    "Tài khoản đã bị khóa. Vui lòng liên hệ quản trị viên.",
  ],
]) {
  const result = await call("login.php", { login, password: "User123!" }, 403);
  assert.equal(result.message, message);
}
console.log(
  "PASS A01-2 · required, lengths, shared sign-in error and account status",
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
