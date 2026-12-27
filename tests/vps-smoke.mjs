#!/usr/bin/env node
import process from "node:process";

const fail = (name) => {
  console.error(`FAIL: ${name}`);
  process.exit(1);
};
const assert = (ok) => {
  if (!ok) throw new Error("check_failed");
};
const isType = (res, rx) => rx.test(res.headers.get("content-type") ?? "");
async function step(name, fn) {
  try {
    await fn();
  } catch {
    fail(name);
  }
}

const [rawArg, ...extraArgs] = process.argv.slice(2);
const match =
  rawArg && extraArgs.length === 0
    ? /^http:\/\/127\.0\.0\.1:([1-9]\d{3,4})$/.exec(rawArg)
    : null;
const port = match ? Number(match[1]) : 0;
if (!match || port < 1024 || port > 65535) fail("cli-args");
const base = new URL(rawArg);
if (
  base.origin !== rawArg ||
  base.hostname !== "127.0.0.1" ||
  base.username ||
  base.password
)
  fail("cli-args");

async function get(path, headers = {}) {
  const url = new URL(path, base.origin);
  assert(url.origin === base.origin);
  return fetch(url, {
    method: "GET",
    headers,
    redirect: "error",
    signal: AbortSignal.timeout(8000),
  });
}

let rootHtml = "";
const avatars = new Set();

await step("root-html", async () => {
  const res = await get("/");
  assert(res.status === 200 && isType(res, /text\/html/i));
  rootHtml = (await res.text()).trim();
  assert(
    /<!doctype\s+html|<html\b|id=["']app["']/i.test(rootHtml) &&
      rootHtml.includes("/assets/") &&
      !rootHtml.includes("@vite/client"),
  );
});
await step("session-anon", async () => {
  const res = await get("/api/session.php", { Cookie: "PHPSESSID=otherdemo" });
  assert(res.headers.get("x-content-type-options") === "nosniff");
  assert(
    res.status === 200 &&
      isType(res, /application\/json/i) &&
      !res.headers.has("x-winter-test"),
  );
  const cookies = res.headers.getSetCookie();
  assert(
    cookies.length === 1 &&
      /^WINTER54DEMO=[^;]+;/.test(cookies[0]) &&
      /;\s*Path=\/api\/;/i.test(cookies[0]) &&
      /;\s*httponly\b/i.test(cookies[0]) &&
      /;\s*SameSite=Lax\b/i.test(cookies[0]),
  );
  const { data } = (await res.json()) ?? {};
  assert(
    data?.actor === null &&
      typeof data?.csrf === "string" &&
      data.csrf.trim().length > 0,
  );
});
for (const page of [1, 2])
  await step("shop-products-" + page, async () => {
    const res = await get("/api/shop/products.php?per_page=10&page=" + page, {
      Origin: base.origin,
    });
    assert(res.status === 200 && isType(res, /application\/json/i));
    const { data } = (await res.json()) ?? {};
    assert(
      data?.pagination?.total === 16 &&
        Array.isArray(data?.items) &&
        data.items.length === (page === 1 ? 10 : 6),
    );
    for (const { avatar } of data.items) {
      assert(/^\d+\.jpg$/.test(avatar));
      avatars.add(avatar);
    }
  });
for (const avatar of avatars)
  await step("collection-avatar", async () => {
    const res = await get(`/api/web/collection/${avatar}`);
    assert(res.status === 200 && isType(res, /image\/jpeg/i));
    const bytes = new Uint8Array(await res.arrayBuffer());
    assert(
      bytes.length > 3 &&
        bytes[0] === 0xff &&
        bytes[1] === 0xd8 &&
        bytes[2] === 0xff,
    );
  });
for (const [name, origin] of [
  ["origin-external", "https://other.invalid"],
  ["origin-dev", "http://localhost:5173"],
]) {
  await step(name, async () => {
    const res = await get("/api/session.php", { Origin: origin });
    await res.arrayBuffer();
    assert(res.status === 403);
  });
}
for (const [name, path] of [
  ["missing-api", "/api/nonexistent-endpoint.php"],
  ["composer-file", "/api/composer.json"],
  ["missing-js", "/missing.js"],
  ["missing-shop", "/api/shop/unknown.php"],
  ["hidden-env", "/.env"],
]) {
  await step(name, async () => {
    const res = await get(path);
    const body = (await res.text()).trim();
    assert(
      (res.status === 403 || res.status === 404) &&
        !body.includes("/assets/") &&
        !/id=["']app["']/i.test(body) &&
        body !== rootHtml,
    );
  });
}
console.log("PASS local demo, 16 products, " + avatars.size + " images");
