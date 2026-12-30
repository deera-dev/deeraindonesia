import { Button, EmptyState } from "@deera/shared/components/aurum";
import { useState } from "react";
import BarPage from "../../../shared/components/BarPage";
import { fmtRp } from "../../../shared/lib/format";
import type { Karyawan } from "../../karyawan/schema";
import { useDeleteKreatif, useKreatif } from "../hooks";
import { useGajianLocked } from "../lock";
import type { GajiKreatif } from "../schema";
import EntryCard from "./EntryCard";
import KreatifForm from "./KreatifForm";
import { TeamList, useDeleteEntry } from "./TeamList";

interface TabKreatifProps {
  gajianId: string;
  karyawanList: Karyawan[];
}

export default function TabKreatif({ gajianId, karyawanList }: TabKreatifProps) {
  const locked = useGajianLocked();
  const { rows, loading } = useKreatif(gajianId);
  const handleDelete = useDeleteEntry(useDeleteKreatif());
  const [form, setForm] = useState<GajiKreatif | "new" | null>(null);
  const [formKey, setFormKey] = useState(0);
  const total = rows.reduce((s, r) => s + (r.total_upah || 0), 0);

  return (
    <BarPage
      summary={rows.length > 0 ? "Total Tim Kreatif" : undefined}
      total={rows.length > 0 ? fmtRp(total) : undefined}
      bar={
        !locked && (
          <Button variant="highlight" onClick={() => setForm("new")}>
            + Tambah
          </Button>
        )
      }
    >
      {loading ? (
        <p className="py-8 text-center font-body text-sm text-aurum-text-muted">Memuat...</p>
      ) : rows.length === 0 ? (
        <EmptyState message="Belum ada entri." />
      ) : (
        <TeamList title="Sudah masuk gajian" count={rows.length}>
          {rows.map((r) => (
            <EntryCard
              key={r.id}
              done
              nama={r.karyawan?.nama ?? "—"}
              sub={[
                `${r.jumlah_video ?? 0} video`,
                `${r.jumlah_foto ?? 0} foto`,
                `${r.jumlah_logo ?? 0} logo`,
              ].join(", ")}
              amount={r.total_upah}
              onEdit={() => setForm(r)}
              onDelete={() => handleDelete(r.id)}
            />
          ))}
        </TeamList>
      )}

      {form && !locked && (
        <KreatifForm
          key={formKey}
          gajianId={gajianId}
          initial={form === "new" ? null : form}
          karyawanList={karyawanList}
          onClose={() => setForm(null)}
          onSave={() => setForm(null)}
          onSaveNext={form === "new" ? () => setFormKey((k) => k + 1) : undefined}
        />
      )}
    </BarPage>
  );
}
