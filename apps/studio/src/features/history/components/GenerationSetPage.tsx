import { Link } from "@tanstack/react-router";
import { ChevronLeft } from "lucide-react";
import { AppShell } from "../../../shared/components/AppShell";
import { useGenerationSet } from "../hooks";
import { GenerationSetDetail } from "./GenerationSetDetail";

export default function GenerationSetPage({ setId }: { setId: string }) {
  const { set, loading, error } = useGenerationSet(setId);

  return (
    <AppShell>
      <Link
        to="/hasil-foto"
        className="mb-4 inline-flex items-center gap-1 text-sm text-aurum-text-muted hover:text-aurum-text"
      >
        <ChevronLeft className="h-4 w-4" aria-hidden="true" />
        Hasil Foto
      </Link>
      {error ? (
        <p className="text-sm text-aurum-danger">
          Hasil foto gagal dimuat. Coba muat ulang halaman.
        </p>
      ) : loading ? (
        <p className="text-sm text-aurum-text-muted">Memuat...</p>
      ) : !set ? (
        <p className="text-sm text-aurum-text-muted">
          Hasil foto ini tidak ditemukan. Mungkin sudah dihapus.
        </p>
      ) : (
        <GenerationSetDetail key={set.id} set={set} />
      )}
    </AppShell>
  );
}
