import { Button, Modal, NumberField } from "@deera/shared/components/aurum";
import { useAuth } from "@deera/shared/features/auth/hooks";
import { toast } from "@deera/shared/features/toast/hooks";
import { Check, TriangleAlert } from "lucide-react";
import { useEffect, useState } from "react";
import InfoTip from "../../../shared/components/InfoTip";
import { errorText } from "../../../shared/lib/errors";
import { inputCls, labelCls } from "../../../shared/lib/format";
import {
  useApplyFinishingStockIntake,
  useLoadFinishingReconciliation,
  useProdukList,
} from "../hooks";
import type {
  FinishingItem,
  KodeReconciliation,
  ReconciliationRow,
  StockIntakeRow,
} from "../schema";
import {
  autoSelectIfSingle,
  checkIntake,
  isReconciliationRowValid,
  newManualReconciliationRow,
  recalcReconciliationRow,
  resolveSizeOptions,
  resolveWarnaOptions,
} from "../utils";
import { AutoKodeSummary } from "./AutoKodeSummary";
import { fromBatchText, gudangChange } from "./gudangText";

interface RowEditorProps {
  row: ReconciliationRow;
  sizeOptions: string[];
  warnaOptions: string[];
  editable: boolean;
  invalid: boolean;
  onChange: (row: ReconciliationRow) => void;
  onRemove: () => void;
}

function RowEditor({
  row,
  sizeOptions,
  warnaOptions,
  editable,
  invalid,
  onChange,
  onRemove,
}: RowEditorProps) {
  const [qtyDraft, setQtyDraft] = useState(
    row.cardId || row.cmtKirimId ? String(row.qtyKartu) : "",
  );

  function handleQtyChange(raw: string) {
    setQtyDraft(raw);
    onChange({ ...row, qtyKartu: raw === "" ? 0 : raw });
  }

  return (
    <div
      className={`bg-aurum-surface-raised p-2.5 space-y-2 ${invalid ? "border border-aurum-danger/50" : ""}`}
    >
      {invalid && (
        <p className="text-sm text-aurum-danger leading-snug">
          <TriangleAlert
            className="inline w-3.5 h-3.5 mr-1 -mt-0.5 align-middle"
            aria-hidden="true"
          />
          Ukuran/warna ini sudah tidak ada di produk. Pilih yang benar.
        </p>
      )}
      <div className="grid grid-cols-2 gap-2">
        <div className="space-y-1">
          <label className={labelCls}>Ukuran</label>
          {editable ? (
            <select
              value={row.size}
              onChange={(e) => onChange({ ...row, size: e.target.value })}
              className={inputCls}
            >
              <option value="">— Pilih —</option>
              {sizeOptions.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          ) : (
            <p className="text-sm text-aurum-text py-2">{row.size}</p>
          )}
        </div>
        <div className="space-y-1">
          <label className={labelCls}>Warna</label>
          {editable ? (
            <select
              value={row.warna}
              onChange={(e) => onChange({ ...row, warna: e.target.value })}
              className={inputCls}
            >
              <option value="">— Pilih —</option>
              {warnaOptions.map((w) => (
                <option key={w} value={w}>
                  {w === "_" ? "(tanpa warna)" : w}
                </option>
              ))}
            </select>
          ) : (
            <p className="text-sm text-aurum-text py-2">
              {row.warna === "_" ? "(tanpa warna)" : row.warna}
            </p>
          )}
        </div>
      </div>
      <div className="space-y-1">
        <label className={labelCls}>Qty Kartu (pcs)</label>
        <NumberField
          kind="integer"
          min={0}
          value={qtyDraft}
          onChange={handleQtyChange}
          placeholder={String(row.qtyKartuPlaceholder ?? 0)}
          className={inputCls}
        />
      </div>
      <div className="grid grid-cols-3 gap-1 text-sm text-aurum-text-muted border-t border-aurum-border pt-1.5">
        <span>
          Stok saat ini: <b className="text-aurum-text">{row.stokSaatIni}</b>
        </span>
        <span>
          Terjual/dikirim: <b className="text-aurum-text">{row.terjualSaatIni}</b>
        </span>
        <span>
          → {row.qtyDitambahkan < 0 ? "Kurangi" : "Tambah"} Gudang:{" "}
          <b className="text-aurum-accent">{Math.abs(row.qtyDitambahkan)}</b>
        </span>
      </div>
      {row.fromBatch && (
        <p className="text-sm text-aurum-text-muted leading-snug">{fromBatchText(row.fromBatch)}</p>
      )}
      <button
        type="button"
        onClick={onRemove}
        className="text-sm font-body text-aurum-danger hover:text-aurum-danger transition"
      >
        − Hapus baris
      </button>
    </div>
  );
}

interface FinishingStockModalProps {
  items: FinishingItem[];
  gajianFinishingId: string | null;
  onClose: () => void;
}

export default function FinishingStockModal({
  items,
  gajianFinishingId,
  onClose,
}: FinishingStockModalProps) {
  const { user } = useAuth();
  const { produkList } = useProdukList();
  const loadReconciliation = useLoadFinishingReconciliation();
  const { apply, applying } = useApplyFinishingStockIntake();

  const [loading, setLoading] = useState(true);
  const [kodeStates, setKodeStates] = useState<Record<string, KodeReconciliation>>({});
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});
  const [rusak, setRusak] = useState<Record<string, number>>({});

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const result = await loadReconciliation(items, gajianFinishingId);
        if (!cancelled) setKodeStates(result);
      } catch (err) {
        if (!cancelled) toast.error(errorText("Data stok finishing belum bisa dimuat.", err));
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function keepOpen(kode: string) {
    setExpanded((prev) => ({ ...prev, [kode]: true }));
  }

  function updateRow(kode: string, index: number, nextRow: ReconciliationRow) {
    keepOpen(kode);
    setKodeStates((prev) => {
      const state = prev[kode]!;
      const recalced = recalcReconciliationRow(
        nextRow,
        state.soldRows,
        state.stokRows,
        state.batchStock,
      );
      const rows = state.rows.map((r, i) => (i === index ? recalced : r));
      return { ...prev, [kode]: { ...state, rows } };
    });
  }

  function addManualRow(kode: string) {
    keepOpen(kode);
    const produk = produkList.find((p) => p.kode === kode);
    const sizeOptions = resolveSizeOptions(produk);
    const warnaOptions = resolveWarnaOptions(produk);

    setKodeStates((prev) => {
      const state = prev[kode]!;
      let row = newManualReconciliationRow(kode, {
        size: autoSelectIfSingle(sizeOptions),
        warna: autoSelectIfSingle(warnaOptions),
      });
      if (row.size && row.warna) {
        row = recalcReconciliationRow(row, state.soldRows, state.stokRows, state.batchStock);
      }
      return { ...prev, [kode]: { ...state, rows: [...state.rows, row] } };
    });
  }

  function removeRow(kode: string, index: number) {
    keepOpen(kode);
    setKodeStates((prev) => {
      const state = prev[kode]!;
      return { ...prev, [kode]: { ...state, rows: state.rows.filter((_, i) => i !== index) } };
    });
  }

  async function handleConfirm() {
    const rows = siap.flatMap((c) => c.state.rows.filter((r) => r.size && r.warna));
    try {
      const hasil = await apply({
        rows: rows as StockIntakeRow[],
        gajianFinishingId,
        userEmail: user?.email,
        userName: user?.user_metadata?.full_name ?? user?.email,
      });
      const dilewati = hasil?.dilewati ?? 0;
      const ubah = gudangChange(hasil?.ditambahkan ?? 0, hasil?.dikurangi ?? 0);
      toast.success(
        dilewati > 0
          ? `Stok Gudang disinkronkan (${ubah} pcs). ${dilewati} baris sudah pernah masuk stok, dilewati.`
          : `Stok Gudang disinkronkan (${ubah} pcs).`,
      );
      onClose();
    } catch (err) {
      toast.error(errorText("Stok belum diperbarui.", err));
    }
  }

  const checks = Object.values(kodeStates)
    .map((state) => {
      const produk = produkList.find((p) => p.kode === state.kode);
      const check = checkIntake(state, produk, produkList.length > 0);
      const oke =
        check.status === "ok" ||
        check.status === "none" ||
        (check.status === "short" && rusak[state.kode as string] === check.kurang);
      return { state, produk, check, oke };
    })
    .sort((a, b) => Number(b.state.mismatch) - Number(a.state.mismatch));
  const siap = checks.filter((c) => c.oke);
  const perluCekCount = checks.length - siap.length;
  const totalTambah = siap.reduce((s, c) => s + c.check.tambah, 0);
  const totalKeluar = siap.reduce((s, c) => s + c.check.keluar, 0);

  return (
    <Modal
      open
      title="Masukkan ke Stok Gudang"
      onClose={onClose}
      size="wide"
      footer={
        <>
          <Button variant="outline" className="flex-1" onClick={onClose} disabled={applying}>
            Batal
          </Button>
          <Button
            className="flex-1"
            onClick={handleConfirm}
            loading={applying}
            disabled={applying || loading || siap.length === 0}
          >
            {applying
              ? "Menyimpan..."
              : perluCekCount > 0 && siap.length > 0
                ? `Masukkan ${siap.length} kode`
                : "Masukkan Sekarang"}
          </Button>
        </>
      }
    >
      <div className="space-y-5">
        <InfoTip title="Ukuran & warna diambil dari kartu Jahit.">
          Produksi baru sudah masuk Gudang sejak dicatat, jadi di sini cuma dicocokkan, tidak
          ditambah lagi. Kode yang totalnya cocok dengan finishing langsung siap. Kode yang ditandai
          tidak ikut masuk sampai jumlahnya pas.
        </InfoTip>

        {loading ? (
          <p className="text-sm text-aurum-text-muted text-center py-8">Memuat rekonsiliasi...</p>
        ) : (
          <>
            <div className="flex flex-wrap gap-2 text-sm">
              <span className="px-2 py-1 bg-aurum-success/10 text-aurum-success border border-aurum-success/30">
                <Check
                  className="inline w-3.5 h-3.5 mr-1 -mt-0.5 align-middle"
                  aria-hidden="true"
                />
                {siap.length} kode siap
              </span>
              {perluCekCount > 0 && (
                <span className="px-2 py-1 bg-aurum-warning/10 text-aurum-warning border border-aurum-warning/30">
                  <TriangleAlert
                    className="inline w-3.5 h-3.5 mr-1 -mt-0.5 align-middle"
                    aria-hidden="true"
                  />
                  {perluCekCount} kode perlu dicek
                </span>
              )}
            </div>
            {checks.map(({ state, produk, check, oke }) => {
              const kode = state.kode as string;
              const sizeOptions = resolveSizeOptions(produk);
              const warnaOptions = resolveWarnaOptions(produk);
              const invalidRow = (r: ReconciliationRow) =>
                produkList.length > 0 && !isReconciliationRowValid(r, produk);
              if (oke && check.status !== "short" && !expanded[kode]) {
                return <AutoKodeSummary key={kode} state={state} onEdit={() => keepOpen(kode)} />;
              }
              return (
                <div key={kode} className="space-y-2">
                  <div className="flex items-center justify-between">
                    <p className="font-semibold text-sm text-aurum-text">{kode}</p>
                    <p className="text-sm text-aurum-text-muted">
                      Finishing: {state.jumlahFinance} pcs
                    </p>
                  </div>
                  {(check.status === "blocked" || check.status === "empty") && (
                    <p
                      className={`px-2.5 py-2 text-sm leading-snug border ${
                        check.status === "blocked"
                          ? "bg-aurum-danger/10 border-aurum-danger/30 text-aurum-danger"
                          : "bg-aurum-warning/10 border-aurum-warning/30 text-aurum-warning"
                      }`}
                    >
                      <TriangleAlert
                        className="inline w-3.5 h-3.5 mr-1 -mt-0.5 align-middle"
                        aria-hidden="true"
                      />
                      {check.status === "blocked"
                        ? check.alasan
                        : `Tidak ada kartu Jahit. Isi ${state.jumlahFinance - (state.loggedHere ?? 0)} pcs di bawah.`}
                    </p>
                  )}
                  {check.status === "short" && (
                    <label className="flex items-start gap-2.5 px-2.5 py-2 min-h-11 text-sm leading-snug bg-aurum-warning/10 border border-aurum-warning/30 text-aurum-text">
                      <input
                        type="checkbox"
                        className="mt-0.5 w-5 h-5 shrink-0"
                        checked={oke}
                        onChange={(e) =>
                          setRusak((prev) => ({
                            ...prev,
                            [kode]: e.target.checked ? check.kurang : 0,
                          }))
                        }
                      />
                      <span>
                        Kurang {check.kurang} pcs dari finishing. Centang kalau {check.kurang} pcs
                        itu rusak atau hilang, jadi tidak masuk stok.
                      </span>
                    </label>
                  )}
                  <div className="space-y-2 lg:space-y-0 lg:grid lg:grid-cols-2 lg:gap-2 lg:items-start">
                    {state.rows.map((row, i) => (
                      <RowEditor
                        key={row.cardId ?? row.cmtKirimId ?? `manual-${i}`}
                        row={row}
                        sizeOptions={sizeOptions}
                        warnaOptions={warnaOptions}
                        editable={!(row.cardId || row.cmtKirimId) || invalidRow(row)}
                        invalid={invalidRow(row)}
                        onChange={(next) => updateRow(kode, i, next)}
                        onRemove={() => removeRow(kode, i)}
                      />
                    ))}
                  </div>
                  <button
                    type="button"
                    onClick={() => addManualRow(kode)}
                    className="font-body text-sm text-aurum-accent hover:text-aurum-accent transition"
                  >
                    + Tambah baris manual
                  </button>
                </div>
              );
            })}
          </>
        )}

        {!loading && (
          <p className="text-sm font-semibold text-aurum-text text-right border-t border-aurum-border pt-3">
            Total tambah ke Gudang: <span className="text-aurum-accent">{totalTambah} pcs</span>
            {totalKeluar > 0 && (
              <span className="block">
                Dikurangi dari Gudang: <span className="text-aurum-accent">{totalKeluar} pcs</span>
              </span>
            )}
          </p>
        )}
      </div>
    </Modal>
  );
}
