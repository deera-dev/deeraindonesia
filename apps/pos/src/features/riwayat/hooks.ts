import { friendlyError } from "@deera/shared/lib/friendlyError";
import { useCallback, useEffect, useState } from "react";
import { db } from "../../lib/db";
import { fetchProductHistory } from "./api";
import type { RiwayatCategory, RiwayatItem, RiwayatPreset } from "./schema";
import { presetToDates } from "./utils";

export function useRiwayat({
  preset = "week",
  category = "semua",
}: {
  preset?: RiwayatPreset;
  category?: RiwayatCategory;
} = {}) {
  const [items, setItems] = useState<RiwayatItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const { dateFrom, dateTo } = presetToDates(preset);
      const result: RiwayatItem[] = [];

      if (category === "semua" || category === "transaksi") {
        let q = db.sales.orderBy("date").reverse();
        if (dateFrom) q = q.filter((s) => s.date >= dateFrom);
        if (dateTo) q = q.filter((s) => s.date <= dateTo);
        const sales = await q.toArray();

        sales.forEach((s) => {
          result.push({
            _id: String(s.id),
            _type: "sale",
            changed_at: s.created_at,
            action: s.type ?? "sale",
            category: "transaksi",
            kode: String(s.id),
            nama: s.buyer_name || "Tanpa nama",
            user_name: s.created_by_name || s.created_by_email || "",
            total: s.total as number,
            discount: s.discount as number,
            location: s.location,
            buyer_name: s.buyer_name ?? null,
            buyer_hp: s.buyer_hp ?? null,
            items: s.items ?? [],
            stok_adjustments: s.stok_adjustments ?? [],
          });
        });
      }

      if (category !== "transaksi") {
        const data = await fetchProductHistory({ dateFrom, dateTo, category });
        data.forEach((row) => {
          result.push({ ...row, _id: row.id, _type: "history" });
        });
      }

      result.sort((a, b) => new Date(b.changed_at).getTime() - new Date(a.changed_at).getTime());
      setItems(result);
    } catch (err) {
      setError(friendlyError("memuat riwayat", err));
    }
    setLoading(false);
  }, [preset, category]);

  useEffect(() => {
    load();
  }, [load]);

  return { items, loading, error, reload: load };
}
