// Predict the available campaign independently of Vue and its rendered markup.
const AVATAR_RE = /^[0-9a-f]{32}\.(?:jpe?g|png)$/;
const WIDE_RE = /^[0-9a-f]{32}\.jpg$/;
const FOCUS_RE = /^(?:100|[1-9]?\d)$/;

export function previewTargets(approved, items) {
  if (!Array.isArray(approved) || !Array.isArray(items)) return [];
  const seen = new Set();
  const picked = [];
  for (const entry of approved) {
    if (!Array.isArray(entry) || (entry.length !== 1 && entry.length !== 3))
      continue;
    const [avatar, wide, focus] = entry;
    if (
      typeof avatar !== "string" ||
      !AVATAR_RE.test(avatar) ||
      seen.has(avatar)
    )
      continue;
    if (
      entry.length === 3 &&
      (typeof wide !== "string" ||
        !WIDE_RE.test(wide) ||
        typeof focus !== "string" ||
        !FOCUS_RE.test(focus))
    )
      continue;
    seen.add(avatar);
    if (entry.length === 3) picked.push({ avatar, wide });
    if (seen.size === 3) break;
  }
  return picked
    .filter(({ avatar }) =>
      items.some((p) => p?.quantity > 0 && p.avatar === avatar),
    )
    .map(({ avatar, wide }) => ({
      avatar,
      wide,
      portrait: `/api/web/avatar/${avatar}`,
      landscape: `/api/web/collection/${wide}`,
    }));
}
