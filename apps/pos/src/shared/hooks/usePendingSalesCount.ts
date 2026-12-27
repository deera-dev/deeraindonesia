import { liveQuery } from "dexie";
import { useEffect, useState } from "react";
import { db } from "../../lib/db";

export function countPendingSales() {
  return db.sales
    .filter((s) => s.status === "pending" || (s.status === "error" && !!s.client_ref))
    .count();
}

export function usePendingSalesCount() {
  const [count, setCount] = useState(0);
  useEffect(() => {
    const sub = liveQuery(countPendingSales).subscribe({
      next: setCount,
      error: () => setCount(0),
    });
    return () => sub.unsubscribe();
  }, []);
  return count;
}
