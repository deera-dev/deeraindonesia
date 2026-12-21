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
  const [filterStatus, setFilterStatus] = useState("belum");

  const askConfirm = useConfirm();

  async function handleDelete(id: string) {
    if (
      !(await askConfirm({
        title: "Hapus kasbon ini?",
        message: "Data yang dihapus tidak bisa dikembalikan.",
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
    <button
      onClick={() => setShowForm(true)}
      className="px-4 py-2 font-body text-xs tracking-[0.18em] uppercase text-aurum-on-accent bg-aurum-accent hover:bg-aurum-accent-hover transition whitespace-nowrap"
    >
      + Kasbon Baru
    </button>
  );

  return (
    <FinanceLayout title="Kasbon" headerAction={headerAction}>
      <div className="grid grid-cols-2 gap-2 mb-4">
        <div className="bg-aurum-surface border border-aurum-border px-3 py-3 text-center">
          <p className="font-body text-[10px] uppercase tracking-wide text-aurum-text-muted">
            Total Sisa
          </p>
          <p className="font-body tabular-nums text-aurum-warning text-base leading-none mt-1">
            {fmtRp(totalSisa)}
          </p>
        </div>
        <div className="bg-aurum-surface border border-aurum-border px-3 py-3 text-center">
          <p className="font-body text-[10px] uppercase tracking-wide text-aurum-text-muted">
            Belum Lunas
          </p>
          <p className="font-display text-aurum-text text-base leading-none mt-1">
            {rows.filter((r) => r.status === "belum").length} orang
          </p>
        </div>
      </div>

      <div className="flex gap-2 mb-4">
        {["belum", "lunas", "semua"].map((s) => (
          <button
            key={s}
            onClick={() => setFilterStatus(s)}
            className={`flex-1 py-2 font-body text-[11px] tracking-[0.12em] uppercase border transition ${
              filterStatus === s
                ? "border-aurum-accent text-aurum-accent bg-aurum-accent-soft"
                : "border-aurum-border text-aurum-text-muted"
            }`}
          >
            {s === "belum" ? "Belum Lunas" : s === "lunas" ? "Lunas" : "Semua"}
          </button>
        ))}
      </div>

      {loading ? (
        <p className="text-sm text-aurum-text-muted text-center py-8">Memuat...</p>
      ) : filtered.length === 0 ? (
        <p className="text-sm text-aurum-text-muted text-center py-8">Tidak ada kasbon.</p>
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
