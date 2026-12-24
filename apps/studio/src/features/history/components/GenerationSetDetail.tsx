import { Link } from "@tanstack/react-router";
import { CheckCircle2, Columns2, LayoutGrid, Loader2, Palette } from "lucide-react";
import { useState } from "react";
import { Badge } from "../../../shared/components/ui/Badge";
import { Button } from "../../../shared/components/ui/Button";
import { Card, CardBody, CardHeader, CardTitle } from "../../../shared/components/ui/Card";
import {
  canRegenerate,
  collagePhotos,
  displayLabel,
  formatDate,
  formatRp,
  type GenerationSet,
  isRunning,
  STATUS_LABELS,
  STATUS_TONE,
  sortGenerations,
  useProductPhotos,
} from "../hooks";
import { AddSeriPanel } from "./AddSeriPanel";
import { CollagePanel } from "./CollagePanel";
import { GenerationTile } from "./GenerationTile";
import { LineupPanel } from "./LineupPanel";
import { RegeneratePanel } from "./RegeneratePanel";
import { SetActions } from "./SetActions";
import { TransferPanel } from "./TransferPanel";

export function GenerationSetDetail({ set }: { set: GenerationSet }) {
  const gens = sortGenerations(set.ai_generations);
  const [transferOpen, setTransferOpen] = useState(false);
  const [seriOpen, setSeriOpen] = useState(false);
  const [regenId, setRegenId] = useState<string | null>(null);
  const [collageOpen, setCollageOpen] = useState(false);
  const [lineupOpen, setLineupOpen] = useState(false);
  const running = isRunning(set.status);
  const { photos: productPhotos } = useProductPhotos(set.product_kode);
  const canCollage = !running && collagePhotos(gens).length + productPhotos.length >= 2;
  const regenGen = running ? undefined : gens.find((g) => g.id === regenId);
  return (
    <Card>
      <CardHeader className="flex flex-wrap items-center justify-between gap-3">
        <CardTitle>{displayLabel(set)}</CardTitle>
        <div className="flex flex-wrap items-center gap-2">
          <Badge tone={STATUS_TONE[set.status]}>{STATUS_LABELS[set.status]}</Badge>
          {!set.product_kode && <Badge tone="muted">Sampel</Badge>}
          {set.published_at && (
            <Badge tone="success">
              <CheckCircle2 className="h-3 w-3" />
              Dipublish {formatDate(set.published_at)}
            </Badge>
          )}
          {!running && (
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => setSeriOpen((v) => !v)}
            >
              <Palette className="h-4 w-4" />
              Tambah Warna Seri
            </Button>
          )}
          {canCollage && (
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => setCollageOpen((v) => !v)}
            >
              <Columns2 className="h-4 w-4" />
              Kolase 2 Foto
            </Button>
          )}
          {!running && (
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => setLineupOpen((v) => !v)}
            >
              <LayoutGrid className="h-4 w-4" />
              Lineup Warna
            </Button>
          )}
          <SetActions set={set} onToggleTransfer={() => setTransferOpen((v) => !v)} />
        </div>
      </CardHeader>
      <CardBody>
        {running && (
          <div className="mb-4 flex flex-wrap items-center gap-3 rounded-lg border border-gold/30 bg-gold/[0.05] px-3 py-2 text-sm text-text">
            <Loader2 className="h-4 w-4 animate-spin text-gold-soft" />
            Set ini belum selesai. Buka progresnya supaya foto yang tersisa ikut dibuat.
            <Link
              to="/generate"
              search={{ set: set.id }}
              className="font-medium text-gold hover:underline"
            >
              Lihat progres
            </Link>
          </div>
        )}
        {seriOpen && !running && <AddSeriPanel set={set} onClose={() => setSeriOpen(false)} />}
        {collageOpen && canCollage && (
          <CollagePanel
            set={set}
            productPhotos={productPhotos}
            onClose={() => setCollageOpen(false)}
          />
        )}
        {lineupOpen && !running && <LineupPanel set={set} onClose={() => setLineupOpen(false)} />}
        {regenGen && (
          <RegeneratePanel
            key={regenGen.id}
            gen={regenGen}
            setId={set.id}
            onClose={() => setRegenId(null)}
          />
        )}
        {transferOpen && set.product_kode && (
          <TransferPanel set={set} onClose={() => setTransferOpen(false)} />
        )}
        <p className="mb-4 text-sm text-text-muted">
          Biaya foto: {formatRp(set.total_cost)}
          {set.video_cost !== null && <> · Biaya video: {formatRp(set.video_cost)}</>} · Dibuat{" "}
          {formatDate(set.created_at)}
        </p>
        {gens.length === 0 ? (
          <p className="text-sm text-text-faint">Set ini belum punya gambar.</p>
        ) : (
          <div className="flex flex-wrap gap-4">
            {gens.map((gen) => (
              <div key={gen.id} className="w-[calc(50%-0.5rem)] sm:w-40">
                <GenerationTile
                  gen={gen}
                  onRegenerate={
                    canRegenerate(gen, set.status) ? () => setRegenId(gen.id) : undefined
                  }
                />
              </div>
            ))}
          </div>
        )}
      </CardBody>
    </Card>
  );
}
