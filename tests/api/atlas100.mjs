// Read-only. Use a private QA copy of the 100-product catalog, before stock tests.
import assert from "node:assert/strict";

const degrees = Array.from({ length: 111 }, (_, i) => i - 50);
const { TEST_DB, API_URL, DB_PORT, WINTER_QA_ID } = process.env;
const ids = (items) => items.map((p) => p.id);
const inRange = (p, d) => p.temp_min <= d && d <= p.temp_max;

async function get(path, status = 200) {
  const res = await fetch(API_URL + path, {
    method: "GET",
    redirect: "error",
    signal: AbortSignal.timeout(10000),
  });
  assert.equal(res.status, status, path);
  return res;
}

let pagesChecked = 0;
async function page(params) {
  const qs = new URLSearchParams({ per_page: 20, page: 1, ...params });
  const res = await get("/shop/products.php?" + qs);
  const { success, data } = await res.json();
  assert.ok(success, qs.toString());
  const { total, total_pages } = data.pagination;
  assert.equal(total_pages, Math.max(1, Math.ceil(total / 20)));
  assert.equal(data.items.length, Math.min(20, total - data.pagination.offset));
  assert.equal(data.pagination.page, params.page ?? 1);
  assert.equal(data.pagination.offset, 20 * (data.pagination.page - 1));
  pagesChecked++;
  return data;
}

async function verifyScope(filters, samples, expected) {
  const first = await page(filters);
  assert.equal(first.pagination.total, expected);
  const pages = [first];
  for (let i = 2; i <= first.pagination.total_pages; i++) {
    const next = await page({ ...filters, page: i });
    assert.equal(next.pagination.total, expected);
    pages.push(next);
  }
  const all = pages.flatMap((p) => p.items);
  assert.equal(all.length, expected);
  assert.equal(new Set(ids(all)).size, expected);
  for (const { id, temp_min: min, temp_max: max } of all) {
    assert.ok([id, min, max].every(Number.isInteger));
    assert.ok(-50 <= min && min <= max && max <= 60);
  }
  // Use a simple scan independent of the API's cumulative counts.
  const matches = (d) => all.filter((p) => inRange(p, d));
  const counts = Object.fromEntries(degrees.map((d) => [d, matches(d).length]));
  for (const p of pages) assert.deepEqual(p.temperature_counts, counts);
  for (const temp of samples) {
    const wanted = matches(temp);
    for (let i = 1; i <= Math.max(1, Math.ceil(wanted.length / 20)); i++) {
      const filtered = await page({ ...filters, temp, page: i });
      assert.equal(
        filtered.pagination.total,
        wanted.length,
        "total at " + temp,
      );
      assert.deepEqual(
        ids(filtered.items),
        ids(wanted.slice((i - 1) * 20, i * 20)),
        "order at " + temp + " page " + i,
      );
      // No card or counts on an empty page. A populated card ignores only temp.
      if (wanted.length) assert.deepEqual(filtered.temperature_counts, counts);
      else assert.equal(filtered.temperature_counts, undefined);
    }
  }
  return all;
}

assert.ok(
  TEST_DB === "isolated" &&
    /^http:\/\/127\.0\.0\.1:[1-9]\d{0,4}$/.test(API_URL),
);
assert.ok(
  /^[a-f0-9]{32}$/.test(WINTER_QA_ID) && /^[1-9]\d{3,4}$/.test(DB_PORT),
);
const { headers } = await get("/session.php");
assert.equal(headers.get("X-Winter-Test"), "isolated");
assert.ok(
  headers.get("X-Winter-DB-Port") === DB_PORT &&
    headers.get("X-Winter-Stack") === WINTER_QA_ID,
);

const all = await verifyScope({}, degrees, 100);
const category_id = all[0].category_id;
assert.ok(Number.isInteger(category_id));
const subset = all.filter((p) => p.category_id === category_id);
const category = await verifyScope({ category_id }, [0, 10, 20], subset.length);
assert.deepEqual(ids(category), ids(subset));
for (const bad of [-51, 61, 1.5])
  await get("/shop/products.php?temp=" + bad, 422);
console.log(
  "PASS Winter Atlas · 100 items, 111 degrees, 3 degrees in one category, 3 invalid inputs · pages",
  pagesChecked,
);
