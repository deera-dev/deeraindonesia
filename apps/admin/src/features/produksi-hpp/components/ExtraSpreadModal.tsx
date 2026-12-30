import { Button, ChoiceChips, Modal } from "@deera/shared/components/aurum";
import { useState } from "react";
import type { HppFormState } from "../hooks";
import type { BahanOption } from "../schema";
import BahanPickerModal from "./BahanPickerModal";
import { mutedCls } from "./fields";

const OTHER = "other";

const fabricName = (b: { nama_bahan: string; kode_bahan?: string | null }) =>
  b.kode_bahan ? `${b.nama_bahan} (${b.kode_bahan})` : b.nama_bahan;

/** Asks which code gets a spread of its own, and from which fabric. */
export default function ExtraSpreadModal({
  form,
  onClose,
}: {
  form: HppFormState;
  onClose: () => void;
}) {
  const kodes = form.produkList.map((p) => p.kode);
  const [kode, setKode] = useState(kodes.length === 1 ? kodes[0]! : "");
  const [fabric, setFabric] = useState(form.bahanItems.length > 0 ? "0" : "");
  const [other, setOther] = useState<BahanOption | null>(null);
  const [isPicking, setIsPicking] = useState(false);

  if (isPicking) {
    return (
      <BahanPickerModal
        options={form.bahanOptions}
        onSelect={(opt) => {
          setOther(opt);
          setFabric(OTHER);
          setIsPicking(false);
        }}
        onClose={() => setIsPicking(false)}
      />
    );
  }

  function add() {
    form.addExtraSpread(kode, fabric === OTHER ? other! : form.bahanItems[Number(fabric)]!);
    onClose();
  }

  return (
    <Modal
      open
      compact
      closeOnBack
      title="Gelar tambahan"
      onClose={onClose}
      footer={
        <Button className="flex-1" disabled={!kode || !fabric} onClick={add}>
          Tambah
        </Button>
      }
    >
      <div className="space-y-5">
        <p className={mutedCls}>
          Bahannya cuma ditambahin ke HPP satu kode. Kode lain nggak berubah.
        </p>
        {kodes.length > 1 && (
          <ChoiceChips
            label="Buat kode"
            options={kodes.map((k) => ({ value: k, label: k }))}
            value={[kode]}
            onToggle={setKode}
          />
        )}
        <ChoiceChips
          label="Bahannya"
          options={[
            ...form.bahanItems.map((b, i) => ({ value: String(i), label: fabricName(b) })),
            { value: OTHER, label: other ? fabricName(other) : "Bahan lain" },
          ]}
          value={[fabric]}
          onToggle={(v) => (v === OTHER ? setIsPicking(true) : setFabric(v))}
        />
      </div>
    </Modal>
  );
}
