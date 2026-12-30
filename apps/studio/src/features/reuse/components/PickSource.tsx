import { FilterBar, GroupLabel, Modal, PhotoGrid, PhotoTile } from "@deera/shared/components/aurum";
import { type SourceSet, sizeText, useReuseSources, useSearchText } from "../hooks";
import type { Pair } from "./ReuseSheet";

export function PickSource({
  kode,
  onPick,
  onClose,
}: {
  kode: string;
  onPick: (pair: Pair) => void;
  onClose: () => void;
}) {
  const { text, setText, search } = useSearchText();
  const { target, sources, searching, error } = useReuseSources(kode, search);
  const twins = search ? [] : sources.filter((s) => s.twin);
  const term = search.toUpperCase();
  const others = search
    ? sources.filter((s) => s.kode.toUpperCase().includes(term))
    : sources.filter((s) => !s.twin);

  const grid = (list: SourceSet[]) => (
    <PhotoGrid>
      {list.map((s) => (
        <PhotoTile
          key={s.id}
          photo={s.image}
          title={s.kode}
          meta={sizeText(s.sizes)}
          onOpen={() => target && onPick({ source: s, target })}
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
      title="Pakai foto dari kode lain"
      subtitle={`Buat ${kode}. Tap foto yang modelnya sama.`}
      onClose={onClose}
    >
      <FilterBar
        search={text}
        onSearch={setText}
        placeholder="Cari kode"
        words={sources.map((s) => s.kode)}
      />
      <div className="min-h-40">
        {error ? (
          <p className="pt-3 text-sm text-aurum-danger">Fotonya gagal dimuat. Coba lagi.</p>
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
                <GroupLabel>{search ? "Hasil cari" : "Yang terakhir dibikin"}</GroupLabel>
                {grid(others)}
              </>
            )}
            {twins.length + others.length === 0 && (
              <p className="pt-3 text-sm text-aurum-text-muted">
                {searching ? "Mencari..." : "Nggak ada hasil foto dengan kode itu."}
              </p>
            )}
          </>
        )}
      </div>
    </Modal>
  );
}
