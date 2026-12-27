import { useState } from "react";
import { formatSaleLocationBreakdown } from "../../../shared/lib/salesUtils";
import type { HistoryRiwayatItem, HistorySnapshot, RiwayatItem, SaleRiwayatItem } from "../schema";
import { formatRp, formatTime, getMeta } from "../utils";

export default function RiwayatCard({ item }: { item: RiwayatItem }) {
  const [open, setOpen] = useState(false);
  const meta = getMeta(item.action);
  const locBreakdown = item._type === "sale" ? formatSaleLocationBreakdown(item) : null;

  return (
    <div className="border border-transparent bg-aurum-surface">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="w-full flex items-start gap-3 px-4 py-3 text-left hover:bg-aurum-accent-soft transition"
      >
        <span
          className={`flex-shrink-0 mt-0.5 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide border ${meta.badgeCls}`}
        >
          {meta.label}
        </span>

        <div className="flex-1 min-w-0">
          <p className="text-sm text-aurum-text leading-snug truncate">
            {item._type === "sale" ? (
              <>
                {item.buyer_name || "Tanpa nama"}
                {item.buyer_hp && (
                  <span className="text-aurum-text-muted ml-1">· {item.buyer_hp}</span>
                )}
              </>
            ) : (
              item.nama || item.kode || "–"
            )}
          </p>
          <p className="flex flex-wrap gap-x-2 text-xs text-aurum-text-muted mt-0.5">
            {item.user_name && <span className="whitespace-nowrap">{item.user_name}</span>}
            <span className="whitespace-nowrap">{formatTime(item.changed_at)}</span>
            {item._type === "sale" && item.location && (
              <span className="capitalize whitespace-nowrap">{item.location}</span>
            )}
            {locBreakdown && (
              <span className="whitespace-nowrap text-aurum-accent">{locBreakdown}</span>
            )}
          </p>
        </div>

        {item._type === "sale" && (
          <span
            className={`flex-shrink-0 text-sm font-medium ${item.action === "retur" ? "text-aurum-danger" : "text-aurum-accent"}`}
          >
            {item.action === "retur" ? "–" : "+"}
            {formatRp(item.total)}
          </span>
        )}

        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          className={`flex-shrink-0 w-4 h-4 text-aurum-text-muted/70 transition-transform mt-0.5 ${open ? "rotate-180" : ""}`}
        >
          <polyline points="6 9 12 15 18 9" />
        </svg>
      </button>

      {open && (
        <div className="px-4 pb-4 pt-1 border-t border-aurum-border text-sm text-aurum-text space-y-2">
          {item._type === "sale" ? <SaleDetail item={item} /> : <HistoryDetail item={item} />}
        </div>
      )}
    </div>
  );
}

function SaleDetail({ item }: { item: SaleRiwayatItem }) {
  return (
    <>
      {(item.items ?? []).length > 0 && (
        <table className="w-full text-xs">
          <thead>
            <tr className="text-aurum-text-muted">
              <th className="text-left pb-1 font-medium">Produk</th>
              <th className="text-center pb-1 font-medium">Uk</th>
              <th className="text-center pb-1 font-medium">Qty</th>
              <th className="text-right pb-1 font-medium">Harga</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-aurum-border">
            {item.items.map((it, i) => (
              <tr key={i}>
                <td className="py-1 pr-2 leading-snug">
                  <span className="text-aurum-text-muted">{it.kode}</span>
                  {it.warna && it.warna !== "_" && (
                    <span className="ml-1 text-aurum-text-muted">
                      · {Array.isArray(it.warna) ? it.warna.map((w) => w.nama).join("/") : it.warna}
                    </span>
                  )}
                </td>
                <td className="py-1 text-center text-aurum-text-muted">{it.size}</td>
                <td className="py-1 text-center">{it.qty}</td>
                <td className="py-1 text-right">{formatRp(it.harga)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
      <div className="flex justify-between pt-1 border-t border-aurum-border text-sm">
        {item.discount > 0 && (
          <span className="text-aurum-text-muted">Diskon: {formatRp(item.discount)}</span>
        )}
        <span className="ml-auto font-medium text-aurum-text">Total: {formatRp(item.total)}</span>
      </div>
    </>
  );
}

function HistoryDetail({ item }: { item: HistoryRiwayatItem }) {
  const hasChanges = item.before_snapshot && item.snapshot;
  if (!hasChanges && !item.snapshot && !item.before_snapshot) {
    return <p className="text-aurum-text-muted text-xs italic">Tidak ada detail tersimpan.</p>;
  }

  if (item.category === "pelanggan") {
    const after = item.snapshot;
    const before = item.before_snapshot;
    if (before && after) {
      return (
        <div className="space-y-1 text-xs">
          {(["nama", "no_hp", "alamat"] as const).map((field) => {
            if (before[field] === after[field]) return null;
            return (
              <div key={field} className="flex gap-2">
                <span className="text-aurum-text-muted capitalize w-14 flex-shrink-0">
                  {field}:
                </span>
                <span className="line-through text-aurum-danger/70">{before[field] || "–"}</span>
                <span className="text-aurum-success">→ {after[field] || "–"}</span>
              </div>
            );
          })}
        </div>
      );
    }
    const info = after || before;
    return (
      <div className="text-xs space-y-0.5">
        {info?.nama && (
          <p>
            <span className="text-aurum-text-muted">Nama: </span>
            {info.nama}
          </p>
        )}
        {info?.no_hp && (
          <p>
            <span className="text-aurum-text-muted">No HP: </span>
            {info.no_hp}
          </p>
        )}
        {info?.alamat && (
          <p>
            <span className="text-aurum-text-muted">Alamat: </span>
            {info.alamat}
          </p>
        )}
      </div>
    );
  }

  if (item.category === "produk") {
    const before = item.before_snapshot;
    const after = item.snapshot;
    const isEditAction = item.action === "edit" && before && after;

    if (isEditAction) {
      const FIELDS: {
        key: "kode" | "nama" | "bahan" | "hpp";
        label: string;
        fmt?: (v: HistorySnapshot["hpp"] | string) => string;
      }[] = [
        { key: "kode", label: "Kode" },
        { key: "nama", label: "Nama" },
        { key: "bahan", label: "Bahan" },
        { key: "hpp", label: "HPP", fmt: formatRp },
      ];

      const variantsBefore =
        (before.variants ?? []).map((v) => `${v.size}: ${formatRp(v.harga)}`).join(" · ") || "–";
      const variantsAfter =
        (after.variants ?? []).map((v) => `${v.size}: ${formatRp(v.harga)}`).join(" · ") || "–";
      const variantChanged = variantsBefore !== variantsAfter;

      const warnaBefore = (before.warna ?? []).join(", ") || "–";
      const warnaAfter = (after.warna ?? []).join(", ") || "–";
      const warnaChanged = warnaBefore !== warnaAfter;

      const changedFields = FIELDS.filter(
        (f) => String(before[f.key] ?? "") !== String(after[f.key] ?? ""),
      );
      const hasAnyChange = changedFields.length > 0 || variantChanged || warnaChanged;

      return (
        <div className="text-xs space-y-2">
          <p className="text-aurum-text-muted font-semibold">Perubahan</p>
          {!hasAnyChange && (
            <p className="text-aurum-text-muted/70 italic">Tidak ada perubahan terdeteksi.</p>
          )}
          {changedFields.map(({ key, label, fmt }) => (
            <div key={key}>
              <p className="text-aurum-text-muted mb-0.5">{label}</p>
              <div className="flex items-center gap-2 flex-wrap">
                <span className="line-through text-aurum-danger">
                  {fmt ? fmt(before[key]) : before[key] || "–"}
                </span>
                <span className="text-aurum-text-muted/70">→</span>
                <span className="text-aurum-success font-medium">
                  {fmt ? fmt(after[key]) : after[key] || "–"}
                </span>
              </div>
            </div>
          ))}
          {variantChanged && (
            <div>
              <p className="text-aurum-text-muted mb-0.5">Harga per Ukuran</p>
              <p className="line-through text-aurum-danger">{variantsBefore}</p>
              <p className="text-aurum-success font-medium">{variantsAfter}</p>
            </div>
          )}
          {warnaChanged && (
            <div>
              <p className="text-aurum-text-muted mb-0.5">Warna</p>
              <div className="flex items-center gap-2 flex-wrap">
                <span className="line-through text-aurum-danger">{warnaBefore}</span>
                <span className="text-aurum-text-muted/70">→</span>
                <span className="text-aurum-success font-medium">{warnaAfter}</span>
              </div>
            </div>
          )}
        </div>
      );
    }

    const snap = after || before;
    return (
      <div className="text-xs space-y-0.5">
        {item.kode && (
          <p>
            <span className="text-aurum-text-muted">Kode: </span>
            {item.kode}
          </p>
        )}
        {snap?.nama && (
          <p>
            <span className="text-aurum-text-muted">Nama: </span>
            {snap.nama}
          </p>
        )}
        {snap?.bahan && (
          <p>
            <span className="text-aurum-text-muted">Bahan: </span>
            {snap.bahan}
          </p>
        )}
        {snap?.hpp != null && (
          <p>
            <span className="text-aurum-text-muted">HPP: </span>
            {formatRp(snap.hpp)}
          </p>
        )}
        {(snap?.variants?.length ?? 0) > 0 && (
          <p>
            <span className="text-aurum-text-muted">Ukuran: </span>
            {snap?.variants?.map((v) => `${v.size} ${formatRp(v.harga)}`).join(" · ")}
          </p>
        )}
      </div>
    );
  }

  if (item.category === "stok" || item.category === "transfer") {
    const snap = item.snapshot;
    return (
      <div className="text-xs space-y-0.5">
        {item.kode && (
          <p>
            <span className="text-aurum-text-muted">Kode/No: </span>
            {item.kode}
          </p>
        )}
        {snap?.from_location && (
          <p>
            <span className="text-aurum-text-muted">Dari: </span>
            {snap.from_location} → {snap.to_location}
          </p>
        )}
      </div>
    );
  }

  return (
    <p className="text-xs text-aurum-text-muted">
      {item.kode} {item.nama}
    </p>
  );
}
