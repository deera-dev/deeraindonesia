import { type AmbilLokasi, LOC_LABEL } from "../utils";

export default function AmbilInfo({
  ambil,
  className = "",
}: {
  ambil: AmbilLokasi[] | null | undefined;
  className?: string;
}) {
  if (!ambil?.length) return null;
  return (
    <div className={`space-y-0.5 ${className}`} data-testid="ambil-info">
      {ambil.map((a) => (
        <p key={a.loc} className="text-xs text-skin-text2">
          <span className="font-semibold text-amber-600">
            {LOC_LABEL[a.loc]} −{a.total}
          </span>
          {": "}
          {a.warna.map((w) => `${w.warna} ${w.jumlah}`).join(", ")}
        </p>
      ))}
    </div>
  );
}
