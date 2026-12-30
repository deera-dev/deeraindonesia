import { Button, EmptyState } from "@deera/shared/components/aurum";
import { useState } from "react";
import BarPage from "../../../shared/components/BarPage";
import { fmtRp } from "../../../shared/lib/format";
import { useCmt, useDeleteCmt } from "../hooks";
import { useGajianLocked } from "../lock";
import type { GajiCmt } from "../schema";
import CmtForm from "./CmtForm";
import EntryList from "./EntryList";
import SetoranCmt from "./SetoranCmt";
import { TeamLists, useDeleteEntry } from "./TeamList";

interface TabCmtProps {
  gajianId: string;
}

export default function TabCmt({ gajianId }: TabCmtProps) {
  const locked = useGajianLocked();
  const { rows, loading } = useCmt(gajianId);
  const handleDelete = useDeleteEntry(useDeleteCmt());
  const [form, setForm] = useState<GajiCmt | "new" | null>(null);
  const [formKey, setFormKey] = useState(0);
  const total = rows.reduce((s, r) => s + (r.total_upah || 0), 0);

  return (
    <BarPage
      summary={rows.length > 0 ? "Total CMT" : undefined}
      total={rows.length > 0 ? fmtRp(total) : undefined}
      bar={
        !locked && (
          <Button variant="highlight" onClick={() => setForm("new")}>
            + Ketik manual
          </Button>
        )
      }
    >
      <TeamLists>
        {!locked && <SetoranCmt gajianId={gajianId} />}
        {loading ? (
          <p className="py-8 text-center font-body text-sm text-aurum-text-muted">Memuat...</p>
        ) : rows.length === 0 ? (
          <EmptyState message="Belum ada entri." />
        ) : (
          <EntryList
            rows={rows}
            who="Vendor"
            nama={(r) => r.nama_vendor || "Vendor"}
            sub={(r) =>
              `Kirim ${r.jumlah_kirim}, terima ${r.jumlah_terima}, ${fmtRp(r.harga_upah)} per pcs`
            }
            columns={[
              { key: "kirim", label: "Kirim", align: "right", cell: (r) => r.jumlah_kirim },
              { key: "terima", label: "Terima", align: "right", cell: (r) => r.jumlah_terima },
              {
                key: "harga",
                label: "Per pcs",
                align: "right",
                cell: (r) => <span className="whitespace-nowrap">{fmtRp(r.harga_upah)}</span>,
              },
            ]}
            onEdit={setForm}
            onDelete={handleDelete}
          />
        )}
      </TeamLists>

      {form && !locked && (
        <CmtForm
          key={formKey}
          gajianId={gajianId}
          initial={form === "new" ? null : form}
          onClose={() => setForm(null)}
          onSave={() => setForm(null)}
          onSaveNext={form === "new" ? () => setFormKey((k) => k + 1) : undefined}
        />
      )}
    </BarPage>
  );
}
