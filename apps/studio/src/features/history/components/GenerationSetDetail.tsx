import { Link } from "@tanstack/react-router";
import { CheckCircle2, Loader2 } from "lucide-react";
import { useState } from "react";
import { Badge } from "../../../shared/components/ui/Badge";
import { Card, CardBody, CardHeader, CardTitle } from "../../../shared/components/ui/Card";
import {
  displayLabel,
  formatDate,
  formatRp,
  type GenerationSet,
  STATUS_LABELS,
  STATUS_TONE,
  sortGenerations,
} from "../hooks";
import { GenerationTile } from "./GenerationTile";
import { SetActions } from "./SetActions";
import { TransferPanel } from "./TransferPanel";

export function GenerationSetDetail({ set }: { set: GenerationSet }) {
  const gens = sortGenerations(set.ai_generations);
  const [transferOpen, setTransferOpen] = useState(false);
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
          <SetActions set={set} onToggleTransfer={() => setTransferOpen((v) => !v)} />
        </div>
      </CardHeader>
      <CardBody>
        {(set.status === "queued" || set.status === "processing") && (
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
                <GenerationTile gen={gen} />
              </div>
            ))}
          </div>
        )}
      </CardBody>
    </Card>
  );
}
