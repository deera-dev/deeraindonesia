import { Button, EmptyState, Tabs } from "@deera/shared/components/aurum";
import { highlightRecord, useSearchTarget } from "@deera/shared/features/search/hooks";
import { toast } from "@deera/shared/features/toast/hooks";
import { useState } from "react";
import FinanceLayout from "../../../shared/components/FinanceLayout";
import { useConfirm } from "../../../shared/confirm/hooks";
import { errorText } from "../../../shared/lib/errors";
import { fmtRp } from "../../../shared/lib/format";
import { useKaryawanAktif } from "../../karyawan/hooks";
import CicilanModal from "../components/CicilanModal";
import KasbonCard from "../components/KasbonCard";
import KasbonForm from "../components/KasbonForm";
import RiwayatEditModal from "../components/RiwayatEditModal";
import { useDeleteKasbon, useKasbonList } from "../hooks";
import type { Kasbon, KasbonRiwayat } from "../schema";

export default function KasbonPage() {
  const { rows, loading: kasbonLoading } = useKasbonList();
  const { karyawan: karyawanList, loading: karyawanLoading } = useKaryawanAktif();
  const loading = kasbonLoading || karyawanLoading;
  const deleteKasbon = useDeleteKasbon();

  const [showForm, setShowForm] = useState(false);
  const [editTarget, setEditTarget] = useState<Kasbon | null>(null);
  const [cicilanTarget, setCicilanTarget] = useState<Kasbon | null>(null);
  const [riwayatEditTarget, setRiwayatEditTarget] = useState<{
    kasbon: Kasbon;
    jenis: string;
    index: number;
    entry: KasbonRiwayat;
  } | null>(null);
  const [filterStatus, setFilterStatus] = useState<"belum" | "lunas" | "semua">("belum");

  useSearchTarget("/kasbon", ({ tab, open, create }) => {
    if (create) setShowForm(true);
    if (!open) return;
    setFilterStatus(tab === "lunas" ? "lunas" : "belum");
    highlightRecord(open);
  });

  const askConfirm = useConfirm();

  async function handleDelete(id: string) {
    if (
      !(await askConfirm({
        title: "Hapus kasbon ini?",
        confirmLabel: "Ya, Hapus",
        danger: true,
      }))
    )
      return;
    try {
      await deleteKasbon(id);
      toast.success("Kasbon dihapus.");
    } catch (err) {
      toast.error(errorText("Kasbon belum terhapus.", err));
    }
  }

  const filtered = filterStatus === "semua" ? rows : rows.filter((r) => r.status === filterStatus);
  const totalSisa = rows.filter((r) => r.status === "belum").reduce((s, r) => s + (r.sisa || 0), 0);

  const headerAction = (
    <Button size="sm" className="whitespace-nowrap" onClick={() => setShowForm(true)}>
      + Kasbon Baru
    </Button>
  );

  return (
    <FinanceLayout title="Kasbon" headerAction={headerAction}>
      <div className="grid grid-cols-2 gap-2 mb-4">
        <div className="bg-aurum-surface border border-transparent px-3 py-3 text-center">
          <p className="font-body text-[10px] uppercase tracking-wide text-aurum-text-muted">
            Total Sisa
          </p>
          <p className="font-body tabular-nums text-aurum-warning text-base leading-none mt-1">
            {fmtRp(totalSisa)}
          </p>
        </div>
        <div className="bg-aurum-surface border border-transparent px-3 py-3 text-center">
          <p className="font-body text-[10px] uppercase tracking-wide text-aurum-text-muted">
            Belum Lunas
          </p>
          <p className="font-display text-aurum-text text-base leading-none mt-1">
            {rows.filter((r) => r.status === "belum").length} orang
          </p>
        </div>
      </div>

      <div className="mb-4">
        <Tabs
          label="Status kasbon"
          value={filterStatus}
          onChange={setFilterStatus}
          tabs={[
            {
              value: "belum",
              label: "Belum Lunas",
              count: rows.filter((r) => r.status === "belum").length,
            },
            { value: "lunas", label: "Lunas" },
            { value: "semua", label: "Semua" },
          ]}
        />
      </div>

      {loading ? (
        <p className="text-sm text-aurum-text-muted text-center py-8">Memuat...</p>
      ) : filtered.length === 0 ? (
        <EmptyState message="Tidak ada kasbon." />
      ) : (
        <div className="space-y-3 md:grid md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 md:gap-3 md:space-y-0">
          {filtered.map((k) => (
            <KasbonCard
              key={k.id}
              k={k}
              onEdit={setEditTarget}
              onCicilan={setCicilanTarget}
              onDelete={handleDelete}
              onEditRiwayat={(kasbon, jenis, index, entry) =>
                setRiwayatEditTarget({ kasbon, jenis, index, entry })
              }
            />
          ))}
        </div>
      )}

      {showForm && (
        <KasbonForm
          karyawanList={karyawanList}
          existingRows={rows}
          onClose={() => setShowForm(false)}
          onSave={() => setShowForm(false)}
        />
      )}
      {editTarget && (
        <KasbonForm
          initial={editTarget}
          karyawanList={karyawanList}
          existingRows={rows}
          onClose={() => setEditTarget(null)}
          onSave={() => setEditTarget(null)}
        />
      )}
      {cicilanTarget && (
        <CicilanModal
          kasbon={cicilanTarget}
          onClose={() => setCicilanTarget(null)}
          onSave={() => setCicilanTarget(null)}
        />
      )}
      {riwayatEditTarget && (
        <RiwayatEditModal
          kasbon={riwayatEditTarget.kasbon}
          jenis={riwayatEditTarget.jenis}
          index={riwayatEditTarget.index}
          entry={riwayatEditTarget.entry}
          onClose={() => setRiwayatEditTarget(null)}
          onSave={() => setRiwayatEditTarget(null)}
        />
      )}
    </FinanceLayout>
  );
}
