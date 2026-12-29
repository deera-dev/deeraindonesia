import { ConfirmDialog, OverflowMenu } from "@deera/shared/components/aurum";
import { useState } from "react";
import { buildWaLink } from "../../blast";
import { buildRencanaShareText, summarizeRencana, type usePetaRencana } from "../hooks";
import type { JarakInfo, Toko, TokoKunjungan } from "../schema";
import RencanaList from "./RencanaList";

export default function NgorderSheetRencana({
  rows,
  tokoById,
  rencana,
  jarakByToko,
  routeTokoIds,
  onFeedback,
  onFocus,
  onOpenToko,
}: {
  rows: TokoKunjungan[];
  tokoById: Map<string, Toko>;
  rencana: ReturnType<typeof usePetaRencana>;
  jarakByToko: ReadonlyMap<string, JarakInfo> | null;
  routeTokoIds?: readonly string[];
  onFeedback: (row: TokoKunjungan) => void;
  onFocus: (t: Toko) => void;
  onOpenToko: (t: Toko) => void;
}) {
  const [confirmClear, setConfirmClear] = useState(false);
  const counts = summarizeRencana(rows);
  const finished = rows.filter((r) => r.status === "selesai" || r.status === "batal");
  return (
    <>
      <div className="flex items-center justify-between gap-2 pl-5 pr-3 py-1 border-b border-aurum-border flex-shrink-0 font-body">
        <span className="min-w-0 text-sm font-semibold text-aurum-text-muted">
          {counts.berlangsung > 0 && (
            <span className="text-aurum-warning">{counts.berlangsung} berlangsung · </span>
          )}
          {counts.rencana} rencana · {counts.selesai} selesai
          <span className="block font-normal">
            {routeTokoIds?.length
              ? "Urut sesuai rute"
              : jarakByToko
                ? "Urut dari yang terdekat"
                : "Dilihat semua akun"}
          </span>
        </span>
        {rows.length > 0 && (
          <div className="flex items-center flex-shrink-0">
            <a
              href={buildWaLink("", buildRencanaShareText(rows, tokoById))}
              target="_blank"
              rel="noreferrer"
              className="min-h-11 inline-flex items-center text-sm font-bold text-aurum-success underline underline-offset-4"
            >
              Bagikan ke WA
            </a>
            <OverflowMenu
              label="Menu rencana"
              items={[
                ...(finished.length > 0
                  ? [
                      {
                        key: "arsip",
                        label: "Arsipkan selesai",
                        onClick: () => rencana.clear(finished),
                      },
                    ]
                  : []),
                {
                  key: "kosongkan",
                  label: "Kosongkan",
                  destructive: true,
                  onClick: () => setConfirmClear(true),
                },
              ]}
            />
          </div>
        )}
      </div>
      <div className="flex-1 overflow-y-auto">
        <RencanaList
          rows={rows}
          tokoById={tokoById}
          jarakByToko={jarakByToko}
          routeTokoIds={routeTokoIds}
          onFeedback={onFeedback}
          onRemove={rencana.remove}
          onFocus={onFocus}
          onOpenToko={onOpenToko}
        />
      </div>
      <ConfirmDialog
        open={confirmClear}
        title="Kosongkan rencana kunjungan?"
        message="Rencana kunjungan dikosongkan untuk semua akun. Catatan kunjungan yang sudah diisi tetap tersimpan di riwayat toko."
        confirmLabel="Kosongkan"
        danger
        onConfirm={() => {
          rencana.clear(rows);
          setConfirmClear(false);
        }}
        onCancel={() => setConfirmClear(false)}
      />
    </>
  );
}
