import { cldUrl } from "@deera/shared/lib/cloudinary";
import { useState } from "react";
import type { BahanItemRow } from "../schema";
import { fmtDateShort, fmtRp } from "../utils";
import JTBadge from "./JTBadge";

export default function BahanCard({
  item,
  isPinjam,
  onEdit,
  onDelete,
  onToggleLunas,
  onSuratJalan,
}: {
  item: BahanItemRow;
  isPinjam?: boolean;
  onEdit: (item: BahanItemRow) => void;
  onDelete: (item: BahanItemRow) => void;
  onToggleLunas: (item: BahanItemRow) => void;
  onSuratJalan?: (item: BahanItemRow) => void;
}) {
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <div className="bg-aurum-surface border border-transparent p-4 space-y-2">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0 flex-1">
          <p className="font-semibold text-aurum-text leading-snug">{item.nama_bahan}</p>
          <p className="text-xs text-aurum-text-muted">
            {Number(item.jumlah)} {item.satuan}
            {item.total_harga > 0 && item.jumlah > 0 && (
              <span>
                {" "}
                · Rp {Math.round(item.total_harga / item.jumlah).toLocaleString("id-ID")}/
                {item.satuan}
              </span>
            )}
            {isPinjam && (item.jumlah_warna ?? 0) > 1 ? ` · ${item.jumlah_warna} warna` : ""}
            {item.kode_bahan ? ` · ${item.kode_bahan}` : ""}
          </p>
          {isPinjam && (
            <p className="text-xs text-aurum-text-muted">
              {item.arah_pinjam === "keluar" ? (
                <span className="text-aurum-warning font-semibold">↑ Keluar · </span>
              ) : (
                <span className="text-aurum-success font-semibold">↓ Masuk · </span>
              )}
              dari: <span className="text-aurum-text">{item.nama_pemberi || "—"}</span>
              {item.nama_peminjam ? (
                <>
                  {" "}
                  → <span className="text-aurum-text">{item.nama_peminjam}</span>
                </>
              ) : null}
            </p>
          )}
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <JTBadge jatuh_tempo={item.jatuh_tempo} status_bayar={item.status_bayar} />
          <div className="relative">
            <button
              onClick={() => setMenuOpen((v) => !v)}
              className="w-8 h-8 flex items-center justify-center text-aurum-text-muted hover:text-aurum-text border border-aurum-border transition text-lg leading-none"
            >
              ⋮
            </button>
            {menuOpen && (
              <>
                <div className="fixed inset-0 z-40" onClick={() => setMenuOpen(false)} />
                <div className="absolute right-0 top-9 z-50 bg-aurum-surface border border-transparent shadow-lg w-max min-w-40 py-1">
                  <button
                    onClick={() => {
                      setMenuOpen(false);
                      onEdit(item);
                    }}
                    className="w-full text-left px-4 py-2.5 text-sm text-aurum-text hover:text-aurum-accent transition"
                  >
                    Edit
                  </button>
                  <button
                    onClick={() => {
                      setMenuOpen(false);
                      onToggleLunas(item);
                    }}
                    className="w-full text-left px-4 py-2.5 text-sm text-aurum-text hover:text-aurum-accent transition"
                  >
                    {item.status_bayar === "lunas" ? "Tandai Belum Lunas" : "Tandai Lunas"}
                  </button>
                  {isPinjam && (
                    <button
                      onClick={() => {
                        setMenuOpen(false);
                        onSuratJalan?.(item);
                      }}
                      className="w-full text-left px-4 py-2.5 text-sm text-aurum-text hover:text-aurum-accent transition"
                    >
                      Surat Jalan
                    </button>
                  )}
                  <button
                    onClick={() => {
                      setMenuOpen(false);
                      onDelete(item);
                    }}
                    className="w-full text-left px-4 py-2.5 text-sm text-aurum-danger hover:text-aurum-danger transition"
                  >
                    Hapus
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      </div>

      <div className="flex items-center justify-between pt-1">
        <span className="text-xs text-aurum-text-muted">
          JT: <span className="text-aurum-text">{fmtDateShort(item.jatuh_tempo)}</span>
        </span>
        <span className="font-semibold text-sm text-aurum-accent">{fmtRp(item.total_harga)}</span>
      </div>

      {item.catatan && (
        <p className="text-xs text-aurum-text-muted italic border-t border-aurum-border pt-1.5">
          {item.catatan}
        </p>
      )}

      {item.foto_url && (
        <div className="border-t border-aurum-border pt-2">
          <img
            src={cldUrl(item.foto_url, { width: 200, height: 140, crop: "fill" })}
            alt={item.nama_bahan}
            className="w-full max-w-[200px] h-28 object-cover border border-aurum-border cursor-pointer"
            onClick={() => window.open(item.foto_url ?? undefined, "_blank")}
          />
        </div>
      )}
    </div>
  );
}
