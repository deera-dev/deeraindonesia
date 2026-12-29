import { Button, Modal } from "@deera/shared/components/aurum";
import { useInvalidateProducts } from "@deera/shared/features/products/hooks";
import type { Product } from "@deera/shared/features/products/schema";
import { toast } from "@deera/shared/features/toast/hooks";
import { useState } from "react";
import { logHistory } from "../../history/hooks";
import { useDeleteProductCascade } from "../hooks";

export default function DeleteProductDialog({
  product,
  onClose,
  onDeleted,
}: {
  product: Product;
  onClose: () => void;
  onDeleted: () => void;
}) {
  const deleteProductCascade = useDeleteProductCascade();
  const invalidateProducts = useInvalidateProducts();
  const [deleting, setDeleting] = useState(false);
  const { kode } = product;

  async function confirmDelete() {
    setDeleting(true);
    try {
      await deleteProductCascade(kode);
      await logHistory({
        action: "hapus",
        category: "produk",
        kode,
        nama: kode,
        snapshot: product,
        before: product,
      });
      invalidateProducts();
      onDeleted();
      toast.success(`${kode} berhasil dihapus.`);
    } catch (e: unknown) {
      setDeleting(false);
      toast.error(`Gagal hapus produk: ${(e as Error)?.message}`);
    }
  }

  return (
    <Modal
      open
      closeOnBack
      photo={product.image ?? null}
      title={`Hapus ${kode}?`}
      subtitle="Tidak bisa dibatalkan"
      onClose={() => !deleting && onClose()}
      footer={
        <>
          <Button variant="outline" className="flex-1" onClick={onClose} disabled={deleting}>
            Batal
          </Button>
          <Button variant="danger" className="flex-1" onClick={confirmDelete} loading={deleting}>
            {deleting ? "Menghapus..." : "Hapus semua"}
          </Button>
        </>
      }
    >
      <p className="font-body text-base text-aurum-text">Ini ikut terhapus permanen:</p>
      <ul className="mt-2 pl-5 list-disc space-y-1 font-body text-base text-aurum-text">
        <li>Data produk</li>
        <li>Stok di semua lokasi</li>
        <li>Template HPP</li>
        <li>Target produksi di buku potongan</li>
        <li>Semua catatan batch produksi</li>
      </ul>
    </Modal>
  );
}
