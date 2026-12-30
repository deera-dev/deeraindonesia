import { EmptyState, fieldInputClass, Modal } from "@deera/shared/components/aurum";
import { TABLE_WIDTH, useWideScreen } from "@deera/shared/hooks/useWideScreen";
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
  const { pelanggan, loading } = usePelangganList();
  const [query, setQuery] = useState("");
  const wide = useWideScreen(TABLE_WIDTH);

  const daftarLengkap = useMemo(() => {
    const lengkap = (pelanggan ?? []).filter(isPenerimaLengkap);
    const q = query.trim().toLowerCase();
    if (!q) return lengkap;
    return lengkap.filter((p) =>
      [p.nama, p.no_hp, p.ekspedisi_biasa].some((v) => (v ?? "").toLowerCase().includes(q)),
    );
  }, [pelanggan, query]);

  return (
    <Modal
      open
      size={wide ? "wide" : "default"}
      compact
      closeOnBack
      title="Daftar Penerima"
      subtitle="Yang nama, no. HP, alamat, dan ekspedisinya lengkap"
      onClose={onClose}
    >
      <input
        type="search"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder="Cari nama, no. HP, atau ekspedisi"
        aria-label="Cari penerima"
        className={`${fieldInputClass} mb-2`}
      />

      {loading && (
        <p className="py-12 text-center font-body text-base text-aurum-text-muted">
          Memuat data...
        </p>
      )}

      {!loading && daftarLengkap.length === 0 && (
        <EmptyState message="Belum ada penerima dengan data lengkap (nama, no. HP, alamat, dan ekspedisi)." />
      )}

      <div className="divide-y divide-aurum-border font-body lg:grid lg:grid-cols-2 lg:gap-x-8">
        {daftarLengkap.map((p) => (
          <button
            key={p.id}
            type="button"
            onClick={() => onPick(p)}
            className="w-full min-h-11 py-3 text-left lg:min-w-0 lg:border-t lg:border-aurum-border"
          >
            <p className="text-base font-bold text-aurum-text">{p.nama}</p>
            <p className="text-sm text-aurum-text-muted">
              {p.no_hp} · {p.ekspedisi_biasa}
            </p>
            <p className="text-sm text-aurum-text-muted truncate">{p.alamat}</p>
          </button>
        ))}
      </div>
    </Modal>
  );
}
