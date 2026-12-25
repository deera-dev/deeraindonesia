import { Lock, LockOpen } from "lucide-react";
import { useState } from "react";
import { labelCls } from "../../../shared/lib/format";

function fmtK(v: number) {
  return v >= 1000 ? `${v / 1000}k` : String(v);
}

interface RangeSliderProps {
  label: string;
  value: number | string;
  min: number;
  max: number;
  step?: number;
  marks?: number[];
  onChange: (v: number) => void;
}

export default function RangeSlider({
  label,
  value,
  min,
  max,
  step = 1000,
  marks = [],
  onChange,
}: RangeSliderProps) {
  const [locked, setLocked] = useState(true);
  return (
    <div>
      <div className="flex items-center justify-between mb-1.5">
        <span className={labelCls}>{label}</span>
        <div className="flex items-center gap-2">
          <span className="font-body text-sm text-aurum-text">
            Rp {Number(value).toLocaleString("id-ID")}
          </span>
          <button
            type="button"
            onClick={() => setLocked((v) => !v)}
            className="inline-flex items-center gap-1 text-[10px] font-body tracking-[0.1em] uppercase text-aurum-text-muted hover:text-aurum-accent transition underline"
          >
            {locked ? (
              <>
                <Lock className="w-3 h-3" aria-hidden="true" /> Ubah
              </>
            ) : (
              <>
                <LockOpen className="w-3 h-3" aria-hidden="true" /> Kunci
              </>
            )}
          </button>
        </div>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        disabled={locked}
        onChange={(e) => {
          if (locked) return;
          onChange(Number(e.target.value));
        }}
        style={{ accentColor: "rgb(var(--accent))" }}
        className={`w-full ${locked ? "opacity-50 cursor-not-allowed" : ""}`}
      />
      {marks.length > 0 && (
        <div className="flex flex-wrap gap-1.5 mt-2">
          {marks.map((m) => (
            <button
              key={m}
              type="button"
              disabled={locked}
              onClick={() => {
                if (locked) return;
                onChange(m);
              }}
              className={`px-2 py-1 text-xs font-body rounded-none border transition ${locked ? "opacity-50 cursor-not-allowed" : ""} ${
                Number(value) === m
                  ? "border-aurum-accent text-aurum-accent bg-aurum-accent-soft"
                  : "border-aurum-border text-aurum-text-muted hover:border-aurum-accent"
              }`}
            >
              {fmtK(m)}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
