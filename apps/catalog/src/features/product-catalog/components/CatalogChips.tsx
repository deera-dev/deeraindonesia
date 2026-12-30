import { choiceChipClass } from "@deera/shared/components/aurum";
import { ChevronDown, X } from "lucide-react";
import { type ReactNode, useEffect, useRef } from "react";
import type { useCatalogFilter } from "../hooks";

type CatalogFilter = ReturnType<typeof useCatalogFilter>;

interface CatalogChipsProps {
  filter: Pick<
    CatalogFilter,
    "status" | "bahan" | "ukuran" | "show" | "setStatus" | "setBahan" | "setUkuran" | "reset"
  >;
  ukuranList: string[];
  hasTerlaris: boolean;
  hasBaru: boolean;
}

interface ChipProps {
  on?: boolean;
  onClick: () => void;
  label?: string;
  children: ReactNode;
}

function Chip({ on, onClick, label, children }: ChipProps) {
  return (
    <button
      type="button"
      aria-pressed={on}
      aria-label={label}
      onClick={onClick}
      className={`${choiceChipClass(!!on)} shrink-0 whitespace-nowrap`}
    >
      {children}
    </button>
  );
}

export default function CatalogChips({
  filter,
  ukuranList,
  hasTerlaris,
  hasBaru,
}: CatalogChipsProps) {
  const { status, bahan, ukuran, show, setStatus, setBahan, setUkuran, reset } = filter;
  const rowRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (bahan && rowRef.current) rowRef.current.scrollLeft = 0;
  }, [bahan]);

  return (
    <div
      ref={rowRef}
      role="group"
      aria-label="Saring model"
      className="flex gap-2 overflow-x-auto px-4 sm:px-8 lg:flex-1 lg:min-w-0 lg:px-0"
    >
      <Chip on={!status && !bahan && !ukuran} onClick={reset}>
        Semua
      </Chip>
      {bahan && (
        <Chip on label={`Hapus filter ${bahan}`} onClick={() => setBahan(bahan)}>
          {bahan}
          <X className="w-4 h-4" aria-hidden="true" />
        </Chip>
      )}
      {(hasTerlaris || status === "terlaris") && (
        <Chip on={status === "terlaris"} onClick={() => setStatus("terlaris")}>
          Terlaris
        </Chip>
      )}
      {(hasBaru || status === "baru") && (
        <Chip on={status === "baru"} onClick={() => setStatus("baru")}>
          Baru
        </Chip>
      )}
      {ukuranList.map((u) => (
        <Chip key={u} on={ukuran === u} onClick={() => setUkuran(u)}>
          {u}
        </Chip>
      ))}
      <Chip onClick={show} label="Filter bahan dan ukuran">
        Bahan
        <ChevronDown className="w-4 h-4" aria-hidden="true" />
      </Chip>
    </div>
  );
}
