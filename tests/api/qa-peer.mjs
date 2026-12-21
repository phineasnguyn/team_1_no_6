import assert from "node:assert/strict";

// Apache handles parallel requests on one port. php -S needs two workers.
export async function peer(base) {
  const other = process.env.API_SECOND_URL || base;
  assert.equal(process.env.TEST_DB, "isolated");
  for (const url of new Set([base, other])) {
    assert.match(url, /^http:\/\/(?:localhost|127\.0\.0\.1):\d+$/);
    const { headers, ok } = await fetch(url + "/session.php", {
      redirect: "error",
      signal: AbortSignal.timeout(5000),
    });
    assert.ok(ok);
    assert.equal(headers.get("X-Winter-Test"), "isolated");
    if (process.env.LOCAL_PHP === "1" || headers.has("X-Winter-Stack")) {
      assert.match(process.env.WINTER_QA_ID, /^[a-f0-9]{32}$/);
      assert.equal(headers.get("X-Winter-Stack"), process.env.WINTER_QA_ID);
      assert.equal(headers.get("X-Winter-DB-Port"), process.env.DB_PORT);
      assert.notEqual(new URL(base).port, new URL(other).port);
    }
  }
  return other;
}
