import type { ReactNode } from "react";
import { fmtRp, linkCls } from "../../../shared/lib/format";
import { type KartuDraft, kartuJumlah, kartuSub, kartuText } from "../jahitDraft";

interface KartuLineProps {
  it: KartuDraft;
  onOpen: () => void;
  openLabel?: string;
  children?: ReactNode;
}

/** One sewn card in one line: code, size, color, pcs and pay. */
export default function KartuLine({ it, onOpen, openLabel = "Ubah", children }: KartuLineProps) {
  const kode = kartuText(it, "kode") || "Belum ada kode";
  const detail = [kartuText(it, "ukuran"), kartuText(it, "warna")].filter(Boolean).join(", ");
  return (
    <div>
      <button
        type="button"
        onClick={onOpen}
        aria-label={`${openLabel} ${kode} ${detail}`.trim()}
        className="w-full min-h-14 py-2 flex items-center gap-3 text-left font-body"
      >
        <span className="flex-1 min-w-0">
          <span className="block text-base font-bold leading-snug text-aurum-text break-words">
            {kode}
          </span>
          <span className="block text-sm font-semibold leading-snug text-aurum-text-muted">
            {detail && `${detail}, `}
            {kartuJumlah(it)} pcs x {Number(it.upah || 0).toLocaleString("id-ID")}
          </span>
        </span>
        <span className="shrink-0 text-right">
          <span className="block text-base font-extrabold tabular-nums text-aurum-text">
            {fmtRp(kartuSub(it))}
          </span>
          <span className={linkCls}>{openLabel}</span>
        </span>
      </button>
      {it.rateMissing && (
        <p className="pb-2 font-body text-sm font-semibold text-aurum-warning">
          Upahnya belum ada di batch, dihitung {fmtRp(Number(it.upah) || 0)}.
        </p>
      )}
      {it.jahitCardId && it.cardStatus === "done" && (
        <p className="pb-2 font-body text-sm font-semibold text-aurum-warning">
          Kartu ini sudah pernah digajikan. Cek dulu.
        </p>
      )}
      {children}
    </div>
  );
}
