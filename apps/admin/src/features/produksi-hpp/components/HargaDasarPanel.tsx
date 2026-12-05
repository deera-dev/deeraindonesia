import { toast } from "@deera/shared/features/toast/hooks";
import { useState } from "react";
import type { HppConfigRow } from "../schema";
import { groupConfigRows } from "../utils";
import ConfigEditSheet from "./ConfigEditSheet";
import ConfigGroupHeader from "./ConfigGroupHeader";
import ConfigRow from "./ConfigRow";

export default function HargaDasarPanel({
  rows,
  loading,
  error,
  onSave,
  onRetry,
}: {
  rows: HppConfigRow[];
  loading: boolean;
  error: unknown;
  onSave: (key: string, nilai: number) => Promise<unknown>;
  onRetry?: () => void;
}) {
  const [editingRow, setEditingRow] = useState<HppConfigRow | null>(null);
  const [saving, setSaving] = useState(false);

  async function handleSave(row: HppConfigRow, nilai: number) {
    setSaving(true);
    try {
      await onSave(row.key, nilai);
      toast.success(`${row.label} disimpan.`);
      setEditingRow(null);
    } catch (err) {
      toast.error((err as Error)?.message || "Gagal menyimpan Harga Dasar.");
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return <p className="text-sm text-skin-text3 text-center py-8">Memuat...</p>;
  }

  if (error) {
    return (
      <div className="text-center py-10 space-y-3">
        <p className="text-sm text-skin-text3">Gagal memuat Harga Dasar.</p>
        {onRetry && (
          <button
            type="button"
            onClick={onRetry}
            className="px-4 py-2 font-editorial text-xs tracking-[0.15em] uppercase border border-skin-bdr text-skin-text2 hover:border-skin-accent hover:text-skin-accent-text transition"
          >
            Coba Lagi
          </button>
        )}
      </div>
    );
  }

  const groups = groupConfigRows(rows);

  if (groups.length === 0) {
    return (
      <p className="text-sm text-skin-text3 text-center py-8">
        Konfigurasi belum tersedia. Hubungi tim teknis untuk menyiapkan Harga Dasar.
      </p>
    );
  }

  return (
    <div>
      <p className="text-xs text-skin-text3 mb-4">
        Harga Dasar adalah acuan biaya per potong yang otomatis mengisi Template HPP baru. Bukan
        harga final — tetap bisa disesuaikan per Template.
      </p>

      {groups.map((group) => (
        <div key={group.label}>
          <ConfigGroupHeader label={group.label} />
          <div className="border border-skin-bdr divide-y divide-skin-bdr-lt">
            {group.rows.map((row) => (
              <ConfigRow key={row.key} row={row} onOpenEdit={setEditingRow} />
            ))}
          </div>
        </div>
      ))}

      {editingRow && (
        <ConfigEditSheet
          row={editingRow}
          saving={saving}
          onClose={() => setEditingRow(null)}
          onSave={handleSave}
        />
      )}
    </div>
  );
}
