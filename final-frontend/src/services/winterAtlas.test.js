import { test, expect } from 'vitest';
import { cities, scene, route, postmark, daylight, atlasFits } from './winterAtlas';
test('Only the unused pair at the end of a nonempty row can hold a postcard', () => {
  for (let n = 0; n <= 20; n++)
    for (let columns = 1; columns <= 4; columns++) {
      expect(atlasFits(n, columns)).toBe(Math.ceil(n / columns) * columns - n >= 2);
    }
});
test('Day and night are local, and every city has distinct prints', () => {
  expect([5, 6, 17, 18].map(daylight)).toEqual(['night', 'day', 'day', 'night']);
  const prints = new Set();
  for (let i = 1; i <= 10; i++) {
    for (const mode of ['day', 'night']) {
      const svg = scene(i, mode);
      expect(svg).not.toMatch(/NaN|undefined|<script|<foreignObject|<image/i);
      prints.add(svg);
    }
    expect(cities[i - 1].nightNote).toBeTruthy();
    expect(postmark(i)).toContain('NO. ' + String(i).padStart(2, '0'));
  }
  expect(prints.size).toBe(20);
});
test('Routes contain only reachable pages and one active stop, even beyond the first ten', () => {
  for (let pages = 1; pages <= 25; pages++)
    for (let page = 1; page <= pages; page++) {
      const svg = route(page, pages);
      const stops = Array.from(svg.matchAll(/data-stop="(\d+)"/g), (m) => +m[1]);
      expect(stops).toContain(page);
      expect(stops.length).toBeLessThanOrEqual(10);
      expect(stops.every((i) => i >= 1 && i <= pages)).toBe(true);
      expect(svg.match(/aria-current="step"/g)).toHaveLength(1);
    }
});
