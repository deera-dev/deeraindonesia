export const FAL_API_BASE = "https://api.fal.ai/v1";
export const BILLING_PAGE_LIMIT = 1000;
export const BILLING_MAX_PAGES = 20;
const JAKARTA_OFFSET_MS = 7 * 60 * 60 * 1000;

export interface FalBalance {
  balanceUsd: number;
  currency: string;
}

interface BillingEventsPage {
  billing_events?: { cost_total?: unknown }[];
  next_cursor?: string | null;
  has_more?: boolean;
}

function requireKey(key: string | undefined): string {
  if (!key) throw new Error("Kunci billing fal.ai belum dipasang di server.");
  return key;
}

async function falGet<T>(path: string, key: string, fetchFn: typeof fetch): Promise<T> {
  const res = await fetchFn(`${FAL_API_BASE}${path}`, {
    headers: { Authorization: `Key ${key}` },
  });
  if (res.status === 401 || res.status === 403) {
    throw new Error("Kunci billing fal.ai ditolak. Pastikan jenisnya BILLING atau READONLY.");
  }
  if (!res.ok) throw new Error(`fal.ai tidak bisa dihubungi (${res.status}). Coba lagi nanti.`);
  return (await res.json()) as T;
}

export async function fetchFalBalance(
  key: string | undefined,
  fetchFn: typeof fetch = fetch,
): Promise<FalBalance> {
  const data = await falGet<{ credits?: { current_balance?: unknown; currency?: unknown } }>(
    "/account/billing?expand=credits",
    requireKey(key),
    fetchFn,
  );
  const balance = data.credits?.current_balance;
  if (typeof balance !== "number") throw new Error("fal.ai tidak mengirim sisa kredit.");
  const currency = typeof data.credits?.currency === "string" ? data.credits.currency : "USD";
  return { balanceUsd: balance, currency };
}

export async function fetchFalCost(
  key: string | undefined,
  range: { start: string; end: string },
  fetchFn: typeof fetch = fetch,
): Promise<number> {
  const apiKey = requireKey(key);
  let total = 0;
  let cursor: string | null | undefined;
  for (let page = 0; page < BILLING_MAX_PAGES; page++) {
    const params = new URLSearchParams({
      start: range.start,
      end: range.end,
      limit: String(BILLING_PAGE_LIMIT),
    });
    if (cursor) params.set("cursor", cursor);
    const data = await falGet<BillingEventsPage>(
      `/models/billing-events?${params}`,
      apiKey,
      fetchFn,
    );
    for (const event of data.billing_events ?? []) {
      if (typeof event.cost_total === "number") total += event.cost_total;
    }
    if (!data.has_more || !data.next_cursor) return total;
    cursor = data.next_cursor;
  }
  throw new Error("Pemakaian fal.ai bulan ini terlalu banyak untuk dihitung sekaligus.");
}

export function jakartaMonthStart(now: Date): string {
  const local = new Date(now.getTime() + JAKARTA_OFFSET_MS);
  const year = local.getUTCFullYear();
  const month = String(local.getUTCMonth() + 1).padStart(2, "0");
  return `${year}-${month}-01T00:00:00+07:00`;
}
