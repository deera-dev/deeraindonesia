import { Button, EmptyState } from "@deera/shared/components/aurum";
import { toast } from "@deera/shared/features/toast/hooks";
import { localDateStr } from "@deera/shared/lib/bepUtils";
import { friendlyError } from "@deera/shared/lib/friendlyError";
import { useState } from "react";
import TaskScreen from "../../../shared/components/TaskScreen";
import {
  useCmtJahitKirim,
  useCmtVendors,
  useCreateKirimCmtJahit,
  usePilihPotongan,
  useSaveCmtVendor,
  useUpahVendor,
} from "../hooks";
import { findCmtVendor } from "../utils";
import { cardCls, DateNoteFold, WageField } from "./fields";
import PotonganPicker from "./PotonganPicker";
import VendorInput from "./VendorInput";

export default function KirimForm({ onClose }: { onClose: () => void }) {
  const { rows } = useCmtJahitKirim();
  const { createKirim, creating } = useCreateKirimCmtJahit();
  const { vendors } = useCmtVendors();
  const { saveVendor } = useSaveCmtVendor();
  const potongan = usePilihPotongan();

  const [namaVendor, setNamaVendor] = useState("");
  const [lokasiVendor, setLokasiVendor] = useState("");
  const [tanggalKirim, setTanggalKirim] = useState(() => localDateStr());
  const [estimasiSelesai, setEstimasiSelesai] = useState("");
  const { hargaUpah, otomatis, ubahUpah, isiDariVendor } = useUpahVendor();
  const [catatan, setCatatan] = useState("");
  const [error, setError] = useState("");

  const { cards, total } = potongan;
  const kodeCount = new Set(cards.map((c) => c.kode_produk)).size;

  async function handleSubmit() {
    const nama = findCmtVendor(vendors, namaVendor)?.nama ?? namaVendor.trim();
    const problem = !nama
      ? "Pilih vendornya dulu."
      : cards.length === 0
        ? "Pilih potongan yang mau dikirim dulu."
        : !tanggalKirim
          ? "Isi tanggal kirimnya dulu."
          : "";
    setError(problem);
    if (problem) return;
    try {
      await createKirim({
        namaVendor: nama,
        tanggalKirim,
        estimasiSelesai,
        hargaUpah,
        catatan,
        cards,
      });
      toast.success(`${total} pcs dikirim ke ${nama}.`);
      try {
        await saveVendor({ nama, lokasi: lokasiVendor });
      } catch {
        if (lokasiVendor.trim())
          toast.error("Kiriman kesimpan, tapi lokasi vendor belum kesimpan.");
      }
      onClose();
    } catch (err) {
      const message = friendlyError("menyimpan pengiriman ke CMT", err);
      setError(message);
      toast.error(message);
    }
  }

  return (
    <TaskScreen
      title="Kirim ke CMT"
      onBack={onClose}
      summary={namaVendor.trim() || "Vendor belum dipilih"}
      total={`${kodeCount} kode, ${total} pcs`}
      error={error}
      footer={
        <Button
          variant="highlight"
          loading={creating}
          disabled={potongan.busy}
          onClick={() => void handleSubmit()}
        >
          Kirim
        </Button>
      }
    >
      <div className="max-w-5xl space-y-3 lg:space-y-0 lg:grid lg:grid-cols-2 lg:gap-4 lg:items-start">
        <section aria-label="Ke siapa" className={cardCls}>
          <h2 className="font-body text-lg font-extrabold">Ke siapa?</h2>
          <VendorInput
            vendors={vendors}
            recent={rows.map((r) => r.nama_vendor)}
            onVendorMatch={isiDariVendor}
            nama={namaVendor}
            onNamaChange={setNamaVendor}
            lokasi={lokasiVendor}
            onLokasiChange={setLokasiVendor}
          />
          <WageField value={hargaUpah} otomatis={otomatis} onChange={ubahUpah} />
        </section>
        <section aria-label="Potongan mana" className={cardCls}>
          <h2 className="font-body text-lg font-extrabold">Potongan mana?</h2>
          {potongan.isEmpty && <EmptyState message="Belum ada potongan yang bisa dikirim." />}
          <PotonganPicker potongan={potongan} />
        </section>
        <DateNoteFold
          dateLabel="Tanggal kirim"
          date={tanggalKirim}
          onDate={setTanggalKirim}
          estimasi={estimasiSelesai}
          onEstimasi={setEstimasiSelesai}
          note={catatan}
          onNote={setCatatan}
        />
      </div>
    </TaskScreen>
  );
}
