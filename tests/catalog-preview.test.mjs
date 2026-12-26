import assert from "node:assert/strict";
import { test } from "node:test";
import { buildCatalog } from "../scripts/catalog-preview.mjs";

function seed(kind, index = 0) {
  return {
    kind,
    key: "item-" + index,
    category_id: 1,
    name: "Mẫu " + index,
    description: "Dữ liệu giả lập",
  };
}
test("Giữ thứ tự, không đổi đầu vào và có thể tái tạo riêng từng mẫu", () => {
  const rows = Object.freeze(
    ["coat", "boots", "hat"].map((kind, i) => Object.freeze(seed(kind, i))),
  );
  const items = buildCatalog(rows);
  assert.deepEqual(
    items.map((x) => x.key),
    rows.map((x) => x.key),
  );
  assert.deepEqual(
    items,
    rows.map((r) => buildCatalog([r])[0]),
  );
  assert.deepEqual(
    items[0].sizes.map((x) => x.size_code),
    ["S", "M", "L", "XL"],
  );
  assert.deepEqual(
    items[1].sizes.map((x) => x.size_code),
    ["36", "37", "38", "39", "40"],
  );
  assert.deepEqual(items[2].sizes, []);
});
test("Giá, nhiệt độ và tồn từng cỡ nằm trong phạm vi nhập", () => {
  const kinds =
    "coat puffer trench jacket blazer cardigan sweater dress shirt tee pants jeans skirt boots shoes bag scarf hat belt".split(
      " ",
    );
  const items = buildCatalog(
    Array.from({ length: 95 }, (_, i) => seed(kinds[i % kinds.length], i)),
  );
  for (const p of items) {
    assert.ok(p.price > 0 && p.price % 10000 === 0);
    assert.ok(
      Number.isInteger(p.temp_min) &&
        Number.isInteger(p.temp_max) &&
        p.temp_min < p.temp_max &&
        p.temp_min >= -30 &&
        p.temp_max <= 50,
    );
    assert.ok(
      Number.isInteger(p.quantity) && p.quantity > 0 && p.quantity <= 99999,
    );
    if (!p.sizes.length) continue;
    assert.equal(new Set(p.sizes.map((x) => x.size_code)).size, p.sizes.length);
    assert.ok(
      p.sizes.every((x) => Number.isInteger(x.quantity) && x.quantity >= 0),
    );
    assert.equal(
      p.quantity,
      p.sizes.reduce((n, s) => n + s.quantity, 0),
    );
  }
});
test("Từ chối trùng mã, tên tương đương Unicode và đầu vào sai", () => {
  const row = seed("coat");
  assert.throws(
    () => buildCatalog([row, { ...seed("tee", 1), key: " " + row.key }]),
    /Duplicate/,
  );
  assert.throws(
    () =>
      buildCatalog([
        row,
        { ...seed("tee", 1), name: row.name.normalize("NFD").toUpperCase() },
      ]),
    /Duplicate/,
  );
  for (const patch of [
    { kind: "constructor" },
    { kind: "?" },
    { category_id: 0 },
    { category_id: 1.5 },
    { name: "  " },
    { key: "" },
    { description: "\u00a0" },
  ]) {
    assert.throws(() => buildCatalog([{ ...row, ...patch }]));
  }
});

test("Giới hạn ký tự Unicode và ID danh mục khớp API", () => {
  const valid = {
    ...seed("scarf"),
    name: "  " + "🧣".repeat(100) + " ",
    description: "Đ".repeat(1000),
    category_id: 2147483647,
  };
  assert.equal(buildCatalog([valid]).length, 1);
  for (const patch of [
    { name: "Đ".repeat(101) },
    { description: "🧣".repeat(1001) },
    { category_id: 2147483648 },
  ]) {
    assert.throws(() => buildCatalog([{ ...valid, ...patch }]));
  }
});
