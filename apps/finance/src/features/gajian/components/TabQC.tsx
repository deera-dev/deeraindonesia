import { Button, EmptyState } from "@deera/shared/components/aurum";
import { useState } from "react";
import BarPage from "../../../shared/components/BarPage";
import { fmtRp } from "../../../shared/lib/format";
import type { Karyawan } from "../../karyawan/schema";
import { useDeleteQC, useQC } from "../hooks";
import { useGajianLocked } from "../lock";
import type { GajiQC } from "../schema";
import EntryList from "./EntryList";
import QCForm from "./QCForm";
import { useDeleteEntry } from "./TeamList";

interface TabQCProps {
  gajianId: string;
  karyawanList: Karyawan[];
}

export default function TabQC({ gajianId, karyawanList }: TabQCProps) {
  const locked = useGajianLocked();
  const { rows, loading } = useQC(gajianId);
  const handleDelete = useDeleteEntry(useDeleteQC());
  const [form, setForm] = useState<GajiQC | "new" | null>(null);
  const [formKey, setFormKey] = useState(0);
  const total = rows.reduce((s, r) => s + (r.total_upah || 0), 0);

  return (
    <BarPage
      summary={rows.length > 0 ? "Total Tim QC" : undefined}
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
          sub={(r) => [r.kode_produk, `${r.jumlah_pcs} pcs`].filter(Boolean).join(", ")}
          columns={[
            ...(rows.some((r) => r.kode_produk)
              ? [
                  {
                    key: "kode",
                    label: "Kode",
                    cell: (r: GajiQC) => <span className="whitespace-nowrap">{r.kode_produk}</span>,
                  },
                ]
              : []),
            { key: "pcs", label: "Pcs", align: "right", cell: (r) => r.jumlah_pcs },
          ]}
          onEdit={setForm}
          onDelete={handleDelete}
        />
      )}

      {form && !locked && (
        <QCForm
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
