import { OneLineActions } from "@deera/shared/components/aurum";
import type { LatLng } from "@deera/shared/lib/geocode";
import { usePetaFilter } from "../hooks";
import type { Toko } from "../schema";
import PetaGeocodeControls from "./PetaGeocodeControls";
import PetaSearchBox from "./PetaSearchBox";

export const petaChip = (active: boolean) =>
  `flex-shrink-0 min-h-11 px-3.5 text-sm font-semibold rounded-full shadow-md backdrop-blur transition ${
    active
      ? "bg-aurum-accent text-aurum-on-accent"
      : "bg-aurum-surface text-aurum-text hover:text-aurum-text"
  }`;

export interface PetaTopBarProps {
  tokoList: Toko[];
  daerahOptions: string[];
  rencanaCount: number;
  showPelanggan: boolean;
  canTerdekat: boolean;
  terdekatActive: boolean;
  terdekatFromRencana: boolean;
  rankingNearest: boolean;
  locating: boolean;
  geocodeProgress: { done: number; total: number } | null;
  moveTargetName: string | null;
  onPickPoint: (loc: LatLng) => void;
  onLocate: () => void;
  onOpenRencana: () => void;
  onTogglePelanggan: () => void;
  onTerdekat: () => void;
  onCari: () => void;
  onTambah: () => void;
  onCancelMove: () => void;
}

export default function PetaTopBar({
  tokoList,
  daerahOptions,
  rencanaCount,
  showPelanggan,
  canTerdekat,
  terdekatActive,
  terdekatFromRencana,
  rankingNearest,
  locating,
  geocodeProgress,
  moveTargetName,
  onPickPoint,
  onLocate,
  onOpenRencana,
  onTogglePelanggan,
  onTerdekat,
  onCari,
  onTambah,
  onCancelMove,
}: PetaTopBarProps) {
  const { daerah: filterDaerah, approach, search, setFilter } = usePetaFilter();
  const chip = petaChip;
  return (
    <div className="absolute top-3 inset-x-3 space-y-2 pointer-events-none [&>*]:pointer-events-auto">
      <div className="flex items-center gap-2 xl:max-w-[440px]">
        <div className="flex-1 min-w-0">
          <PetaSearchBox floating onPick={onPickPoint} onLocate={onLocate} locating={locating} />
        </div>
      </div>

      <div className="flex items-center gap-2">
        <select
          value={filterDaerah}
          onChange={(e) => setFilter({ daerah: e.target.value })}
          aria-label="Filter daerah"
          className="flex-none max-w-[40%] bg-aurum-surface backdrop-blur shadow-md rounded-full min-h-11 px-3.5 text-sm font-semibold text-aurum-text focus:outline-none"
        >
          <option value="">Semua daerah</option>
          {daerahOptions.map((d) => (
            <option key={d} value={d}>
              {d}
            </option>
          ))}
        </select>
        <div className="flex-1 min-w-0">
          <OneLineActions
            label="Peta toko"
            chipClassName={chip}
            items={[
              {
                key: "rencana",
                label: `Rencana (${rencanaCount})`,
                onClick: onOpenRencana,
              },
              {
                key: "pelanggan",
                label: "Pelanggan",
                pressed: showPelanggan,
                onClick: onTogglePelanggan,
              },
              ...(canTerdekat
                ? [
                    {
                      key: "terdekat",
                      label: rankingNearest
                        ? "Menghitung..."
                        : terdekatFromRencana
                          ? "Terdekat (rencana)"
                          : "Terdekat",
                      pressed: terdekatActive,
                      disabled: rankingNearest,
                      onClick: onTerdekat,
                    },
                  ]
                : []),
              { key: "cari", label: "+ Cari toko", onClick: onCari },
              { key: "tambah", label: "+ Tambah manual", onClick: onTambah },
            ]}
          />
        </div>
      </div>

      <div className="flex justify-end empty:hidden [&>button]:rounded-full [&>button]:shadow-md [&>button]:bg-aurum-surface [&>button]:border-0 [&>button]:min-h-11 [&>button]:px-3.5 [&>button]:font-semibold [&>button]:normal-case [&>button]:tracking-normal">
        <PetaGeocodeControls tokoList={tokoList} />
      </div>

      {(search || approach) && (
        <div className="xl:max-w-[440px] flex items-center justify-between gap-3 px-4 py-2 rounded-2xl shadow-lg bg-aurum-surface text-sm text-aurum-text">
          <span>
            Filter aktif:{" "}
            {[
              search && `"${search}"`,
              approach && (approach === "sudah" ? "sudah didatangi" : "belum didatangi"),
            ]
              .filter(Boolean)
              .join(" · ")}
          </span>
          <button
            type="button"
            onClick={() => setFilter({ search: "", approach: "" })}
            className="min-h-11 px-2 -my-2 font-semibold text-aurum-accent"
          >
            Hapus
          </button>
        </div>
      )}

      {geocodeProgress && (
        <div className="xl:max-w-[440px] px-4 py-2 rounded-2xl shadow-lg bg-aurum-surface text-sm text-aurum-text">
          Menaruh toko yang belum ada titiknya ke peta... {geocodeProgress.done}/
          {geocodeProgress.total}
        </div>
      )}

      {moveTargetName && (
        <div className="xl:max-w-[440px] flex items-center justify-between gap-3 px-4 py-2.5 rounded-2xl shadow-lg bg-aurum-surface text-sm text-aurum-text">
          <span>
            Ketuk lokasi baru di peta untuk <strong>{moveTargetName}</strong>.
          </span>
          <button
            type="button"
            onClick={onCancelMove}
            className="min-h-11 px-2 -my-2 font-semibold text-aurum-accent"
          >
            Batal
          </button>
        </div>
      )}
    </div>
  );
}
