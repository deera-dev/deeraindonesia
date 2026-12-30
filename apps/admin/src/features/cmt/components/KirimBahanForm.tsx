import { Button, ChoiceChips, fieldInputClass, NumberField } from "@deera/shared/components/aurum";
import { toast } from "@deera/shared/features/toast/hooks";
import { useFieldPicks } from "@deera/shared/hooks/useFieldPicks";
import { localDateStr } from "@deera/shared/lib/bepUtils";
import { friendlyError } from "@deera/shared/lib/friendlyError";
import { matchWords } from "@deera/shared/lib/suggest";
import { useState } from "react";
import TaskScreen from "../../../shared/components/TaskScreen";
import { BahanPickerModal, useBahanOptions } from "../../produksi-hpp";
import type { BahanOption } from "../../produksi-hpp/schema";
import { useCmtFullKirim, useCmtVendors, useCreateCmtFullKirim, useSaveCmtVendor } from "../hooks";
import type { BahanKirimItem } from "../schema";
import { findCmtVendor, newBahanItem } from "../utils";
import { cardCls, DateNoteFold, formGridCls, formMainCls } from "./fields";
import VendorInput from "./VendorInput";

const SATUAN = ["yard", "meter", "cm", "kg", "lembar", "roll"];

const fromOption = (o: BahanOption) => ({
  nama_bahan: o.nama_bahan,
  kode_bahan: o.kode_bahan ?? "",
  satuan: o.satuan,
});

function NamaBahanInput({
  value,
  options,
  onChange,
  onPick,
}: {
  value: string;
  options: BahanOption[];
  onChange: (nama: string) => void;
  onPick: (updates: Partial<BahanKirimItem>) => void;
}) {
  const names = matchWords(
    options.map((o) => o.nama_bahan),
    value,
  );
  const ref = useFieldPicks(
    names.map((name) => {
      const key = name.toLowerCase();
      const found = options.filter((o) => o.nama_bahan.trim().toLowerCase() === key);
      // Several codes share the name, so the code stays open.
      return {
        label: name,
        onPick: () =>
          found.length === 1
            ? onPick(fromOption(found[0]!))
            : onPick({ nama_bahan: name, kode_bahan: "" }),
      };
    }),
  );
  return (
    <input
      ref={ref}
      placeholder="Nama bahan (cth: Wolfis)"
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className={fieldInputClass}
    />
  );
}

export default function KirimBahanForm({ onClose }: { onClose: () => void }) {
  const { rows } = useCmtFullKirim();
  const { createKirimBahan, creating } = useCreateCmtFullKirim();
  const { vendors } = useCmtVendors();
  const { saveVendor } = useSaveCmtVendor();
  const options = useBahanOptions();

  const [namaVendor, setNamaVendor] = useState("");
  const [tanggalKirim, setTanggalKirim] = useState(() => localDateStr());
  const [estimasiSelesai, setEstimasiSelesai] = useState("");
  const [catatan, setCatatan] = useState("");
  const [bahan, setBahan] = useState<BahanKirimItem[]>([newBahanItem()]);
  const [pickFor, setPickFor] = useState<number | null>(null);
  const [error, setError] = useState("");

  const patch = (i: number, updates: Partial<BahanKirimItem>) =>
    setBahan((prev) => prev.map((it, idx) => (idx === i ? { ...it, ...updates } : it)));
  const cleanBahan = bahan.filter((b) => b.nama_bahan.trim() && Number(b.jumlah) > 0);

  async function handleSubmit() {
    const nama = findCmtVendor(vendors, namaVendor)?.nama ?? namaVendor.trim();
    const problem = !nama
      ? "Pilih vendornya dulu."
      : cleanBahan.length === 0
        ? "Isi minimal 1 bahan dan jumlahnya."
        : !tanggalKirim
          ? "Isi tanggal kirimnya dulu."
          : "";
    setError(problem);
    if (problem) return;
    try {
      await createKirimBahan({
        namaVendor: nama,
        tanggalKirim,
        estimasiSelesai,
        bahan: cleanBahan,
        catatan,
      });
      toast.success(`Bahan ke ${nama} dicatat.`);
      saveVendor({ nama }).catch(() => {});
      onClose();
    } catch (err) {
      const message = friendlyError("menyimpan pengiriman bahan", err);
      setError(message);
      toast.error(message);
    }
  }

  return (
    <TaskScreen
      title="Kirim bahan ke CMT"
      note="Kode sama jumlah jadinya diisi nanti pas barangnya balik"
      onBack={onClose}
      summary={namaVendor.trim() || "Vendor belum dipilih"}
      total={`${cleanBahan.length} bahan`}
      error={error}
      footer={
        <Button variant="highlight" loading={creating} onClick={() => void handleSubmit()}>
          Kirim
        </Button>
      }
    >
      <div className={formGridCls}>
        <section aria-label="Ke siapa" className={cardCls}>
          <VendorInput
            vendors={vendors}
            recent={rows.map((r) => r.nama_vendor)}
            nama={namaVendor}
            onNamaChange={setNamaVendor}
          />
        </section>
        <div className={`space-y-3 ${formMainCls}`}>
          {bahan.map((b, i) => (
            <section
              key={i}
              aria-label={`Bahan ${i + 1}`}
              className={`${cardCls} !space-y-3 lg:!space-y-0 lg:grid lg:grid-cols-2 lg:gap-3 lg:[&>*]:col-span-2`}
            >
              <Button variant="outline" onClick={() => setPickFor(i)}>
                Pilih dari bahan yang ada
              </Button>
              <NamaBahanInput
                value={b.nama_bahan}
                options={options}
                onChange={(nama_bahan) => patch(i, { nama_bahan })}
                onPick={(updates) => patch(i, updates)}
              />
              <input
                placeholder="Kode bahan (opsional)"
                value={b.kode_bahan ?? ""}
                onChange={(e) => patch(i, { kode_bahan: e.target.value })}
                className={`${fieldInputClass} lg:!col-span-1`}
              />
              <NumberField
                kind="decimal"
                min={0}
                placeholder="Jumlah"
                aria-label={`Jumlah bahan ${i + 1}`}
                value={b.jumlah}
                onChange={(v) => patch(i, { jumlah: v })}
                className={`${fieldInputClass} lg:!col-span-1`}
              />
              <ChoiceChips
                label={`Satuan bahan ${i + 1}`}
                hideLabel
                options={[...new Set([...SATUAN, b.satuan])].map((s) => ({ value: s, label: s }))}
                value={[b.satuan]}
                onToggle={(satuan) => patch(i, { satuan })}
              />
              {bahan.length > 1 && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setBahan((prev) => prev.filter((_, idx) => idx !== i))}
                >
                  Hapus bahan ini
                </Button>
              )}
            </section>
          ))}
          <Button
            variant="outline"
            className="w-full"
            onClick={() => setBahan((prev) => [...prev, newBahanItem()])}
          >
            + Bahan lain
          </Button>
        </div>
        <DateNoteFold
          openOnWide
          dateLabel="Tanggal kirim"
          date={tanggalKirim}
          onDate={setTanggalKirim}
          estimasi={estimasiSelesai}
          onEstimasi={setEstimasiSelesai}
          note={catatan}
          onNote={setCatatan}
        />
      </div>
      {pickFor !== null && (
        <BahanPickerModal
          options={options}
          onSelect={(o) => {
            patch(pickFor, fromOption(o));
            setPickFor(null);
          }}
          onClose={() => setPickFor(null)}
        />
      )}
    </TaskScreen>
  );
}
