import { ConfirmDialog } from "@deera/shared/components/aurum";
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
  onFeedback,
  onFocus,
  onOpenToko,
}: {
  rows: TokoKunjungan[];
  tokoById: Map<string, Toko>;
  rencana: ReturnType<typeof usePetaRencana>;
  jarakByToko: ReadonlyMap<string, JarakInfo> | null;
  onFeedback: (row: TokoKunjungan) => void;
  onFocus: (t: Toko) => void;
  onOpenToko: (t: Toko) => void;
}) {
  const [confirmClear, setConfirmClear] = useState(false);
  const counts = summarizeRencana(rows);
  const finished = rows.filter((r) => r.status === "selesai" || r.status === "batal");
  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-2 px-5 py-2.5 border-y border-aurum-border flex-shrink-0">
        <span className="text-xs text-aurum-text-muted">
          {counts.berlangsung > 0 && (
            <span className="text-amber-600">{counts.berlangsung} berlangsung · </span>
          )}
          {counts.rencana} rencana · {counts.selesai} selesai
          <span className="block text-xs text-aurum-text-muted">
            {jarakByToko ? "Diurutkan dari yang terdekat · " : ""}Tersinkron ke semua akun
          </span>
        </span>
        {rows.length > 0 && (
          <div className="flex items-center gap-3 text-xs font-semibold">
            <a
              href={buildWaLink("", buildRencanaShareText(rows, tokoById))}
              target="_blank"
              rel="noreferrer"
              className="text-green-700 dark:text-green-400 underline min-h-11 inline-flex items-center"
            >
              Bagikan ke WA
            </a>
            {finished.length > 0 && (
              <button
                type="button"
                onClick={() => rencana.clear(finished)}
                className="text-aurum-text-muted hover:text-aurum-text underline min-h-11"
              >
                Arsipkan selesai
              </button>
            )}
            <button
              type="button"
              onClick={() => setConfirmClear(true)}
              className="text-aurum-text-muted hover:text-aurum-danger underline min-h-11"
            >
              Kosongkan
            </button>
          </div>
        )}
      </div>
      <div className="flex-1 overflow-y-auto">
        <RencanaList
          rows={rows}
          tokoById={tokoById}
          jarakByToko={jarakByToko}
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
