import { test, expect } from '@playwright/test';

test('No15 · đếm theo tất cả sản phẩm công khai, kể cả khoảng chạm biên', async ({ request }) => {
  const get = async (params) => {
    const res = await request.get('/api/shop/products.php', { params });
    expect(res.ok()).toBe(true);
    return (await res.json()).data;
  };
  const all = async (filters) => {
    const first = await get({ ...filters, per_page: 20 });
    for (let page = 2; page <= first.pagination.total_pages; page++) {
      first.items.push(...(await get({ ...filters, per_page: 20, page })).items);
    }
    return first;
  };
  const result = await all({});
  const category = result.items.find((p) => p.temp_min != null).category_id;
  for (const filters of [{}, { category_id: category, min: 0, max: 2147483647 }, { q: 'Ivory' }]) {
    const base = filters.q || filters.category_id ? await all(filters) : result;
    expect(base.items.length).toBeGreaterThan(0);
    for (let degree = -50; degree <= 60; degree++) {
      const expected = base.items.filter(
        (p) => p.temp_min != null && degree >= p.temp_min && degree <= p.temp_max,
      ).length;
      expect(base.temperature_counts[degree]).toBe(expected);
    }
    const item = base.items.find((p) => p.temp_min != null);
    if (item) {
      const filtered = await get({ ...filters, temp: item.temp_min });
      expect(filtered.temperature_counts).toEqual(base.temperature_counts);
      expect(filtered.pagination.total).toBe(base.temperature_counts[item.temp_min]);
    }
  }
});
test('No15 · bưu thiếp, bản đồ, bộ lọc và ẩn khi hết chỗ', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  const card = page.locator('.winter-atlas'),
    stamp = card.locator('.d-stamp');
  await page.goto('/#/?sort=asc&min=0&per_page=10&page=1');
  await expect(card).toContainText('Copenhagen');
  const title = page.locator('.grid article h3');
  const names = await title.allTextContents();
  const caption = await card.locator('.d-note').textContent();
  await card.locator('.d-mode').click();
  await expect(card.locator('.d-note')).not.toHaveText(caption);
  await stamp.click();
  await expect(card.locator('[data-stop]')).toHaveCount(
    Math.ceil(Number(await page.locator('#shop h1 sup').innerText()) / 10),
  );
  await page.keyboard.press('Escape');
  await expect(stamp).toBeFocused();
  await stamp.click();
  await card.locator('[data-stop="2"]').press('Enter');
  await expect(card).toContainText('Stockholm');
  await expect(page).toHaveURL(/page=2/);
  await stamp.click();
  await card.locator('[data-stop="1"]').click();
  await expect(title).toHaveText(names);
  await page.setViewportSize({ width: 820, height: 860 });
  await expect(card).toHaveCount(0);
  await page.setViewportSize({ width: 960, height: 860 });
  await expect(card).toBeVisible();
  await page.setViewportSize({ width: 1440, height: 860 });
  await stamp.click();
  await card.locator('[data-stop="2"]').press('Space');
  await expect(card).toContainText('Stockholm');
  await expect(page).toHaveURL(/page=2/);
  const url = page.url();
  const slider = card.locator('input[type=range]');
  await slider.press('Home');
  for (let i = 0; i < 28; i++) await slider.press('ArrowRight');
  await expect(slider).toHaveValue('18');
  expect(page.url()).toBe(url);
  const predicted = Number((await card.locator('.d-apply').innerText()).match(/\d+/)[0]);
  expect(predicted).toBeGreaterThan(0);
  await card.locator('.d-apply').click();
  await expect(page).toHaveURL(/temp=18/);
  await expect(page).toHaveURL(/page=1(?:&|$)/);
  await expect(page.locator('#shop h1 sup')).toHaveText(String(predicted));
  for (const part of ['min=0', 'sort=asc', 'per_page=10', 'page=1']) expect(page.url()).toContain(part);
  await page.goto('/#/?q=NoSuchAtlasProduct');
  await expect(page.locator('#shop')).toContainText('Không tìm thấy sản phẩm');
  await expect(card).toHaveCount(0);
});
