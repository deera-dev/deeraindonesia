import { useState } from "react";
import { useAuth } from "@deera/shared/features/auth/hooks";
import { toast } from "@deera/shared/features/toast/hooks";
import { useCmtKasbon, useCreateCmtKasbon, useDeleteCmtKasbon } from "../hooks";
import { calcKasbonOutstandingByVendor } from "../utils";

export default function KasbonVendorSection() {
  const { user } = useAuth();
  const { rows, loading } = useCmtKasbon();
  const { createKasbon, creating } = useCreateCmtKasbon();
  const deleteKasbon = useDeleteCmtKasbon();
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState(null);
  const [namaVendor, setNamaVendor] = useState("");
  const [jumlah, setJumlah] = useState("");
  const [tanggal, setTanggal] = useState(() => new Date().toISOString().slice(0, 10));
  const [keterangan, setKeterangan] = useState("");

  const outstandingByVendor = calcKasbonOutstandingByVendor(rows);
  const outstandingVendors = Object.entries(outstandingByVendor).filter(([, sisa]) => sisa > 0);
  const belumRows = rows.filter((r) => r.status === "belum");

  function resetForm() {
    setNamaVendor("");
    setJumlah("");
    setTanggal(new Date().toISOString().slice(0, 10));
    setKeterangan("");
    setForm(null);
  }

  async function handleSubmit(e) {
    e.preventDefault();
    try {
      await createKasbon({ namaVendor, tanggal, jumlah, keterangan, user });
      toast.success("Kasbon dicatat.");
      resetForm();
    } catch (err) {
      toast.error("Gagal: " + err.message);
    }
  }

  async function handleDelete(id) {
    try {
      await deleteKasbon(id);
      toast.success("Kasbon dihapus.");
    } catch (err) {
      toast.error("Gagal: " + err.message);
    }
  }

  return (
    <div className="mb-4 border border-skin-bdr-lt">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="w-full flex items-center justify-between px-3 py-2.5"
      >
        <span className="text-xs text-skin-text3 uppercase tracking-[0.12em] font-semibold">
          Kasbon Vendor{outstandingVendors.length > 0 ? ` (${outstandingVendors.length})` : ""}
        </span>
        <span
          aria-hidden="true"
          className={`text-skin-text3 text-[10px] transition-transform ${open ? "rotate-180" : ""}`}
        >
          ▾
        </span>
      </button>
      {open && (
        <div className="px-3 pb-3 space-y-2">
          {loading ? (
            <p className="text-xs text-skin-text4">Memuat...</p>
          ) : outstandingVendors.length === 0 ? (
            <p className="text-xs text-skin-text4">Belum ada kasbon vendor yang belum lunas.</p>
          ) : (
            <div className="space-y-1.5">
              {outstandingVendors.map(([vendor, sisa]) => (
                <div
                  key={vendor}
                  className="flex items-center justify-between gap-2 bg-skin-raised px-2.5 py-2"
                >
                  <span className="text-sm text-skin-text truncate">{vendor}</span>
                  <span className="text-sm font-semibold text-amber-600 shrink-0">
                    {sisa.toLocaleString("id-ID")}
                  </span>
                </div>
              ))}
              {belumRows.length > 0 && (
                <div className="space-y-1 pt-1">
                  {belumRows.map((k) => (
                    <div key={k.id} className="flex items-center gap-2 text-[11px] text-skin-text4">
                      <span className="flex-1 truncate">
                        {k.nama_vendor} · {k.tanggal} · sisa {Number(k.sisa).toLocaleString("id-ID")}
                        {k.keterangan ? ` · ${k.keterangan}` : ""}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleDelete(k.id)}
                        className="shrink-0 text-skin-text3 hover:text-red-600"
                      >
                        Hapus
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {form ? (
            <form onSubmit={handleSubmit} className="space-y-2 border-t border-skin-bdr-lt pt-2">
              <input
                type="text"
                required
                placeholder="Nama vendor"
                value={namaVendor}
                onChange={(e) => setNamaVendor(e.target.value)}
                className="w-full border border-skin-bdr bg-skin-card px-2.5 py-1.5 text-sm text-skin-text"
              />
              <div className="flex gap-2">
                <input
                  type="number"
                  min="1"
                  required
                  placeholder="Jumlah"
                  value={jumlah}
                  onChange={(e) => setJumlah(e.target.value)}
                  className="flex-1 border border-skin-bdr bg-skin-card px-2.5 py-1.5 text-sm text-skin-text"
                />
                <input
                  type="date"
                  required
                  value={tanggal}
                  onChange={(e) => setTanggal(e.target.value)}
                  className="flex-1 border border-skin-bdr bg-skin-card px-2.5 py-1.5 text-sm text-skin-text"
                />
              </div>
              <input
                type="text"
                placeholder="Keterangan (opsional)"
                value={keterangan}
                onChange={(e) => setKeterangan(e.target.value)}
                className="w-full border border-skin-bdr bg-skin-card px-2.5 py-1.5 text-sm text-skin-text"
              />
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={resetForm}
                  className="flex-1 py-2 text-xs font-editorial tracking-[0.08em] uppercase border border-skin-bdr text-skin-text2"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={creating}
                  className="flex-1 py-2 text-xs font-editorial tracking-[0.08em] uppercase text-skin-on-accent bg-skin-accent hover:bg-skin-accent-hover transition disabled:opacity-50"
                >
                  {creating ? "Menyimpan..." : "Simpan Kasbon"}
                </button>
              </div>
            </form>
          ) : (
            <button
              type="button"
              onClick={() => setForm(true)}
              className="w-full py-2 text-xs font-editorial tracking-[0.08em] uppercase border border-skin-bdr text-skin-text2"
            >
              + Kasbon Vendor
            </button>
          )}
        </div>
      )}
    </div>
  );
}
