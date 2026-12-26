import { Button, Modal } from "@deera/shared/components/aurum";
import { useProducts } from "@deera/shared/features/products/hooks";
import { toast } from "@deera/shared/features/toast/hooks";
import { useBackButtonClose } from "@deera/shared/hooks/useBackButtonClose";
import { localDateStr } from "@deera/shared/lib/bepUtils";
import { friendlyError } from "@deera/shared/lib/friendlyError";
import { useMemo, useState } from "react";
import { useCreateKirimanMutation } from "../hooks";
import type { SampelKirimanItem, Toko } from "../schema";
import SampelProductPicker from "./SampelProductPicker";

export default function KirimSampelModal({
  toko,
  statusByKode,
  onClose,
  onCreated,
}: {
  toko: Toko;
  statusByKode?: Map<string, SampelKirimanItem>;
  onClose: () => void;
  onCreated?: () => void;
}) {
  const products = useProducts().products ?? [];
  const createMutation = useCreateKirimanMutation(toko.id);

  useBackButtonClose(true, () => !createMutation.isPending && onClose());

  const [tanggal, setTanggal] = useState(localDateStr());
  const [catatan, setCatatan] = useState("");
  const [selectedKodes, setSelectedKodes] = useState<Set<string>>(() => new Set());
  const [error, setError] = useState("");

  const selectedProducts = useMemo(
    () => products.filter((p) => selectedKodes.has(p.kode)),
    [products, selectedKodes],
  );

  async function handleSubmit() {
    if (selectedKodes.size === 0) {
      setError("Pilih minimal satu produk yang mau dikirim.");
      return;
    }
    try {
      await createMutation.mutateAsync({
        tokoId: toko.id,
        tanggal,
        catatan,
        items: selectedProducts.map((p) => ({ kode: p.kode, nama: p.nama })),
      });
      toast.success(`${selectedKodes.size} sampel dicatat terkirim ke ${toko.nama}.`);
      onCreated?.();
    } catch (err) {
      setError(friendlyError("menyimpan kiriman sampel", err));
    }
  }

  return (
    <Modal
      open
      title={`Kirim Sampel ke ${toko.nama}`}
      onClose={() => {
        if (!createMutation.isPending) onClose();
      }}
      footer={
        <div className="w-full space-y-2">
          {error && (
            <p role="alert" className="text-sm text-aurum-danger font-body">
              {error}
            </p>
          )}
          <Button className="w-full" onClick={handleSubmit} loading={createMutation.isPending}>
            Catat Kirim ({selectedKodes.size} produk)
          </Button>
        </div>
      }
    >
      <div className="flex flex-wrap gap-3 pb-2">
        <div className="flex-1 min-w-[8rem]">
          <label
            htmlFor="kirim-sampel-tanggal"
            className="block text-sm font-body text-aurum-text-muted mb-1"
          >
            Tanggal
          </label>
          <input
            id="kirim-sampel-tanggal"
            type="date"
            value={tanggal}
            onChange={(e) => setTanggal(e.target.value)}
            className="w-full h-11 rounded-lg bg-aurum-bg border border-aurum-border px-3 text-base text-aurum-text focus:outline-none focus:border-aurum-accent transition"
          />
        </div>
        <div className="flex-1 min-w-[8rem]">
          <label
            htmlFor="kirim-sampel-catatan"
            className="block text-sm font-body text-aurum-text-muted mb-1"
          >
            Catatan (opsional)
          </label>
          <input
            id="kirim-sampel-catatan"
            type="text"
            value={catatan}
            onChange={(e) => setCatatan(e.target.value)}
            placeholder="Mis. dibawa Budi"
            className="w-full h-11 rounded-lg bg-aurum-bg border border-aurum-border px-3 text-base text-aurum-text focus:outline-none focus:border-aurum-accent transition"
          />
        </div>
      </div>

      <SampelProductPicker
        products={products}
        statusByKode={statusByKode}
        selectedKodes={selectedKodes}
        onChange={setSelectedKodes}
      />
    </Modal>
  );
}
