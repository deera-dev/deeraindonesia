import { toast } from "@deera/shared/features/toast/hooks";
import { friendlyError } from "@deera/shared/lib/friendlyError";
import { useState } from "react";
import { useCmtKasbon, useDeleteCmtKasbon } from "../hooks";
import { calcKasbonOutstandingByVendor } from "../utils";

export default function KasbonVendorSection() {
  const { rows, loading } = useCmtKasbon();
  const deleteKasbon = useDeleteCmtKasbon();
  const [open, setOpen] = useState(false);

  const outstandingByVendor = calcKasbonOutstandingByVendor(rows);
  const outstandingVendors = Object.entries(outstandingByVendor).filter(([, sisa]) => sisa > 0);
  const belumRows = rows.filter((r) => r.status === "belum");

  async function handleDelete(id: string) {
    try {
      await deleteKasbon(id);
      toast.success("Kasbon dihapus.");
    } catch (err) {
      toast.error(friendlyError("menghapus kasbon vendor", err));
    }
  }

  if (loading || outstandingVendors.length === 0) return null;

  return (
    <div className="mb-4 border border-aurum-border">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="w-full flex items-center justify-between px-3 py-2.5"
      >
        <span className="text-xs text-aurum-text-muted font-semibold">
          Kasbon Vendor Belum Lunas ({outstandingVendors.length})
        </span>
        <span
          aria-hidden="true"
          className={`text-aurum-text-muted text-[10px] transition-transform ${open ? "rotate-180" : ""}`}
        >
          ▾
        </span>
      </button>
      {open && (
        <div className="px-3 pb-3 space-y-2">
          <p className="text-[11px] text-aurum-text-muted/70">
            Tambah kasbon lewat tombol "+ Kasbon" di kartu vendor.
          </p>
          <div className="space-y-1.5">
            {outstandingVendors.map(([vendor, sisa]) => (
              <div
                key={vendor}
                className="flex items-center justify-between gap-2 bg-aurum-surface-raised px-2.5 py-2"
              >
                <span className="text-sm text-aurum-text truncate">{vendor}</span>
                <span className="text-sm font-semibold text-aurum-warning shrink-0">
                  {sisa.toLocaleString("id-ID")}
                </span>
              </div>
            ))}
            {belumRows.length > 0 && (
              <div className="space-y-1 pt-1">
                {belumRows.map((k) => (
                  <div
                    key={k.id}
                    className="flex items-center gap-2 text-[11px] text-aurum-text-muted/70"
                  >
                    <span className="flex-1 truncate">
                      {k.nama_vendor} · {k.tanggal} · sisa {Number(k.sisa).toLocaleString("id-ID")}
                      {k.keterangan ? ` · ${k.keterangan}` : ""}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleDelete(k.id)}
                      className="shrink-0 text-aurum-text-muted hover:text-aurum-danger"
                    >
                      Hapus
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
