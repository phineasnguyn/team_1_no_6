import { test, expect } from '@playwright/test';

const query = (page) => new URLSearchParams(new URL(page.url()).hash.split('?')[1]);
const products = '**/api/shop/products.php?*';

for (const [input, corrected, pager, count, first, calls] of [
  ['q=Ivory&page=2', '1', '1 / 1', 1, '01', 2],
  ['q=Ivory&page=1', '1', '1 / 1', 1, '01', 1],
  ['page=999', '2', '2 / 2', 6, '11', 2],
  ['page=2', '2', '2 / 2', 6, '11', 1],
  ['q=KhongTonTai&page=9', '1', '1 / 1', 0, '', 2],
  ['per_page=20&page=8', '1', '1 / 1', 16, '01', 2],
  ['page=1000001', '1', '1 / 2', 10, '01', 1],
  ['page=-2', '1', '1 / 2', 10, '01', 1],
  ['page=1.5', '1', '1 / 2', 10, '01', 1],
  ['page=abc', '1', '1 / 2', 10, '01', 1],
  ['page=1&page=2', '1', '1 / 2', 10, '01', 1],
]) {
  test('C15-2 direct link ' + input, async ({ page }) => {
    let requests = 0;
    page.on('request', (r) => {
      if (r.url().includes('/api/shop/products.php?')) requests++;
    });
    await page.goto('/#/?' + input);
    const shop = page.locator('#shop');
    await expect(shop.locator('.pager span')).toHaveText(pager);
    await expect.poll(() => query(page).getAll('page')).toEqual([corrected]);
    for (const [key, value] of new URLSearchParams(input))
      if (key !== 'page') expect(query(page).get(key)).toBe(value);
    await expect(shop.locator('article')).toHaveCount(count);
    if (first) await expect(shop.locator('article small').first()).toContainText(first + ' ·');
    if (input.includes('Ivory')) await expect(shop.locator('h3')).toHaveText('Áo len Ivory');
    if (!count) await expect(shop.getByText('Xem lại')).toBeVisible();
    expect(requests).toBe(calls);
  });
}

test('C15-2 stop after one correction when the last page changes again', async ({ page }) => {
  let requests = 0;
  await page.route(products, (route) =>
    route.fulfill({
      json: {
        success: true,
        data: {
          items: [],
          pagination: {
            page: ++requests === 1 ? 9 : 2,
            total_pages: requests === 1 ? 2 : 1,
          },
        },
      },
    }),
  );
  await page.goto('/#/?page=9');
  await expect(page.locator('#shop [role=alert]')).toContainText('thử lại');
  expect(requests).toBe(2);
  await page.unroute(products);
  await page.getByRole('banner').getByLabel('Tìm sản phẩm').press('Enter');
  await expect(page.locator('#shop article')).toHaveCount(10);
});

test('C15-2 a late correction cannot overwrite a newer search', async ({ page }) => {
  const started = Promise.withResolvers();
  const release = Promise.withResolvers();
  await page.route(products, async (route) => {
    const url = new URL(route.request().url());
    if (url.searchParams.get('page') === '2') {
      const response = await route.fetch();
      started.resolve();
      await release.promise;
      return route.fulfill({ response });
    }
    await route.continue();
  });
  await page.goto('/#/?page=999');
  await started.promise;
  const input = page.getByRole('banner').getByLabel('Tìm sản phẩm');
  await input.fill('Ivory');
  await input.press('Enter');
  await expect.poll(() => query(page).get('q')).toBe('Ivory');
  const done = page.waitForResponse((r) => new URL(r.url()).searchParams.get('page') === '2');
  release.resolve();
  await (await done).finished();
  await expect(page.locator('#shop article h3')).toHaveText('Áo len Ivory');
  expect(query(page).get('page')).toBe('1');
});

test('C15-2 keep advanced filters on correction', async ({ page }) => {
  await page.goto('/#/?q=Ivory&min=0&max=99999999&sort=asc&page=99');
  await expect(page.locator('#shop article h3')).toHaveText('Áo len Ivory');
  await expect.poll(() => query(page).get('page')).toBe('1');
  for (const [key, value] of Object.entries({ q: 'Ivory', min: '0', max: '99999999', sort: 'asc' }))
    expect(query(page).get(key)).toBe(value);
});

test('C15-2 same tab hash edits refresh filters without a duplicate request', async ({ page }) => {
  let requests = 0;
  page.on('request', (r) => {
    if (r.url().includes('/api/shop/products.php?')) requests++;
  });
  await page.goto('/#/?page=2');
  await expect(page.locator('#shop .pager span')).toHaveText('2 / 2');
  await page.goto('/#/?q=Ivory&per_page=20&page=888');
  await expect(page.locator('#shop article h3')).toHaveText(['Áo len Ivory']);
  await expect.poll(() => query(page).get('page')).toBe('1');
  await expect(page.getByRole('banner').getByLabel('Tìm sản phẩm')).toHaveValue('Ivory');
  await expect(page.getByLabel('Số dòng mỗi trang')).toHaveValue('20');
  await page.goto('/#/?page=2');
  await expect(page.locator('#shop article')).toHaveCount(6);
  await expect(page.getByRole('banner').getByLabel('Tìm sản phẩm')).toHaveValue('');
  await expect(page.getByLabel('Số dòng mỗi trang')).toHaveValue('10');
  expect(requests).toBe(4);
});

test('C15-4 correction outage clears stale results and supports retry', async ({ page }) => {
  await page.goto('/#/?per_page=20');
  await expect(page.locator('#shop article')).toHaveCount(16);
  await page.route(products, (route) => {
    const params = new URL(route.request().url()).searchParams;
    if (params.get('page') === '1') return route.abort('internetdisconnected');
    return route.continue();
  });
  await page.goto('/#/?q=Ivory&page=99');
  const shop = page.locator('#shop');
  await expect(shop.getByRole('alert')).toBeVisible();
  await expect(shop.locator('article')).toHaveCount(0);
  await expect(shop.locator('.pager')).toHaveCount(0);
  await expect(shop.getByRole('alert')).toContainText('kết nối');
  await page.unroute(products);
  await page.getByRole('banner').getByLabel('Tìm sản phẩm').press('Enter');
  await expect(shop.locator('article h3')).toHaveText(['Áo len Ivory']);
  await expect.poll(() => query(page).get('page')).toBe('1');
});
