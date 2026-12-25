import assert from "node:assert/strict";
export async function client(
  base = process.env.API_URL || "http://127.0.0.1:8000",
) {
  let cookie = "",
    csrf;
  async function call(path, body, status = 200) {
    const r = await fetch(base + "/" + path, {
      method: body ? "POST" : "GET",
      headers: {
        Cookie: cookie,
        "X-CSRF-Token": csrf || "",
        "Content-Type": "application/json",
      },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(12000),
    });
    const data = await r.json();
    cookie = r.headers.get("Set-Cookie")?.split(";")[0] || cookie;
    csrf = data.data?.csrf || csrf;
    assert.equal(r.status, status, path.split("?")[0] + " " + data.message);
    return data.data;
  }
  await call("session.php");
  return call;
}
