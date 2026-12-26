// Only carry catalogue fields. The destination after login is always the shop.
const fields = ['q', 'category_id', 'min', 'max', 'temp', 'sort', 'per_page', 'page'];
export function shopQuery(query) {
  const values = Object.fromEntries(
    fields.filter((key) => typeof query[key] === 'string').map((key) => [key, query[key]]),
  );
  // Keep an invalid page distinguishable from a missing page for URL correction.
  if ('page' in query && typeof query.page !== 'string') values.page = '';
  return values;
}
