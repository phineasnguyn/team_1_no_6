// Read-only checks for the local 100-item snapshot, before QA purchases.
// Run separately from the 16-item baseline used by tests/api/t2.mjs.
import assert from "node:assert/strict";
import { createHash } from "node:crypto";

const EXPECTED_TOTAL = 100;
const TEMP_MIN_BOUND = -50;
const TEMP_MAX_BOUND = 60;
const ACCESSORY_CATEGORIES = new Set([4, 5, 10]);
const TEMP_FILTERS = [-5, 0, 12, 18, 30];
const COLLECTION_RE = /^\d+\.jpg$/;
const AVATAR_RE = /^[0-9a-f]{32}\.(jpg|png)$/;

function resolveBaseUrl() {
  assert.equal(process.env.TEST_DB, "isolated", "ERR_TEST_DB_NOT_ISOLATED");
  const rawUrl = process.env.API_URL ?? "";
  const match = /^http:\/\/127\.0\.0\.1:([1-9]\d{0,4})\/?$/.exec(rawUrl);
  assert.ok(match !== null, "ERR_INVALID_API_URL");
  const port = Number(match[1]);
  assert.ok(
    Number.isInteger(port) && port >= 1 && port <= 65535,
    "ERR_INVALID_PORT",
  );
  return `http://127.0.0.1:${port}`;
}

async function main() {
  const baseUrl = resolveBaseUrl();
  let httpRequests = 0;

  async function apiGet(path) {
    httpRequests += 1;
    return fetch(`${baseUrl}${path}`, {
      method: "GET",
      redirect: "error",
      signal: AbortSignal.timeout(12000),
    });
  }

  const sessionRes = await apiGet("/session.php");
  await sessionRes.arrayBuffer();
  assert.equal(
    sessionRes.status,
    200,
    `ERR_SESSION_STATUS_${sessionRes.status}`,
  );
  assert.equal(
    sessionRes.headers.get("x-winter-test"),
    "isolated",
    "ERR_WINTER_TEST_HEADER",
  );

  function validateItem(item) {
    assert.ok(item !== null && typeof item === "object", "ERR_ITEM_TYPE");
    assert.ok(Number.isInteger(item.id) && item.id > 0, "ERR_ITEM_ID");
    assert.ok(
      Number.isInteger(item.category_id) && item.category_id > 0,
      `ERR_CATEGORY_ID_${item.id}`,
    );
    assert.ok(
      typeof item.name === "string" && item.name.trim().length > 0,
      `ERR_NAME_${item.id}`,
    );
    assert.ok(
      typeof item.avatar === "string" &&
        (COLLECTION_RE.test(item.avatar) || AVATAR_RE.test(item.avatar)),
      `ERR_AVATAR_FORMAT_${item.id}`,
    );
    assert.ok(
      Number.isInteger(item.quantity) && item.quantity >= 0,
      `ERR_QUANTITY_${item.id}`,
    );
    assert.ok(
      Number.isInteger(item.temp_min) &&
        Number.isInteger(item.temp_max) &&
        item.temp_min >= TEMP_MIN_BOUND &&
        item.temp_max <= TEMP_MAX_BOUND &&
        item.temp_min <= item.temp_max,
      `ERR_TEMP_RANGE_${item.id}`,
    );
    assert.ok(Array.isArray(item.sizes), `ERR_SIZES_ARRAY_${item.id}`);

    if (!ACCESSORY_CATEGORIES.has(item.category_id)) {
      assert.ok(item.sizes.length > 0, `ERR_REQUIRED_SIZES_${item.id}`);
    }

    const seenSizes = new Set();
    let sizeQtySum = 0;
    for (const sz of item.sizes) {
      assert.ok(
        sz !== null && typeof sz === "object",
        `ERR_SIZE_OBJ_${item.id}`,
      );
      assert.ok(
        typeof sz.size_code === "string" && sz.size_code.trim().length > 0,
        `ERR_SIZE_CODE_${item.id}`,
      );
      const normalizedCode = sz.size_code.trim().toUpperCase();
      assert.ok(!seenSizes.has(normalizedCode), `ERR_DUP_SIZE_${item.id}`);
      seenSizes.add(normalizedCode);
      assert.ok(
        Number.isInteger(sz.quantity) && sz.quantity >= 0,
        `ERR_SIZE_QTY_${item.id}`,
      );
      sizeQtySum += sz.quantity;
    }

    if (item.sizes.length > 0) {
      assert.equal(sizeQtySum, item.quantity, `ERR_SIZE_SUM_${item.id}`);
    }
  }

  async function fetchProductsPage({ perPage, page, temp, categoryId }) {
    const qs = new URLSearchParams();
    qs.set("per_page", String(perPage));
    qs.set("page", String(page));
    if (temp !== undefined) qs.set("temp", String(temp));
    if (categoryId !== undefined) qs.set("category_id", String(categoryId));

    const res = await apiGet(`/shop/products.php?${qs.toString()}`);
    assert.equal(res.status, 200, `ERR_PRODUCTS_STATUS_${res.status}`);
    const ct = (res.headers.get("content-type") ?? "").toLowerCase();
    assert.ok(ct.includes("application/json"), "ERR_PRODUCTS_MIME");

    const payload = await res.json();
    assert.ok(
      payload !== null && typeof payload === "object",
      "ERR_PAYLOAD_OBJ",
    );
    assert.equal(payload.success, true, "ERR_PAYLOAD_SUCCESS");
    assert.ok(
      payload.data !== null && typeof payload.data === "object",
      "ERR_DATA_OBJ",
    );

    const { items, pagination } = payload.data;
    assert.ok(Array.isArray(items), "ERR_ITEMS_ARRAY");
    assert.ok(
      pagination !== null && typeof pagination === "object",
      "ERR_PAGINATION_OBJ",
    );
    assert.equal(pagination.page, page, "ERR_PAGINATION_PAGE");
    assert.equal(pagination.per_page, perPage, "ERR_PAGINATION_PER_PAGE");
    assert.ok(
      Number.isInteger(pagination.total) && pagination.total >= 0,
      "ERR_PAGINATION_TOTAL",
    );
    assert.ok(
      Number.isInteger(pagination.total_pages) && pagination.total_pages >= 0,
      "ERR_PAGINATION_TOTAL_PAGES",
    );
    assert.equal(
      pagination.offset,
      (page - 1) * perPage,
      "ERR_PAGINATION_OFFSET",
    );

    if (pagination.total === 0) {
      assert.ok(pagination.total_pages === 1, "ERR_EMPTY_TOTAL_PAGES");
      assert.equal(items.length, 0, "ERR_EMPTY_ITEMS_LEN");
    } else {
      const expectedPages = Math.ceil(pagination.total / perPage);
      assert.equal(
        pagination.total_pages,
        expectedPages,
        "ERR_TOTAL_PAGES_CALC",
      );
      if (page <= expectedPages) {
        const expectedCount = Math.min(
          perPage,
          pagination.total - pagination.offset,
        );
        assert.equal(items.length, expectedCount, "ERR_PAGE_ITEMS_COUNT");
      }
    }

    for (const item of items) {
      validateItem(item);
    }

    return { items, pagination };
  }

  async function fetchAllPages({ perPage, temp, categoryId }) {
    const first = await fetchProductsPage({
      perPage,
      page: 1,
      temp,
      categoryId,
    });
    assert.ok(first.pagination.total <= EXPECTED_TOTAL);
    const collected = [...first.items];
    const seenIds = new Set(first.items.map((x) => x.id));
    assert.equal(seenIds.size, first.items.length, "ERR_DUP_ID_PAGE_1");

    let pages = 1;
    for (let page = 2; page <= first.pagination.total_pages; page += 1) {
      const next = await fetchProductsPage({ perPage, page, temp, categoryId });
      pages += 1;
      assert.equal(
        next.pagination.total,
        first.pagination.total,
        "ERR_TOTAL_DRIFT",
      );
      assert.equal(
        next.pagination.total_pages,
        first.pagination.total_pages,
        "ERR_TOTAL_PAGES_DRIFT",
      );
      for (const item of next.items) {
        assert.ok(!seenIds.has(item.id), `ERR_DUP_ID_${item.id}`);
        seenIds.add(item.id);
        collected.push(item);
      }
    }

    assert.equal(
      collected.length,
      first.pagination.total,
      "ERR_COLLECTED_TOTAL",
    );
    return { items: collected, total: first.pagination.total, pages };
  }

  const pass10 = await fetchAllPages({ perPage: 10 });
  assert.equal(
    pass10.total,
    EXPECTED_TOTAL,
    `ERR_CATALOG_TOTAL_${pass10.total}`,
  );
  assert.equal(pass10.pages, 10, `ERR_PAGES_10_${pass10.pages}`);

  const avatarSet = new Set(pass10.items.map((x) => x.avatar));
  assert.equal(avatarSet.size, EXPECTED_TOTAL, "ERR_DUP_AVATAR");

  const pass20 = await fetchAllPages({ perPage: 20 });
  assert.equal(
    pass20.total,
    EXPECTED_TOTAL,
    `ERR_CATALOG_20_TOTAL_${pass20.total}`,
  );
  assert.equal(pass20.pages, 5, `ERR_PAGES_20_${pass20.pages}`);

  for (let i = 0; i < EXPECTED_TOTAL; i += 1) {
    const a = pass10.items[i];
    const b = pass20.items[i];
    assert.equal(b.id, a.id, `ERR_ORDER_ID_${i}`);
    assert.equal(b.category_id, a.category_id, `ERR_ORDER_CAT_${i}`);
    assert.ok(b.name === a.name, `ERR_ORDER_NAME_${i}`);
    assert.ok(b.avatar === a.avatar, `ERR_ORDER_AVATAR_${i}`);
    assert.equal(b.quantity, a.quantity, `ERR_ORDER_QTY_${i}`);
    assert.equal(b.temp_min, a.temp_min, `ERR_ORDER_TMIN_${i}`);
    assert.equal(b.temp_max, a.temp_max, `ERR_ORDER_TMAX_${i}`);
    assert.deepEqual(b.sizes, a.sizes, `ERR_ORDER_SIZES_${i}`);
  }

  const catalog = pass10.items;
  for (const [id, amounts] of [
    [14, [4, 6, 6, 4]],
    [15, [1, 2, 1, 1]],
    [16, [2, 3, 2, 1]],
  ]) {
    const product = catalog.find((p) => p.id === id);
    assert.ok(product, "ERR_MISSING_APPAREL_" + id);
    assert.deepEqual(
      Object.fromEntries(product.sizes.map((s) => [s.size_code, s.quantity])),
      Object.fromEntries(
        ["S", "M", "L", "XL"].map((code, i) => [code, amounts[i]]),
      ),
      "ERR_LEGACY_ALLOCATION_" + id,
    );
  }
  const tempMatchCounts = {};
  let boundaryMatches = 0;

  for (const temp of TEMP_FILTERS) {
    const expectedIds = new Set(
      catalog
        .filter((item) => item.temp_min <= temp && temp <= item.temp_max)
        .map((item) => item.id),
    );
    const boundaryIds = catalog
      .filter((item) => item.temp_min === temp || item.temp_max === temp)
      .map((item) => item.id);

    const resTemp = await fetchAllPages({ perPage: 20, temp });
    assert.equal(resTemp.total, expectedIds.size, `ERR_TEMP_TOTAL_${temp}`);

    const actualIds = new Set();
    for (const item of resTemp.items) {
      assert.ok(
        item.temp_min <= temp && temp <= item.temp_max,
        `ERR_TEMP_BOUNDS_${temp}_${item.id}`,
      );
      actualIds.add(item.id);
    }

    assert.equal(actualIds.size, expectedIds.size, `ERR_TEMP_SET_${temp}`);
    for (const id of expectedIds) {
      assert.ok(actualIds.has(id), `ERR_TEMP_MISSING_${temp}_${id}`);
    }
    for (const id of boundaryIds) {
      assert.ok(actualIds.has(id), `ERR_TEMP_BOUNDARY_${temp}_${id}`);
      boundaryMatches += 1;
    }
    tempMatchCounts[String(temp)] = actualIds.size;
  }

  const categoryIds = [...new Set(catalog.map((x) => x.category_id))].sort(
    (a, b) => a - b,
  );
  assert.equal(categoryIds.length, 12, "ERR_NO_CATEGORIES");

  let categorySum = 0;
  for (const categoryId of categoryIds) {
    const expectedIds = new Set(
      catalog
        .filter((item) => item.category_id === categoryId)
        .map((item) => item.id),
    );
    const resCat = await fetchAllPages({ perPage: 20, categoryId });
    assert.equal(resCat.total, expectedIds.size, `ERR_CAT_TOTAL_${categoryId}`);

    const actualIds = new Set();
    for (const item of resCat.items) {
      assert.equal(
        item.category_id,
        categoryId,
        `ERR_CAT_VAL_${categoryId}_${item.id}`,
      );
      actualIds.add(item.id);
    }

    assert.equal(actualIds.size, expectedIds.size, `ERR_CAT_SET_${categoryId}`);
    for (const id of expectedIds) {
      assert.ok(actualIds.has(id), `ERR_CAT_MISSING_${categoryId}_${id}`);
    }
    categorySum += actualIds.size;
  }
  assert.equal(categorySum, EXPECTED_TOTAL, "ERR_CAT_PARTITION_SUM");

  const imageDigests = new Set();
  let collectionImages = 0;
  let avatarJpgImages = 0;
  let avatarPngImages = 0;
  let totalImageBytes = 0;
  let minImageBytes = Infinity;
  let maxImageBytes = 0;

  for (const item of catalog) {
    let imgPath;
    let expectedMime;

    if (COLLECTION_RE.test(item.avatar)) {
      imgPath = `/web/collection/${item.avatar}`;
      expectedMime = "image/jpeg";
      collectionImages += 1;
    } else if (AVATAR_RE.test(item.avatar)) {
      imgPath = `/web/avatar/${item.avatar}`;
      if (item.avatar.endsWith(".png")) {
        expectedMime = "image/png";
        avatarPngImages += 1;
      } else {
        expectedMime = "image/jpeg";
        avatarJpgImages += 1;
      }
    } else {
      assert.fail(`ERR_AVATAR_ROUTE_${item.id}`);
    }

    const imgRes = await apiGet(imgPath);
    assert.equal(
      imgRes.status,
      200,
      `ERR_IMG_STATUS_${imgRes.status}_${item.id}`,
    );

    const mime = (imgRes.headers.get("content-type") ?? "")
      .split(";")[0]
      .trim()
      .toLowerCase();
    assert.equal(mime, expectedMime, `ERR_IMG_MIME_${item.id}`);

    const buf = Buffer.from(await imgRes.arrayBuffer());
    assert.ok(buf.byteLength > 0, `ERR_IMG_EMPTY_${item.id}`);

    const contentLength = imgRes.headers.get("content-length");
    if (contentLength !== null) {
      assert.equal(
        Number(contentLength),
        buf.byteLength,
        `ERR_IMG_LEN_${item.id}`,
      );
    }

    const digest = `${buf.byteLength}:${createHash("sha256").update(buf).digest("hex")}`;
    assert.ok(!imageDigests.has(digest), `ERR_IMG_DUP_BYTES_${item.id}`);
    imageDigests.add(digest);

    totalImageBytes += buf.byteLength;
    if (buf.byteLength < minImageBytes) minImageBytes = buf.byteLength;
    if (buf.byteLength > maxImageBytes) maxImageBytes = buf.byteLength;
  }

  assert.equal(imageDigests.size, EXPECTED_TOTAL, "ERR_IMG_UNIQUE_COUNT");

  assert.ok(boundaryMatches > 0);
  const totalStock = catalog.reduce((acc, item) => acc + item.quantity, 0);

  console.log(
    JSON.stringify({
      ok: true,
      products: catalog.length,
      variants: catalog.reduce((n, p) => n + p.sizes.length, 0),
      sized: catalog.filter((p) => p.sizes.length).length,
      pages_10: pass10.pages,
      pages_20: pass20.pages,
      total_stock: totalStock,
      categories_checked: categoryIds.length,
      temps_checked: TEMP_FILTERS.length,
      temp_matches: tempMatchCounts,
      temp_boundary_matches: boundaryMatches,
      images_checked: imageDigests.size,
      collection_images: collectionImages,
      avatar_jpg_images: avatarJpgImages,
      avatar_png_images: avatarPngImages,
      image_bytes_total: totalImageBytes,
      image_bytes_min: minImageBytes,
      image_bytes_max: maxImageBytes,
      http_requests: httpRequests,
    }),
  );
}

main().catch((err) => {
  process.exitCode = 1;
  console.error(
    JSON.stringify({
      ok: false,
      error_code: String(err?.message ?? err?.code ?? "ERR_FAILED").slice(
        0,
        64,
      ),
    }),
  );
});
