export const SUPABASE_PAGE_SIZE = 1000;
const MAX_PAGES = 200;

export interface PageResult<T, E> {
  data: T[] | null;
  error: E | null;
}

export type PageFetcher<T, E> = (from: number, to: number) => PromiseLike<PageResult<T, E>>;

/**
 * Supabase stops a select at 1000 rows without an error, so read page by page.
 * The fetcher must apply `.order()` on a unique column and `.range(from, to)`.
 */
export interface RowsError {
  code?: string;
  message?: string;
}

export async function fetchAllRows<T, E = RowsError>(
  fetchPage: PageFetcher<T, E>,
  pageSize = SUPABASE_PAGE_SIZE,
): Promise<{ data: T[]; error: E | null }> {
  const rows: T[] = [];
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
