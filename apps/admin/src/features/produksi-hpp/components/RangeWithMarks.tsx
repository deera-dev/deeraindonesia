import { NumberField } from "@deera/shared/components/aurum";
import { useState } from "react";
import { fmtRp } from "../utils";

export default function RangeWithMarks({
  value,
  onChange,
  min,
  max,
  step = 500,
  marks = [],
  zeroLabel = null,
}: {
  value: number | string;
  onChange: (v: number) => void;
  min: number;
  max: number;
  step?: number;
  marks?: { value: number; label: string }[];
  zeroLabel?: string | null;
}) {
  const [showManual, setShowManual] = useState(false);
  const [locked, setLocked] = useState(true);
  const num = Number(value) || 0;
  const pct = (v: number) => `${((v - min) / (max - min)) * 100}%`;

  return (
    <div className="space-y-1">
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={Math.min(Math.max(num, min), max)}
        disabled={locked}
        onChange={(e) => {
          if (locked) return;
          onChange(Number(e.target.value));
        }}
        className={`w-full accent-aurum-accent cursor-pointer h-1.5 ${locked ? "opacity-50 cursor-not-allowed" : ""}`}
      />
      <div className="relative h-6 mx-0.5 select-none">
        <span className="absolute left-0 top-0 text-[10px] text-aurum-text-muted/70 -translate-x-1/2">
          {min === 0 ? (zeroLabel ?? "0") : `${min / 1000}rb`}
        </span>
        <span className="absolute right-0 top-0 text-[10px] text-aurum-text-muted/70 translate-x-1/2">
          {max / 1000}rb
        </span>
        {marks.map((m) => (
          <button
            key={m.value}
            type="button"
            disabled={locked}
            onClick={() => {
              if (locked) return;
              onChange(m.value);
            }}
            style={{ left: pct(m.value) }}
            className={`absolute top-0 -translate-x-1/2 flex flex-col items-center gap-0.5 group ${locked ? "opacity-50 cursor-not-allowed" : ""}`}
          >
            <div className="w-px h-2 bg-aurum-accent/50 group-hover:bg-aurum-accent transition" />
            <span className="text-[10px] text-aurum-accent/70 group-hover:text-aurum-accent transition font-semibold whitespace-nowrap">
              {m.label}
            </span>
          </button>
        ))}
      </div>
      <div className="flex items-center justify-between gap-2">
        <span className="text-sm font-bold text-aurum-accent">
          {num === 0 && zeroLabel ? zeroLabel : fmtRp(num)}
        </span>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setLocked((v) => !v)}
            className="text-[11px] font-body text-aurum-text-muted hover:text-aurum-accent transition underline"
          >
            {locked ? "🔒 Ubah" : "🔓 Kunci"}
          </button>
          <button
            type="button"
            disabled={locked}
            onClick={() => setShowManual((v) => !v)}
            className={`text-[11px] font-body text-aurum-text-muted hover:text-aurum-accent transition underline ${locked ? "opacity-50 cursor-not-allowed" : ""}`}
          >
            {showManual ? "Tutup" : "Input manual"}
          </button>
        </div>
      </div>
      {showManual && !locked && (
        <NumberField
          kind="money"
          min={0}
          className="w-full px-3 py-2 bg-aurum-surface border border-aurum-border text-aurum-text text-sm focus:outline-none focus:border-aurum-accent transition"
          value={num}
          onChange={(v) => onChange(Number(v))}
        />
      )}
    </div>
  );
}
