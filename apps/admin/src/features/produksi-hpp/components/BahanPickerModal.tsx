import { EmptyState, FilterBar, Modal } from "@deera/shared/components/aurum";
import { useState } from "react";
import type { BahanOption } from "../schema";
import { fmtRp } from "../utils";

export default function BahanPickerModal({
  options,
  onSelect,
  onClose,
}: {
  options: BahanOption[];
  onSelect: (o: BahanOption) => void;
  onClose: () => void;
}) {
  const [q, setQ] = useState("");
  const query = q.toLowerCase();
  const filtered = options.filter(
    (o) =>
      o._label.toLowerCase().includes(query) || (o.kode_bahan ?? "").toLowerCase().includes(query),
  );

  return (
    <Modal open compact closeOnBack title="Pilih bahan" onClose={onClose}>
      <div className="[&_input]:!bg-aurum-surface-raised">
        <FilterBar
          search={q}
          onSearch={setQ}
          placeholder="Cari nama atau kode"
          words={options.map((o) => o.nama_bahan)}
        />
      </div>
      {filtered.length === 0 && <EmptyState message="Nggak ketemu." />}
      <ul className="mt-2">
        {filtered.map((o) => (
          <li key={`${o._type}-${o.id}`}>
            <button
              type="button"
              onClick={() => onSelect(o)}
              className="w-full min-h-14 px-4 py-2 rounded-2xl text-left font-body hover:bg-aurum-surface-raised"
            >
              <span className="block text-base font-bold text-aurum-text">{o.nama_bahan}</span>
              <span className="block text-sm font-semibold text-aurum-text-muted">
                {o._type === "pinjam" ? "Pinjam" : "Beli"} · {fmtRp(o.harga_satuan)}/{o.satuan}
                {o.kode_bahan ? ` · ${o.kode_bahan}` : ""}
              </span>
            </button>
          </li>
        ))}
      </ul>
    </Modal>
  );
}
