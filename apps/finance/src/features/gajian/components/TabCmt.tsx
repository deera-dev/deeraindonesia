import { Button, EmptyState } from "@deera/shared/components/aurum";
import { useState } from "react";
import BarPage from "../../../shared/components/BarPage";
import { fmtRp } from "../../../shared/lib/format";
import { useCmt, useDeleteCmt } from "../hooks";
import type { GajianMinggu, GajiCmt } from "../schema";
import CmtForm from "./CmtForm";
import EntryCard from "./EntryCard";
import SetoranCmt from "./SetoranCmt";
import { TeamList, useDeleteEntry } from "./TeamList";

interface TabCmtProps {
  gajianId: string;
  gajian?: Pick<GajianMinggu, "status">;
}

export default function TabCmt({ gajianId, gajian }: TabCmtProps) {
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
        <Button variant="highlight" onClick={() => setForm("new")}>
          + Ketik manual
        </Button>
      }
    >
      {gajian?.status !== "final" && <SetoranCmt gajianId={gajianId} />}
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
              nama={r.nama_vendor || "Vendor"}
              sub={`Kirim ${r.jumlah_kirim}, terima ${r.jumlah_terima}, ${fmtRp(r.harga_upah)} per pcs`}
              amount={r.total_upah}
              onEdit={() => setForm(r)}
              onDelete={() => handleDelete(r.id)}
            />
          ))}
        </TeamList>
      )}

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
    </BarPage>
  );
}
