import { useBackButtonClose } from "@deera/shared/hooks/useBackButtonClose";
import { useEffect, useState } from "react";
import { detectDupes, useMergeDupes } from "../hooks";
import type { BahanTable, DupeGroup } from "../schema";
import { fmtDateShort, fmtRp } from "../utils";

export default function MergeDupeModal({
  table,
  onClose,
}: {
  table: BahanTable;
  onClose: () => void;
}) {
  useBackButtonClose(true, onClose);
  const [step, setStep] = useState<"loading" | "result" | "done">("loading");
  const [groups, setGroups] = useState<DupeGroup[]>([]);
  const [merging, setMerging] = useState(false);
  const mergeDupes = useMergeDupes(table);

  useEffect(() => {
    let active = true;
    detectDupes(table).then((dupes) => {
      if (!active) return;
      setGroups(dupes);
      setStep("result");
    });
    return () => {
      active = false;
    };
  }, [table]);

  async function handleMergeAll() {
    if (merging || groups.length === 0) return;
    setMerging(true);
    const errors = await mergeDupes(groups);
    setMerging(false);
    if (errors > 0) {
      setStep("result");
    } else {
      setStep("done");
    }
  }

  const isPinjam = table === "bahan_pinjam";
  const tableLabel = isPinjam ? "Bahan Pinjam" : "Pembelian Bahan";
  const totalDupes = groups.reduce((s, g) => s + g.length - 1, 0);

  return (
    <div className="fixed inset-0 z-50 flex items-end md:items-center justify-center bg-black/60 backdrop-blur-sm">
      <div className="absolute inset-0" onClick={onClose} />
      <div className="relative bg-aurum-surface w-full max-w-lg h-[100dvh] md:h-auto md:max-h-[90dvh] flex flex-col border-t-2 md:border-2 border-aurum-border shadow-xl">
        <div className="flex items-center justify-between px-4 py-4 border-b border-aurum-border shrink-0">
          <h2 className="font-body text-sm text-aurum-text">Gabung Duplikat · {tableLabel}</h2>
          <button
            aria-label="Tutup"
            onClick={onClose}
            className="text-aurum-text-muted hover:text-aurum-text transition text-xl leading-none"
          >
            ×
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {step === "loading" && (
            <p className="text-sm text-aurum-text-muted text-center py-8">Mendeteksi duplikat...</p>
          )}

          {step === "done" && (
            <div className="flex flex-col items-center py-10 space-y-3">
              <div className="w-12 h-12 rounded-full bg-aurum-success-soft flex items-center justify-center">
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.5"
                  className="w-6 h-6 text-aurum-success"
                >
                  <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                </svg>
              </div>
              <p className="text-sm font-semibold text-aurum-text">Penggabungan berhasil!</p>
              <p className="text-xs text-aurum-text-muted text-center">
                {totalDupes} entri duplikat berhasil digabung.
              </p>
              <button
                onClick={onClose}
                className="mt-2 px-6 py-2.5 bg-aurum-accent hover:bg-aurum-accent-hover text-aurum-on-accent text-sm font-body transition"
              >
                Tutup
              </button>
            </div>
          )}

          {step === "result" && groups.length === 0 && (
            <div className="flex flex-col items-center py-10 space-y-3">
              <div className="w-12 h-12 rounded-full bg-aurum-surface-raised border-2 border-aurum-border flex items-center justify-center">
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  className="w-6 h-6 text-aurum-text-muted/70"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"
                  />
                </svg>
              </div>
              <p className="text-sm font-semibold text-aurum-text">Tidak ada duplikat ditemukan</p>
              <p className="text-xs text-aurum-text-muted">
                Semua entri {tableLabel.toLowerCase()} sudah unik.
              </p>
            </div>
          )}

          {step === "result" && groups.length > 0 && (
            <>
              <div className="bg-aurum-warning-soft border border-aurum-warning/30 px-4 py-3 rounded-sm">
                <p className="text-sm text-aurum-warning font-semibold">
                  {groups.length} grup duplikat ditemukan
                </p>
                <p className="text-xs text-aurum-warning mt-0.5">
                  {totalDupes} entri akan dihapus — qty & total akan digabung ke entri pertama.
                </p>
              </div>

              <div className="space-y-3">
                {groups.map((group, gi) => {
                  const first = group[0];
                  if (!first) return null;
                  const totalJumlah = group.reduce((s, r) => s + Number(r.jumlah ?? 0), 0);
                  return (
                    <div key={gi} className="border-2 border-aurum-warning/30 bg-aurum-surface">
                      <div className="px-4 py-2.5 border-b border-aurum-border bg-aurum-warning/50 flex items-center justify-between">
                        <div>
                          <p className="text-sm font-semibold text-aurum-text">
                            {first.nama_bahan}
                          </p>
                          <p className="text-xs text-aurum-text-muted">
                            {first.kode_bahan ? `Kode: ${first.kode_bahan} · ` : ""}
                            {fmtDateShort(first.tanggal)} · {first.satuan}
                          </p>
                        </div>
                        <div className="text-right shrink-0">
                          <p className="text-xs text-aurum-warning font-semibold">
                            {group.length} entri
                          </p>
                          <p className="text-xs text-aurum-text-muted">
                            → {totalJumlah} {first.satuan}
                          </p>
                        </div>
                      </div>
                      <div className="divide-y divide-aurum-border">
                        {group.map((row, ri) => (
                          <div
                            key={row.id}
                            className={`flex items-center justify-between px-4 py-2 text-xs ${ri === 0 ? "bg-aurum-success/60" : "text-aurum-text-muted"}`}
                          >
                            <span>
                              {ri === 0 ? (
                                <span className="text-aurum-success font-semibold mr-1.5">
                                  [SIMPAN]
                                </span>
                              ) : (
                                <span className="text-aurum-danger font-semibold mr-1.5">
                                  [HAPUS]
                                </span>
                              )}
                              {row.jumlah} {row.satuan}
                            </span>
                            <span>{fmtRp(row.total_harga)}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>
            </>
          )}
        </div>

        {step === "result" && groups.length > 0 && (
          <div className="shrink-0 px-4 py-4 border-t border-aurum-border flex gap-2">
            <button
              onClick={onClose}
              className="flex-1 py-3 font-body text-sm border-2 border-aurum-border text-aurum-text transition hover:border-aurum-text"
            >
              Batal
            </button>
            <button
              onClick={handleMergeAll}
              disabled={merging}
              className="flex-1 py-3 font-body text-sm text-aurum-on-accent bg-aurum-accent hover:bg-aurum-accent-hover disabled:opacity-50 transition"
            >
              {merging ? "Menggabungkan..." : `Gabung ${groups.length} Grup`}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
