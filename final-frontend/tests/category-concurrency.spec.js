import { test, expect } from '@playwright/test';
import { randomUUID } from 'node:crypto';

test('B03 two independent sessions submit the same confirmed name', async ({ playwright, baseURL }) => {
  expect(process.env.TEST_DB).toBe('isolated');
  expect(new URL(baseURL).hostname).toBe('127.0.0.1');
  const path = '/api/admin/categories.php';
  const draft = { name: 'QA-' + randomUUID(), sort_order: 0, visible_flag: 1 };
  const sessions = await Promise.all([0, 1].map(() => playwright.request.newContext({ baseURL })));
  try {
    const clients = await Promise.all(
      sessions.map(async (session) => {
        const csrf = (await (await session.get('/api/session.php')).json()).data.csrf;
        const login = await session.post('/api/login.php', {
          headers: { 'X-CSRF-Token': csrf },
          data: { login: 'admin001', password: 'Admin123!' },
        });
        expect(login.status()).toBe(200);
        const actor = (await login.json()).data;
        expect(actor.actor.role).toBe('admin');
        return (data) => session.post(path, { headers: { 'X-CSRF-Token': actor.csrf }, data });
      }),
    );
    const search = async () =>
      (await (await sessions[0].get(path, { params: { q: draft.name } })).json()).data;
    const noToken = await sessions[0].post(path, { data: draft });
    expect(noToken.status()).toBe(403);
    const previews = await Promise.all(clients.map((post) => post({ ...draft, preview: true })));
    for (const result of previews) {
      expect(result.status()).toBe(200);
      expect((await result.json()).data.preview).toBe(true);
    }
    expect((await search()).pagination.total).toBe(0);
    try {
      const responses = await Promise.all(clients.map((post) => post(draft)));
      expect(responses.map((r) => r.status()).sort()).toEqual([200, 422]);
      const saved = (await responses.find((r) => r.status() === 200).json()).data;
      const rejected = await responses.find((r) => r.status() === 422).json();
      expect(rejected.errors.name).toBe('Tên danh mục đã tồn tại.');
      const matches = await search();
      expect(matches.pagination.total).toBe(1);
      expect(matches.items[0]).toMatchObject({ id: saved.id, name: draft.name });
    } finally {
      for (const row of (await search()).items) {
        if (row.name === draft.name)
          expect((await clients[0]({ action: 'delete', id: row.id })).status()).toBe(200);
      }
    }
    expect((await search()).pagination.total).toBe(0);
  } finally {
    await Promise.all(sessions.map((session) => session.dispose()));
  }
});
