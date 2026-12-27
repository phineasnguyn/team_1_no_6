import assert from "node:assert/strict";

const ROLES = {
  guest: {
    paths: ["/register", "/forgot", "/activate", "/login", "/"],
    api: [401, 401],
  },
  user: { paths: ["/profile", "/cart", "/orders", "/home"], api: [403, 200] },
  admin: {
    paths: [
      "/admin/categories",
      "/admin/products",
      "/admin/orders",
      "/admin/users",
      "/admin/report",
      "/home",
    ],
    api: [200, 403],
  },
};

const headings = {
  "/register": "Đăng ký",
  "/forgot": "Quên mật khẩu",
  "/activate": "Kích hoạt",
  "/login": "Đăng nhập",
  "/": "Cửa hàng",
  "/home": "Xin chào",
  "/profile": "Hồ sơ",
  "/cart": "Giỏ hàng",
  "/orders": "Đơn hàng của tôi",
  "/admin/categories": "Danh mục",
  "/admin/products": "Sản phẩm",
  "/admin/orders": "Đơn hàng",
  "/admin/users": "Người dùng",
  "/admin/report": "Báo cáo bán hàng",
};
const listing = {
  "/": "shop/products",
  "/cart": "shop/cart",
  "/orders": "shop/orders",
  "/admin/categories": "admin/categories",
  "/admin/products": "admin/products",
  "/admin/orders": "admin/order",
  "/admin/users": "admin/users",
  "/admin/report": "admin/report",
};

export async function auditRole(page, role) {
  assert.ok(Object.hasOwn(ROLES, role));
  const cfg = ROLES[role];
  assert.ok(cfg, `Invalid role: ${role}`);
  const base = new URL(page.url()).origin;
  const checked = [];
  for (const path of cfg.paths) {
    const endpoint = listing[path];
    const seen = [];
    const [response] = await Promise.all([
      endpoint &&
        page.waitForResponse((r) => {
          const url = new URL(r.url());
          if (
            url.origin !== base ||
            url.pathname !== "/api/" + endpoint + ".php" ||
            r.request().method() !== "GET"
          )
            return false;
          seen.push(r);
          // Vue checks the cart once in the guard and reloads its contents on mount.
          return seen.length === (path === "/cart" ? 2 : 1);
        }),
      page.goto(base + "/#" + path),
    ]);
    for (const res of seen) {
      assert.equal(res.status(), 200, path);
      assert.equal((await res.json()).success, true, path);
    }
    if (path === "/cart") {
      const items = (await response.json()).data.items;
      if (items.length)
        await page.locator(".checkout-flow tbody tr").first().waitFor();
      else
        await page
          .getByText("Giỏ hàng chưa có sản phẩm.", { exact: true })
          .waitFor();
    }
    await page
      .locator("h1")
      .filter({ hasText: headings[path] })
      .first()
      .waitFor({ state: "visible" });
    if (path === "/activate") await page.getByRole("alert").first().waitFor();
    if (path === "/") await page.locator("article").first().waitFor();
    assert.equal(new URL(page.url()).hash.slice(1).split("?")[0] || "/", path);
    checked.push(path);
  }
  const adminRes = await page.request.get(base + "/api/admin/users.php");
  const shopRes = await page.request.get(base + "/api/shop/orders.php");
  assert.equal(adminRes.status(), cfg.api[0]);
  assert.equal(shopRes.status(), cfg.api[1]);
  for (const res of [adminRes, shopRes]) {
    assert.equal((await res.json()).success, res.status() === 200);
  }
  const [denied, redirect] = {
    guest: ["/profile", "/login"],
    user: ["/admin/users", "/login"],
    admin: ["/orders", "/home"],
  }[role];
  const guard = page.waitForResponse(
    (res) => res.url() === base + "/api/session.php" && res.status() === 200,
  );
  await Promise.all([guard, page.goto(base + "/#" + denied)]);
  await page.waitForURL(base + "/#" + redirect);
  await page
    .locator("h1")
    .filter({ hasText: headings[redirect] })
    .first()
    .waitFor();
  return checked;
}
