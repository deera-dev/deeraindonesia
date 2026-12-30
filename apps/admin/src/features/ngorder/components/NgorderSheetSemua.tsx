import { Button } from "@deera/shared/components/aurum";
import { useMemo, useState } from "react";
import { summarizeByDaerah, usePetaFilter, type usePetaRencana } from "../hooks";
import type { Toko } from "../schema";
import PetaTokoChecklist from "./PetaTokoChecklist";

const fieldCls =
  "h-11 min-w-0 rounded-full bg-aurum-surface-raised border border-transparent px-4 text-base text-aurum-text focus:outline-none focus:border-aurum-accent transition";

export default function NgorderSheetSemua({
  tokoList,
  filteredToko,
  daerahOptions,
  rencana,
  onAdd,
  onOpenToko,
  onEdit,
  onPlacePin,
}: {
  tokoList: Toko[];
  filteredToko: Toko[];
  daerahOptions: string[];
  rencana: ReturnType<typeof usePetaRencana>;
  onAdd: () => void;
  onOpenToko: (t: Toko) => void;
  onEdit: (t: Toko) => void;
  onPlacePin: (t: Toko) => void;
}) {
  const { daerah, approach, search, setFilter } = usePetaFilter();
  const [showSummary, setShowSummary] = useState(false);
  const daerahSummary = useMemo(() => summarizeByDaerah(tokoList), [tokoList]);
  const unselectedFiltered = filteredToko.filter((t) => !rencana.byToko.has(t.id));
  return (
    <>
      <div className="px-5 py-3 space-y-2 border-y border-aurum-border flex-shrink-0">
        <input
          type="search"
          value={search}
          onChange={(e) => setFilter({ search: e.target.value })}
          placeholder="Cari nama toko, alamat, daerah"
          className={`${fieldCls} w-full`}
        />
        <div className="flex flex-wrap items-center gap-2">
          <select
            value={daerah}
            onChange={(e) => setFilter({ daerah: e.target.value })}
            aria-label="Filter daerah"
            className={`${fieldCls} grow basis-[40%]`}
          >
            <option value="">Semua daerah</option>
            {daerahOptions.map((d) => (
              <option key={d} value={d}>
                {d}
              </option>
            ))}
          </select>
          <select
            value={approach}
            onChange={(e) => setFilter({ approach: e.target.value })}
            aria-label="Filter status"
            className={`${fieldCls} grow basis-[40%]`}
          >
            <option value="">Semua status</option>
            <option value="belum">Belum didatangi</option>
            <option value="sudah">Sudah didatangi</option>
          </select>
          <Button size="sm" onClick={onAdd} className="flex-shrink-0">
            + Tambah Toko
          </Button>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-2 text-sm font-semibold">
          <button
            type="button"
            onClick={() => setShowSummary((v) => !v)}
            className="min-h-11 text-aurum-text-muted hover:text-aurum-text"
          >
            Ringkasan per daerah {showSummary ? "▲" : "▼"}
          </button>
          {unselectedFiltered.length > 0 && (daerah || approach || search) && (
            <button
              type="button"
              onClick={() => rencana.addMany(unselectedFiltered.map((t) => t.id))}
              className="min-h-11 text-aurum-accent underline"
            >
              + Rencanakan {unselectedFiltered.length} toko ini
            </button>
          )}
        </div>
      </div>
      <div className="flex-1 overflow-y-auto">
        {showSummary && (
          <div className="divide-y divide-aurum-border border-b border-aurum-border">
            {daerahSummary.map((g) => (
              <button
                key={g.daerah}
                type="button"
                onClick={() => setFilter({ daerah: daerah === g.daerah ? "" : g.daerah })}
                className={`w-full flex items-center justify-between gap-2 min-h-11 px-5 py-2 text-left transition ${
                  daerah === g.daerah ? "bg-aurum-accent/10" : "hover:bg-aurum-bg"
                }`}
              >
                <span className="text-sm font-semibold text-aurum-text">{g.daerah}</span>
                <span className="text-sm text-aurum-text-muted text-right">
                  {g.total} toko · {g.sudahApproach} sudah didatangi
                  {g.tertarik > 0 ? ` · ${g.tertarik} tertarik` : ""}
                </span>
              </button>
            ))}
          </div>
        )}
        <PetaTokoChecklist
          tokoList={filteredToko}
          selected={rencana.byToko}
          onToggle={(t) => rencana.toggle(t.id)}
          onOpen={onOpenToko}
          onEdit={onEdit}
          onPlacePin={onPlacePin}
        />
      </div>
    </>
  );
}
