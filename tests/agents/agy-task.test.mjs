import { test } from "node:test";
import assert from "node:assert/strict";
import { validate, unpack } from "../../scripts/agy-task.mjs";

const id = "OPS-023";
const target = "scripts/agy-task.mjs";
const brief = "Return a small module that adds two quantities";
const tasks = new Map([
  [id, { id, status: "doing", scope: ["scripts/", "tests/agents/"] }],
]);
test("chỉ nhận mã đang làm và đúng phạm vi", () => {
  assert.doesNotThrow(() => validate(tasks, id, target, brief));
  assert.throws(() => validate(tasks, "OPS-099", target, brief));
  for (const status of ["todo", "blocked", "done"]) {
    const inactive = new Map([[id, { ...tasks.get(id), status }]]);
    assert.throws(() => validate(inactive, id, target, brief));
  }
  for (const path of [
    "final-frontend/src/views/Shop.vue",
    "scripts/../bad.mjs",
    "scripts/.env",
    "scripts/.private.mjs",
    "C:/scripts/x.js",
    "scripts/a\\x.js",
    "scripts/vendor/x.js",
    "scripts/x.txt",
  ])
    assert.throws(() => validate(tasks, id, path, brief), path);
});
test("từ chối đầu vào rỗng, quá dài hoặc chứa bí mật hiển nhiên", () => {
  for (const text of [
    "  ",
    "x".repeat(6001),
    "API_KEY=ExampleSecretNotReal123",
    "-----BEGIN PRIVATE KEY-----",
  ])
    assert.throws(() => validate(tasks, id, target, text));
});
test("chỉ chấp nhận mã trong phản hồi thành công có cấu trúc", () => {
  const ok = {
    status: "SUCCESS",
    structured_output: { code: "export const count = 5;" },
  };
  assert.equal(unpack(ok).trim(), ok.structured_output.code);
  for (const result of [
    null,
    { ...ok, status: "ERROR" },
    { status: "SUCCESS", response: "5" },
    { ...ok, structured_output: { code: "  " } },
    { ...ok, structured_output: { code: 1 } },
  ])
    assert.throws(() => unpack(result));
});
test("từ chối JSON không hợp lệ và mã vượt quá giới hạn độ dài", () => {
  assert.throws(() => unpack("{invalid"));
  assert.throws(() =>
    unpack(
      JSON.stringify({
        status: "SUCCESS",
        structured_output: { code: "x".repeat(120001) },
      }),
    ),
  );
});

test("phân biệt URL thiết kế công khai với địa chỉ riêng", () => {
  assert.doesNotThrow(() =>
    validate(tasks, id, target, "Layout reference https://curated.design/"),
  );
  for (const msg of [
    "G:/workspace/file",
    "C:\\Users\\demo",
    "https://name:abc@host.test",
    "a@example.test",
    "api_key=abc",
    "Authorization: Bearer test",
    "https://host.test/path?token=secret",
  ]) {
    assert.throws(() => validate(tasks, id, target, msg));
  }
});

test("không chuyển session và cookie qua prompt", () => {
  for (const s of [
    "Cookie: PHPSESSID=FAKESESSION123456789",
    "Set-Cookie: sample=123",
    "PHPSESSID=test",
    "SESSION_ID=fake",
    "smtp_pass=abc",
    "Authorization: Basic abc",
    "X-CSRF-Token: test",
  ])
    assert.throws(() => validate(tasks, id, target, s));
});
