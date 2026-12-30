import { FilterBar, GroupLabel, Modal, PhotoGrid, PhotoTile } from "@deera/shared/components/aurum";
import { sizeText, type TargetProduct, useReuseTargets, useSearchText } from "../hooks";
import type { Pair } from "./ReuseSheet";

export function PickTarget({
  setId,
  onPick,
  onClose,
}: {
  setId: string;
  onPick: (pair: Pair) => void;
  onClose: () => void;
}) {
  const { text, setText, search } = useSearchText();
  const { source, products, searching, error } = useReuseTargets(setId, search);
  const term = search.toUpperCase();
  const twins = products.filter((p) => p.twin && (!term || p.kode.toUpperCase().includes(term)));
  const others = search ? products.filter((p) => !p.twin) : [];

  const grid = (list: TargetProduct[]) => (
    <PhotoGrid>
      {list.map((p) => (
        <PhotoTile
          key={p.kode}
          photo={p.image}
          title={p.kode}
          meta={sizeText(p.sizes)}
          label={p.hasPhotos ? "Udah ada" : undefined}
          onOpen={() => source && onPick({ source, target: p })}
        />
      ))}
    </PhotoGrid>
  );

  return (
    <Modal
      open
      size="wide"
      compact
      closeOnBack
      title="Pakai buat kode lain"
      subtitle={source ? `Foto ${source.kode} tetap ada di kodenya sendiri.` : undefined}
      onClose={onClose}
    >
      <FilterBar
        search={text}
        onSearch={setText}
        placeholder="Cari kode atau bahan"
        words={products.map((p) => p.kode)}
      />
      <div className="min-h-40">
        {error ? (
          <p className="pt-3 text-sm text-aurum-danger">Daftar kode gagal dimuat. Coba lagi.</p>
        ) : (
          <>
            {twins.length > 0 && (
              <>
                <GroupLabel>Bahannya sama, ukurannya beda</GroupLabel>
                {grid(twins)}
              </>
            )}
            {others.length > 0 && (
              <>
                <GroupLabel>Hasil cari</GroupLabel>
                {grid(others)}
              </>
            )}
            {twins.length + others.length === 0 && (
              <p className="pt-3 text-sm text-aurum-text-muted">
                {searching
                  ? "Mencari..."
                  : search
                    ? "Nggak ada kode yang cocok."
                    : "Ketik kode yang modelnya sama."}
              </p>
            )}
          </>
        )}
      </div>
    </Modal>
  );
}
