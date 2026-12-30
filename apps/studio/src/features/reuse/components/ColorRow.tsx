import { Button, ChoiceChips, PhotoRow, RowMeta } from "@deera/shared/components/aurum";
import { useState } from "react";
import type { ProductInfo, SourceSet } from "../hooks";

const NONE = "";

export function ColorRow({
  color,
  source,
  target,
  warna,
  main,
  disabled,
  onPick,
}: {
  color: SourceSet["colors"][number];
  source: string;
  target: ProductInfo;
  /** Colour of the other code this photo gets. Null: not used. */
  warna: string | null;
  main: boolean;
  disabled: boolean;
  onPick: (warna: string | null) => void;
}) {
  const [open, setOpen] = useState(false);
  const plain = target.warna.length === 0;
  const was = color.warna ? `${color.warna} di ${source}` : "Warnanya belum jelas";
  const note = plain
    ? `${target.kode} belum punya daftar warna`
    : warna
      ? main
        ? "Jadi foto utama"
        : null
      : color.warna
        ? `${color.warna} nggak ada di ${target.kode}, pilih kalau namanya beda`
        : "Warnanya belum jelas, pilih dulu";

  return (
    <PhotoRow
      photo={color.photo}
      title={plain ? "Foto utama" : (warna ?? "Belum dipakai")}
      note={`${color.photos} foto`}
      action={
        !plain && (
          <Button
            size="sm"
            variant="outline"
            disabled={disabled}
            aria-expanded={open}
            aria-label={`${warna ? "Ganti" : "Pilih"} warna foto ${color.warna ?? "utama"}`}
            onClick={() => setOpen((v) => !v)}
          >
            {warna ? "Ganti" : "Pilih"}
          </Button>
        )
      }
      footer={
        open && (
          <div className="pt-3">
            <ChoiceChips
              label={`Warna di ${target.kode}`}
              options={[
                ...target.warna.map((w) => ({ value: w, label: w })),
                { value: NONE, label: "Nggak dipakai" },
              ]}
              value={[warna ?? NONE]}
              onToggle={(w) => {
                onPick(w || null);
                setOpen(false);
              }}
            />
          </div>
        )
      }
    >
      {warna && color.warna !== warna && <RowMeta>{was}</RowMeta>}
      {note && <RowMeta tone={!plain && !warna ? "warning" : "muted"}>{note}</RowMeta>}
    </PhotoRow>
  );
}
