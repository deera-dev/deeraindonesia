export interface TrackVisitPayload {
  visitor: string;
  session: string;
  path: string;
  referrer?: string | null;
  utmSource?: string | null;
  utmMedium?: string | null;
  utmCampaign?: string | null;
  src?: string | null;
  isLanding?: boolean;
  device?: string | null;
  tripId?: string | null;
  tokoId?: string | null;
  link?: string | null;
  internal?: boolean;
}

export async function trackVisit(payload: TrackVisitPayload): Promise<void> {
  const res = await fetch("/api/track", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
    keepalive: true,
  });
  if (!res.ok) throw new Error(`track gagal: ${res.status}`);
}
