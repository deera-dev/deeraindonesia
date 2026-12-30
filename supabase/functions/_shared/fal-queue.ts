const QUEUE_BASE = "https://queue.fal.run";

export type FalQueueState =
  /** `unreachable`: fal didn't answer, so whether the photo is done isn't known. */
  | { state: "pending"; queuePosition?: number; unreachable?: true }
  | { state: "completed"; data: unknown }
  | { state: "failed"; error: string };

export function falQueueAppId(endpoint: string): string {
  return endpoint.split("/").slice(0, 2).join("/");
}

function authHeaders(falKey: string | undefined): Record<string, string> {
  if (!falKey) throw new Error("Kunci fal.ai belum diatur di server.");
  return { Authorization: `Key ${falKey}`, "Content-Type": "application/json" };
}

function isTransient(status: number): boolean {
  return status === 502 || status === 503 || status === 504 || status === 429;
}

async function readError(res: Response): Promise<string> {
  const text = (await res.text()).slice(0, 300);
  try {
    const parsed = JSON.parse(text) as { detail?: unknown; error?: unknown };
    const detail = parsed.detail ?? parsed.error;
    if (typeof detail === "string") return detail;
    if (detail) return JSON.stringify(detail).slice(0, 300);
  } catch {
    return text || `HTTP ${res.status}`;
  }
  return text || `HTTP ${res.status}`;
}

export async function submitFalQueue(
  endpoint: string,
  input: unknown,
  falKey: string | undefined,
  fetchFn: typeof fetch = fetch,
): Promise<string> {
  const res = await fetchFn(`${QUEUE_BASE}/${endpoint}`, {
    method: "POST",
    headers: authHeaders(falKey),
    body: JSON.stringify(input),
  });
  if (!res.ok)
    throw new Error(`fal.ai menolak permintaan (${res.status}): ${await readError(res)}`);
  const data = (await res.json()) as { request_id?: string };
  if (!data.request_id) throw new Error("fal.ai tidak memberi nomor antrian.");
  return data.request_id;
}

export async function checkFalQueue(
  endpoint: string,
  requestId: string,
  falKey: string | undefined,
  fetchFn: typeof fetch = fetch,
): Promise<FalQueueState> {
  const base = `${QUEUE_BASE}/${falQueueAppId(endpoint)}/requests/${requestId}`;
  const headers = authHeaders(falKey);
  const statusRes = await fetchFn(`${base}/status`, { headers });
  if (!statusRes.ok) {
    if (isTransient(statusRes.status)) return { state: "pending", unreachable: true };
    return {
      state: "failed",
      error: `Status fal.ai gagal dibaca (${statusRes.status}): ${await readError(statusRes)}`,
    };
  }
  const status = (await statusRes.json()) as { status?: string; queue_position?: number };
  if (status.status !== "COMPLETED")
    return { state: "pending", queuePosition: status.queue_position };

  const resultRes = await fetchFn(base, { headers });
  if (!resultRes.ok) {
    if (isTransient(resultRes.status)) return { state: "pending", unreachable: true };
    return { state: "failed", error: `fal.ai gagal membuat gambar: ${await readError(resultRes)}` };
  }
  return { state: "completed", data: await resultRes.json() };
}

export function firstImageUrl(data: unknown): string | null {
  const images = (data as { images?: { url?: unknown }[] } | null)?.images;
  const url = Array.isArray(images) ? images[0]?.url : undefined;
  return typeof url === "string" && url.length > 0 ? url : null;
}
