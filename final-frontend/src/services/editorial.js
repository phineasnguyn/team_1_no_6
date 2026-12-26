// Uploaded files require explicit selection on a private development server.
// Match the exact filename, never a product ID that may later carry a different photo.
export function editorialItems(items, approved = '') {
  const names = [
    ...new Set(
      approved
        .split(',')
        .map((name) => name.trim())
        .filter((name) => /^[a-f0-9]{32}\.(?:jpe?g|png)$/.test(name)),
    ),
  ].slice(0, 3);
  const select = (avatars) =>
    avatars
      .map((avatar) => items.find((item) => item.avatar === avatar && item.quantity > 0))
      .filter(Boolean);
  const campaign = select(names);
  return campaign.length ? campaign : select(['13.jpg', '0.jpg']);
}
