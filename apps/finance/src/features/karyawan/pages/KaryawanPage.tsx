import {
  Button,
  EmptyState,
  GroupLabel,
  OneLineChips,
  RowList,
} from "@deera/shared/components/aurum";
import { highlightRecord, useSearchTarget } from "@deera/shared/features/search/hooks";
import { toast } from "@deera/shared/features/toast/hooks";
import { TABLE_WIDTH, useWideScreen } from "@deera/shared/hooks/useWideScreen";
import { useState } from "react";
import FinanceLayout from "../../../shared/components/FinanceLayout";
import { useConfirm } from "../../../shared/confirm/hooks";
import { errorText } from "../../../shared/lib/errors";
import KaryawanCard from "../components/KaryawanCard";
import KaryawanForm from "../components/KaryawanForm";
import KaryawanTable from "../components/KaryawanTable";
import { useKaryawanList, useToggleKaryawanAktif } from "../hooks";
import type { Karyawan } from "../schema";
import { splitTeams, TIM_OPTIONS, timLabel } from "../utils";

const TIM_ALL = [{ value: "semua", label: "Semua Tim" }, ...TIM_OPTIONS];

export default function KaryawanPage() {
  const { karyawan, loading } = useKaryawanList();
  const toggleAktif = useToggleKaryawanAktif();
  const wide = useWideScreen(TABLE_WIDTH);
  const twoColumns = useWideScreen(1360);
  const [showForm, setShowForm] = useState(false);
  const [editTarget, setEditTarget] = useState<Karyawan | null>(null);
  const [filterTim, setFilterTim] = useState("semua");
  const [showNonAktif, setShowNonAktif] = useState(false);

  useSearchTarget("/karyawan", ({ tab, open, create }) => {
    if (create) setShowForm(true);
    if (!open) return;
    setFilterTim("semua");
    if (tab === "nonaktif") setShowNonAktif(true);
    highlightRecord(open);
  });

  const askConfirm = useConfirm();

  async function handleToggleAktif(k: Karyawan) {
    if (
      k.aktif &&
      !(await askConfirm({
        title: `Nonaktifkan ${k.nama}?`,
        message: "Tidak muncul lagi di gajian dan kasbon. Bisa diaktifkan lagi.",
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

  const teams = Object.entries(byTim);

  const headerAction = (
    <Button size="sm" className="whitespace-nowrap" onClick={() => setShowForm(true)}>
      + Tambah
    </Button>
  );

  return (
    <FinanceLayout title="Karyawan" headerAction={headerAction}>
      <div className="flex items-center gap-2">
        <div className="flex-1 min-w-0">
          <OneLineChips
            mode="pressed"
            label="Tim"
            value={filterTim}
            onChange={setFilterTim}
            items={TIM_ALL.map((t) => ({ value: t.value, label: t.label }))}
          />
        </div>
        <button
          type="button"
          onClick={() => setShowNonAktif((v) => !v)}
          aria-pressed={showNonAktif}
          className={`flex-none min-h-11 px-3 rounded-full font-body text-sm font-semibold whitespace-nowrap border transition ${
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
        <EmptyState message="Tidak ada karyawan." />
      ) : wide ? (
        <div className="mt-4 grid grid-cols-1 min-[1360px]:grid-cols-2 gap-4 items-start min-[1360px]:[&>:only-child]:col-span-2">
          {(twoColumns ? splitTeams(teams) : [teams]).map((part) => (
            <KaryawanTable
              key={part[0]?.[0]}
              byTim={part}
              onEdit={setEditTarget}
              onToggleAktif={handleToggleAktif}
            />
          ))}
        </div>
      ) : (
        <div>
          {teams.map(([tim, list]) => (
            <section key={tim}>
              <GroupLabel aside={`${list.length} orang`}>{timLabel(tim)}</GroupLabel>
              <RowList>
                {list.map((k) => (
                  <KaryawanCard
                    key={k.id}
                    k={k}
                    onEdit={setEditTarget}
                    onToggleAktif={handleToggleAktif}
                  />
                ))}
              </RowList>
            </section>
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
