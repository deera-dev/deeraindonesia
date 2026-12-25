import { Button, Modal } from "@deera/shared/components/aurum";
import { useAuth } from "@deera/shared/features/auth/hooks";
import { toast } from "@deera/shared/features/toast/hooks";
import { Check, TriangleAlert } from "lucide-react";
import { useEffect, useState } from "react";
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
  isReconciliationRowValid,
  newManualReconciliationRow,
  recalcReconciliationRow,
  resolveSizeOptions,
  resolveWarnaOptions,
} from "../utils";
import { AutoKodeSummary } from "./AutoKodeSummary";

interface RowEditorProps {
  row: ReconciliationRow;
  sizeOptions: string[];
  warnaOptions: string[];
  editable: boolean;
  invalid: boolean;
  onChange: (row: ReconciliationRow) => void;
  onRemove: (() => void) | null;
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
  const [qtyDraft, setQtyDraft] = useState(row.cardId ? String(row.qtyKartu) : "");

  function handleQtyChange(raw: string) {
    setQtyDraft(raw);
    onChange({ ...row, qtyKartu: raw === "" ? 0 : raw });
  }

  return (
    <div
      className={`bg-aurum-surface-raised p-2.5 space-y-2 ${invalid ? "border border-aurum-danger/50" : ""}`}
    >
      {invalid && (
        <p className="text-[11px] text-aurum-danger leading-snug">
          <TriangleAlert
            className="inline w-3.5 h-3.5 mr-1 -mt-0.5 align-middle"
            aria-hidden="true"
          />
          Ukuran/warna kartu ini sudah tidak ada di daftar produk sekarang (kemungkinan sudah
          diedit). Pilih yang benar sebelum konfirmasi.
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
        <input
          type="number"
          min="0"
          value={qtyDraft}
          onChange={(e) => handleQtyChange(e.target.value)}
          placeholder={String(row.qtyKartuPlaceholder ?? 0)}
          className={inputCls}
        />
      </div>
      <div className="grid grid-cols-3 gap-1 text-[11px] text-aurum-text-muted border-t border-aurum-border pt-1.5">
        <span>
          Stok saat ini: <b className="text-aurum-text">{row.stokSaatIni}</b>
        </span>
        <span>
          Sudah terjual: <b className="text-aurum-text">{row.terjualSaatIni}</b>
        </span>
        <span>
          → Tambah Gudang: <b className="text-aurum-accent">{row.qtyDitambahkan}</b>
        </span>
      </div>
      {onRemove && (
        <button
          type="button"
          onClick={onRemove}
          className="text-[11px] font-body text-aurum-danger hover:text-aurum-danger transition"
        >
          − Hapus baris
        </button>
      )}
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

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const result = await loadReconciliation(items);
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

  function updateRow(kode: string, index: number, nextRow: ReconciliationRow) {
    setKodeStates((prev) => {
      const state = prev[kode]!;
      const recalced = recalcReconciliationRow(nextRow, state.soldRows, state.stokRows);
      const rows = state.rows.map((r, i) => (i === index ? recalced : r));
      return { ...prev, [kode]: { ...state, rows } };
    });
  }

  function addManualRow(kode: string) {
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
        row = recalcReconciliationRow(row, state.soldRows, state.stokRows);
      }
      return { ...prev, [kode]: { ...state, rows: [...state.rows, row] } };
    });
  }

  function removeRow(kode: string, index: number) {
    setKodeStates((prev) => {
      const state = prev[kode]!;
      return { ...prev, [kode]: { ...state, rows: state.rows.filter((_, i) => i !== index) } };
    });
  }

  async function handleConfirm() {
    if (produkList.length > 0) {
      const kodeBermasalah = Object.values(kodeStates)
        .filter((s) => {
          const produk = produkList.find((p) => p.kode === s.kode);
          return s.rows.some((r) => r.size && r.warna && !isReconciliationRowValid(r, produk));
        })
        .map((s) => s.kode);
      if (kodeBermasalah.length > 0) {
        toast.error(
          `Perbaiki dulu ukuran/warna yang sudah tidak ada di produk: ${kodeBermasalah.join(", ")}`,
        );
        return;
      }
    }
    const rows = Object.values(kodeStates).flatMap((s) => s.rows.filter((r) => r.size && r.warna));
    try {
      const hasil = await apply({
        rows: rows as StockIntakeRow[],
        gajianFinishingId,
        userEmail: user?.email,
        userName: user?.user_metadata?.full_name ?? user?.email,
      });
      const dilewati = hasil?.dilewati ?? 0;
      toast.success(
        dilewati > 0
          ? `Stok Gudang disinkronkan (+${hasil.ditambahkan} pcs). ${dilewati} baris sudah pernah masuk stok, dilewati.`
          : `Stok Gudang disinkronkan (+${hasil?.ditambahkan ?? 0} pcs).`,
      );
      onClose();
    } catch (err) {
      toast.error(errorText("Stok belum diperbarui.", err));
    }
  }

  const totalTambah = Object.values(kodeStates).reduce(
    (s, state) => s + state.rows.reduce((a, r) => a + (Number(r.qtyDitambahkan) || 0), 0),
    0,
  );

  function hasInvalidRow(state: KodeReconciliation) {
    if (produkList.length === 0) return false;
    const produk = produkList.find((p) => p.kode === state.kode);
    return state.rows.some((r) => r.size && r.warna && !isReconciliationRowValid(r, produk));
  }

  const sortedStates = Object.values(kodeStates).sort(
    (a, b) => Number(b.mismatch) - Number(a.mismatch),
  );
  const perluCekCount = sortedStates.filter((st) => st.mismatch || hasInvalidRow(st)).length;
  const cocokCount = sortedStates.length - perluCekCount;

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
            disabled={applying || loading}
          >
            {applying ? "Menyimpan..." : "Masukkan Sekarang"}
          </Button>
        </>
      }
    >
      <div className="space-y-5">
        <p className="text-xs text-aurum-text-muted">
          Breakdown size/warna diambil otomatis dari kartu Jahit. Kode yang totalnya cocok dengan
          Finance langsung siap; cukup cek kode yang ditandai perlu dicek.
        </p>

        {loading ? (
          <p className="text-sm text-aurum-text-muted text-center py-8">Memuat rekonsiliasi...</p>
        ) : (
          <>
            <div className="flex flex-wrap gap-2 text-[11px]">
              <span className="px-2 py-1 bg-aurum-success/10 text-aurum-success border border-aurum-success/30">
                <Check
                  className="inline w-3.5 h-3.5 mr-1 -mt-0.5 align-middle"
                  aria-hidden="true"
                />
                {cocokCount} kode cocok otomatis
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
            {sortedStates.map((state) => {
              const produk = produkList.find((p) => p.kode === state.kode);
              const sizeOptions = resolveSizeOptions(produk);
              const warnaOptions = resolveWarnaOptions(produk);
              const invalidRow = (r: ReconciliationRow) =>
                produkList.length > 0 && !isReconciliationRowValid(r, produk);
              const kodeInvalid = hasInvalidRow(state);
              if (!state.mismatch && !kodeInvalid && !expanded[state.kode as string]) {
                return (
                  <AutoKodeSummary
                    key={state.kode}
                    state={state}
                    onEdit={() =>
                      setExpanded((prev) => ({ ...prev, [state.kode as string]: true }))
                    }
                  />
                );
              }
              return (
                <div key={state.kode} className="space-y-2">
                  <div className="flex items-center justify-between">
                    <p className="font-semibold text-sm text-aurum-text">
                      {state.kode} — {state.nama}
                    </p>
                    <p className="text-xs text-aurum-text-muted">
                      Finance: {state.jumlahFinance} pcs
                    </p>
                  </div>
                  {state.mismatch && (
                    <div className="bg-aurum-warning/10 border border-aurum-warning/30 px-2.5 py-2">
                      <p className="text-[11px] text-aurum-warning leading-snug">
                        <TriangleAlert
                          className="inline w-3.5 h-3.5 mr-1 -mt-0.5 align-middle"
                          aria-hidden="true"
                        />
                        {state.cardsSum > 0
                          ? `Kartu Jahit untuk kode ini totalnya ${state.cardsSum} pcs, beda dengan catatan Finance (${state.jumlahFinance} pcs). Cek/koreksi baris di bawah.`
                          : `Tidak ada kartu Jahit untuk kode ini. Isi baris di bawah secara manual (${state.jumlahFinance} pcs menurut Finance).`}
                      </p>
                    </div>
                  )}
                  {kodeInvalid && (
                    <div className="bg-aurum-danger/10 border border-aurum-danger/30 px-2.5 py-2">
                      <p className="text-[11px] text-aurum-danger leading-snug">
                        <TriangleAlert
                          className="inline w-3.5 h-3.5 mr-1 -mt-0.5 align-middle"
                          aria-hidden="true"
                        />
                        Ada baris yang ukuran/warnanya sudah tidak ada di daftar produk kode ini
                        (kemungkinan produknya sudah diedit sejak kartu dibuat). Koreksi dulu di
                        baris yang ditandai sebelum bisa konfirmasi.
                      </p>
                    </div>
                  )}
                  <div className="space-y-2">
                    {state.rows.map((row, i) => (
                      <RowEditor
                        key={i}
                        row={row}
                        sizeOptions={sizeOptions}
                        warnaOptions={warnaOptions}
                        editable={!row.cardId || invalidRow(row)}
                        invalid={invalidRow(row)}
                        onChange={(next) => updateRow(state.kode as string, i, next)}
                        onRemove={!row.cardId ? () => removeRow(state.kode as string, i) : null}
                      />
                    ))}
                  </div>
                  <button
                    type="button"
                    onClick={() => addManualRow(state.kode as string)}
                    className="font-body text-xs tracking-[0.12em] uppercase text-aurum-accent hover:text-aurum-accent transition"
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
          </p>
        )}
      </div>
    </Modal>
  );
}
