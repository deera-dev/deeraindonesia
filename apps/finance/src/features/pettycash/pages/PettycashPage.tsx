import { Button } from "@deera/shared/components/aurum";
import { toast } from "@deera/shared/features/toast/hooks";
import { ArrowDown, ArrowUp, TriangleAlert } from "lucide-react";
import { useState } from "react";
import FinanceLayout from "../../../shared/components/FinanceLayout";
import { useConfirm } from "../../../shared/confirm/hooks";
import { errorText } from "../../../shared/lib/errors";
import { fmtRp, fmtTanggalPendek, localDateStr } from "../../../shared/lib/format";
import PettycashForm from "../components/PettycashForm";
import PettycashShareModal from "../components/PettycashShareModal";
import { useDeletePettycash, usePettycashAll } from "../hooks";
import type { Pettycash } from "../schema";

const chipCls = (active: boolean) =>
  `px-3 py-1.5 font-body text-[11px] tracking-[0.12em] uppercase border transition ${
    active
      ? "border-aurum-accent text-aurum-accent bg-aurum-accent-soft"
      : "border-aurum-border text-aurum-text-muted"
  }`;

export default function PettycashPage() {
  const [showForm, setShowForm] = useState(false);
  const [editTarget, setEditTarget] = useState<Pettycash | null>(null);
  const [showShare, setShowShare] = useState(false);
  const [filterJenis, setFilterJenis] = useState("semua");
  const [filterBulan, setFilterBulan] = useState(() => localDateStr().slice(0, 7));
  const [semuaBulan, setSemuaBulan] = useState(true);

  const { rows, saldo, loading, loadError } = usePettycashAll();
  const deletePettycash = useDeletePettycash();

  const askConfirm = useConfirm();

  async function handleDelete(id: string) {
    if (
      !(await askConfirm({
        title: "Hapus entri petty cash ini?",
        message: "Data yang dihapus tidak bisa dikembalikan.",
        confirmLabel: "Ya, Hapus",
        danger: true,
      }))
    )
      return;
    try {
      await deletePettycash(id);
      toast.success("Entri dihapus.");
    } catch (err) {
      toast.error(errorText("Entri petty cash belum terhapus.", err));
    }
  }

  const filtered = rows.filter((r) => {
    if (!semuaBulan && filterBulan && !r.tanggal?.startsWith(filterBulan)) return false;
    if (filterJenis !== "semua" && r.jenis !== filterJenis) return false;
    return true;
  });
  const periodeIsi = filtered
    .filter((r) => r.jenis === "isi")
    .reduce((s, r) => s + (r.jumlah || 0), 0);
  const periodeKeluar = filtered
    .filter((r) => r.jenis === "keluar")
    .reduce((s, r) => s + (r.jumlah || 0), 0);

  const headerAction = (
    <div className="flex gap-2">
      <Button
        variant="outline"
        size="sm"
        className="whitespace-nowrap"
        onClick={() => setShowShare(true)}
      >
        Bagikan
      </Button>
      <Button size="sm" className="whitespace-nowrap" onClick={() => setShowForm(true)}>
        + Catat
      </Button>
    </div>
  );

  return (
    <FinanceLayout title="Petty Cash" headerAction={headerAction}>
      <div className="bg-aurum-surface border-2 border-aurum-accent px-4 py-4 mb-4 text-center">
        <p className="font-body text-[10px] uppercase tracking-wide text-aurum-text-muted">
          Saldo Petty Cash Sekarang
        </p>
        <p
          className={`font-body tabular-nums text-2xl leading-none mt-1 ${saldo >= 0 ? "text-aurum-accent" : "text-aurum-danger"}`}
        >
          {fmtRp(saldo)}
        </p>
      </div>

      <div className="flex items-center gap-2 mb-2 flex-wrap" role="group" aria-label="Bulan">
        <button
          type="button"
          aria-pressed={semuaBulan}
          onClick={() => setSemuaBulan(true)}
          className={chipCls(semuaBulan)}
        >
          Semua bulan
        </button>
        <button
          type="button"
          aria-pressed={!semuaBulan}
          onClick={() => setSemuaBulan(false)}
          className={chipCls(!semuaBulan)}
        >
          Pilih bulan
        </button>
        {!semuaBulan && (
          <input
            type="month"
            aria-label="Bulan"
            value={filterBulan}
            onChange={(e) => setFilterBulan(e.target.value)}
            className="bg-aurum-surface border border-aurum-border text-aurum-text px-3 py-2 font-body text-sm outline-none focus:border-aurum-accent transition"
          />
        )}
      </div>

      <div className="flex items-center gap-2 mb-3 flex-wrap" role="group" aria-label="Jenis">
        {["semua", "isi", "keluar"].map((j) => (
          <button
            key={j}
            type="button"
            aria-pressed={filterJenis === j}
            onClick={() => setFilterJenis(j)}
            className={chipCls(filterJenis === j)}
          >
            {j === "isi" && (
              <ArrowDown className="inline w-3.5 h-3.5 mr-1 -mt-0.5" aria-hidden="true" />
            )}
            {j === "keluar" && (
              <ArrowUp className="inline w-3.5 h-3.5 mr-1 -mt-0.5" aria-hidden="true" />
            )}
            {j === "semua" ? "Semua" : j === "isi" ? "Isi Ulang" : "Pengeluaran"}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-2 gap-2 mb-4">
        <div className="bg-aurum-surface border border-aurum-border px-3 py-3 text-center">
          <p className="font-body text-[10px] uppercase tracking-wide text-aurum-text-muted">
            Isi Ulang ({semuaBulan ? "semua periode" : "periode ini"})
          </p>
          <p className="font-body tabular-nums text-aurum-success text-base leading-none mt-1">
            {fmtRp(periodeIsi)}
          </p>
        </div>
        <div className="bg-aurum-surface border border-aurum-border px-3 py-3 text-center">
          <p className="font-body text-[10px] uppercase tracking-wide text-aurum-text-muted">
            Pengeluaran ({semuaBulan ? "semua periode" : "periode ini"})
          </p>
          <p className="font-body tabular-nums text-aurum-danger text-base leading-none mt-1">
            {fmtRp(periodeKeluar)}
          </p>
        </div>
      </div>

      {loadError && (
        <div className="mb-4 px-4 py-3 bg-aurum-danger-soft border border-aurum-danger/30 text-aurum-danger text-sm font-body">
          <TriangleAlert
            className="inline w-3.5 h-3.5 mr-1 -mt-0.5 align-middle"
            aria-hidden="true"
          />
          {errorText("Petty cash belum bisa dimuat.", { message: loadError })}
        </div>
      )}
      {loading ? (
        <p className="text-sm text-aurum-text-muted text-center py-8">Memuat...</p>
      ) : filtered.length === 0 ? (
        <p className="text-sm text-aurum-text-muted text-center py-8">
          Tidak ada transaksi petty cash.
        </p>
      ) : (
        <div className="space-y-2 md:grid md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 md:gap-3 md:space-y-0">
          {filtered.map((r) => (
            <div key={r.id} className="bg-aurum-surface border border-aurum-border p-4">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="flex items-center gap-2 mb-0.5">
                    <span
                      className={`font-body text-[10px] tracking-[0.1em] uppercase ${r.jenis === "isi" ? "text-aurum-success" : "text-aurum-danger"}`}
                    >
                      {r.jenis === "isi" ? (
                        <ArrowDown className="inline w-3 h-3 mr-0.5 -mt-0.5" aria-hidden="true" />
                      ) : (
                        <ArrowUp className="inline w-3 h-3 mr-0.5 -mt-0.5" aria-hidden="true" />
                      )}
                      {r.jenis === "isi" ? "isi ulang" : "keluar"}
                    </span>
                    <span className="font-body text-[10px] text-aurum-text-muted/70 uppercase tracking-wide">
                      {r.kategori}
                    </span>
                  </div>
                  <p className="font-body text-sm text-aurum-text truncate">
                    {r.keterangan ?? "—"}
                  </p>
                  <p className="font-body text-xs text-aurum-text-muted mt-0.5">
                    {fmtTanggalPendek(r.tanggal)}
                  </p>
                </div>
                <div className="text-right shrink-0">
                  <p
                    className={`font-body tabular-nums text-base leading-none ${r.jenis === "isi" ? "text-aurum-success" : "text-aurum-danger"}`}
                  >
                    {r.jenis === "isi" ? "+" : "-"}
                    {fmtRp(r.jumlah)}
                  </p>
                  <div className="flex gap-2 mt-1 justify-end">
                    <Button variant="ghost" size="sm" onClick={() => setEditTarget(r)}>
                      Edit
                    </Button>
                    <Button variant="danger" size="sm" onClick={() => handleDelete(r.id)}>
                      Hapus
                    </Button>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {showForm && (
        <PettycashForm onClose={() => setShowForm(false)} onSave={() => setShowForm(false)} />
      )}
      {editTarget && (
        <PettycashForm
          initial={editTarget}
          onClose={() => setEditTarget(null)}
          onSave={() => setEditTarget(null)}
        />
      )}
      {showShare && (
        <PettycashShareModal rows={rows} saldo={saldo} onClose={() => setShowShare(false)} />
      )}
    </FinanceLayout>
  );
}
