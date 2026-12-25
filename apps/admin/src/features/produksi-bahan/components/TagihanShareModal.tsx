import { useBackButtonClose } from "@deera/shared/hooks/useBackButtonClose";
import { useEffect, useMemo, useRef, useState } from "react";
import type { TagihanGroup } from "../schema";
import { fmtBulan, fmtRp, generateTagihanWA } from "../utils";
import TagihanShareCard from "./TagihanShareCard";

export default function TagihanShareModal({
  groups,
  onClose,
}: {
  groups: TagihanGroup[];
  onClose: () => void;
}) {
  useBackButtonClose(true, onClose);
  const cardRef = useRef<HTMLDivElement>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const [copied, setCopied] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [selectedBulan, setSelectedBulan] = useState(
    () => new Set<string>((groups ?? []).map((g) => g.bulan)),
  );

  useEffect(() => {
    if (!dropdownOpen) return;
    function handleClickOutside(e: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setDropdownOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [dropdownOpen]);

  const filteredGroups = useMemo(
    () => (groups ?? []).filter((g) => selectedBulan.has(g.bulan)),
    [groups, selectedBulan],
  );
  const waText = generateTagihanWA(filteredGroups).replace(/\\n/g, "\n");
  const allSelected =
    (groups ?? []).length > 0 && (groups ?? []).every((g) => selectedBulan.has(g.bulan));
  const nothingSelected = filteredGroups.length === 0;
  const dropdownLabel = nothingSelected
    ? "Pilih Bulan"
    : allSelected
      ? "Semua Bulan"
      : selectedBulan.size === 1
        ? fmtBulan(`${filteredGroups[0]?.bulan}-01`)
        : `${selectedBulan.size} Bulan Dipilih`;

  function toggleBulan(bulan: string) {
    setSelectedBulan((prev) => {
      const next = new Set(prev);
      if (next.has(bulan)) next.delete(bulan);
      else next.add(bulan);
      return next;
    });
  }

  function selectAllBulan() {
    setSelectedBulan(new Set((groups ?? []).map((g) => g.bulan)));
  }

  function clearAllBulan() {
    setSelectedBulan(new Set());
  }

  function copyText() {
    navigator.clipboard.writeText(waText).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  }

  function shareText() {
    window.open("https://wa.me/?text=" + encodeURIComponent(waText), "_blank");
  }

  async function downloadImage() {
    setGenerating(true);
    try {
      const { toPng } = await import("html-to-image");
      const dataUrl = await toPng(cardRef.current!, { pixelRatio: 3 });
      const a = document.createElement("a");
      a.href = dataUrl;
      a.download = "tagihan-bahan.png";
      a.click();
    } finally {
      setGenerating(false);
    }
  }

  async function shareImage() {
    setGenerating(true);
    try {
      const { toPng } = await import("html-to-image");
      const dataUrl = await toPng(cardRef.current!, { pixelRatio: 3 });
      const res = await fetch(dataUrl);
      const blob = await res.blob();
      const file = new File([blob], "tagihan-bahan.png", { type: "image/png" });
      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        await navigator.share({ files: [file], title: "Tagihan Bahan Baku — Deera" });
      } else {
        const a = document.createElement("a");
        a.href = dataUrl;
        a.download = file.name;
        a.click();
      }
    } catch (err) {
      if ((err as Error)?.name !== "AbortError") throw err;
    } finally {
      setGenerating(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end md:items-center justify-center bg-black/60 backdrop-blur-sm">
      <div className="absolute inset-0" onClick={onClose} />
      <div className="relative bg-skin-card w-full h-[100dvh] md:h-auto max-w-lg md:max-h-[90dvh] flex flex-col border-t-2 md:border-2 border-skin-bdr shadow-xl">
        <div className="flex items-center justify-between px-4 py-4 border-b border-skin-bdr flex-shrink-0">
          <h2 className="font-editorial text-sm tracking-[0.2em] uppercase text-skin-text2">
            Bagikan Tagihan
          </h2>
          <button
            aria-label="Tutup"
            onClick={onClose}
            className="text-skin-text3 hover:text-red-500 text-2xl leading-none transition"
          >
            ×
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          <div ref={dropdownRef} className="relative">
            <p className="font-editorial text-[10px] tracking-[0.15em] uppercase text-skin-text3 mb-2">
              Pilih Bulan
            </p>
            <button
              type="button"
              onClick={() => setDropdownOpen((v) => !v)}
              className="w-full flex items-center justify-between px-3 py-2.5 bg-skin-page border border-skin-bdr text-sm text-skin-text hover:border-skin-accent transition"
            >
              <span>{dropdownLabel}</span>
              <span className="text-skin-text3 text-xs">{dropdownOpen ? "▴" : "▾"}</span>
            </button>

            {dropdownOpen && (
              <div className="absolute z-10 top-full left-0 right-0 mt-1 bg-skin-card border border-skin-bdr shadow-xl max-h-64 overflow-y-auto">
                <button
                  type="button"
                  onClick={allSelected ? clearAllBulan : selectAllBulan}
                  className="w-full text-left px-3 py-2 text-[11px] font-editorial tracking-[0.08em] uppercase text-skin-accent-text hover:bg-skin-page border-b border-skin-bdr-lt"
                >
                  {allSelected ? "Batal Pilih Semua" : "Pilih Semua"}
                </button>
                {(groups ?? []).map((g) => {
                  const isSelected = selectedBulan.has(g.bulan);
                  return (
                    <label
                      key={g.bulan}
                      className="flex items-center gap-2 px-3 py-2 text-sm text-skin-text hover:bg-skin-page cursor-pointer"
                    >
                      <input
                        type="checkbox"
                        checked={isSelected}
                        onChange={() => toggleBulan(g.bulan)}
                        className="accent-skin-accent"
                      />
                      <span className="flex-1">{fmtBulan(`${g.bulan}-01`)}</span>
                      <span className="text-skin-text3 text-xs">{fmtRp(g.total)}</span>
                    </label>
                  );
                })}
              </div>
            )}
          </div>

          {nothingSelected ? (
            <p className="text-center text-sm text-skin-text4 py-8">Pilih minimal satu bulan.</p>
          ) : (
            <>
              <div>
                <p className="font-editorial text-[10px] tracking-[0.15em] uppercase text-skin-text3 mb-2">
                  Preview Gambar
                </p>
                <div className="flex justify-center">
                  <TagihanShareCard ref={cardRef} groups={filteredGroups} />
                </div>
              </div>

              <div>
                <p className="font-editorial text-[10px] tracking-[0.15em] uppercase text-skin-text3 mb-2">
                  Preview Teks WhatsApp
                </p>
                <pre className="bg-skin-raised border border-skin-bdr px-3 py-3 text-xs text-skin-text font-mono whitespace-pre-wrap leading-relaxed max-h-52 overflow-y-auto">
                  {waText}
                </pre>
              </div>
            </>
          )}

          <div className="grid grid-cols-2 gap-2">
            <button
              disabled={nothingSelected}
              onClick={copyText}
              className={`py-3 font-editorial text-xs tracking-[0.1em] uppercase border-2 transition disabled:opacity-40 disabled:cursor-not-allowed ${copied ? "border-emerald-500 text-emerald-500" : "border-skin-bdr text-skin-text2 hover:border-skin-accent hover:text-skin-accent-text"}`}
            >
              {copied ? "✓ Disalin!" : "Salin Teks"}
            </button>
            <button
              disabled={nothingSelected}
              onClick={shareText}
              className="py-3 font-editorial text-xs tracking-[0.1em] uppercase bg-[#25D366] hover:bg-[#1eb558] text-white transition disabled:opacity-40 disabled:cursor-not-allowed"
            >
              Bagikan Teks
            </button>
            <button
              disabled={nothingSelected || generating}
              onClick={downloadImage}
              className="py-3 font-editorial text-xs tracking-[0.1em] uppercase border-2 border-skin-bdr text-skin-text2 hover:border-skin-accent hover:text-skin-accent-text transition disabled:opacity-40 disabled:cursor-not-allowed"
            >
              {generating ? "Memproses..." : "Unduh Gambar"}
            </button>
            <button
              disabled={nothingSelected || generating}
              onClick={shareImage}
              className="py-3 font-editorial text-xs tracking-[0.1em] uppercase bg-skin-accent hover:bg-skin-accent-hover text-skin-on-accent transition disabled:opacity-40 disabled:cursor-not-allowed"
            >
              Bagikan Gambar
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
