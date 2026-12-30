import { Button, EmptyState } from "@deera/shared/components/aurum";
import { useState } from "react";
import BarPage from "../../../shared/components/BarPage";
import { fmtRp } from "../../../shared/lib/format";
import type { Karyawan } from "../../karyawan/schema";
import { useDeletePotong, usePotong } from "../hooks";
import { useGajianLocked } from "../lock";
import type { GajiPotong } from "../schema";
import EntryList from "./EntryList";
import PotongForm from "./PotongForm";
import { useDeleteEntry } from "./TeamList";

interface TabPotongProps {
  gajianId: string;
  karyawanList: Karyawan[];
}

export default function TabPotong({ gajianId, karyawanList }: TabPotongProps) {
  const locked = useGajianLocked();
  const { rows, loading } = usePotong(gajianId);
  const handleDelete = useDeleteEntry(useDeletePotong());
  const [form, setForm] = useState<GajiPotong | "new" | null>(null);
  const [formKey, setFormKey] = useState(0);
  const total = rows.reduce((s, r) => s + (r.total_upah || 0), 0);

  return (
    <BarPage
      summary={rows.length > 0 ? "Total Tim Potong" : undefined}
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
              `${r.qty_potongan} pcs x ${fmtRp(r.tarif_potongan)}`,
              `${r.jumlah_pola} pola`,
              `${r.jumlah_sampel} sampel`,
            ].join(", ")
          }
          columns={[
            { key: "pcs", label: "Pcs", align: "right", cell: (r) => r.qty_potongan },
            {
              key: "tarif",
              label: "Per pcs",
              align: "right",
              cell: (r) => <span className="whitespace-nowrap">{fmtRp(r.tarif_potongan)}</span>,
            },
            { key: "pola", label: "Pola", align: "right", cell: (r) => r.jumlah_pola },
            { key: "sampel", label: "Sampel", align: "right", cell: (r) => r.jumlah_sampel },
          ]}
          onEdit={setForm}
          onDelete={handleDelete}
        />
      )}

      {form && !locked && (
        <PotongForm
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
