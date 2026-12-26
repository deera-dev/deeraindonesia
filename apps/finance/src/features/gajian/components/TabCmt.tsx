import { Button, EmptyState } from "@deera/shared/components/aurum";
import { toast } from "@deera/shared/features/toast/hooks";
import { useState } from "react";
import { useConfirm } from "../../../shared/confirm/hooks";
import { errorText } from "../../../shared/lib/errors";
import { fmtRp } from "../../../shared/lib/format";
import { useCmt, useDeleteCmt, usePendingCmtSetoran, useSyncPendingCmtIntoGajian } from "../hooks";
import type { GajiCmt, PendingCmtGroup } from "../schema";
import CmtForm from "./CmtForm";
import EntryCard from "./EntryCard";
import TabHeader from "./TabHeader";
import TotalBar from "./TotalBar";

export default function TabCmt({ gajianId }: { gajianId: string }) {
  const { rows, loading } = useCmt(gajianId);
  const deleteCmt = useDeleteCmt();
  const { groups: pendingGroups, loading: loadingPending } = usePendingCmtSetoran();
  const { syncPendingCmt, syncing } = useSyncPendingCmtIntoGajian();
  const [form, setForm] = useState<GajiCmt | "new" | null>(null);
  const [formKey, setFormKey] = useState(0);

  const askConfirm = useConfirm();

  async function handleDelete(id: string) {
    if (
      !(await askConfirm({
        title: "Hapus entri gaji ini?",
        message: "Data yang dihapus tidak bisa dikembalikan.",
        confirmLabel: "Ya, Hapus",
        danger: true,
      }))
    )
      return;
    try {
      await deleteCmt(id);
      toast.success("Entri dihapus.");
    } catch (err) {
      toast.error(errorText("Entri gaji belum terhapus.", err));
    }
  }

  async function handleSyncPending(group: PendingCmtGroup) {
    try {
      await syncPendingCmt({ gajianId, group });
      toast.success(`${group.namaVendor}: ditambahkan ke Gajian minggu ini.`);
    } catch (err) {
      toast.error(errorText("Setoran CMT belum masuk ke gajian.", err));
    }
  }

  const sistemTotal = rows.reduce((s, r) => s + (r.total_upah || 0), 0);

  return (
    <div>
      <TabHeader title="CMT" onAdd={() => setForm("new")} />

      {/* Setoran CMT (kirim-potongan-ke-vendor atau terima-barang-jadi dari
          fitur CMT di Admin) yang belum ditautkan ke gaji_cmt manapun —
          admin: "dihitungnya dengan cara otomatis". */}
      {!loadingPending && pendingGroups.length > 0 && (
        <div className="mb-4 space-y-2">
          <p className="font-body text-[10px] tracking-[0.2em] uppercase text-aurum-text-muted">
            Setoran CMT Belum Tergaji
          </p>
          {pendingGroups.map((g) => (
            <div
              key={`${g.namaVendor}__${g.hargaUpah}`}
              className="flex items-center justify-between gap-2 bg-aurum-surface-raised border border-aurum-border px-3 py-2.5"
            >
              <div className="min-w-0">
                <p className="text-sm text-aurum-text truncate">{g.namaVendor}</p>
                <p className="text-[11px] text-aurum-text-muted/70">
                  Terima {g.jumlahTerima} pcs · {fmtRp(g.hargaUpah)}/pcs = {fmtRp(g.totalUpah)}
                </p>
              </div>
              <Button
                size="sm"
                className="shrink-0"
                onClick={() => handleSyncPending(g)}
                disabled={syncing}
              >
                Tambahkan
              </Button>
            </div>
          ))}
        </div>
      )}
      {loading ? (
        <p className="text-sm text-aurum-text-muted text-center py-8">Memuat...</p>
      ) : rows.length === 0 ? (
        <EmptyState message="Belum ada entri." />
      ) : (
        <div className="space-y-2 mb-3 md:grid md:grid-cols-2 2xl:grid-cols-3 md:gap-2 md:space-y-0">
          {rows.map((r) => (
            <EntryCard
              key={r.id}
              nama={r.nama_vendor || "Vendor"}
              sub={`Kirim ${r.jumlah_kirim} / Terima ${r.jumlah_terima} · ${fmtRp(r.harga_upah)}/pcs`}
              amount={r.total_upah}
              onEdit={() => setForm(r)}
              onDelete={() => handleDelete(r.id)}
            />
          ))}
        </div>
      )}
      {sistemTotal > 0 && <TotalBar label="Total CMT" value={sistemTotal} />}

      {form && (
        <CmtForm
          key={formKey}
          gajianId={gajianId}
          initial={form === "new" ? null : form}
          onClose={() => setForm(null)}
          onSave={() => setForm(null)}
          onSaveNext={form === "new" ? () => setFormKey((k) => k + 1) : undefined}
        />
      )}
    </div>
  );
}
