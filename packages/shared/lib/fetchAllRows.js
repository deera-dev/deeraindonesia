export const SUPABASE_PAGE_SIZE = 1000;
const MAX_PAGES = 200;

/**
 * Supabase stops a select at 1000 rows without an error, so read page by page.
 * The fetcher must apply `.order()` on a unique column and `.range(from, to)`.
 */
export async function fetchAllRows(fetchPage, pageSize = SUPABASE_PAGE_SIZE) {
  const rows = [];
  for (let page = 0; page < MAX_PAGES; page++) {
    const from = page * pageSize;
    const { data, error } = await fetchPage(from, from + pageSize - 1);
    if (error) return { data: rows, error };
    const batch = data ?? [];
    rows.push(...batch);
    if (batch.length < pageSize) break;
  }
  return { data: rows, error: null };
}
