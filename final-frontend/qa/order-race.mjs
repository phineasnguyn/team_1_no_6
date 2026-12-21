// Dedicated Docker QA stack only. Run from the repository root, outside the shared full suite.
import { execFileSync, spawn } from 'node:child_process';
import { createInterface } from 'node:readline';
import { chromium, firefox, expect } from '@playwright/test';
import { client } from '../../tests/api/client.mjs';

const { API_URL: api, WEB_URL: web, MAIL_URL: mail } = process.env;
const compose = (...args) => execFileSync('docker', ['compose', ...args], { encoding: 'utf8' }).trim();
const second = 'qa_admin_c09';
const owner = 'user1@example.test';
const button = (p, name) => p.getByRole('button', { name, exact: true });

async function guard() {
  expect(process.env.TEST_DB).toBe('isolated');
  expect(process.env.COMPOSE_PROJECT_NAME).toMatch(/^winter-t5-qa-c09-[a-z0-9-]+$/);
  for (const [service, port, url] of [
    ['frontend', 5173, web],
    ['api', 80, api],
    ['mail', 8025, mail],
  ]) {
    expect(url).toMatch(/^http:\/\/127\.0\.0\.1:\d+$/);
    expect(url).toBe('http://' + compose('port', service, String(port)));
  }
  for (const [service, key, value] of [
    ['db', 'MYSQL_DATABASE', 'winter_test'],
    ['api', 'DB_NAME', 'winter_test'],
    ['api', 'DB_HOST', 'db'],
    ['api', 'SMTP_HOST', 'mail'],
    ['api', 'SMTP_PORT', '1025'],
    ['api', 'SMTP_USER', ''],
    ['api', 'SMTP_PASSWORD', ''],
    ['frontend', 'API_TARGET', 'http://api'],
  ]) {
    // Avoid exposing unexpected environment values on failure.
    expect(compose('exec', '-T', service, 'printenv', key) === value, service + ' ' + key).toBe(true);
  }
  for (const base of [api, web + '/api']) {
    const r = await fetch(base + '/session.php', { redirect: 'error' });
    expect(r.headers.get('X-Winter-Test')).toBe('isolated');
    expect((await r.json()).data.csrf).toBeTruthy();
  }
}

// One persistent connection holds the row until both real PHP transactions are waiting.
// Each command ends with exactly one scalar SELECT. Closing stdin also releases locks on failure.
function connect() {
  const proc = spawn(
    'docker',
    [
      'compose',
      'exec',
      '-T',
      'db',
      'sh',
      '-c',
      'MYSQL_PWD="$MYSQL_ROOT_PASSWORD" exec mysql -uroot -NB --unbuffered --init-command="SET SESSION innodb_lock_wait_timeout=8, wait_timeout=90" winter_test',
    ],
    { stdio: ['pipe', 'pipe', 'inherit'] },
  );
  const lines = createInterface({ input: proc.stdout })[Symbol.asyncIterator]();
  async function sql(statement) {
    proc.stdin.write(statement + ';\n');
    const line = await lines.next();
    if (line.done) throw Error('QA MySQL closed');
    return line.value;
  }
  return { sql, close: () => proc.stdin.end() };
}

async function login(browser, loginId) {
  const page = await browser.newPage({ baseURL: web });
  page.setDefaultTimeout(12000);
  await page.goto('/#/login');
  await page.locator('[autocomplete=username]').fill(loginId);
  await page.locator('[autocomplete=current-password]').fill('Admin123!');
  await button(page, 'Đăng nhập').click();
  await expect(page.locator('h1')).toContainText('Xin chào');
  const { data } = await (await page.request.get('/api/session.php')).json();
  expect(data.actor).toMatchObject({ role: 'admin', login_id: loginId });
  return { page, loginId };
}

async function prepare({ page }, order, cancel) {
  await page.goto('/#/admin/orders?id=' + order.id);
  await expect(page.locator('h1')).toHaveText(order.order_code);
  await expect(page.locator('.heading .status')).toHaveText('Đang giao');
  await button(page, cancel ? 'Hủy đơn' : 'Hoàn tất').click();
  const dialog = page.locator('dialog[open]');
  const note = cancel ? 'QA cancel C09' : 'QA complete C09';
  await dialog.locator('textarea').fill(note);
  const submit = button(dialog, cancel ? 'Xác nhận hủy' : 'Xác nhận');
  return { note, submit };
}

async function contend(sql, order, actions) {
  const id = order.id;
  expect(Number.isSafeInteger(id) && id > 0).toBe(true);
  const waiting = `SELECT COUNT(DISTINCT w.REQUESTING_ENGINE_TRANSACTION_ID)
    FROM performance_schema.data_lock_waits w
    JOIN performance_schema.data_locks l ON l.ENGINE_LOCK_ID=w.REQUESTING_ENGINE_LOCK_ID
    WHERE l.OBJECT_SCHEMA='winter_test' AND l.OBJECT_NAME='orders' AND l.INDEX_NAME='PRIMARY'
      AND l.LOCK_DATA='${id}' AND l.LOCK_STATUS='WAITING'`;
  const posts = actions.map(async ({ page }) => {
    const response = await page.waitForResponse(
      (r) => r.request().method() === 'POST' && new URL(r.url()).pathname === '/api/admin/order.php',
    );
    // Observe each transient toast before waiting for the other response (which includes SMTP).
    await expect(page.getByRole('status')).toContainText(
      response.status() === 409 ? 'Trạng thái đã thay đổi' : 'Đã cập nhật đơn và gửi email',
    );
    return response;
  });
  const results = Promise.allSettled(posts);
  try {
    expect(
      await sql(
        `START TRANSACTION; SELECT COALESCE((SELECT status FROM orders WHERE id=${id} FOR UPDATE),-1)`,
      ),
    ).toBe('2');
    for (const [i, { submit }] of actions.entries()) {
      await submit.click();
      await expect
        .poll(() => sql(waiting), { timeout: 6000, message: 'Concurrent waits on order ' + id })
        .toBe(String(i + 1));
    }
  } finally {
    await sql('ROLLBACK; SELECT 1');
  }
  const responses = (await results).map((r) => {
    if (r.status === 'rejected') throw r.reason;
    return r.value;
  });
  expect(responses.map((r) => r.status()).sort()).toEqual([200, 409]);
  for (const [i, r] of responses.entries()) {
    expect(r.request().postDataJSON()).toMatchObject({
      id,
      status: 2,
      action: actions[i].cancel ? 'cancel' : 'next',
    });
    const body = await r.json();
    if (r.status() === 200)
      expect(body.data).toMatchObject({ mail_sent: true, status: actions[i].cancel ? 9 : 3 });
    else expect(body.message).toContain('Trạng thái đã thay đổi');
  }
  // The database chooses the winner. Check coverage separately from the business rules.
  return responses[0].status() === 200 ? actions : actions.slice().reverse();
}

async function scenario(sql, users, buyer, admin, cancelFirst) {
  const stock = async () =>
    Number(await sql('SELECT COALESCE((SELECT quantity FROM products WHERE id=14),-1)'));
  const before = await stock();
  const qty = 2;
  expect(before).toBeGreaterThanOrEqual(qty);
  await buyer('shop/cart.php', { action: 'add', product_id: 14, quantity: qty });
  const address = { receiver_name: 'QA C09', phone: '0900000000', address: 'No6 local QA' };
  const preview = await buyer('shop/checkout.php', { ...address, preview: true });
  expect(preview.items).toHaveLength(1);
  const order = await buyer('shop/checkout.php', { ...address, version: preview.version });
  const { id, order_code: code, total } = order;
  expect(order.email).toBe(owner);
  expect(total).toBe(780000);
  expect(await stock()).toBe(before - qty);
  const ship = await admin('admin/order.php', { id, status: 1, action: 'next', note: 'QA shipping' });
  expect(ship.status).toBe(2);
  const kpi = async () => (await admin('admin/report.php')).kpi;
  const prior = await kpi();
  const actions = await Promise.all(
    users.map(async (u, i) => {
      const cancel = i === 1;
      return { ...u, cancel, ...(await prepare(u, order, cancel)) };
    }),
  );
  if (cancelFirst) actions.reverse();
  const ranked = await contend(sql, order, actions);
  const [winner] = ranked;
  const status = winner.cancel ? 9 : 3;
  const label = winner.cancel ? 'Đã hủy' : 'Hoàn tất';
  await Promise.all(
    ranked.map(async ({ page }) => {
      await expect(page.locator('.heading .status')).toHaveText(label);
      await expect(page.locator('dialog[open]')).toHaveCount(0);
      await expect(button(page, 'Hoàn tất')).toHaveCount(0);
      await expect(button(page, 'Hủy đơn')).toHaveCount(0);
      await expect(page.getByText(winner.note, { exact: false }).last()).toBeVisible();
    }),
  );
  const detail = async () => admin('admin/order.php?id=' + id);
  const final = await detail();
  expect(final.status).toBe(status);
  expect(final.history.map((e) => e.to_status)).toEqual([1, 2, status]);
  expect(final.history.at(-1)).toMatchObject({
    from_status: 2,
    actor: winner.loginId,
    note: winner.note,
  });
  expect(final.cancelled_by).toBe(winner.cancel ? 2 : null);
  expect(final.cancel_reason).toBe(winner.cancel ? winner.note : null);
  const expectedStock = winner.cancel ? before : before - qty;
  expect(await stock()).toBe(expectedStock);
  // Replay both submissions, including a second cancellation on an already cancelled order.
  for (const { page, cancel, note } of ranked) {
    const session = await (await page.request.get('/api/session.php')).json();
    const retry = await page.request.post('/api/admin/order.php', {
      headers: { 'X-CSRF-Token': session.data.csrf },
      data: {
        id,
        status: 2,
        action: cancel ? 'cancel' : 'next',
        note,
        cancel_reason: note,
        reason_detail: note,
      },
    });
    expect(retry.status()).toBe(409);
    expect(await detail()).toEqual(final);
    expect(await stock()).toBe(expectedStock);
  }
  const after = await kpi();
  expect(after.revenue - prior.revenue).toBe(winner.cancel ? 0 : total);
  expect(after.completed - prior.completed).toBe(winner.cancel ? 0 : 1);
  expect(after.pending - prior.pending).toBe(-1);
  const inbox = await (await fetch(mail + '/api/v1/messages?limit=100')).json();
  const letters = inbox.messages.filter((m) => m.Subject.includes(code));
  expect(letters).toHaveLength(3);
  const terminal = letters.filter((m) => /đã giao thành công|đã hủy/.test(m.Subject));
  expect(terminal).toHaveLength(1);
  expect(terminal[0].Subject).toContain(winner.cancel ? 'đã hủy' : 'đã giao thành công');
  expect(terminal[0].To.map((t) => t.Address)).toEqual([owner]);
  const letter = await (
    await fetch(mail + '/api/v1/message/' + encodeURIComponent(terminal[0].ID))
  ).json();
  expect(letter.Text).toContain(winner.note);
  console.log(
    'PASS',
    winner.loginId,
    'waiters=2 HTTP=200/409 retries=409/409',
    final.history.map((e) => e.to_status).join('→'),
    'stock=' + [before, before - qty, await stock()].join('→'),
    'revenue delta=' + (after.revenue - prior.revenue),
    'terminal mail=1',
  );
  return status;
}

await guard();
const db = connect();
const browsers = [];
try {
  const sql = db.sql;
  expect(await sql('SELECT DATABASE()')).toBe('winter_test');
  expect(await sql('SELECT COUNT(*) FROM carts')).toBe('0');
  expect(await sql('SELECT @@performance_schema')).toBe('1');
  for (const engine of [chromium, firefox]) {
    const browser = await engine.launch();
    browsers.push(browser);
    console.log(engine.name(), browser.version());
  }
  await sql(
    "INSERT INTO admins(login_id,password) SELECT 'qa_admin_c09',password FROM admins WHERE login_id='admin001' AND NOT EXISTS (SELECT 1 FROM admins WHERE login_id='qa_admin_c09'); SELECT ROW_COUNT()",
  );
  const users = await Promise.all([login(browsers[0], 'admin001'), login(browsers[1], second)]);
  const buyer = await client(api),
    admin = await client(api);
  await buyer('login.php', { login: owner, password: 'User123!' });
  await admin('login.php', { login: 'admin001', password: 'Admin123!' });
  const completedFirst = await scenario(sql, users, buyer, admin, false);
  const cancelledFirst = await scenario(sql, users, buyer, admin, true);
  expect(
    [completedFirst, cancelledFirst].sort(),
    'Both outcomes must be observed on this QA run',
  ).toEqual([3, 9]);
} finally {
  db.close();
  await Promise.all(browsers.map((b) => b.close()));
}
