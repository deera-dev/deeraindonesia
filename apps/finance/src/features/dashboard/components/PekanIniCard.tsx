import { Button } from "@deera/shared/components/aurum";
import { fmtTanggalPendek } from "../../../shared/lib/format";
import { useGajianTimProgress } from "../../gajian";
import type { GajianMinggu } from "../../gajian/schema";

interface PekanIniCardProps {
  sabtu: string;
  gajian: GajianMinggu | null;
  creating: boolean;
  onBuat: () => void;
  onBuka: (id: string) => void;
}

export default function PekanIniCard({
  sabtu,
  gajian,
  creating,
  onBuat,
  onBuka,
}: PekanIniCardProps) {
  const isFinal = gajian?.status === "final";
  return (
    <section
      aria-label="Gajian minggu ini"
      className="aurum-tile aurum-tile--lime flex items-center justify-between gap-3 font-body lg:col-start-1 lg:row-start-1 lg:p-5 lg:flex-col lg:items-start"
    >
      <div className="min-w-0">
        <h2 className="text-lg lg:text-2xl font-extrabold leading-tight">
          Gajian Sabtu, {fmtTanggalPendek(sabtu)}
        </h2>
        <p className="text-sm lg:text-base font-semibold mt-1">
          {!gajian && "Belum dibuat"}
          {isFinal && "Sudah dikunci"}
          {gajian && !isFinal && <Kemajuan gajianId={gajian.id} />}
        </p>
      </div>
      <Button
        className="shrink-0 whitespace-nowrap lg:min-w-[160px]"
        loading={creating}
        onClick={() => (gajian ? onBuka(gajian.id) : onBuat())}
      >
        {gajian ? (isFinal ? "Buka" : "Lanjut isi") : "Buat"}
      </Button>
    </section>
  );
}

function Kemajuan({ gajianId }: { gajianId: string }) {
  const { tim, loading } = useGajianTimProgress(gajianId);
  if (loading) return <>Memuat...</>;
  return (
    <>
      {tim.filter((t) => t.filled).length} dari {tim.length} tim sudah diisi
    </>
  );
}
