import { useBackButtonClose } from "@deera/shared/hooks/useBackButtonClose";
import { useMemo, useState } from "react";
import { usePelangganList } from "../../pelanggan";
import type { Pelanggan } from "../../pelanggan/schema";
import { isPenerimaLengkap } from "../utils";

export default function DaftarPenerimaModal({
  onPick,
  onClose,
}: {
  onPick: (pelanggan: Pelanggan) => void;
  onClose: () => void;
}) {
  useBackButtonClose(true, onClose);
  const { pelanggan, loading } = usePelangganList();
  const [query, setQuery] = useState("");

  const daftarLengkap = useMemo(() => {
    const lengkap = (pelanggan ?? []).filter(isPenerimaLengkap);
    const q = query.trim().toLowerCase();
    if (!q) return lengkap;
    return lengkap.filter((p) =>
      [p.nama, p.no_hp, p.ekspedisi_biasa].some((v) => (v ?? "").toLowerCase().includes(q)),
    );
  }, [pelanggan, query]);

  return (
    <div className="fixed inset-0 z-50 flex items-end md:items-center justify-center bg-black/60 backdrop-blur-sm">
      <div className="absolute inset-0" onClick={onClose} />

      <div className="relative bg-skin-card w-full max-w-lg h-[100dvh] md:h-auto md:max-h-[90dvh] flex flex-col border-t-2 md:border-2 border-skin-bdr shadow-xl">
        <div className="flex items-center justify-between px-4 py-4 border-b border-skin-bdr-lt flex-shrink-0">
          <div>
            <h2 className="font-headline text-skin-accent-text text-lg">Daftar Penerima</h2>
            <p className="text-[11px] text-skin-text4 mt-0.5">
              Penerima dengan nama, no. HP, alamat & ekspedisi lengkap
            </p>
          </div>
          <button
            aria-label="Tutup"
            onClick={onClose}
            className="text-skin-text3 hover:text-skin-text transition text-xl leading-none"
          >
            ✕
          </button>
        </div>

        <div className="px-4 py-3 border-b border-skin-bdr-lt flex-shrink-0">
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Cari nama, no. HP, atau ekspedisi..."
            className="w-full border border-skin-bdr bg-skin-page text-skin-text px-3 py-2.5 text-sm focus:outline-none focus:border-skin-accent"
          />
        </div>

        <div className="flex-1 overflow-y-auto">
          {loading && <p className="text-center text-sm text-skin-text3 py-12">Memuat data...</p>}

          {!loading && daftarLengkap.length === 0 && (
            <p className="text-center text-sm text-skin-text4 py-12 px-6">
              Belum ada penerima dengan data lengkap (nama, no. HP, alamat, dan ekspedisi).
            </p>
          )}

          {daftarLengkap.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => onPick(p)}
              className="w-full text-left px-4 py-3 hover:bg-skin-gold border-b border-skin-bdr-lt transition"
            >
              <p className="text-sm font-semibold text-skin-text uppercase">{p.nama}</p>
              <p className="text-xs text-skin-text3 mt-0.5 uppercase">
                {p.no_hp} · {p.ekspedisi_biasa}
              </p>
              <p className="text-xs text-skin-text4 mt-0.5 uppercase truncate">{p.alamat}</p>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
