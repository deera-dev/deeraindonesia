import { EmptyState, FilterBar, Modal, PhotoGrid, PhotoTile } from "@deera/shared/components/aurum";
import { useState } from "react";

const SHOWN = 30;

export interface KodeItem {
  kode: string;
  photo?: string | null;
  bahan?: string | null;
  note?: string;
}

/** One code, chosen from its photo. */
export default function PickKodeModal({
  title,
  items,
  onPick,
  onClose,
}: {
  title: string;
  items: KodeItem[];
  onPick: (kode: string) => void;
  onClose: () => void;
}) {
  const [search, setSearch] = useState("");
  const q = search.trim().toLowerCase();
  const found = items.filter((i) => `${i.kode} ${i.bahan ?? ""}`.toLowerCase().includes(q));
  return (
    <Modal open compact closeOnBack title={title} onClose={onClose}>
      <div className="mb-3 [&_input]:!bg-aurum-surface-raised">
        <FilterBar
          search={search}
          onSearch={setSearch}
          placeholder="Cari kode atau bahan"
          words={[...items.map((p) => p.kode), ...items.map((p) => p.bahan)]}
        />
      </div>
      {found.length === 0 && <EmptyState message="Kodenya nggak ketemu." />}
      <PhotoGrid>
        {found.slice(0, SHOWN).map((i) => (
          <PhotoTile
            key={i.kode}
            photo={i.photo}
            title={i.kode}
            meta={i.note ?? "Pilih"}
            openLabel={`Pilih ${i.kode}`}
            onOpen={() => onPick(i.kode)}
          />
        ))}
      </PhotoGrid>
      {found.length > SHOWN && (
        <p className="mt-2 font-body text-sm text-aurum-text-muted">
          Masih ada {found.length - SHOWN} kode lagi, cari pakai kodenya.
        </p>
      )}
    </Modal>
  );
}
