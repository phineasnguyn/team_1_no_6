import { expect, test } from 'vitest';
import { editorialItems } from './editorial';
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
