import { expect, test } from '@playwright/test';

const shop = '/#/?q=Ivory&sort=desc&per_page=20&page=1';
const button = (page, name) => page.getByRole('button', { name, exact: true });
const add = (page) => button(page, 'Thêm vào giỏ');
const cart = (page) => page.getByLabel('Giỏ hàng', { exact: true });

async function login(page, id) {
  await page.goto('/#/login');
  await page.locator('[autocomplete=username]').fill(id ? 'user' + id + '@example.test' : 'admin001');
  await page.locator('[autocomplete=current-password]').fill(id ? 'User123!' : 'Admin123!');
  await button(page, 'Đăng nhập').click();
  await expect(page.locator('h1')).toHaveText('Xin chào');
}

async function logout(page) {
  // The header can show the account before the initial route commits and closes its menu.
  await expect(page.getByRole('heading', { name: 'Xin chào', exact: true })).toBeVisible();
  await page.locator('.account > button').click();
  await button(page, 'Đăng xuất').click();
  await expect(page.locator('[autocomplete=username]')).toBeVisible();
}

test.beforeEach(async ({ page, baseURL }) => {
  expect(process.env.TEST_DB).toBe('isolated');
  expect(new URL(baseURL).hostname).toBe('127.0.0.1');
  const r = await page.request.get('/api/session.php', { maxRedirects: 0 });
  expect(r.headers()['x-winter-test']).toBe('isolated');
  await login(page, 1);
  await page.goto(shop);
  await expect(page.locator('.shop-greeting')).toHaveText('Xin chào Minh Anh');
  await expect(add(page)).toBeEnabled();
});

// Use independent cookies to inspect the two carts without changing the browser's session.
async function buyer(request, id) {
  const read = async (path) => (await (await request.get('/api/' + path)).json()).data;
  const post = async (path, data) => {
    const { csrf } = await read('session.php');
    const result = await request.post('/api/' + path, { headers: { 'X-CSRF-Token': csrf }, data });
    expect(result.status()).toBe(200);
  };
  await post('login.php', { login: 'user' + id + '@example.test', password: 'User123!' });
  const [item] = (await read('shop/products.php?q=Ivory')).items;
  const count = async () => (await read('shop/cart.php')).count;
  expect(await count()).toBe(0);
  return {
    count,
    change: (action) => post('shop/cart.php', { action, product_id: item.id, quantity: 2 }),
  };
}

test('No15 · đổi người mua ở tab khác, giữ bộ lọc và chỉ thêm cho người mới', async ({
  page,
  context,
  request,
  playwright,
  baseURL,
}) => {
  const a = await buyer(request, 1);
  const other = await playwright.request.newContext({ baseURL });
  try {
    const b = await buyer(other, 2);
    await b.change('add');
    try {
      const tab = await context.newPage();
      await tab.goto('/#/home');
      await page.getByLabel('Số lượng Áo len Ivory').fill('3');
      await page.locator('.account > button').click();
      await logout(tab);
      await login(tab, 2);
      await expect(page.locator('.account-name')).toHaveText('Khánh An');
      await expect(page.locator('.shop-greeting')).toHaveText('Xin chào Khánh An');
      await expect(page.locator('.dropdown')).toHaveCount(0);
      await expect(cart(page)).toHaveText('2');
      await expect(page).toHaveURL(shop);
      await expect(page.getByRole('searchbox')).toHaveValue('Ivory');
      await expect(page.getByLabel('Số lượng Áo len Ivory')).toHaveValue('1');
      const sent = page.waitForResponse(
        (r) => r.url().endsWith('/shop/cart.php') && r.request().method() === 'POST',
      );
      await add(page).click();
      expect((await sent).status()).toBe(200);
      await expect(cart(page)).toHaveText('3');
      expect(await a.count()).toBe(0);
      expect(await b.count()).toBe(3);
    } finally {
      await b.change('delete');
    }
  } finally {
    await other.dispose();
  }
});

test('No15 · đăng xuất rồi đăng nhập quản trị khi cửa hàng vẫn mở', async ({ page, context }) => {
  const tab = await context.newPage();
  await tab.goto('/#/home');
  await logout(tab);
  await expect(page.locator('.account-name')).toHaveCount(0);
  await expect(page.locator('.shop-greeting')).toHaveCount(0);
  await expect(cart(page)).toHaveCount(0);
  await expect(page.getByRole('link', { name: 'Đăng nhập' })).toBeVisible();
  await expect(add(page)).toBeEnabled();
  await login(tab, 0);
  await expect(page.locator('.account-name')).toHaveText(await tab.locator('.account-name').innerText());
  await expect(add(page)).toHaveCount(0);
  await expect(cart(page)).toHaveCount(0);
  await expect(page).toHaveURL(shop);
});

async function hold(page, path) {
  const ready = Promise.withResolvers();
  await page.route(
    '**/api/' + path,
    async (route) => {
      const response = await route.fetch();
      ready.resolve(async (json) => {
        const done = page.waitForResponse((r) => r.request() === route.request());
        await route.fulfill(json ? { json } : { response });
        await (await done).finished();
      });
    },
    { times: 1 },
  );
  return ready;
}

test('No15 · đổi người mua khi đang mở cửa hàng, bỏ kết quả đọc giỏ cũ', async ({ page, context }) => {
  const fresh = await context.newPage();
  const old = await hold(fresh, 'shop/cart.php');
  await fresh.goto(shop);
  const release = await old.promise;
  await login(page, 2);
  await expect(fresh.locator('.shop-greeting')).toHaveText('Xin chào Khánh An');
  await release({ success: true, data: { count: 99, items: [] } });
  await expect(cart(fresh)).toHaveText('0');
  await expect(fresh).toHaveURL(shop);
});

test('No15 · đổi người mua khi URL tìm kiếm đang chờ xác minh', async ({ page, context }) => {
  const tab = await context.newPage();
  const old = await hold(page, 'session.php');
  await page.getByRole('searchbox').fill('Essential');
  await button(page, 'Tìm kiếm').click();
  const release = await old.promise;
  await login(tab, 2);
  await release();
  await expect(page.locator('.shop-greeting')).toHaveText('Xin chào Khánh An');
  await expect(page).toHaveURL(/q=Essential/);
  await expect(page.getByRole('searchbox')).toHaveValue('Essential');
  await expect(page.locator('article h3')).toHaveText('Áo thun Essential');
});

test('No15 · thiếu BroadcastChannel, focus giữ nháp cùng phiên và bỏ khi đổi chủ', async ({
  page,
  context,
}) => {
  await page.addInitScript(() => {
    window.BroadcastChannel = undefined;
  });
  await page.reload();
  const qty = page.getByLabel('Số lượng Áo len Ivory');
  await qty.fill('3');
  const focus = async () => {
    const read = page.waitForResponse('**/api/shop/cart.php');
    await page.evaluate(() => window.dispatchEvent(new Event('focus')));
    await read;
    await expect(add(page)).toBeEnabled();
  };
  await focus();
  await expect(qty).toHaveValue('3');
  const tab = await context.newPage();
  await login(tab, 2);
  await focus();
  await expect(page.locator('.shop-greeting')).toHaveText('Xin chào Khánh An');
  await expect(qty).toHaveValue('1');
});

test('No15 · lỗi xác minh xóa tên cũ, chặn ghi, thử lại lấy đúng người mua', async ({
  page,
  context,
}) => {
  const tab = await context.newPage();
  const wait = Promise.withResolvers();
  let writes = 0;
  page.on('request', (r) => {
    if (r.url().endsWith('/shop/cart.php') && r.method() === 'POST') writes++;
  });
  await page.route('**/api/session.php', (r) => wait.resolve(r), { times: 1 });
  await login(tab, 2);
  const held = await wait.promise;
  await expect(page.locator('.account-name')).toHaveCount(0);
  await expect(page.locator('.shop-greeting')).toHaveCount(0);
  await expect(cart(page)).toHaveCount(0);
  await expect(add(page)).toBeDisabled();
  await held.abort();
  await expect(page.getByRole('alert')).toContainText('Chưa xác minh');
  await expect(add(page)).toBeDisabled();
  await button(page, 'Thử lại').click();
  await expect(page.locator('.shop-greeting')).toHaveText('Xin chào Khánh An');
  await expect(add(page)).toBeEnabled();
  await expect(page).toHaveURL(shop);
  expect(writes).toBe(0);
});

test('No15 · phản hồi thêm giỏ của A đến sau khi đã chuyển sang B', async ({ page, context }) => {
  const tab = await context.newPage();
  const wait = Promise.withResolvers();
  let writes = 0;
  await page.route('**/api/shop/cart.php', (r) => {
    if (r.request().method() !== 'POST') return r.continue();
    writes++;
    wait.resolve(r);
  });
  await add(page).click();
  const held = await wait.promise;
  await login(tab, 2);
  await expect(page.locator('.account-name')).toHaveText('Khánh An');
  await expect(add(page)).toBeEnabled();
  const done = page.waitForResponse((r) => r.request() === held.request());
  await held.fulfill({ json: { success: true, data: { count: 99 } } });
  await (await done).finished();
  await page.evaluate(
    () => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))),
  );
  await expect(cart(page)).toHaveText('0');
  await expect(page.getByText(/Đã thêm/)).toHaveCount(0);
  expect(writes).toBe(1);
});

test('No15 · 403 khi thêm chỉ xác minh lại, không tự gửi lại POST', async ({ page }) => {
  let writes = 0;
  await page.route('**/api/shop/cart.php', (r) => {
    if (r.request().method() !== 'POST') return r.continue();
    writes++;
    return r.fulfill({ status: 403, json: { success: false, message: 'Phiên đã thay đổi' } });
  });
  const read = page.waitForResponse('**/api/session.php');
  await add(page).click();
  await read;
  await expect(add(page)).toBeEnabled();
  await expect(page.getByRole('status')).toContainText('Chưa thêm sản phẩm');
  await expect(cart(page)).toHaveText('0');
  expect(writes).toBe(1);
});

test('No15 · đổi phiên khi đi từ cửa hàng vào giỏ trước khi Cart được gắn', async ({
  page,
  context,
}) => {
  const tab = await context.newPage();
  const old = await hold(page, 'shop/cart.php');
  await cart(page).click();
  const release = await old.promise;
  await login(tab, 2);
  await release();
  await expect(page.getByRole('heading', { name: 'Giỏ hàng', exact: true })).toBeVisible();
  await expect(page.locator('.account-name')).toHaveText('Khánh An');
  await expect(cart(page)).toHaveText('0');
});

test('No15 · focus sau đăng xuất giữ nguyên bộ lọc khi thiếu BroadcastChannel', async ({
  page,
  context,
}) => {
  await page.addInitScript(() => {
    window.BroadcastChannel = undefined;
  });
  await page.reload();
  await expect(add(page)).toBeEnabled();
  const tab = await context.newPage();
  await tab.goto('/#/home');
  await logout(tab);
  await page.evaluate(() => window.dispatchEvent(new Event('focus')));
  await expect(page.locator('.account-name')).toHaveCount(0);
  await expect(add(page)).toBeEnabled();
  await expect(page).toHaveURL(shop);
  await expect(page.getByRole('link', { name: 'Đăng nhập' })).toBeVisible();
});
