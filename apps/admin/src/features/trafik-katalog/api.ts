import { invokeEdgeFunction } from "@deera/shared/lib/edgeFunction";
import type { VisitStats } from "./schema";

export function fetchVisitStats(start: string, end: string): Promise<VisitStats> {
  return invokeEdgeFunction<VisitStats>("admin-laporan", "visit-stats", { start, end });
}
