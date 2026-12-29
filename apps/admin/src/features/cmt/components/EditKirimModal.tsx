import { Button, Modal } from "@deera/shared/components/aurum";
import { toast } from "@deera/shared/features/toast/hooks";
import { friendlyError } from "@deera/shared/lib/friendlyError";
import { useState } from "react";
import { useCmtVendors, useSaveCmtVendor, useUpdateKirimCmtJahit } from "../hooks";
import type { KirimGroup } from "../schema";
import { findCmtVendor } from "../utils";
import { DateField, NoteField } from "./fields";
import VendorInput from "./VendorInput";

export default function EditKirimModal({
  group,
  onClose,
}: {
  group: KirimGroup;
  onClose: () => void;
}) {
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

  async function handleSubmit() {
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
      toast.error(friendlyError("menyimpan perubahan pengiriman", err));
      return;
    }
    try {
      await saveVendor({ nama, lokasi: lokasiVendor });
      toast.success("Kiriman kesimpan.");
    } catch {
      toast.error("Kiriman kesimpan, tapi lokasi vendor belum kesimpan.");
    }
    onClose();
  }

  return (
    <Modal
      open
      closeOnBack
      title="Ubah kiriman"
      subtitle={group.kirimNo}
      onClose={onClose}
      footer={
        <Button
          className="w-full"
          loading={saving}
          disabled={!namaVendor.trim() || !tanggalKirim}
          onClick={() => void handleSubmit()}
        >
          Simpan
        </Button>
      }
    >
      <div className="space-y-5">
        <VendorInput
          vendors={vendors}
          recent={[group.namaVendor]}
          nama={namaVendor}
          onNamaChange={setNamaVendor}
          lokasi={lokasiVendor}
          onLokasiChange={setLokasiVendor}
        />
        <div className="grid grid-cols-2 gap-2">
          <DateField label="Tanggal kirim" value={tanggalKirim} onChange={setTanggalKirim} />
          <DateField
            label="Perkiraan balik"
            value={estimasiSelesai}
            onChange={setEstimasiSelesai}
          />
        </div>
        <NoteField value={catatan} onChange={setCatatan} />
      </div>
    </Modal>
  );
}
