import { parseSetTab, useGenerationSet } from "../hooks";
import { GenerationSetDetail } from "./GenerationSetDetail";
import { SetHeader } from "./SetHeader";

export default function GenerationSetPage({ setId, tab }: { setId: string; tab?: string }) {
  const { set, loading, error } = useGenerationSet(setId);
  if (set && !error) {
    return <GenerationSetDetail key={set.id} set={set} startTab={parseSetTab(tab)} />;
  }

  return (
    <>
      <SetHeader title="Hasil Foto" />
      {error ? (
        <p className="text-base text-aurum-danger">
          Hasil foto gagal dimuat. Coba muat ulang halaman.
        </p>
      ) : loading ? (
        <p className="text-base text-aurum-text-muted">Memuat...</p>
      ) : (
        <p className="text-base text-aurum-text-muted">
          Hasil foto ini tidak ditemukan. Mungkin sudah dihapus.
        </p>
      )}
    </>
  );
}
