import { Button, ChoiceChips } from "@deera/shared/components/aurum";
import { useProducts } from "@deera/shared/features/products/hooks";
import { toast } from "@deera/shared/features/toast/hooks";
import { localDateStr } from "@deera/shared/lib/bepUtils";
import { SIZE_PRESETS } from "@deera/shared/lib/constants";
import { friendlyError } from "@deera/shared/lib/friendlyError";
import { useState } from "react";
import TaskScreen from "../../../shared/components/TaskScreen";
import { QtyGrid, type QtyMap } from "../../produksi-record";
import {
  useCmtSetoranFull,
  useCmtVendors,
  useCreateSetoranFull,
  useSaveCmtVendor,
  useUpahVendor,
} from "../hooks";
import type { SetoranFullItem } from "../schema";
import { calcTotalUpahSetoranFull, findCmtVendor, fmtRp } from "../utils";
import { cardCls, DateNoteFold, WageField } from "./fields";
import KodePicker from "./KodePicker";
import VendorInput from "./VendorInput";

const NO_COLOR = "";

export default function SetoranFullForm({ onClose }: { onClose: () => void }) {
  const { products } = useProducts();
  const { rows } = useCmtSetoranFull();
  const { createSetoranFull, creating } = useCreateSetoranFull();
  const { vendors } = useCmtVendors();
  const { saveVendor } = useSaveCmtVendor();

  const [namaVendor, setNamaVendor] = useState("");
  const [kodeProduk, setKodeProduk] = useState("");
  const [sizes, setSizes] = useState<string[]>([]);
  const [isWithoutColor, setIsWithoutColor] = useState(false);
  const [qty, setQty] = useState<QtyMap>({});
  const [tanggalSetor, setTanggalSetor] = useState(() => localDateStr());
  const { hargaUpah, otomatis, ubahUpah, isiDariVendor } = useUpahVendor();
  const [catatan, setCatatan] = useState("");
  const [error, setError] = useState("");

  const sizesOf = (kode: string) =>
    (products?.find((p) => p.kode === kode)?.variants ?? []).map((v) => v.size).filter(Boolean);
  const own = sizesOf(kodeProduk);
  const sizeOptions = own.length > 0 ? own : SIZE_PRESETS.map((s) => s.size);
  const warna = products?.find((p) => p.kode === kodeProduk)?.warna ?? [];
  const columns = warna.length === 0 || isWithoutColor ? [...warna, NO_COLOR] : warna;

  const items: SetoranFullItem[] = sizeOptions
    .filter((s) => sizes.includes(s))
    .flatMap((size) =>
      columns
        .map((w) => ({ size, warna: w, qty: qty[size]?.[w] ?? "" }))
        .filter((it) => Number(it.qty) > 0),
    );
  const total = items.reduce((n, it) => n + Number(it.qty), 0);

  function pickKode(kode: string) {
    setKodeProduk(kode);
    setSizes(sizesOf(kode));
    setQty({});
    setIsWithoutColor(false);
  }

  async function handleSubmit() {
    const nama = findCmtVendor(vendors, namaVendor)?.nama ?? namaVendor.trim();
    const problem = !nama
      ? "Pilih vendornya dulu."
      : !kodeProduk
        ? "Pilih kodenya dulu."
        : items.length === 0
          ? "Isi jumlahnya dulu, minimal 1."
          : !tanggalSetor
            ? "Isi tanggal terimanya dulu."
            : "";
    setError(problem);
    if (problem) return;
    try {
      await createSetoranFull({
        namaVendor: nama,
        kodeProduk,
        tanggalSetor,
        hargaUpah,
        items,
        catatan,
      });
      toast.success(`${kodeProduk} ${total} pcs masuk, stok Gudang nambah.`);
      saveVendor({ nama }).catch(() => {});
      onClose();
    } catch (err) {
      const message = friendlyError("menyimpan setoran CMT Full", err);
      setError(message);
      toast.error(message);
    }
  }

  return (
    <TaskScreen
      title="Terima dari CMT Full"
      onBack={onClose}
      summary={`${total} pcs masuk stok Gudang`}
      total={`Upah ${fmtRp(calcTotalUpahSetoranFull(items, hargaUpah))}`}
      error={error}
      footer={
        <Button variant="highlight" loading={creating} onClick={() => void handleSubmit()}>
          Simpan
        </Button>
      }
    >
      <div className="max-w-5xl space-y-3 lg:space-y-0 lg:grid lg:grid-cols-2 lg:gap-4 lg:items-start">
        <section aria-label="Dari siapa" className={cardCls}>
          <VendorInput
            vendors={vendors}
            recent={rows.map((r) => r.nama_vendor)}
            nama={namaVendor}
            onNamaChange={setNamaVendor}
            onVendorMatch={isiDariVendor}
          />
          <WageField value={hargaUpah} otomatis={otomatis} onChange={ubahUpah} />
        </section>
        <section aria-label="Barang yang diterima" className={cardCls}>
          <KodePicker value={kodeProduk} onPick={pickKode} />
          {kodeProduk && (
            <>
              <ChoiceChips
                label="Ukuran"
                options={sizeOptions.map((s) => ({ value: s, label: s }))}
                value={sizes}
                onToggle={(s) =>
                  setSizes((prev) =>
                    prev.includes(s) ? prev.filter((x) => x !== s) : [...prev, s],
                  )
                }
              />
              <QtyGrid
                sizes={sizeOptions.filter((s) => sizes.includes(s))}
                columns={columns}
                qty={qty}
                total={total}
                onChange={setQty}
              />
              {warna.length > 0 && !isWithoutColor && sizes.length > 0 && (
                <Button variant="ghost" size="sm" onClick={() => setIsWithoutColor(true)}>
                  + Baris tanpa warna
                </Button>
              )}
            </>
          )}
        </section>
        <DateNoteFold
          dateLabel="Tanggal terima"
          date={tanggalSetor}
          onDate={setTanggalSetor}
          note={catatan}
          onNote={setCatatan}
        />
      </div>
    </TaskScreen>
  );
}
