import { test, expect } from 'vitest';
import { params, price, photo } from './api';
test('Query keeps zeros and escapes delimiters', () =>
  expect(params({ q: 'A&B', min: 0, x: '' })).toBe('q=A%26B&min=0'));
test('Use VND and isolate seed photos', () => {
  expect(price(15000)).toBe('15.000 ₫');
  expect(photo('5.jpg')).toContain('/collection/');
  expect(photo('a4.png')).toContain('/avatar/');
});
