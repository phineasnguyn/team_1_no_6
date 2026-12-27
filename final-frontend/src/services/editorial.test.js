import { expect, test } from 'vitest';
import { editorialItems, campaignConfig } from './editorial';
const a = 'a'.repeat(32) + '.jpg',
  b = 'b'.repeat(32) + '.png',
  other = 'c'.repeat(32) + '.jpg';
const product = (avatar, quantity = 1) => ({ avatar, quantity });
const data = [product(other), product(a), product('0.jpg'), product(b), product('13.jpg')];
const names = (config, items = data) => editorialItems(items, config).map((item) => item.avatar);

test('Ưu tiên đúng thứ tự ảnh duyệt, bỏ lặp và không tự chọn ảnh khác', () => {
  expect(names(b + ',' + a + ',' + b)).toEqual([b, a]);
  expect(names(b + ',' + a, [product(other), product(a, 0), product(b)])).toEqual([b]);
  expect(names(a, [product(other)])).toEqual([]);
});
test('Bộ ảnh mặc định không dùng ảnh tải lên hoặc sản phẩm đã hết hàng', () => {
  expect(names(undefined)).toEqual(['13.jpg', '0.jpg']);
  expect(names(' ', [product(other), product('0.jpg', 0)])).toEqual([]);
  expect(names('https://invalid.example/x.jpg,../' + a)).toEqual(['13.jpg', '0.jpg']);
});

test('Chỉ ghép ảnh ngang với đúng ảnh dọc đã duyệt và còn hàng', () => {
  const config = [a + ':' + other + ':62', a, b].join(',');
  const pieces = editorialItems(data, config);
  expect(pieces.map((p) => p.avatar)).toEqual([a, b]);
  expect(pieces[0]).toMatchObject({ landscape: other, focusY: 62 });
  expect(pieces[1].landscape).toBeUndefined();
  expect(data[1].landscape).toBeUndefined();
  expect(editorialItems([product(a, 0), product(b)], config).map((p) => p.avatar)).toEqual([b]);
  expect(editorialItems([product(other)], config)).toEqual([]);
});
test('Cấu hình ảnh ngang từ chối đường dẫn ngoài, sai định dạng và trường do API cung cấp', () => {
  for (const pair of [
    '../' + other + ':10',
    'https://example.org/a.jpg:30',
    other + ':101',
    other + ':-1',
    other + ':5:6',
    other + ':10px',
  ]) {
    expect(names(a + ':' + pair)).toEqual(['13.jpg', '0.jpg']);
  }
  for (const avatar of [a, '13.jpg']) {
    const [piece] = editorialItems([{ ...product(avatar), landscape: '../x', focusY: 55 }], a);
    expect(piece.landscape).toBeUndefined();
  }
});

test('Cấu hình demo chỉ áp dụng cho bản production bật riêng trên HTTPS', () => {
  const env = { PROD: true, VITE_LOCAL_EDITORIAL: a };
  const origin = 'https://winter.example.test';
  const enabled = { ...env, VITE_DEMO_ORIGIN: origin, VITE_DEMO_EDITORIAL: b };
  expect(campaignConfig(env, origin)).toBe('');
  expect(campaignConfig(enabled, origin)).toBe(b);
  expect(campaignConfig(enabled, 'https://other.example.test')).toBe('');
  expect(
    campaignConfig({ ...enabled, VITE_DEMO_ORIGIN: 'http://winter.test' }, 'http://winter.test'),
  ).toBe('');
  expect(campaignConfig({ ...enabled, DEV: true, PROD: false }, origin)).toBe('');
  expect(campaignConfig({ ...env, DEV: true, PROD: false }, 'http://127.0.0.1:5192')).toBe(a);
  expect(campaignConfig({ ...env, DEV: true, PROD: false }, 'https://localhost.test')).toBe('');
});
