import { chromium } from "../../final-frontend/node_modules/playwright/index.mjs";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import assert from "node:assert/strict";
const browser = await chromium.launch({
  channel: process.env.ATELIER_BROWSER || "chrome",
});
const page = await browser.newPage({ reducedMotion: "reduce" });
const errors = [];
page.on("pageerror", (e) => errors.push(e.message));
await page.route(/^https?:/, (route) => {
  errors.push("Network request");
  return route.abort();
});
const check = assert.ok,
  at = (s) => page.locator(s);
page.setDefaultTimeout(4000);
const shot = async (n) =>
  page.screenshot({ path: "output/atelier/" + n + ".jpg", quality: 90 });
async function load(hash, width = 1440, height = 900) {
  await page.goto("about:blank");
  await page.setViewportSize({ width, height });
  await page.goto(
    pathToFileURL(
      resolve(
        process.env.ATELIER_PHOTOS
          ? "output/atelier/Nordic-Private.html"
          : "output/atelier/Nordic-Atelier.html",
      ),
    ).href +
      "#" +
      hash,
  );
  await at("#app:not([v-cloak])").waitFor();
  await page.evaluate(() => window.scrollTo(0, 0));
}
try {
  {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await load("system");
    await shot("guide");
    await page.keyboard.press("Tab");
    check(await at(".switch a:focus-visible").count(), "tab");
    check(await at(".sizes button").first().isDisabled(), "disabled");
    await at(".sizes button").nth(1).press("Enter");
    await at(".typeboard .btn").press("Enter");
    check(await at(".notice").isVisible(), "notice");
    await load("system", 390, 844);
    await shot("small");
    check(
      await page.evaluate(() => document.body.scrollWidth <= 390),
      "overlay",
    );
    check(
      await at(".btn")
        .first()
        .evaluate(
          (e) => parseFloat(getComputedStyle(e).transitionDuration) < 0.001,
        ),
      "reduce",
    );
    assert.deepEqual(errors, []);
    console.log("PASS guide");
  }
  {
    await load("shop");
    const items = at(".product"),
      p = at('[data-id="15"]'),
      btn = p.locator(".btn"),
      m = p.locator(".sizes button").nth(1),
      temp = at(".filterpanel input").nth(2);
    check((await items.count()) === 10, "10");
    check(
      await items
        .first()
        .locator(".btn")
        .evaluate((e) => e.getBoundingClientRect().bottom <= 900),
      "desktop buy",
    );
    await items.first().locator(".sizes button").nth(1).click();
    await shot("shop");
    await load("shop");
    await at(".pager button").last().click();
    check(
      (await at(".product .tag").first().innerText()).startsWith("11"),
      "offset",
    );
    await at(".filter").click();
    await temp.fill("18");
    check((await items.count()) === 5, "18");
    await at(".filterpanel input").first().fill("90");
    await at(".filterpanel input").nth(1).fill("50");
    check(await at(".error").isVisible(), "price");
    await at(".error button").click();
    await temp.fill("-2");
    check(await at(".blank").isVisible(), "empty");
    await at(".blank button").click();
    await at(".filter").click();
    await at(".searchbox input").fill("ivory");
    check((await items.count()) === 1, "search");
    await p.locator(".photo").click();
    check(await at("#zoom").isVisible(), "zoom");
    await page.keyboard.press("Escape");
    check(await btn.isDisabled(), "choose size");
    await m.click();
    await p.locator("input").fill("abc");
    await p.locator(".step button").last().click();
    check(
      (await p.locator("input").inputValue()) === "1",
      "repair invalid quantity",
    );
    const start = Number(await at(".bag b").innerText());
    await btn.click();
    check(Number(await at(".bag b").innerText()) === start + 1, "add");
    await btn.click();
    check(await btn.isDisabled(), "stock");
    await at(".profile button").first().click();
    await at(".popover button").last().click();
    check(
      (await btn.isEnabled()) && (await btn.innerText()) === "Đăng nhập",
      "guest after full cart",
    );
    await at(".utility button").first().click();
    check(await btn.isDisabled(), "restore member limit");
    await load("shop", 390, 844);
    await shot("shop-mobile");
    check(await page.evaluate(() => document.body.scrollWidth <= 390), "width");
    check(
      await items
        .first()
        .locator(".btn")
        .evaluate((e) => e.getBoundingClientRect().bottom <= 844),
      "buy visible",
    );
    await at(".profile button").first().click();
    await at(".popover button").last().click();
    check((await at(".bag").count()) === 0, "guest");
    await at(".utility button").first().click();
    check(await at(".bag").isVisible(), "login");
    await at(".gridtoggle").click();
    check(
      await items
        .first()
        .boundingBox()
        .then((r) => r.width < 195),
      "grid",
    );
    for (const w of [320, 390, 768, 1024, 1440]) {
      await page.setViewportSize({ width: w, height: 880 });
      check(
        await page.evaluate(() => document.body.scrollWidth <= innerWidth),
        "grid overflow " + w,
      );
    }
    assert.deepEqual(errors, []);
    console.log("PASS shop");
  }
  {
    await load("cart");
    const lines = at(".cartline"),
      checkout = at(".checkout"),
      field = lines.first().locator("input"),
      price = at(".total b");
    check((await lines.count()) === 2, "seed");
    check((await price.innerText()).includes("3.690.000"), "total");
    await shot("cart");
    await at(".scenario input").check();
    check(
      (await checkout.isDisabled()) &&
        (await at(".cartline .errorText").count()) === 1,
      "stock block",
    );
    await field.fill("3");
    await at(".scenario input").uncheck();
    check(
      (await field.inputValue()) === "2" && (await checkout.isEnabled()),
      "discard stale invalid draft",
    );
    await at(".scenario input").check();
    await lines.first().locator(".step button").first().click();
    check(await checkout.isEnabled(), "resolve shortage");
    await at(".scenario input").uncheck();
    for (const v of ["0", "", "-1", "1e0", "6", "1.5"]) {
      await field.fill(v);
      check(await checkout.isDisabled(), "invalid " + v);
    }
    await field.fill("3");
    check((await price.innerText()).includes("5.140.000"), "update total");
    await lines.first().locator(".photo").click();
    await at("#zoom form button").click();
    await checkout.click();
    check(await at("#checkout").isVisible(), "checkout");
    await page.keyboard.press("Escape");
    await at(".delete").first().click();
    await at("#remove button").first().click();
    check((await lines.count()) === 2, "cancel remove");
    for (let i = 0; i < 2; i++) {
      await at(".delete").first().click();
      await at("#remove button").last().click();
    }
    check(
      (await checkout.count()) === 0 && (await at(".blank").isVisible()),
      "empty",
    );
    await at(".blank a").click();
    await at(".searchbox input").fill("ivory");
    for (const i of [1, 2]) {
      await at(".sizes button").nth(i).click();
      await at(".product .btn").click();
    }
    await at(".bag").click();
    check((await lines.count()) === 2, "separate sizes");
    await at(".delete").first().click();
    await at("#remove button").last().click();
    check(
      (await lines.count()) === 1 && (await lines.innerText()).includes("Cỡ L"),
      "remove only M",
    );
    await at(".profile button").first().click();
    await at(".popover button").last().click();
    await at('a[href="#cart"]').click();
    check((await lines.count()) === 0, "guest cart");
    await load("cart", 390, 844);
    await shot("cart-mobile");
    assert.deepEqual(errors, []);
    console.log("PASS cart");
  }
  {
    await load("orders");
    const rows = at(".ledger tbody tr"),
      states = at(".statuses input"),
      total = at(".orderstats .amount"),
      dates = at(".searchrow input[type=date]"),
      q = at(".searchrow input").first();
    check(
      (await rows.count()) === 10 &&
        (await states.nth(0).isChecked()) &&
        (await states.nth(1).isChecked()),
      "default",
    );
    await shot("orders");
    const initial = await total.innerText();
    await at(".pager button").last().click();
    check(
      (await rows.count()) === 2 &&
        (await rows.first().locator("td").first().innerText()) === "11" &&
        (await total.innerText()) === initial,
      "order paging",
    );
    await at(".statuses button").click();
    await at(".pager select").selectOption({ label: "20" });
    check((await rows.count()) === 18, "all");
    const sum = await rows.evaluateAll((tr) =>
      tr.reduce(
        (n, r) =>
          n +
          (r.innerText.includes("Đã hủy")
            ? 0
            : Number(r.cells[5].innerText.replace(/\D/g, ""))),
        0,
      ),
    );
    check(
      Number((await total.innerText()).replace(/\D/g, "")) === sum,
      "sum excludes canceled",
    );
    await states.nth(3).check();
    check(
      (await rows.count()) === 3 && (await total.innerText()) === "0 đ",
      "cancel only",
    );
    await at(".searchrow button").click();
    await dates.first().fill("2026-12-03");
    await dates.last().fill("2026-12-02");
    check(await at(".error").isVisible(), "invalid date");
    await dates.last().fill("2026-12-03");
    check((await rows.count()) === 1, "date");
    await at(".searchrow button").click();
    await q.fill("sample1@");
    check((await rows.count()) === 1, "keyword");
    await rows.first().locator("a").click();
    check(await at("#detail").isVisible(), "detail");
    await page.keyboard.press("Escape");
    await q.fill("missing");
    check(await at(".blank").isVisible(), "empty");
    await load("orders", 390, 844);
    await shot("orders-mobile");
    assert.deepEqual(errors, []);
    console.log("PASS orders");
  }
  {
    await load("shop", 390, 844);
    const pick = at('[data-id="15"]');
    await at(".filter").click();
    await at(".filterpanel input").last().fill("18");
    await at(".filter").click();
    check((await at(".product").count()) === 5, "temp");
    await at(".hint button").click();
    check((await at(".product").count()) === 10, "clear temp");
    await at(".cats button").nth(2).click();
    check(
      (await at(".product").count()) === (process.env.ATELIER_CAMPAIGN ? 4 : 2),
      "category",
    );
    await at(".gridtoggle").click();
    await pick.locator(".sizes button").nth(1).click();
    await pick.locator(".btn").click();
    await at(".bag").click();
    check((await at(".cartline").count()) === 3, "added");
    await page.goBack();
    await pick.waitFor();
    check(
      (await at(".product").count()) === (process.env.ATELIER_CAMPAIGN ? 4 : 2),
      "back",
    );
    await pick.locator(".photo").click();
    await page.mouse.click(3, 3);
    check(!(await at("#zoom").isVisible()), "backdrop");
    await load("orders", 320, 740);
    await at(".ledger tbody button").first().click();
    check(await at("#detail").isVisible(), "320 quick view");
    await page.keyboard.press("Escape");
    await at(".statuses button").click();
    await at(".searchrow input").first().fill("sample18@");
    check((await at(".ledger tbody tr").count()) === 1, "order mobile");
    await load("system", 390, 844);
    await at(".cover .btn").click();
    check(await at(".catalog").isVisible(), "cta");
    assert.deepEqual(errors, []);
    console.log("PASS mobile");
  }
  {
    await load("lookbook");
    const campaign = !!process.env.ATELIER_CAMPAIGN;
    const ids = campaign ? [21, 22, 23] : [11, 15];
    const cards = at(".feature"),
      hero = cards.first(),
      piece = at("#piece"),
      buy = at(".piece-add"),
      size = at("#piece .sizes button").nth(1);
    assert.deepEqual(
      await cards.evaluateAll((es) => es.map((e) => Number(e.dataset.piece))),
      ids,
    );
    check(!(await at(".previewbar").isVisible()), "no extra top bar");
    check(
      await hero.evaluate(
        (e) =>
          e.offsetWidth === document.documentElement.clientWidth &&
          e.getBoundingClientRect().top === 0,
      ),
      "full width",
    );
    check(await at(".campaign-search").isVisible(), "search");
    check(
      (await page.evaluate(() => Object.hasOwn(PICS, "102"))) ===
        !!process.env.ATELIER_PHOTOS,
      "đúng bản theo cờ riêng",
    );
    await at(".feature img").evaluateAll((images) =>
      Promise.all(images.map((i) => i.decode())),
    );
    await shot("home");
    await at(".campaign-actions button").click();
    check(await at(".campaign-menu").isVisible(), "menu");
    await page.keyboard.press("Escape");
    check(!(await at(".campaign-menu").isVisible()), "Esc đóng menu");
    await at(".campaign-links button").nth(1).click();
    check(
      (await at(".product .tag").allTextContents()).every((x) =>
        x.includes("Áo khoác"),
      ) && (await at(".product").count()) > 0,
      "danh mục",
    );
    await at('.switch a[href="#lookbook"]').click();
    for (const [i, id] of ids.entries()) {
      const card = cards.nth(i);
      const name = await card.locator(".feature-name").innerText();
      await card.click();
      check(
        (await at("#piece-title").innerText()) === name,
        "ảnh mở đúng sản phẩm " + id,
      );
      check(
        (await card.locator("img").getAttribute("src")) ===
          (await at(".piece-photo img").getAttribute("src")),
        "đúng ảnh",
      );
      check(await buy.isDisabled(), "chưa chọn cỡ");
      await page.keyboard.press("Escape");
    }
    await hero.press("Enter");
    await at(".piece-photo").click();
    check(await at("#zoom").isVisible(), "zoom chi tiết");
    await page.keyboard.press("Escape");
    check(await piece.isVisible(), "vẫn mở chi tiết");
    await size.click();
    await shot("piece");
    await buy.click();
    await at(".cartline").first().waitFor();
    const target = campaign ? "Áo len dáng dài Brume" : "Trench dáng dài Siena";
    check(
      (await at(".cartline").last().innerText()).includes(target),
      "đúng dòng",
    );
    check(
      (await at(".cartline").last().innerText()).includes("Cỡ M"),
      "đúng cỡ M",
    );
    await at('.switch a[href="#shop"]').click();
    await at(".cats button").first().click();
    const card = at('[data-id="' + ids[0] + '"]');
    check(
      (await card
        .locator(".sizes button")
        .nth(1)
        .getAttribute("aria-pressed")) === "true",
      "đồng bộ cỡ",
    );
    await card.locator(".piece-link").click();
    check(
      (await at("#piece-title").innerText()) === target,
      "thẻ hàng và trang chủ",
    );
    await page.keyboard.press("Escape");
    check(
      (await at('[data-id="0"]').count()) === 0,
      "ẩn ảnh riêng ở trang đầu",
    );
    if (!process.env.ATELIER_PHOTOS) {
      await at(".pager button").last().click();
      check(
        (await at('[data-id="0"]').count()) === 0,
        "không sản phẩm riêng trang hai",
      );
    }
    if (process.env.ATELIER_PHOTOS) {
      await at(".pager button").last().click();
      check(
        (await at(".product").last().getAttribute("data-id")) === "0",
        "ảnh riêng ở cuối danh sách",
      );
      await at(".cats button").filter({ hasText: "Sơ mi" }).click();
      check((await at(".product").count()) === 1, "chỉ một sản phẩm riêng");
      check(
        await at(".product img").evaluate(async (i) => {
          await i.decode();
          return i.src === PICS[102];
        }),
        "đúng ảnh tùy chọn",
      );
      const src = await at(".product img").getAttribute("src");
      await at('.switch a[href="#lookbook"]').click();
      check(
        !(await at(".campaign img").evaluateAll(
          (imgs, src) => imgs.some((img) => img.src === src),
          src,
        )),
        "không dùng ảnh riêng làm ảnh trang chủ",
      );
    }
    await load("lookbook", 390, 844);
    await shot("home-phone");
    await hero.click();
    check(
      await buy.evaluate((e) => e.getBoundingClientRect().bottom <= 844),
      "nút trong màn hình",
    );
    await size.click();
    await shot("piece-phone");
    await at(".closepiece").click();
    const origin = await at(".campaign-search input").boundingBox();
    await at(".campaign-search input").fill(" Ivory ");
    await at(".campaign-search input").press("Enter");
    await at('[data-id="15"]').waitFor();
    check((await at(".product").count()) === 1, "tìm từ trang chủ");
    const destination = await at(".campaign-search input").boundingBox();
    check(
      Math.abs(origin.y - destination.y) < 2 &&
        Math.abs(origin.x - destination.x) < 2,
      "stable search",
    );
    await at(".profile button").first().click();
    await at(".popover button").last().click();
    await at('.switch a[href="#lookbook"]').click();
    await hero.click();
    await size.click();
    await buy.click();
    check(
      (await piece.isVisible()) &&
        (await buy.innerText()) === "Thêm và xem giỏ hàng",
      "khách xác nhận lại",
    );
    await buy.click();
    check((await at(".cartline").count()) === 3, "khách chỉ thêm một lần");
    await load("cart");
    await at(".cartline input").first().fill("6");
    check(await at(".checkout").isDisabled(), "draft invalid");
    await at(".switch a[href='#shop']").click();
    await at(".searchbox input").fill("Siena");
    await at('[data-id="11"] .piece-link').click();
    await at("#piece .sizes button").nth(2).click();
    await at(".piece-add").click();
    check(
      (await at(".cartline input").first().inputValue()) === "3" &&
        (await at(".checkout").isEnabled()),
      "clear draft before add",
    );
    assert.deepEqual(errors, []);
    console.log("PASS lookbook");
  }
  {
    for (const hash of ["lookbook", "system", "shop", "cart", "orders"]) {
      await load(hash);
      check(
        await page.evaluate(
          () =>
            getComputedStyle(document.body).backgroundColor ===
              "rgb(250, 248, 245)" &&
            getComputedStyle(document.querySelector(".previewbar"))
              .backgroundColor === "rgb(20, 46, 82)",
        ),
        "cream and navy " + hash,
      );
      if (hash === "shop") {
        await at(".filter").click();
        await at(".filterpanel input").last().fill("18");
      }
      for (const width of [320, 360, 390, 768, 1024, 1280, 1440]) {
        await page.setViewportSize({ width, height: 900 });
        await page.evaluate(
          () =>
            new Promise((r) =>
              requestAnimationFrame(() => requestAnimationFrame(() => r())),
            ),
        );
        check(
          await page.evaluate(
            () => document.documentElement.scrollWidth <= innerWidth,
          ),
          "overflow " + hash + " " + width,
        );
      }
    }
    assert.deepEqual(errors, []);
    console.log("PASS layout");
  }
} finally {
  await browser.close();
}
