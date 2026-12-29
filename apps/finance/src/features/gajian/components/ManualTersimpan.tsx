import { fmtRp } from "../../../shared/lib/format";

export default function ManualTersimpan({ jumlah }: { jumlah: number }) {
  if (jumlah === 0) return null;
  return (
    <p className="font-body text-sm font-semibold text-aurum-text-muted">
      Tersimpan {fmtRp(jumlah)}. Kosongkan kalau tetap, isi 0 untuk menghapus.
    </p>
  );
}
