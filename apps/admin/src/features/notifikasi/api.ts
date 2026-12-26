import { invokeEdgeFunction } from "@deera/shared/lib/edgeFunction";
import type { NotificationRow } from "./schema";

export async function fetchMyNotifications(limit = 100): Promise<NotificationRow[]> {
  return (
    (await invokeEdgeFunction<NotificationRow[]>("admin-laporan", "notif-list", { limit })) ?? []
  );
}

export async function markNotificationsSeen(): Promise<void> {
  await invokeEdgeFunction("admin-laporan", "notif-seen");
}

export async function markNotificationRead(id: string): Promise<void> {
  await invokeEdgeFunction("admin-laporan", "notif-read", { id });
}
