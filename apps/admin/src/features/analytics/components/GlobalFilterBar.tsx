import {
  ChoiceChips,
  fieldInputClass,
  fieldLabelClass,
  Modal,
} from "@deera/shared/components/aurum";
import { useProducts } from "@deera/shared/features/products/hooks";
import { LOCATION_LABELS, LOCATIONS } from "@deera/shared/lib/marketDay";
import { ChevronDown } from "lucide-react";
import { useState } from "react";
import { DATE_PRESETS } from "../constants";
import { useAnalyticsFilter } from "../hooks";
import { fmtDateShort } from "../utils";

const ALL = "semua";
const locationLabel = (loc: string) => (LOCATION_LABELS as Record<string, string>)[loc] ?? loc;

export default function GlobalFilterBar() {
  const { filter, datePreset, setDateRange, setLocation, setKode, setDatePreset } =
    useAnalyticsFilter();
  const { products } = useProducts();
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);

  const period =
    datePreset === "custom"
      ? `${fmtDateShort(filter.fromDate)} sampai ${fmtDateShort(filter.toDate)}`
      : (DATE_PRESETS.find((p) => p.key === datePreset)?.label ?? "");
  const summary = [
    period,
    filter.location ? locationLabel(filter.location) : filter.kode ? null : "Semua pasar",
    filter.kode,
  ]
    .filter(Boolean)
    .join(" · ");

  return (
    <>
      <button
        type="button"
        aria-haspopup="dialog"
        aria-label={`Saring dasbor: ${summary}`}
        onClick={() => setOpen(true)}
        className="min-h-11 max-w-[min(190px,calc(100vw-170px))] sm:max-w-none pl-4 pr-3 inline-flex items-center gap-1.5 rounded-full bg-aurum-surface font-body text-sm font-bold text-aurum-text"
      >
        <span className="truncate">{summary}</span>
        <ChevronDown className="w-4 h-4 shrink-0" aria-hidden="true" />
      </button>

      <Modal open={open} title="Saring dasbor" compact closeOnBack onClose={close}>
        <div className="space-y-5">
          <ChoiceChips
            label="Periode"
            options={DATE_PRESETS.map((p) => ({ value: p.key, label: p.label }))}
            value={[datePreset]}
            onToggle={(key) => {
              setDatePreset(key);
              if (key !== "custom") close();
            }}
          />
          {datePreset === "custom" && (
            <div className="grid grid-cols-2 gap-2">
              <label className="min-w-0">
                <span className={fieldLabelClass}>Dari</span>
                <input
                  type="date"
                  value={filter.fromDate}
                  max={filter.toDate}
                  onChange={(e) => setDateRange(e.target.value, filter.toDate)}
                  className={fieldInputClass}
                />
              </label>
              <label className="min-w-0">
                <span className={fieldLabelClass}>Sampai</span>
                <input
                  type="date"
                  value={filter.toDate}
                  min={filter.fromDate}
                  onChange={(e) => setDateRange(filter.fromDate, e.target.value)}
                  className={fieldInputClass}
                />
              </label>
            </div>
          )}
          <ChoiceChips
            label="Pasar"
            options={[
              { value: ALL, label: "Semua pasar" },
              ...LOCATIONS.map((loc) => ({ value: loc, label: locationLabel(loc) })),
            ]}
            value={[filter.location ?? ALL]}
            onToggle={(loc) => {
              setLocation(loc === ALL ? null : loc);
              close();
            }}
          />
          <label className="block">
            <span className={fieldLabelClass}>Produk</span>
            <select
              value={filter.kode ?? ""}
              onChange={(e) => {
                setKode(e.target.value || null);
                close();
              }}
              className={fieldInputClass}
            >
              <option value="">Semua produk</option>
              {(products ?? []).map((p) => (
                <option key={p.kode} value={p.kode}>
                  {p.kode}
                </option>
              ))}
            </select>
          </label>
        </div>
      </Modal>
    </>
  );
}
