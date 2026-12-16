/**
 * Reads that need every record, paged through with the cursor.
 *
 * An unbounded read stops at 5,000 records without saying so, which silently
 * shrinks a report's totals. A report aggregates over everything it is allowed
 * to see, so it walks the cursor to the end instead of stopping at one page.
 * The caller's own access rules apply to every page.
 */

const PAGE_SIZE = 500;

export async function filterAll(entity, query, options = {}) {
  const rows = [];
  let cursor = null;

  for (;;) {
    const page = await entity.filter(query, {
      ...(options.sort ? { sort: options.sort } : {}),
      limit: PAGE_SIZE,
      ...(cursor ? { cursor } : {}),
    });

    // A read that answers with an array has already returned its rows.
    if (Array.isArray(page)) return rows.concat(page);

    const items = page?.items || [];
    rows.push(...items);

    cursor = page?.next_cursor ?? null;
    if (!cursor || items.length === 0) return rows;
  }
}