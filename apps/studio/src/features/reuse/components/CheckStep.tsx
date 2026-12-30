import { Button, GroupLabel, Modal, PhotoRow, RowMeta } from "@deera/shared/components/aurum";
import { toast } from "@deera/shared/features/toast/hooks";
import { useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { Input, Label } from "../../../shared/components/ui/Field";
import {
  colorsWithoutPhoto,
  MAX_SIZE_TEXT,
  mainKey,
  matchByName,
  photoCount,
  pickList,
  printState,
  sizeText,
  useReusePhotos,
  withPick,
} from "../hooks";
import { ColorRow } from "./ColorRow";
import type { Pair } from "./ReuseSheet";

export function CheckStep({
  pair: { source, target },
  onBack,
  onClose,
}: {
  pair: Pair;
  onBack: () => void;
  onClose: () => void;
}) {
  const navigate = useNavigate();
  const [picks, setPicks] = useState(() => matchByName(source, target));
  const [chosen, setChosen] = useState<Record<string, boolean>>({});
  const [size, setSize] = useState(sizeText(target.sizes));
  const { reuse, reusing, printing } = useReusePhotos();

  const plain = target.warna.length === 0;
  const main = mainKey(source, target, picks);
  const photos = photoCount(source, target, picks);
  const missing = colorsWithoutPhoto(target, picks);
  const prints = source.prints.map((p) => {
    const state = printState(p, source, target, picks);
    return { ...p, state, on: state !== "no" && (chosen[p.id] ?? state === "ok") };
  });
  const wanted = prints.filter((p) => p.on);

  async function submit() {
    try {
      const { setId, failedPrints } = await reuse({
        sourceId: source.id,
        kode: target.kode,
        picks: plain ? [] : pickList(picks),
        prints: wanted.map((p) => p.id),
        size: size.trim(),
      });
      toast.success(`Foto ${source.kode} udah dipakai buat ${target.kode}. Tinggal dipasang.`);
      if (failedPrints > 0) {
        toast.error(`${failedPrints} kolase gagal dibikin. Bikin lagi dari tab Kolase.`);
      }
      navigate({ to: "/hasil-foto/$setId", params: { setId } });
      onClose();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Fotonya gagal disalin. Coba lagi.");
    }
  }

  const progress =
    printing === null ? "Nyalin foto..." : `Bikin kolase ${printing + 1} dari ${wanted.length}...`;

  return (
    <Modal
      open
      size="wide"
      compact
      closeOnBack={!reusing}
      title={`Foto ${source.kode}`}
      subtitle={
        source.sizes.length && target.sizes.length
          ? `Buat ${target.kode}, ${sizeText(source.sizes)} jadi ${sizeText(target.sizes)}`
          : `Buat ${target.kode}`
      }
      onClose={() => !reusing && onClose()}
      footer={
        <div className="flex w-full gap-2">
          <Button variant="outline" disabled={reusing} onClick={onBack}>
            Ganti kode
          </Button>
          <Button
            variant="highlight"
            className="flex-1"
            loading={reusing}
            disabled={photos === 0}
            onClick={submit}
          >
            {reusing ? progress : `Pakai ${photos} foto, gratis`}
          </Button>
        </div>
      }
    >
      {target.hasPhotos && (
        <p className="px-1 text-sm font-semibold text-aurum-text-muted">
          {target.kode} udah punya hasil foto. Yang lama nggak dihapus.
        </p>
      )}
      <GroupLabel>{plain ? "Foto yang dipakai" : "Cek warnanya"}</GroupLabel>
      <div className="flex flex-col gap-2">
        {source.colors
          .filter((c) => !plain || c.main)
          .map((color) => (
            <ColorRow
              key={color.key}
              color={color}
              source={source.kode}
              target={target}
              warna={picks[color.key] ?? null}
              main={color.key === main}
              disabled={reusing}
              onPick={(warna) => setPicks((all) => withPick(all, color.key, warna))}
            />
          ))}
      </div>
      {missing.length > 0 && (
        <p className="px-1 pt-2 text-sm font-semibold text-aurum-text-muted">
          Belum ada fotonya: {missing.join(", ")}. Bisa ditambah nanti di Hasil Foto.
        </p>
      )}

      {prints.length > 0 && (
        <>
          <GroupLabel>Kolase, tulisannya diganti</GroupLabel>
          <div className="flex flex-col gap-2">
            {prints.map((p) => (
              <PhotoRow
                key={p.id}
                photo={p.photo}
                title={p.kind === "lineup" ? "Jejer warna" : "Kolase"}
                action={
                  p.state !== "no" && (
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={reusing}
                      aria-pressed={p.on}
                      onClick={() => setChosen((all) => ({ ...all, [p.id]: !p.on }))}
                    >
                      {p.on ? "Jangan pakai" : "Pakai"}
                    </Button>
                  )
                }
              >
                <RowMeta tone={p.state === "ok" || p.on ? "muted" : "warning"}>
                  {p.state === "no"
                    ? `Nggak dipakai, ada warna yang nggak ada di ${target.kode}`
                    : p.on
                      ? `Jadi ${target.kode}`
                      : p.state === "check"
                        ? "Cek dulu warnanya ada di kode ini"
                        : "Nggak dipakai"}
                </RowMeta>
              </PhotoRow>
            ))}
          </div>
          {wanted.some((p) => p.kind === "collage") && (
            <div className="px-1 pt-3">
              <Label htmlFor="reuse-size">Ukuran di kolase</Label>
              <Input
                id="reuse-size"
                maxLength={MAX_SIZE_TEXT}
                value={size}
                disabled={reusing}
                onChange={(e) => setSize(e.target.value)}
              />
            </div>
          )}
        </>
      )}
    </Modal>
  );
}
