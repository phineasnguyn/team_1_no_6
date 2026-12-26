import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
const css = readFileSync("scripts/atelier/system.css", "utf8");
const html = readFileSync("output/atelier/Nordic-Atelier.html", "utf8");
const c = (name) =>
  css.match(new RegExp("--" + name + ":\\s*#([a-f0-9]{6})", "i"))[1];
function luminance(name) {
  return c(name)
    .match(/../g)
    .map((x) => parseInt(x, 16) / 255)
    .map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4))
    .reduce((s, v, i) => s + v * [0.2126, 0.7152, 0.0722][i], 0);
}
test("độ tương phản các cặp chữ chính", () => {
  for (const [fg, bg] of [
    ["ink", "paper"],
    ["navy", "paper"],
    ["paper", "navy"],
    ["muted", "paper"],
    ["navy", "mist"],
    ["clay", "paper"],
  ]) {
    const [a, b] = [luminance(fg), luminance(bg)].sort((x, y) => x - y);
    assert.ok((b + 0.05) / (a + 0.05) >= 4.5, fg + " / " + bg);
  }
});
test("có focus, giảm chuyển động và tài nguyên nhúng", () => {
  assert.match(css, /:focus-visible/);
  assert.match(css, /prefers-reduced-motion/);
  assert.match(html, /data:image\/jpeg;base64,/);
  assert.doesNotMatch(
    html,
    /<(?:img|script|link)\b[^>]*\b(?:src|href)=["']https?:/i,
  );
  assert.doesNotMatch(html, /__ATELIER_[A-Z]+__/);
});
