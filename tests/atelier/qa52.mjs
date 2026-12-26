import assert from "node:assert/strict";

// Hai cỡ của một sản phẩm. Mỗi bước đọc từ DB thử độc lập, báo cáo và Mailpit.
// Mỗi lần thử chỉ có một đơn mới. Lần gửi lại bị từ chối trước khi cập nhật.
const KEYS = [
  "m",
  "l",
  "total",
  "cart",
  "orders",
  "history",
  "revenue",
  "mail",
  "status",
  "amount",
];

function readSnap(name, raw) {
  assert(
    raw && typeof raw === "object" && !Array.isArray(raw),
    `${name} must be an object`,
  );
  const snap = {};
  for (const k of KEYS) {
    assert(
      Number.isSafeInteger(raw[k]) && raw[k] >= 0,
      `${name}.${k} must be a non-negative integer`,
    );
    snap[k] = raw[k];
  }
  return snap;
}

export function verify(run) {
  assert(
    run && typeof run === "object" && !Array.isArray(run),
    "run must be an object",
  );
  const { price, finalStatus } = run;
  assert(
    Number.isSafeInteger(price) && price > 0,
    "price must be a positive integer",
  );
  assert(finalStatus === 3 || finalStatus === 9, "finalStatus must be 3 or 9");

  const [before, ordered, ended, retried] = [
    "before",
    "ordered",
    "ended",
    "retried",
  ].map((k) => readSnap(k, run[k]));
  assert(
    before.m >= 2 && before.l >= 1 && before.total >= before.m + before.l,
    "insufficient stock",
  );
  assert(
    before.cart === 0 && before.status === 0 && before.amount === 0,
    "dirty before state",
  );

  const amount = price * 3;
  assert.deepEqual(ordered, {
    m: before.m - 2,
    l: before.l - 1,
    total: before.total - 3,
    cart: 0,
    orders: before.orders + 1,
    history: before.history + 1,
    revenue: before.revenue,
    mail: before.mail + 1,
    status: 1,
    amount,
  });

  const done = finalStatus === 3;
  const steps = done ? 2 : 1;
  const expectedEnd = {
    m: done ? ordered.m : before.m,
    l: done ? ordered.l : before.l,
    total: done ? ordered.total : before.total,
    cart: 0,
    orders: ordered.orders,
    history: ordered.history + steps,
    revenue: done ? before.revenue + amount : before.revenue,
    mail: ordered.mail + steps,
    status: finalStatus,
    amount,
  };
  assert.deepEqual(ended, expectedEnd);
  assert.deepEqual(retried, expectedEnd);
  return true;
}

// Ca đổi tài khoản 1 → 2. PHP trả 404 khi người mua mới xem đơn của người cũ.
// Vẫn phải kiểm tra nội dung đang hiển thị trước khi người dùng tải lại trang.
export function audit(x) {
  const o = x ?? {};
  const failed = [];
  if (o.oldProfileAfterFocus !== false) failed.push("oldProfileAfterFocus");
  if (o.oldOrderAfterFocus !== false) failed.push("oldOrderAfterFocus");
  if (o.oldProfileAfterReload !== false) failed.push("oldProfileAfterReload");
  if (o.serverAfterSwitch !== 2) failed.push("serverAfterSwitch");
  if (o.unauthorizedStatus !== 404) failed.push("unauthorizedStatus");
  return failed;
}

// Đo độ dài bằng Array.from(value).length tại textarea sau khi nhập 128 emoji.
export function reasonIntact(reasonRead) {
  return reasonRead === 128;
}
