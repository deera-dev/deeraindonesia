import { RowMeta } from "@deera/shared/components/aurum";
import { warnaName } from "../../../shared/warna";
import { type AmbilLokasi, LOC_LABEL } from "../utils";

export default function AmbilInfo({ ambil }: { ambil: AmbilLokasi[] | null | undefined }) {
  if (!ambil?.length) return null;
  return (
    <span className="block" data-testid="ambil-info">
      {ambil.map((a) => (
        <RowMeta key={a.loc}>
          <strong className="font-extrabold text-aurum-warning">
            {LOC_LABEL[a.loc]} −{a.total}
          </strong>
          {": "}
          {a.warna.map((w) => `${warnaName(w.warna)} ${w.jumlah}`).join(", ")}
        </RowMeta>
      ))}
    </span>
  );
}
