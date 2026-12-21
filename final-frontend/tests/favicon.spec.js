import { expect, test } from '@playwright/test';

test('Trang đăng nhập có biểu tượng ICO cùng nguồn và trình duyệt đọc được', async ({ page }) => {
  await page.goto('/#/login');
  const response = await page.request.get('/favicon.ico', { maxRedirects: 0 });
  expect(response.status()).toBe(200);
  expect(response.headers()['content-type']).toMatch(/^image\/(x-icon|vnd\.microsoft\.icon)/);
  await expect(page.locator('head link[rel~="icon"]')).toHaveAttribute('href', '/favicon.ico');
  const width = await page.evaluate(async () => {
    const icon = new Image();
    icon.src = '/favicon.ico';
    await icon.decode();
    return icon.naturalWidth;
  });
  expect(width).toBeGreaterThanOrEqual(16);
});
