import { EmptyState } from "@deera/shared/components/aurum";
import { toast } from "@deera/shared/features/toast/hooks";
import { useState } from "react";
import { useConfirm } from "../../../shared/confirm/hooks";
import { errorText } from "../../../shared/lib/errors";
import { fmtRp } from "../../../shared/lib/format";
import type { Karyawan } from "../../karyawan/schema";
import { useDeletePotong, usePotong } from "../hooks";
import type { GajiPotong } from "../schema";
import EntryCard from "./EntryCard";
import PotongForm from "./PotongForm";
import TabHeader from "./TabHeader";
import TotalBar from "./TotalBar";

export default function TabPotong({
  gajianId,
  karyawanList,
}: {
  gajianId: string;
  karyawanList: Karyawan[];
}) {
  const { rows, loading } = usePotong(gajianId);
  const deletePotong = useDeletePotong();
  const [showForm, setShowForm] = useState(false);
  const [formKey, setFormKey] = useState(0);
  const [editTarget, setEditTarget] = useState<GajiPotong | null>(null);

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
      await deletePotong(id);
      toast.success("Entri dihapus.");
    } catch (err) {
      toast.error(errorText("Entri gaji belum terhapus.", err));
    }
  }

  const sistemTotal = rows.reduce((s, r) => s + (r.total_upah || 0), 0);

  return (
    <div>
      <TabHeader title="Tim Potong" onAdd={() => setShowForm(true)} />
      {loading ? (
        <p className="text-sm text-aurum-text-muted text-center py-8">Memuat...</p>
      ) : rows.length === 0 ? (
        <EmptyState message="Belum ada entri." />
      ) : (
        <div className="space-y-2 mb-3 md:grid md:grid-cols-2 2xl:grid-cols-3 md:gap-2 md:space-y-0">
          {rows.map((r) => (
            <EntryCard
              key={r.id}
              nama={r.karyawan?.nama ?? "—"}
              sub={`${r.qty_potongan} pcs × ${fmtRp(r.tarif_potongan)} · ${r.jumlah_pola} pola · ${r.jumlah_sampel} sampel`}
              amount={r.total_upah}
              onEdit={() => setEditTarget(r)}
              onDelete={() => handleDelete(r.id)}
            />
          ))}
        </div>
      )}
      {sistemTotal > 0 && <TotalBar label="Total Tim Potong" value={sistemTotal} />}

      {showForm && (
        <PotongForm
          key={formKey}
          gajianId={gajianId}
          karyawanList={karyawanList}
          onClose={() => setShowForm(false)}
          onSave={() => setShowForm(false)}
          onSaveNext={() => setFormKey((k) => k + 1)}
        />
      )}
      {editTarget && (
        <PotongForm
          gajianId={gajianId}
          initial={editTarget}
          karyawanList={karyawanList}
          onClose={() => setEditTarget(null)}
          onSave={() => setEditTarget(null)}
        />
      )}
    </div>
  );
}
