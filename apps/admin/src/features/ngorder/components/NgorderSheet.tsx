import { Tabs } from "@deera/shared/components/aurum";
import { useMemo } from "react";
import { usePetaFilter, type usePetaRencana } from "../hooks";
import type { JarakInfo, Toko, TokoKunjungan } from "../schema";
import NgorderSheetRencana from "./NgorderSheetRencana";
import NgorderSheetSemua from "./NgorderSheetSemua";

type SheetTab = "rencana" | "semua";

export default function NgorderSheet({
  tokoList,
  filteredToko,
  daerahOptions,
  rencana,
  jarakByToko,
  routeTokoIds,
  docked = false,
  onClose,
  onFeedback,
  onOpenToko,
  onEdit,
  onAdd,
  onPlacePin,
  onFocus,
}: {
  tokoList: Toko[];
  filteredToko: Toko[];
  daerahOptions: string[];
  rencana: ReturnType<typeof usePetaRencana>;
  jarakByToko: ReadonlyMap<string, JarakInfo> | null;
  routeTokoIds?: readonly string[];
  /** On a wide screen the list is a column beside the map that never closes. */
  docked?: boolean;
  onClose: () => void;
  onFeedback: (row: TokoKunjungan) => void;
  onOpenToko: (t: Toko) => void;
  onEdit: (t: Toko) => void;
  onAdd: () => void;
  onPlacePin: (t: Toko) => void;
  onFocus: (t: Toko) => void;
}) {
  const { sheetTab, setFilter } = usePetaFilter();
  const tokoById = useMemo(() => new Map(tokoList.map((t) => [t.id, t])), [tokoList]);
  const rows = useMemo(
    () => rencana.rows.filter((r) => tokoById.has(r.toko_id)),
    [rencana.rows, tokoById],
  );

  const content = (
    <>
      <div className={`flex items-center gap-2 pt-2 flex-shrink-0 ${docked ? "" : "pr-3"}`}>
        <div className="flex-1 min-w-0">
          <Tabs<SheetTab>
            label="Daftar toko"
            value={sheetTab as SheetTab}
            onChange={(key) => setFilter({ sheetTab: key })}
            tabs={[
              { value: "rencana", label: "Rencana", count: rows.length },
              { value: "semua", label: "Semua Toko", count: tokoList.length },
            ]}
          />
        </div>
        {!docked && (
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup"
            className="w-11 h-11 text-2xl leading-none text-aurum-text-muted"
          >
            ×
          </button>
        )}
      </div>

      {sheetTab === "rencana" ? (
        <NgorderSheetRencana
          rows={rows}
          tokoById={tokoById}
          rencana={rencana}
          jarakByToko={jarakByToko}
          routeTokoIds={routeTokoIds}
          onFeedback={onFeedback}
          onFocus={onFocus}
          onOpenToko={onOpenToko}
        />
      ) : (
        <NgorderSheetSemua
          tokoList={tokoList}
          filteredToko={filteredToko}
          daerahOptions={daerahOptions}
          rencana={rencana}
          onAdd={onAdd}
          onOpenToko={onOpenToko}
          onEdit={onEdit}
          onPlacePin={onPlacePin}
        />
      )}
    </>
  );

  if (docked) {
    return (
      <aside
        aria-label="Daftar toko"
        className="absolute inset-y-0 left-0 w-[420px] 2xl:w-[480px] flex flex-col overflow-hidden bg-aurum-surface border-r border-t border-aurum-border"
      >
        {content}
      </aside>
    );
  }

  return (
    <div className="absolute inset-0 z-10 flex flex-col justify-end bg-black/40" onClick={onClose}>
      <div
        className="bg-aurum-surface rounded-t-3xl shadow-2xl h-[85%] flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {content}
      </div>
    </div>
  );
}
