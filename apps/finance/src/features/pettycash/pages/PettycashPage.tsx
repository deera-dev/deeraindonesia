import { Button, ChoiceChips, EmptyState, Figure } from "@deera/shared/components/aurum";
import { highlightRecord, useSearchTarget } from "@deera/shared/features/search/hooks";
import { toast } from "@deera/shared/features/toast/hooks";
import { DOCK_WIDTH, TABLE_WIDTH, useWideScreen } from "@deera/shared/hooks/useWideScreen";
import { useState } from "react";
import BarPage from "../../../shared/components/BarPage";
import FinanceLayout from "../../../shared/components/FinanceLayout";
import { useConfirm } from "../../../shared/confirm/hooks";
import { errorText } from "../../../shared/lib/errors";
import { fmtRp, localDateStr } from "../../../shared/lib/format";
import BulanPicker from "../components/BulanPicker";
import HariPettycash from "../components/HariPettycash";
import KasTable from "../components/KasTable";
import PettycashForm from "../components/PettycashForm";
import PettycashShareModal from "../components/PettycashShareModal";
import { useDeletePettycash, usePettycashAll } from "../hooks";
import type { Pettycash } from "../schema";
import { groupPerHari, namaBulan, sumJenis } from "../utils";

type Jenis = "isi" | "keluar";
type FilterJenis = "semua" | Jenis;

export default function PettycashPage() {
  const today = localDateStr();
  /** The summary has its own column, so the buttons fit there and need no bar. */
  const sideColumn = useWideScreen(TABLE_WIDTH);
  const table = useWideScreen(DOCK_WIDTH);
  const [form, setForm] = useState<Pettycash | Jenis | null>(null);
  const [showShare, setShowShare] = useState(false);
  const [filterJenis, setFilterJenis] = useState<FilterJenis>("semua");
  /** null shows every month. */
  const [bulan, setBulan] = useState<string | null>(null);

  useSearchTarget("/pettycash", ({ open, create }) => {
    if (create) setForm("keluar");
    if (!open) return;
    setFilterJenis("semua");
    setBulan(null);
    highlightRecord(open);
  });

  const { rows, saldo, loading, loadError } = usePettycashAll();
  const deletePettycash = useDeletePettycash();
  const askConfirm = useConfirm();

  async function handleDelete(id: string) {
    const ok = await askConfirm({
      title: "Hapus entri kas ini?",
      confirmLabel: "Ya, Hapus",
      danger: true,
    });
    if (!ok) return;
    try {
      await deletePettycash(id);
      toast.success("Entri dihapus.");
    } catch (err) {
      toast.error(errorText("Entri kas belum terhapus.", err));
    }
  }

  const sumMonth = bulan ?? today.slice(0, 7);
  const inSumMonth = rows.filter((r) => r.tanggal?.startsWith(sumMonth));
  const shown = (bulan ? inSumMonth : rows).filter(
    (r) => filterJenis === "semua" || r.jenis === filterJenis,
  );
  const editing = form !== null && typeof form === "object" ? form : null;

  return (
    <FinanceLayout
      title="Kas"
      headerAction={
        <Button variant="outline" size="sm" onClick={() => setShowShare(true)}>
          Bagikan
        </Button>
      }
    >
      <BarPage
        bar={
          !sideColumn && (
            <>
              <Button variant="outline" className="!flex-none !px-3" onClick={() => setForm("isi")}>
                + Isi saldo
              </Button>
              <Button variant="highlight" className="!px-2.5" onClick={() => setForm("keluar")}>
                Catat pengeluaran
              </Button>
            </>
          )
        }
      >
        <div className="grid grid-cols-1 gap-3 lg:grid-cols-[300px_minmax(0,1fr)] lg:gap-6 min-[1360px]:grid-cols-[340px_minmax(0,1fr)] min-[1360px]:gap-8 items-start">
          <div className="space-y-3 lg:sticky lg:top-20">
            <Figure
              label="Saldo"
              value={fmtRp(saldo)}
              highlight={saldo >= 0}
              tone={saldo >= 0 ? "default" : "danger"}
              note={`${namaBulan(sumMonth)}: keluar ${fmtRp(sumJenis(inSumMonth, "keluar"))}, isi ${fmtRp(sumJenis(inSumMonth, "isi"))}`}
            />
            {sideColumn && (
              <div className="grid grid-cols-[auto_minmax(0,1fr)] gap-2">
                <Button variant="outline" onClick={() => setForm("isi")}>
                  + Isi saldo
                </Button>
                <Button variant="highlight" onClick={() => setForm("keluar")}>
                  Catat pengeluaran
                </Button>
              </div>
            )}
            <BulanPicker value={bulan} current={today.slice(0, 7)} onChange={setBulan} />
            <ChoiceChips
              label="Jenis transaksi"
              hideLabel
              options={[
                { value: "semua", label: "Semua" },
                { value: "keluar", label: "Keluar" },
                { value: "isi", label: "Isi saldo" },
              ]}
              value={[filterJenis]}
              onToggle={setFilterJenis}
            />
          </div>

          <div className="min-w-0">
            {loadError && (
              <p
                role="alert"
                className="mb-3 rounded-[22px] bg-aurum-danger-soft px-4 py-3 font-body text-sm font-semibold text-aurum-danger"
              >
                {errorText("Kas belum bisa dimuat.", { message: loadError })}
              </p>
            )}
            {loading ? (
              <p className="py-8 text-center font-body text-sm text-aurum-text-muted">Memuat...</p>
            ) : shown.length === 0 ? (
              <EmptyState message="Tidak ada transaksi kas." />
            ) : table ? (
              <KasTable rows={shown} today={today} onOpen={setForm} />
            ) : (
              groupPerHari(shown).map((hari) => (
                <HariPettycash key={hari.tanggal} hari={hari} today={today} onOpen={setForm} />
              ))
            )}
          </div>
        </div>
      </BarPage>

      {form && (
        <PettycashForm
          initial={editing}
          jenis={typeof form === "string" ? form : undefined}
          rows={rows}
          onClose={() => setForm(null)}
          onSave={() => setForm(null)}
          onDelete={
            editing
              ? () => {
                  setForm(null);
                  void handleDelete(editing.id);
                }
              : undefined
          }
        />
      )}
      {showShare && (
        <PettycashShareModal rows={rows} saldo={saldo} onClose={() => setShowShare(false)} />
      )}
    </FinanceLayout>
  );
}
