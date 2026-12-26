import { peer } from "./qa-peer.mjs";
// Run against the isolated test stack with SMTP routed to Mailpit.
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { setTimeout as sleep } from "node:timers/promises";

const api = (process.env.API_URL || "http://127.0.0.1:8000").replace(/\/$/, "");
const mail = (process.env.MAIL_URL || "http://127.0.0.1:8025").replace(
  /\/$/,
  "",
);
const email = "qa-" + randomUUID() + "@example.test";
const password = "ế".repeat(24) + "1"; // 25 code points, 73 UTF-8 bytes.

async function client(base = api) {
  let cookie;
  let csrf;
  async function request(path, body, accepted = true) {
    const label = path.split("?")[0];
    const headers = { Accept: "application/json" };
    if (cookie) headers.Cookie = cookie;
    if (body) {
      headers["Content-Type"] = "application/json";
      headers["X-CSRF-Token"] = csrf;
    }
    const response = await fetch(base + path, {
      method: body ? "POST" : "GET",
      headers,
      body: JSON.stringify(body),
      redirect: "manual",
      signal: AbortSignal.timeout(15000),
    });
    for (const value of response.headers.getSetCookie()) {
      if (value.startsWith("PHPSESSID=")) cookie = value.split(";")[0];
    }
    const json = await response.json().catch(() => null);
    const diagnostic = label + " HTTP " + response.status;
    assert.ok(
      json && json.code === response.status,
      diagnostic + " invalid API response",
    );
    assert.equal(
      json.success,
      response.ok,
      diagnostic + " unexpected success flag",
    );
    if (Array.isArray(accepted))
      assert.ok(accepted.includes(response.status), diagnostic);
    else if (accepted) assert.ok(response.ok, diagnostic);
    else assert.ok(response.status >= 400 && response.status < 500, diagnostic);
    if (json.data?.csrf) csrf = json.data.csrf;
    return json;
  }
  await request("/session.php");
  assert.ok(cookie && csrf, "Session cookie or CSRF token missing");
  return request;
}

async function mailbox(path) {
  const response = await fetch(mail + "/api/v1/" + path, {
    signal: AbortSignal.timeout(5000),
    redirect: "manual",
  });
  assert.ok(response.ok, "Mailpit HTTP " + response.status);
  return response.json();
}

async function messages() {
  const { messages: list } = await mailbox("messages?limit=100");
  return list.filter((item) =>
    item.To.some((target) => target.Address === email),
  );
}

async function readMessage(subject) {
  for (let i = 0; i < 40; i++) {
    const message = (await messages()).find((item) =>
      item.Subject.includes(subject),
    );
    if (message) {
      const { Text, HTML } = await mailbox(
        "message/" + encodeURIComponent(message.ID),
      );
      return (Text || "") + "\n" + (HTML || "").replace(/<[^>]*>/g, " ");
    }
    await sleep(250);
  }
  assert.fail("Expected Mailpit message missing: " + subject);
}

assert.equal(process.env.TEST_DB, "isolated");
for (const base of [api, mail])
  assert.ok(["127.0.0.1", "localhost"].includes(new URL(base).hostname));
const check = await fetch(api + "/session.php", {
  redirect: "error",
  signal: AbortSignal.timeout(5000),
});
assert.equal(check.headers.get("X-Winter-Test"), "isolated");
const secondWorker = await peer(api);
const admin = await client();
const guest = await client();
const login = (session, secret, accepted = true) =>
  session("/login.php", { login: email, password: secret }, accepted);

async function account() {
  const result = await admin("/admin/users.php?q=" + encodeURIComponent(email));
  return result.data.items.find((item) => item.email === email);
}

await admin("/login.php", { login: "admin001", password: "Admin123!" });
assert.ok(!(await account()), "Refuse to use a pre-existing account");
assert.equal(
  (await messages()).length,
  0,
  "Expected a fresh Mailpit recipient",
);

let id;
try {
  for (const value of ["a123456\0", "ế".repeat(32) + "1"]) {
    const invalid = await guest(
      "/user/register.php",
      {
        email,
        password: value,
        confirm: value,
        name: "QA Tài khoản",
      },
      [422],
    );
    assert.ok(invalid.errors.password);
  }
  assert.ok(!(await account()));
  await guest("/user/register.php", {
    email,
    password,
    confirm: password,
    name: "QA Tài khoản",
  });
  const created = await account();
  assert.ok(created?.id, "Registered account not found");
  id = created.id;
  const manage = (action, accepted = true) =>
    admin("/admin/users.php", { id, action }, accepted);
  assert.equal(Number(created.status), 0);
  await login(guest, password, false);

  const activation = await readMessage("Kích hoạt");
  const token = activation.match(/[?&]token=([a-f0-9]{64})\b/i)?.[1];
  assert.ok(token, "Activation link missing");
  const link = "/user/activate.php?token=" + token;
  const invalid = "Liên kết kích hoạt không hợp lệ hoặc đã được sử dụng.";
  for (const suffix of [
    "",
    "?token=",
    "?token=abc",
    "?token[]=x",
    "?token=" + "a".repeat(65),
    "?token=%20" + token,
    "?token=wrong&token=" + token,
    "?%74oken[]=wrong&token=" + token,
    "?token=wrong&%20token=" + token,
  ]) {
    const rejected = await guest(
      "/user/activate.php" + suffix,
      undefined,
      [422],
    );
    assert.ok(rejected.message === invalid, "Unexpected invalid link message");
  }
  assert.equal(Number((await account()).status), 0);
  const peerActivation = await client(secondWorker);
  const results = await Promise.all(
    [guest, peerActivation].map((send) => send(link, undefined, [200, 422])),
  );
  assert.deepEqual(results.map((r) => r.code).sort(), [200, 422]);
  assert.ok(
    results.find((r) => !r.success).message === invalid,
    "Race loser must see an invalid link",
  );
  const reused = await guest(link, undefined, [422]);
  assert.ok(reused.message === invalid, "Activation is single use");
  assert.equal(Number((await account()).status), 1);
  console.log(
    "PASS activation: malformed input, two sessions, one winner, reuse denied",
  );
  await login(await client(), "ế".repeat(24) + "2", [401]);
  await login(guest, password);
  await guest("/shop/cart.php");

  const anonymous = await client();
  const forgot = (address) => anonymous("/user/forgot.php", { email: address });
  const unknown = await forgot("unknown-" + email);
  const known = await forgot(email);
  await forgot(email);
  assert.ok(
    known.message && known.message === unknown.message,
    "Forgot password reveals account existence",
  );
  await forgot(email);
  await forgot(email);
  await anonymous("/user/forgot.php", { email }, false);
  assert.equal(Number((await account()).reset_requested), 1);
  assert.equal(
    (await messages()).length,
    1,
    "Forgot password must not send mail",
  );
  await manage("lock");
  await manage("reset", [409]);
  assert.equal((await messages()).length, 1);
  assert.equal((await account()).reset_requested, 1);
  await manage("unlock");
  await guest("/session.php");
  await login(guest, password);
  const secondAdmin = await client(secondWorker);
  await secondAdmin("/login.php", { login: "admin001", password: "Admin123!" });
  const resets = await Promise.all(
    [admin, secondAdmin].map((send) =>
      send("/admin/users.php", { id, action: "reset" }, [200, 409]),
    ),
  );
  assert.deepEqual(resets.map((r) => r.code).sort(), [200, 409]);
  const reset = resets.find((r) => r.success);
  assert.ok(resets.find((r) => !r.success).message.includes("đã được xử lý"));
  await guest("/shop/cart.php", undefined, false);
  const body = await readMessage("Mật khẩu mới");
  const received = await messages();
  assert.equal(received.length, 2);
  const mail = received.find(
    (m) => m.Subject === "[Mini Shop] Mật khẩu mới của bạn",
  );
  assert.ok(mail && mail.To.length === 1 && mail.To[0].Address === email);
  for (const phrase of [
    "Xin chào QA Tài khoản,",
    "Theo yêu cầu của bạn",
    "đổi mật khẩu ngay tại màn hình Hồ sơ",
    "Nếu bạn không yêu cầu",
  ])
    assert.ok(body.includes(phrase));
  console.log("PASS two administrators, one reset and one email");
  const fresh = body.match(/Mật khẩu mới\s*:\s*([A-Za-z0-9]{10})\b/i)?.[1];
  assert.ok(
    fresh && /[a-z]/.test(fresh) && /[A-Z]/.test(fresh) && /\d/.test(fresh),
    "Reset password must contain 10 mixed-case alphanumeric characters including digits",
  );
  assert.ok(
    reset && !JSON.stringify(resets).includes(fresh),
    "Admin response contains new password",
  );
  assert.equal(Number((await account()).reset_requested), 0);
  await manage("reset", false);
  assert.equal(
    (await messages()).length,
    2,
    "Repeated reset sent another message",
  );
  const user = await client();
  await login(user, password, false);
  await login(user, fresh);
  await user("/shop/cart.php");
  await manage("lock");
  await user("/shop/cart.php", undefined, false);
  await login(await client(), fresh, false);
  await manage("unlock");
  await user("/shop/cart.php", undefined, false);
  const profile = await client(),
    peer = await client();
  await login(profile, fresh);
  await login(peer, fresh);
  const changed = await profile("/user/profile.php", {
    id: 1,
    email: "ignored@example.test",
    name: "Thử hồ sơ",
  });
  assert.equal(changed.data.actor.id, id);
  assert.equal(changed.data.actor.email, email);
  assert.equal(changed.data.actor.name, "Thử hồ sơ");
  const modify = {
    action: "password",
    current: fresh,
    password,
    confirm: password,
  };
  for (const diff of [
    { current: "bad" },
    { confirm: "bad" },
    { password: fresh, confirm: fresh },
  ])
    await profile("/user/profile.php", { ...modify, ...diff }, false);
  const after = await profile("/user/profile.php", modify);
  assert.notEqual(after.data.csrf, changed.data.csrf);
  await profile("/shop/cart.php");
  await peer("/shop/cart.php", undefined, false);
  await login(await client(), fresh, false);
  await login(await client(), password);
  const maxBytes = "ế".repeat(23) + "123";
  const maxLength = "đ".repeat(31) + "1";
  for (const [value, expected] of [
    ["đ".repeat(6) + "1", "Mật khẩu từ 8 đến 32 ký tự."],
    ["a".repeat(32) + "1", "Mật khẩu từ 8 đến 32 ký tự."],
    ["a123456\0", "Mật khẩu không được chứa ký tự NUL."],
    ["12345678", "Mật khẩu phải có cả chữ và số."],
    ["đ".repeat(8), "Mật khẩu phải có cả chữ và số."],
  ]) {
    const result = await profile(
      "/user/profile.php",
      {
        action: "password",
        current: password,
        password: value,
        confirm: value,
      },
      [422],
    );
    assert.equal(result.errors.password, expected);
  }
  let previous = password;
  for (const value of [maxBytes, maxLength, "🧣".repeat(30) + "a1"]) {
    await profile("/user/profile.php", {
      action: "password",
      current: previous,
      password: value,
      confirm: value,
    });
    await login(await client(), value);
    if (value === maxBytes) {
      await login(await client(), value + "a", false);
      const denied = await profile(
        "/user/profile.php",
        {
          action: "password",
          current: value + "a",
          password,
          confirm: password,
        },
        [422],
      );
      assert.ok(denied.errors.current);
    }
    if (value.startsWith("🧣")) {
      await login(await client(), value.slice(0, -1) + "2", [401]);
    }
    previous = value;
  }
  console.log(
    "PASS profile password length, Unicode, byte boundaries and login",
  );
} finally {
  if (id && (await account())?.id === id) {
    await admin("/admin/users.php", { id, action: "delete" });
  }
}
assert.ok(!(await account()), "Test account was not deleted");
console.log(
  "PASS accounts: activation, forgot/reset via Mailpit, session revocation, cleanup",
);
