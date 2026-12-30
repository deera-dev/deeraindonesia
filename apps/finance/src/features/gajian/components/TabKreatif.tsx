import { Button, EmptyState } from "@deera/shared/components/aurum";
import { useState } from "react";
import BarPage from "../../../shared/components/BarPage";
import { fmtRp } from "../../../shared/lib/format";
import type { Karyawan } from "../../karyawan/schema";
import { useDeleteKreatif, useKreatif } from "../hooks";
import { useGajianLocked } from "../lock";
import type { GajiKreatif } from "../schema";
import EntryList from "./EntryList";
import KreatifForm from "./KreatifForm";
import { useDeleteEntry } from "./TeamList";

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
        <EntryList
          rows={rows}
          nama={(r) => r.karyawan?.nama ?? "—"}
          sub={(r) =>
            [
              `${r.jumlah_video ?? 0} video`,
              `${r.jumlah_foto ?? 0} foto`,
              `${r.jumlah_logo ?? 0} logo`,
            ].join(", ")
          }
          columns={[
            { key: "video", label: "Video", align: "right", cell: (r) => r.jumlah_video ?? 0 },
            { key: "foto", label: "Foto", align: "right", cell: (r) => r.jumlah_foto ?? 0 },
            { key: "logo", label: "Logo", align: "right", cell: (r) => r.jumlah_logo ?? 0 },
          ]}
          onEdit={setForm}
          onDelete={handleDelete}
        />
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
