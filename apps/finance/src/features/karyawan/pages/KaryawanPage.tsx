import { Button } from "@deera/shared/components/aurum";
import { toast } from "@deera/shared/features/toast/hooks";
import { useState } from "react";
import FinanceLayout from "../../../shared/components/FinanceLayout";
import { useConfirm } from "../../../shared/confirm/hooks";
import { errorText } from "../../../shared/lib/errors";
import KaryawanCard from "../components/KaryawanCard";
import KaryawanForm from "../components/KaryawanForm";
import { useKaryawanList, useToggleKaryawanAktif } from "../hooks";
import type { Karyawan } from "../schema";
import { TIM_OPTIONS, timLabel } from "../utils";

const TIM_ALL = [{ value: "semua", label: "Semua Tim" }, ...TIM_OPTIONS];

export default function KaryawanPage() {
  const { karyawan, loading } = useKaryawanList();
  const toggleAktif = useToggleKaryawanAktif();
  const [showForm, setShowForm] = useState(false);
  const [editTarget, setEditTarget] = useState<Karyawan | null>(null);
  const [filterTim, setFilterTim] = useState("semua");
  const [showNonAktif, setShowNonAktif] = useState(false);

  const askConfirm = useConfirm();

  async function handleToggleAktif(k: Karyawan) {
    if (
      k.aktif &&
      !(await askConfirm({
        title: `Nonaktifkan ${k.nama}?`,
        message:
          "Karyawan nonaktif tidak muncul lagi di pilihan gajian dan kasbon. Bisa diaktifkan lagi kapan saja.",
        confirmLabel: "Ya, Nonaktifkan",
        danger: true,
      }))
    )
      return;
    try {
      await toggleAktif(k);
      toast.success(k.aktif ? "Karyawan dinonaktifkan." : "Karyawan diaktifkan.");
    } catch (err) {
      toast.error(errorText("Status karyawan belum berubah.", err));
    }
  }

  const filtered = karyawan.filter((k) => {
    if (!showNonAktif && !k.aktif) return false;
    if (filterTim !== "semua" && k.tim !== filterTim) return false;
    return true;
  });

  const byTim = filtered.reduce<Record<string, Karyawan[]>>((acc, k) => {
    const t = k.tim ?? "lainnya";
    const list = acc[t] ?? [];
    acc[t] = list;
    list.push(k);
    return acc;
  }, {});

  const headerAction = (
    <Button size="sm" className="whitespace-nowrap" onClick={() => setShowForm(true)}>
      + Tambah
    </Button>
  );

  return (
    <FinanceLayout title="Karyawan" headerAction={headerAction}>
      <div className="flex items-center gap-2 mb-4 flex-wrap">
        <div className="flex flex-wrap gap-1">
          {TIM_ALL.map((t) => (
            <button
              key={t.value}
              onClick={() => setFilterTim(t.value)}
              className={`px-3 py-1.5 font-body text-[11px] tracking-[0.12em] uppercase border transition ${
                filterTim === t.value
                  ? "border-aurum-accent text-aurum-accent bg-aurum-accent-soft"
                  : "border-aurum-border text-aurum-text-muted hover:border-aurum-text"
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
        <button
          onClick={() => setShowNonAktif((v) => !v)}
          className={`px-3 py-1.5 font-body text-[11px] tracking-[0.12em] uppercase border transition ${
            showNonAktif
              ? "border-aurum-accent text-aurum-accent bg-aurum-accent-soft"
              : "border-aurum-border text-aurum-text-muted"
          }`}
        >
          + Non-aktif
        </button>
      </div>

      {loading ? (
        <p className="text-sm text-aurum-text-muted text-center py-8">Memuat...</p>
      ) : filtered.length === 0 ? (
        <p className="text-sm text-aurum-text-muted text-center py-8">Tidak ada karyawan.</p>
      ) : (
        <div className="space-y-5">
          {Object.entries(byTim).map(([tim, list]) => (
            <div key={tim}>
              <p className="font-body text-[10px] tracking-[0.22em] uppercase text-aurum-text-muted mb-2">
                {timLabel(tim)} · {list.length} orang
              </p>
              <div className="space-y-2 md:grid md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 md:gap-2 md:space-y-0">
                {list.map((k) => (
                  <KaryawanCard
                    key={k.id}
                    k={k}
                    onEdit={setEditTarget}
                    onToggleAktif={handleToggleAktif}
                  />
                ))}
              </div>
            </div>
          ))}
        </div>
      )}

      {showForm && (
        <KaryawanForm onClose={() => setShowForm(false)} onSave={() => setShowForm(false)} />
      )}

      {editTarget && (
        <KaryawanForm
          initial={editTarget}
          onClose={() => setEditTarget(null)}
          onSave={() => setEditTarget(null)}
        />
      )}
    </FinanceLayout>
  );
}
