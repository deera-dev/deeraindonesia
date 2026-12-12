import { MAP_QUOTA_LIMITS, type MapQuotaKind, useMapQuotaStore } from "./store";

export type { MapQuotaKind };
export { MAP_QUOTA_LIMITS, useMapQuotaStore };

export const mapQuota = {
  tryConsume: (kind: MapQuotaKind, amount = 1) =>
    useMapQuotaStore.getState().tryConsume(kind, amount),
  remaining: (kind: MapQuotaKind) => useMapQuotaStore.getState().remaining(kind),
  limit: (kind: MapQuotaKind) => MAP_QUOTA_LIMITS[kind] ?? Infinity,
};
