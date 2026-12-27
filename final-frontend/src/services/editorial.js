// Match the approved filenames, never an ID whose photo can change.
// Campaign config accepts avatar or avatar:landscape:focusY (0–100%).
const AVATAR_PATTERN = /^[0-9a-f]{32}\.(?:jpg|jpeg|png)$/;
const LANDSCAPE_PATTERN = /^[0-9a-f]{32}\.jpg$/;
const FOCUS_Y_PATTERN = /^(?:100|[1-9]?\d)$/;
const FALLBACK_AVATARS = ['13.jpg', '0.jpg'];
const MAX_EDITORIAL_ITEMS = 3;

function parseApprovedEntry(rawEntry) {
  const entry = rawEntry.trim();
  if (!entry) return null;

  if (!entry.includes(':')) {
    return AVATAR_PATTERN.test(entry) ? { avatar: entry } : null;
  }

  const parts = entry.split(':');
  if (parts.length !== 3) return null;

  const [avatar, landscape, focusYText] = parts;
  if (
    !AVATAR_PATTERN.test(avatar) ||
    !LANDSCAPE_PATTERN.test(landscape) ||
    !FOCUS_Y_PATTERN.test(focusYText)
  ) {
    return null;
  }

  return {
    avatar,
    landscape,
    focusY: Number(focusYText),
  };
}

function parseApprovedList(approved) {
  if (typeof approved !== 'string' || !approved) return [];

  const selected = [];
  const seenAvatars = new Set();

  for (const rawEntry of approved.split(',')) {
    const parsed = parseApprovedEntry(rawEntry);
    if (!parsed || seenAvatars.has(parsed.avatar)) continue;

    seenAvatars.add(parsed.avatar);
    selected.push(parsed);
    if (selected.length === MAX_EDITORIAL_ITEMS) break;
  }

  return selected;
}

export function editorialItems(items, approved = '') {
  const select = (entries) =>
    entries
      .map(({ avatar, landscape, focusY }) => {
        const item = items.find((p) => p.avatar === avatar && p.quantity > 0);
        // Only the approved configuration can supply landscape fields.
        return item && { ...item, landscape, focusY };
      })
      .filter(Boolean);
  const campaign = select(parseApprovedList(approved));
  return campaign.length ? campaign : select(FALLBACK_AVATARS.map((avatar) => ({ avatar })));
}

export function campaignConfig(env, origin) {
  if (env.DEV && ['localhost', '127.0.0.1'].includes(new URL(origin).hostname)) {
    return env.VITE_LOCAL_EDITORIAL || '';
  }
  if (env.PROD && origin.startsWith('https://') && origin === env.VITE_DEMO_ORIGIN) {
    return env.VITE_DEMO_EDITORIAL || '';
  }
  return '';
}
