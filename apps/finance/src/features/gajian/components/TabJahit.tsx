import { EmptyState } from "@deera/shared/components/aurum";
import { toast } from "@deera/shared/features/toast/hooks";
import { useState } from "react";
import { useConfirm } from "../../../shared/confirm/hooks";
import { errorText } from "../../../shared/lib/errors";
import type { Karyawan } from "../../karyawan/schema";
import { useDeleteJahit, useJahit } from "../hooks";
import type { GajiJahit } from "../schema";
import EntryCard from "./EntryCard";
import JahitForm from "./JahitForm";
import TabHeader from "./TabHeader";
import TotalBar from "./TotalBar";

function kartuDesc(r: GajiJahit) {
  const kartuTotal = (r.kartu_items ?? []).reduce((s, it) => s + (Number(it.jumlah) || 0), 0);
  const permakTotal = (r.permak_items ?? []).length;
  return `${kartuTotal} pcs · ${permakTotal} permak`;
}

export default function TabJahit({
  gajianId,
  karyawanList,
}: {
  gajianId: string;
  karyawanList: Karyawan[];
}) {
  const { rows, loading } = useJahit(gajianId);
  const deleteJahit = useDeleteJahit();
  const [form, setForm] = useState<GajiJahit | "new" | null>(null);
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
      await deleteJahit(id);
      toast.success("Entri dihapus.");
    } catch (err) {
      toast.error(errorText("Entri gaji belum terhapus.", err));
    }
  }

  const sistemTotal = rows.reduce((s, r) => s + (r.total_upah || 0), 0);

  return (
    <div>
      <TabHeader title="Tim Jahit" onAdd={() => setForm("new")} />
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
              sub={kartuDesc(r)}
              amount={r.total_upah}
              onEdit={() => setForm(r)}
              onDelete={() => handleDelete(r.id)}
            />
          ))}
        </div>
      )}
      {sistemTotal > 0 && <TotalBar label="Total Tim Jahit" value={sistemTotal} />}

      {form && (
        <JahitForm
          key={formKey}
          gajianId={gajianId}
          initial={form === "new" ? null : form}
          karyawanList={karyawanList}
          onClose={() => setForm(null)}
          onSave={() => setForm(null)}
          onSaveNext={form === "new" ? () => setFormKey((k) => k + 1) : undefined}
        />
      )}
    </div>
  );
}
