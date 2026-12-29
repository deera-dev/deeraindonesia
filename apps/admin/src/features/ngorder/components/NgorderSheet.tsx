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

  return (
    <div className="absolute inset-0 z-10 flex flex-col justify-end bg-black/40" onClick={onClose}>
      <div
        className="bg-aurum-surface rounded-t-3xl shadow-2xl h-[85%] flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-2 pr-3 pt-2 flex-shrink-0">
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
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup"
            className="w-11 h-11 text-2xl leading-none text-aurum-text-muted"
          >
            ×
          </button>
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
      </div>
    </div>
  );
}
