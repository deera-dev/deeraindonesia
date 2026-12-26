import { EmptyState, Modal } from "@deera/shared/components/aurum";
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
    <Modal open title="Daftar Penerima" onClose={onClose}>
      <p className="text-sm text-aurum-text-muted mb-3">
        Penerima dengan nama, no. HP, alamat & ekspedisi lengkap
      </p>
      <input
        type="text"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder="Cari nama, no. HP, atau ekspedisi..."
        aria-label="Cari penerima"
        className="w-full h-11 rounded-lg border border-aurum-border bg-aurum-bg text-aurum-text px-3 text-base focus:outline-none focus:border-aurum-accent mb-3"
      />

      {loading && <p className="text-center text-sm text-aurum-text-muted py-12">Memuat data...</p>}

      {!loading && daftarLengkap.length === 0 && (
        <EmptyState message="Belum ada penerima dengan data lengkap (nama, no. HP, alamat, dan ekspedisi)." />
      )}

      <div className="-mx-5 border-t border-aurum-border">
        {daftarLengkap.map((p) => (
          <button
            key={p.id}
            type="button"
            onClick={() => onPick(p)}
            className="w-full text-left px-5 py-3 hover:bg-aurum-accent-soft border-b border-aurum-border transition"
          >
            <p className="text-sm font-semibold text-aurum-text">{p.nama}</p>
            <p className="text-xs text-aurum-text-muted mt-0.5">
              {p.no_hp} · {p.ekspedisi_biasa}
            </p>
            <p className="text-xs text-aurum-text-muted mt-0.5 truncate">{p.alamat}</p>
          </button>
        ))}
      </div>
    </Modal>
  );
}
