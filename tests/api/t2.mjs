import assert from "node:assert/strict";
if (process.env.TEST_DB !== "isolated")
  throw Error("Use an isolated database for category tests");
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
// C15: check the public catalog as a guest, before any sign-in.
const products = "shop/products.php";
const first = await call(products);
const second = await call(products + "?page=2");
const all = await call(products + "?per_page=20");
assert.equal(first.pagination.per_page, 10);
for (const [result, offset, count] of [
  [first, 0, 10],
  [second, 10, 6],
  [all, 0, 16],
]) {
  assert.equal(result.pagination.total, 16);
  assert.equal(result.pagination.offset, offset);
  assert.equal(result.items.length, count);
}
const ids = (result) => result.items.map((item) => item.id);
assert.deepEqual([...ids(first), ...ids(second)], ids(all));
assert.deepEqual(
  ids(all),
  [...new Set(ids(all))].sort((a, b) => b - a),
);
assert.deepEqual(
  all.items
    .filter((item) => item.quantity === 0)
    .map((item) => [item.name, item.price]),
  [
    ["Áo thun Original", 299000],
    ["Đồng hồ Snow", 850000],
  ],
);
const byName = await call(products + "?q=Ivory");
assert.equal(byName.pagination.total, 1);
assert.equal(byName.items[0].name, "Áo len Ivory");
const byDescription = await call(
  products + "?per_page=20&q=" + encodeURIComponent("Phom thoải mái"),
);
assert.deepEqual(ids(byDescription), ids(all));
assert.equal(
  (await call(products + "?q=" + encodeURIComponent("nội bộ"))).pagination
    .total,
  0,
);
console.log(
  "PASS C15 · guest catalog, visible products, pagination, name, description and stock",
);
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

const categories = "admin/categories.php";
const draft = { name: "QA khăn " + Date.now(), sort_order: 0, visible_flag: 1 };
const orderError = "Thứ tự phải là số nguyên từ 0 đến 999.";
for (const [changes, errors] of [
  [
    { name: "   ", sort_order: "" },
    { name: "Hãy nhập tên danh mục.", sort_order: "Hãy nhập thứ tự hiển thị." },
  ],
  [{ name: "Á".repeat(51) }, { name: "Không nhập quá 50 ký tự." }],
  [{ name: " Đồ len " }, { name: "Tên danh mục đã tồn tại." }],
  ...[-1, 1.2, 1000].map((sort_order) => [
    { sort_order },
    { sort_order: orderError },
  ]),
]) {
  const result = await call(
    categories,
    { ...draft, ...changes, preview: true },
    422,
  );
  assert.deepEqual(result.errors, errors);
}
const findCategory = (q) => call(categories + "?q=" + encodeURIComponent(q));
const maxName = draft.name.padEnd(50, "ế");
const hidden = { name: maxName, sort_order: 999, visible_flag: 0 };
for (const input of [draft, hidden]) {
  assert.equal(
    (await call(categories, { ...input, preview: true })).preview,
    true,
  );
  assert.equal((await findCategory(input.name)).pagination.total, 0);
  const { id } = await call(categories, input);
  try {
    const { items, pagination } = await findCategory(input.name);
    assert.equal(pagination.total, 1);
    assert.deepEqual(
      items.map(({ name, sort_order, visible_flag }) => ({
        name,
        sort_order,
        visible_flag,
      })),
      [input],
    );
    // T4 edits must not silently hide an existing category.
    await call(categories, { id, name: input.name, sort_order: 3 }, 422);
    assert.deepEqual((await findCategory(input.name)).items, items);
    const duplicate = await call(categories, input, 422);
    assert.equal(duplicate.errors.name, "Tên danh mục đã tồn tại.");
    assert.equal((await findCategory(input.name)).pagination.total, 1);
  } finally {
    await call(categories, { action: "delete", id });
  }
  assert.equal((await findCategory(input.name)).pagination.total, 0);
}
const internal = (await findCategory("nội bộ")).items[0];
assert.equal(internal.visible_flag, 0);
assert.equal(internal.product_count, 1);
const conflict = await call(
  categories,
  { id: internal.id, action: "delete" },
  409,
);
assert.equal(
  conflict.message,
  "Danh mục đang có sản phẩm, không thể xóa. Hãy chuyển sản phẩm sang danh mục khác hoặc ẩn danh mục.",
);
assert.deepEqual((await findCategory("nội bộ")).items, [internal]);
console.log(
  "PASS B03 · fields, preview, visible 0, hidden 999, duplicate, deletion and protected products",
);
