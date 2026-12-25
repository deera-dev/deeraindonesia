import { toast } from "@deera/shared/features/toast/hooks";
import { useBackButtonClose } from "@deera/shared/hooks/useBackButtonClose";
import { useState } from "react";
import { useCmtVendors, useSaveCmtVendor, useUpdateKirimCmtJahit } from "../hooks";
import type { KirimGroup } from "../schema";
import { findCmtVendor } from "../utils";
import VendorInput from "./VendorInput";

const inputCls = "w-full border border-skin-bdr bg-skin-card px-3 py-2 text-sm text-skin-text";

export default function EditKirimModal({
  group,
  onClose,
}: {
  group: KirimGroup;
  onClose: () => void;
}) {
  useBackButtonClose(true, onClose);
  const { vendors } = useCmtVendors();
  const { updateKirim, saving } = useUpdateKirimCmtJahit();
  const { saveVendor } = useSaveCmtVendor();

  const [namaVendor, setNamaVendor] = useState(group.namaVendor ?? "");
  const [lokasiVendor, setLokasiVendor] = useState(
    () => findCmtVendor(vendors, group.namaVendor)?.lokasi ?? "",
  );
  const [tanggalKirim, setTanggalKirim] = useState(group.tanggalKirim ?? "");
  const [estimasiSelesai, setEstimasiSelesai] = useState(group.estimasiSelesai ?? "");
  const [catatan, setCatatan] = useState(group.rows?.[0]?.catatan ?? "");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const nama = findCmtVendor(vendors, namaVendor)?.nama ?? namaVendor.trim();
    try {
      await updateKirim({
        kirimNo: group.kirimNo,
        namaVendor: nama,
        tanggalKirim,
        estimasiSelesai,
        catatan,
      });
    } catch (err) {
      toast.error("Gagal: " + (err as Error).message);
      return;
    }
    try {
      await saveVendor({ nama, lokasi: lokasiVendor });
      toast.success("Kiriman diperbarui.");
    } catch {
      toast.error("Kiriman diperbarui, tapi lokasi vendor belum tersimpan.");
    }
    onClose();
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end md:items-center justify-center bg-black/60 backdrop-blur-sm">
      <div className="absolute inset-0" onClick={onClose} />
      <div className="relative bg-skin-card w-full max-w-lg h-[100dvh] md:h-auto md:max-h-[90dvh] flex flex-col border-t-2 md:border-2 border-skin-bdr shadow-xl">
        <form onSubmit={handleSubmit} className="flex flex-col h-full min-h-0">
          <div className="flex items-center justify-between px-4 py-4 border-b border-skin-bdr-lt flex-shrink-0">
            <h2 className="font-headline text-skin-accent-text text-lg">
              Edit Kiriman {group.kirimNo}
            </h2>
            <button
              type="button"
              onClick={onClose}
              aria-label="Tutup"
              className="text-skin-text3 text-xl leading-none"
            >
              ×
            </button>
          </div>

          <div className="flex-1 overflow-y-auto p-4 space-y-4">
            <VendorInput
              vendors={vendors}
              nama={namaVendor}
              onNamaChange={setNamaVendor}
              lokasi={lokasiVendor}
              onLokasiChange={setLokasiVendor}
            />
            <div className="flex gap-2">
              <div className="flex-1 space-y-1">
                <label htmlFor="edit-kirim-tanggal" className="text-xs text-skin-text3">
                  Tgl Kirim *
                </label>
                <input
                  id="edit-kirim-tanggal"
                  type="date"
                  required
                  value={tanggalKirim}
                  onChange={(e) => setTanggalKirim(e.target.value)}
                  className={inputCls}
                />
              </div>
              <div className="flex-1 space-y-1">
                <label htmlFor="edit-kirim-estimasi" className="text-xs text-skin-text3">
                  Estimasi Selesai
                </label>
                <input
                  id="edit-kirim-estimasi"
                  type="date"
                  value={estimasiSelesai}
                  onChange={(e) => setEstimasiSelesai(e.target.value)}
                  className={inputCls}
                />
              </div>
            </div>
            <div className="space-y-1">
              <label htmlFor="edit-kirim-catatan" className="text-xs text-skin-text3">
                Catatan
              </label>
              <input
                id="edit-kirim-catatan"
                type="text"
                value={catatan}
                onChange={(e) => setCatatan(e.target.value)}
                className={inputCls}
              />
            </div>
            <p className="text-[11px] text-skin-text4">
              Qty dan Upah/pcs diedit langsung di kartu.
            </p>
          </div>

          <div className="flex-shrink-0 border-t border-skin-bdr p-4 flex gap-2">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 py-3 text-sm font-editorial tracking-[0.15em] uppercase border-2 border-skin-bdr text-skin-text2"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={saving}
              className="flex-1 py-3 text-sm font-editorial tracking-[0.15em] uppercase text-skin-on-accent bg-skin-accent hover:bg-skin-accent-hover transition disabled:opacity-50"
            >
              {saving ? "Menyimpan..." : "Simpan"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
