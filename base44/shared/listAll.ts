/**
 * Reads that need every record, paged through with the cursor.
 *
 * An unbounded read stops at 5,000 records without saying so, which silently
 * drops a match or shrinks a total. These callers genuinely need every row — a
 * fuzzy title match, a full option list, an analytics pass over all data — so
 * they walk the cursor to the end instead of stopping at the first page.
 *
 * Ordering is kept: `sort` is passed on every page.
 */

const PAGE_SIZE = 500;

async function pageThrough(read: (cursor: string | null) => Promise<any>): Promise<any[]> {
  const rows: any[] = [];
  let cursor: string | null = null;

  for (;;) {
    const page = await read(cursor);
    // A read that answers with an array has already returned its rows.
    if (Array.isArray(page)) return rows.concat(page);

    const items = page?.items || [];
    rows.push(...items);

    cursor = page?.next_cursor ?? null;
    if (!cursor || items.length === 0) return rows;
  }
}

/** Every record of an entity read, one page at a time. */
export function listAll(entity: any, options: { sort?: string } = {}): Promise<any[]> {
  // `list` takes positional arguments only; handing it the paged options object
  // made the data layer read that object as a filter and refuse the query
  // ("Invalid query"). The paged options form belongs to `filter`, so the whole
  // entity is read with an empty query.
  return filterAll(entity, {}, options);
}

/** Every record matching a query, one page at a time. */
export function filterAll(
  entity: any,
  query: Record<string, any>,
  options: { sort?: string } = {},
): Promise<any[]> {
  return pageThrough((cursor) =>
    entity.filter(query, {
      ...(options.sort ? { sort: options.sort } : {}),
      limit: PAGE_SIZE,
      ...(cursor ? { cursor } : {}),
    }),
  );
}